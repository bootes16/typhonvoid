'use strict';
// The expedition owns the world, settings and purse. Roster indices stay
// stable even when members leave the three travelling slots.
const memberKeys=['name','role','stats','xp','skills','items','equipped','quick','learned',
 'pendingLoot','effects','wounds','manaSpent'];
const cacheKeys=memberKeys.filter(k=>!['effects','wounds','manaSpent'].includes(k));
function memberData(source,fields=memberKeys){
 return Object.fromEntries(fields.map(k=>[k,source[k]]));
}
function normaliseMember(m){
 while(m.items.length<12)m.items.push(null);
 m.equipped.tool??=null;
 m.pendingLoot??=[];
 m.skills??=[];
 m.quick??=Array(4).fill(null);
 m.effects??={};
 m.learned??=[];
 m.wounds??=0;
 m.manaSpent??=0;
 m.xp??=0;
 return m;
}
function asParty(source){
 if(source.version===2)return source;
 const {bronze,world,debug,difficulty,hardcore}=source;
 return {version:2,bronze,world,debug,difficulty,hardcore,roster:[memberData(source)],lineup:[0,null,null],selectedSlot:0};
}
// Existing sheet, equipment and spell code reads the inspected member.
// Combat may temporarily run the same calculations for a different actor.
let actingId=null;
function partyGame(source){
 const state=asParty(source);
 state.roster.forEach(normaliseMember);
 for(const k of memberKeys){
  Object.defineProperty(state,k,{
   get(){return state.roster[actingId??state.lineup[state.selectedSlot]][k];},
   set(value){state.roster[actingId??state.lineup[state.selectedSlot]][k]=value;}
  });
 }
 return state;
}
function asMember(id,fn){
 const previous=actingId;
 actingId=id;
 try{return fn();}finally{actingId=previous;}
}
const members=()=>game.lineup.filter(id=>id!==null);
const inspected=()=>game.lineup[game.selectedSlot];
const memberName=id=>game.roster[id].name.trim()||game.roster[id].role+' '+(id+1);
const living=()=>members().filter(id=>asMember(id,hero)?.hp>0);
function turnId(){
 const acted=game.world?.visit?.fight?.acted??[];
 return living().find(id=>!acted.includes(id));
}
function validParty(p){
 if(!p||p.version!==2||!Array.isArray(p.roster)||!Array.isArray(p.lineup)||p.lineup.length!==3||
    !Number.isInteger(p.selectedSlot)||p.selectedSlot<0||p.selectedSlot>2||p.lineup[p.selectedSlot]===null)return false;
 const ids=p.lineup.filter(i=>i!==null);
 if(new Set(ids).size!==ids.length||ids.some(i=>!Number.isInteger(i)||!p.roster[i]))return false;
 const f=p.world?.visit?.fight;
 if(f){
  for(const list of [f.acted??[],f.contributors??[]]){
   if(!Array.isArray(list)||new Set(list).size!==list.length||list.some(i=>!ids.includes(i)))return false;
  }
 }
 return p.roster.every((m,i)=>m&&valid({...memberData(m),version:1,bronze:p.bronze,
  difficulty:p.difficulty,hardcore:p.hardcore,debug:p.debug,world:i===ids[0]?p.world:undefined}));
}
function partySnapshot(){
 return {enabled:true,version:2,bronze:game.bronze,selectedSlot:game.selectedSlot,
  lineup:game.lineup,roster:game.roster.map(m=>memberData(m,cacheKeys))};
}
function refreshMember(){
 resetTools();
 $('player').value=game.name;
 $('role').value=game.role;
 renderXP();
 renderStats();
 renderSkills();
 renderPack();
 if(!$('shop').hidden)renderShop();
}
function assignMember(slot,value){
 if(inBattle())return;
 if(value==='new'){
  const m=normaliseMember(memberData(freshGame(initialRole)));
  game.lineup[slot]=game.roster.push(m)-1;
 }else if(value==='empty'){
  if(members().length===1)return;
  game.lineup[slot]=null;
 }else{
  const id=Number(value),other=game.lineup.indexOf(id);
  if(!game.roster[id])return;
  if(other!==-1)game.lineup[other]=game.lineup[slot];
  game.lineup[slot]=id;
 }
 game.selectedSlot=game.lineup[slot]===null?game.lineup.findIndex(x=>x!==null):slot;
 refreshMember();
 worldMap.refreshRange();
 if(value==='new')$('player').focus();
}
// Selection is shared across tabs. Only Party can change the lineup.
function selectSlot(slot){
 if(game.lineup[slot]===null)return;
 game.selectedSlot=slot;
 $('receipt').textContent='';
 refreshMember();
}
function rosterOptions(slot){
 if(inBattle())return;
 const panel=$('roster-options');
 const close=!panel.hidden&&panel.dataset.slot===String(slot);
 panel.hidden=close;
 $('manage-slot').setAttribute('aria-expanded',String(!close));
 if(close)return;
 panel.dataset.slot=String(slot);
 panel.replaceChildren();
 const label=document.createElement('strong');
 label.textContent='Slot '+(slot+1);
 panel.append(label);
 function option(title,value){
  const button=document.createElement('button');
  button.textContent=title;
  button.onclick=()=>assignMember(slot,value);
  panel.append(button);
 }
 option('New character','new');
 game.roster.forEach((m,id)=>{
  if(id===game.lineup[slot])return;
  const pos=game.lineup.indexOf(id);
  option(memberName(id)+' · '+m.role+(pos<0?'':' · Swap '+(pos+1)),String(id));
 });
 if(game.lineup[slot]!==null&&members().length>1)option('Remove from party','empty');
}
function renderParty(){
 $('roster-options').hidden=true;
 const manage=$('manage-slot');
 manage.setAttribute('aria-expanded','false');
 manage.textContent='Change slot '+(game.selectedSlot+1);
 manage.disabled=inBattle();
 manage.onclick=()=>rosterOptions(game.selectedSlot);
 for(const key of ['party-slots','pack-slots']){
  const row=$(key);
  game.lineup.forEach((id,i)=>{
   const button=row.children[i]??document.createElement('button');
   if(!row.children[i])row.append(button);
   const empty=id===null;
   const name=empty?'Empty':memberName(id);
   const title=empty?'Slot '+(i+1):name;
   const detail=empty?(key==='party-slots'?'+ Add':'Empty'):game.roster[id].role;
   const primary=document.createElement('strong'),secondary=document.createElement('small');
   primary.textContent=title;
   secondary.textContent=detail;
   button.replaceChildren(primary,secondary);
   button.title=title+' · '+detail;
   button.setAttribute('aria-label','Slot '+(i+1)+' · '+name+' · '+detail);
   button.setAttribute('aria-pressed',String(game.selectedSlot===i));
   button.disabled=empty&&(key!=='party-slots'||inBattle());
   button.onclick=()=>empty?rosterOptions(i):selectSlot(i);
  });
 }
}
function renderTeam(active){
 const row=$('combat-party');
 row.replaceChildren();
 game.lineup.forEach((id,slot)=>{
  const cell=document.createElement('div');
  const button=document.createElement('button'),hp=document.createElement('span');
  button.disabled=id===null;
  button.textContent=id===null?'Empty':memberName(id);
  if(id!==null){
   const h=asMember(id,hero);
   hp.textContent=h?'HP '+h.hp+' / '+h.max:'Unrolled';
   button.onclick=()=>selectSlot(slot);
   button.title=memberName(id)+' · '+hp.textContent;
   if((active??inspected())===id)button.setAttribute('aria-current','true');
   if(!h?.hp)cell.classList.add('down');
  }
  cell.append(button,hp);
  row.append(cell);
 });
 $('turn-name').textContent=active===undefined?'':memberName(active)+'’s turn';
}
