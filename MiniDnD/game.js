'use strict';
const $ = id => document.getElementById(id);
const paths = {
 coin:'M12 2a10 10 0 1 0 .01 0M12 6l4 6-4 6-4-6z',
 STR:'M8 13 18 3l4-1-1 5-10 10M6 11l7 8M8 14l-5 6 1 1 6-5M2 19l3 3M12 13l6-6',
 CON:'M12 2Q9 5 3 5q0 13 9 17 9-4 9-17-6 0-9-3zM12 5v14Q6 15 6 8z',
 DEX:'M3 21Q1 13 8 8t13-5L3 21zm0 0 8-4m-4 0 2-5m2 1 5-1M13 10l1-4',
 INT:'M2 5q5-1 10 3 5-4 10-3v14q-5-1-10 2-5-3-10-2zM12 8v13M5 9l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1'
};
function icon(name){
 return `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
}
document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
const names={STR:'Strength',CON:'Constitution',DEX:'Dexterity',INT:'Intelligence'};
const slots={head:['Helm','helm'],body:['Armour / clothes','body'],left:['Left hand','weapon'],right:['Right hand','weapon'],tool:['Tools','tool']};
const archetypeData = JSON.parse($('defaults').textContent);
const archetypes = new Map(archetypeData.map(data => [data.name, data]));
const storageKey = 'mini-dnd.archetypes.v1';

function checkArchetype(data){
 const goodName = n => typeof n==='string' && n.trim() && n.length<=60;
 if(!goodName(data?.name) || !Array.isArray(data.inventory) || data.inventory.length>12)
  throw Error('Expected an archetype name and up to twelve items.');
 if(data.branches!==undefined&&!validBranches(data.branches))throw Error('Invalid skill branches.');
 const pair=data.priorities;
 if(!Array.isArray(pair) || pair.length!==2 || pair[0]===pair[1] ||
    !pair.every(k=>Object.keys(names).includes(k)))
  throw Error('Choose two different priorities from STR, CON, DEX and INT.');
 const used=new Set();
 for(const item of data.inventory){
  if(item?.type==='scroll'&&places.scrolls().some(g=>g.name===item.name))throw Error('Signature scrolls are sold only at mage towers.');
  if(relicFor(item))throw Error('Dungeon relics cannot be starter gear.');
  if(!goodName(item?.name) || !validItem(item))
   throw Error('Each item needs a name and a valid type.');
  if(item.equip===undefined)continue;
  if(!Object.keys(slots).includes(item.equip) || slots[item.equip][1]!==item.type || used.has(item.equip))
   throw Error('Invalid or duplicate equipment slot for '+item.name+'.');
  used.add(item.equip);
 }
}

function populateRoles(){
 $('role').replaceChildren();
 for(const name of archetypes.keys()) $('role').add(new Option(name, name));
}

// Local pages cannot reliably fetch neighbouring files. Remember only
// definitions the player explicitly selected in the browser file picker.
const customRoles=new Map();
try{
 const stored=JSON.parse(localStorage.getItem(storageKey) || '[]');
 stored.forEach(checkArchetype);
 for(const data of stored){
  customRoles.set(data.name,data);
  archetypes.set(data.name,data);
 }
}catch{
 // Storage may be unavailable for local files. Built-in roles still work.
}
populateRoles();

// Copy starter gear so changes during play never modify the definitions.
function startingPack(role){
 const items=Array(12).fill(null);
 const equipped={head:null,body:null,left:null,right:null,tool:null};
 archetypes.get(role).inventory.forEach(({name,type,equip},i)=>{
  items[i]=stackable({type})?{name,type,quantity:1}:{name,type};
  if(equip) equipped[equip]=i;
 });
 return {items,equipped,skills:[],quick:Array(4).fill(null),learned:[],effects:{}};
}

const initialRole=archetypeData[0].name;
function freshGame(role,stats=null,difficulty='normal',hardcore=false){
 return {version:1,xp:0,name:'',role,stats,difficulty,hardcore,bronze:1203,...startingPack(role)};
}
let game=partyGame(freshGame(initialRole));
const keys=Object.keys(names);

// ===== STAT GENERATION AND LIMITS =====
// Tune these inclusive limits for new rolls and save validation.
// 3d6 produces 3–18. Keep at least one possible four-stat total
// within the limits, or the reroll loop below cannot finish.
const MIN_STAT = 8;
const MAX_STAT = 18;
const MIN_TOTAL = 50;
const MAX_TOTAL = 70;

// Edit "priorities" in archetypes/*.json to set the highest and
// second-highest stats for each archetype. Ties are allowed.
const inStatRange = n => Number.isInteger(n) && n >= MIN_STAT && n <= MAX_STAT;
const inRollRange = total => total >= MIN_TOTAL && total <= MAX_TOTAL;

// Roll 3d6 independently for each stat. Reroll the entire set until
// the individual scores, their sum and the archetype priorities all fit.
function generate(role){
 const die=()=>1+Math.floor(Math.random()*6);
 const [first,second]=archetypes.get(role).priorities;
 while(true){
  const stats=Object.fromEntries(keys.map(k=>[k,die()+die()+die()]));
  const values=Object.values(stats).sort((a,b)=>b-a);
  const sum=values.reduce((a,b)=>a+b);
  if(values.every(inStatRange) && inRollRange(sum) &&
     stats[first]===values[0] && stats[second]===values[1]) return stats;
 }
}
// ===== END STAT GENERATION =====

function statDisplay(key){
 if(!game.stats)return '–';
 const base=game.stats[key],bonus=effectiveStat(key)-base;
 return base+(bonus?' <small class="boost">(+'+bonus+')</small>':'');
}
function renderStats(){
 $('stats').innerHTML=keys.map(k=>`<div class="stat">${icon(k)}<b>${k}</b><strong>${statDisplay(k)}</strong><span>${names[k]}</span></div>`).join('');
 $('total').textContent=game.stats?'Total '+keys.reduce((s,k)=>s+effectiveStat(k),0):'3d6 per stat';
 $('buffs').textContent=Object.entries(game.effects).map(([k,v])=>'+'+v+' '+k+' '+(inBattle()?'this encounter':'next encounter')).join(' · ');
 $('hint').textContent='Human '+game.role+' • '+archetypes.get(game.role).priorities.map(k=>names[k]).join(' and ');
 renderCombat();
 $('roll').textContent=game.stats?'Reroll stats':'Roll stats';
}
function renderPack(){
 collectPendingLoot();
 $('coins').innerHTML=icon('coin')+(game.bronze/1000).toFixed(3)+' gold';
 $('coins').title=Math.floor(game.bronze/1000)+' gold, '+Math.floor(game.bronze%1000/100)+' silver, '+game.bronze%100+' bronze';
 renderItems();
 for(const [key,[label,type]] of Object.entries(slots)){
  const select=$(key);
  select.replaceChildren(new Option('Unequipped',''));
  game.items.forEach((item,i)=>{
   if(item?.type===type){
    const option=new Option(item.name,i);
    option.disabled=game.equipped[key]!==i && Object.values(game.equipped).includes(i);
    select.add(option);
   }
  });
  select.disabled=inBattle();
  select.value=game.equipped[key]??'';
 }
 characterCache.save();
}
for(const [key,[title]] of Object.entries(slots)){
 const label=document.createElement('label'),select=document.createElement('select');
 select.id=key;
 select.onchange=()=>{
  game.equipped[key]=select.value===''?null:Number(select.value);
  renderStats();
  renderPack();
 };
 label.append(title,select);
 $('equipment').append(label);
}
const tabs=document.querySelectorAll('nav button');
tabs.forEach((tab,i)=>tab.onclick=()=>{
 tabs.forEach(t=>t.setAttribute('aria-pressed',t===tab));
 ['sheet','pack','map','action','rules','debug'].forEach((id,index)=>$(id).hidden=index!==i);
 if(i===0)renderSkills();
 if(i===2){worldMap.resize();worldMap.refreshRange();}
 if(i===3)renderCombat();
 if(i===3 && !$('shop').hidden)renderShop();
 $('message').textContent='';
});
function showMode(){
 for(const mode of Object.keys(difficultyRates))$(mode).checked=game.difficulty===mode;
 $('hardcore').checked=game.hardcore;
 $('difficulty').disabled=inBattle();
 $('mode-hint').textContent=game.hardcore?'Hardcore · Any death, difficulty change or reroll resets the whole roster.':'';
}
function confirmReset(change){
 return window.confirm(change+' resets the entire roster, names, skills, gear, coins and world progress. Continue?');
}
function resetRun(message,changes={}){
 const roster=game.roster.map((m,id)=>{
  const {role,stats}=id===inspected()?{...m,...changes}:m;
  return memberData(freshGame(role,stats));
 });
 game=partyGame({version:2,bronze:1203,roster,lineup:game.lineup,selectedSlot:game.selectedSlot,
  difficulty:changes.difficulty??game.difficulty,hardcore:changes.hardcore??game.hardcore});
 render();
 tabs[0].click();
 $('message').textContent=message;
}
function changeMode(difficulty,hardcore){
 if(inBattle())return showMode();
 const toggle=hardcore!==game.hardcore;
 if(!toggle&&difficulty===game.difficulty)return;
 if(toggle||hardcore){
  if(!confirmReset(toggle?'Switching Hardcore':'Changing difficulty'))return showMode();
  resetRun('New run started. Base rolls kept.',{difficulty,hardcore});
 }else{
  game.difficulty=difficulty;
  showMode();
  $('message').textContent='';
 }
}
for(const mode of Object.keys(difficultyRates)){
 $(mode).onchange=()=>{if($(mode).checked)changeMode(mode,game.hardcore);};
}
$('hardcore').onchange=()=>changeMode(game.difficulty,$('hardcore').checked);
$('player').oninput=e=>{
 game.name=e.target.value;
 renderParty();
 characterCache.save();
};
$('role').onchange=e=>{
 if(game.hardcore){
  if(confirmReset('Changing archetype and clearing base rolls'))resetRun('New archetype. Roll your stats.',{role:e.target.value,stats:null});
  else e.target.value=game.role;
  return;
 }
 if((game.skills.some(Boolean) || game.learned.length || game.items.some(it=>stackable(it)||relicFor(it))) && !window.confirm('Changing archetype resets your inventory, skills, spells and effects. Continue?')){
  e.target.value=game.role;
  return;
 }
 game.wounds=0;
 game.manaSpent=0;
 game.role=e.target.value;
 game.stats=null;
 Object.assign(game,startingPack(game.role));
 render();
 $('message').textContent=game.role+' starter gear equipped.';
};
$('roll').onclick=()=>{
 if(game.hardcore&&game.stats){
  if(confirmReset('Rerolling your base stats'))resetRun('New run started with new base rolls.',{stats:generate(game.role)});
  return;
 }
 game.stats=generate(game.role);
 renderStats();
 characterCache.save();
 $('message').textContent='';
};
const debugDefaults={autoView:true,viewColumns:7,viewRows:12,...siteDefaults,...treasureDefaults,fleeAttacks:true,chance:30,skipCleared:false,removeFog:false,range:1,dungeonRange:2};
function validDebug(d){
 const sizeOK=(n,min,max)=>n===undefined||(Number.isInteger(n)&&n>=min&&n<=max);
 return (d?.autoView===undefined||typeof d.autoView==='boolean')&&sizeOK(d?.viewColumns,4,14)&&sizeOK(d?.viewRows,5,18)&&sizeOK(d?.dungeonRange,1,12)&&validExplorationSettings(d)&&(d?.fleeAttacks===undefined||typeof d.fleeAttacks==='boolean')&&Number.isFinite(d?.chance)&&d.chance>=0&&d.chance<=100&&
  (d.removeFog===undefined||typeof d.removeFog==='boolean')&&typeof d.skipCleared==='boolean'&&Number.isInteger(d.range)&&d.range>=0&&d.range<=12;
}
function showWindowSettings(){
 $('auto-view').checked=game.debug.autoView;
 $('view-columns').value=game.debug.viewColumns;
 $('view-rows').value=game.debug.viewRows;
}
function showDebug(){
 showWindowSettings();
 for(const k of Object.keys({...siteDefaults,...treasureDefaults}))$(k).value=game.debug[k];
 $('flee-attacks').checked=game.debug.fleeAttacks;
 $('chance').value=game.debug.chance;
 $('skip-cleared').checked=game.debug.skipCleared;
 $('remove-fog').checked=game.debug.removeFog;
 $('move-range').value=game.debug.range;
 $('dungeon-range').value=game.debug.dungeonRange;
}
$('auto-view').onchange=()=>{
 game.debug.autoView=$('auto-view').checked;
 showWindowSettings();
 worldMap.resize();
};
$('reset-view').onclick=()=>{
 game.debug.autoView=true;
 worldMap.resize();
};
for(const [id,key] of [['view-columns','viewColumns'],['view-rows','viewRows'],['chance','chance'],['move-range','range'],['dungeon-range','dungeonRange']]){
 const input=$(id);
 input.oninput=()=>{
  if(!input.validity.valid)return;
  game.debug[key]=input.valueAsNumber;
  if(key==='range')worldMap.refreshRange();
  if(key==='dungeonRange'&&!$('dungeon').hidden)dungeons.draw(game.world);
  if(key==='viewColumns'||key==='viewRows'){
   game.debug.autoView=$('auto-view').checked=false;
   worldMap.resize();
  }
 };
 input.onblur=()=>input.value=game.debug[key];
}
for(const k of Object.keys(treasureDefaults)){
 $(k).oninput=()=>{
  if(!$(k).validity.valid)return;
  game.debug[k]=$(k).valueAsNumber;
  treasure.show();
 };
 $(k).onblur=()=>$(k).value=game.debug[k];
}
$('sites').onsubmit=e=>{
 e.preventDefault();
 const settings={...game.debug};
 for(const k of Object.keys(siteDefaults))settings[k]=$(k).valueAsNumber;
 if(inBattle()){
  $('site-result').textContent='Finish combat before applying.';
  return;
 }
 if(!validExplorationSettings(settings)){
  $('site-result').textContent='Minimum counts must not exceed maximums.';
  return;
 }
 game.debug=settings;
 worldMap.rebuild();
 $('site-result').textContent='Locations updated.';
};
$('flee-attacks').onchange=e=>game.debug.fleeAttacks=e.target.checked;
$('remove-fog').onchange=e=>{
 game.debug.removeFog=e.target.checked;
 worldMap.refreshRange();
};
$('skip-cleared').onchange=e=>game.debug.skipCleared=e.target.checked;
function valid(g){
 if(g?.debug!==undefined&&!validDebug(g.debug))return false;
 if(g?.difficulty!==undefined&&!Object.keys(difficultyRates).includes(g.difficulty))return false;
 if(g?.hardcore!==undefined&&typeof g.hardcore!=='boolean')return false;
 if(!treasure.valid(g?.world)||!validCombat(g))return false;
 if(g?.xp!==undefined && (!Number.isSafeInteger(g.xp)||g.xp<0))return false;
 if(g?.world!==undefined && !worldMap.valid(g.world))return false;
 if(g?.version!==1 || typeof g.name!=='string'||g.name.length>60 ||
 !archetypes.has(g.role)||!Number.isSafeInteger(g.bronze)||g.bronze<0||
 !Array.isArray(g.items)||![8,12].includes(g.items.length)||!g.equipped)return false;
 if(g.stats!==null){
  const v=keys.map(k=>g.stats?.[k]);
  if(!v.every(inStatRange))return false;
  const sum=v.reduce((a,b)=>a+b);
  v.sort((a,b)=>b-a);
  // Import only. Older saves used totals of 42–47.
  const legacyTotal=sum>=42 && sum<=47;
  if((!inRollRange(sum) && !legacyTotal)||archetypes.get(g.role).priorities.some((k,i)=>g.stats[k]!==v[i]))return false;
 }
 if(!validSkills(g)||!validPack(g))return false;
 if(g.pendingLoot!==undefined&&(!Array.isArray(g.pendingLoot)||
    !g.pendingLoot.every(name=>lootPool.some(item=>item.name===name))))return false;
 const used=new Set();
 for(const [k,[,type]] of Object.entries(slots)){
  const i=g.equipped[k];
  if(i===null||(k==='tool'&&i===undefined))continue;
  if(!Number.isInteger(i)||used.has(i)||g.items[i]?.type!==type)return false;
  used.add(i);
 }
 return true;
}
function downloadSave(blob, name){
 const link=document.createElement('a');
 link.href=URL.createObjectURL(blob);
 link.download=name;
 link.click();
 setTimeout(()=>URL.revokeObjectURL(link.href),10000);
}
$('save').onclick=async()=>{
 $('message').textContent='';
 const name=(game.name.trim()||'Mini DnD').replace(/[\\/:*?"<>|]/g,'_')+'.json';
 const blob=new Blob([JSON.stringify(game,null,2)],{type:'application/json'});
 if(!window.showSaveFilePicker)return downloadSave(blob,name);
 let handle;
 try{
  handle=await window.showSaveFilePicker({
   suggestedName:name,
   types:[{description:'Mini DnD save',accept:{'application/json':['.json']}}]
  });
  const stream=await handle.createWritable();
  await stream.write(blob);
  await stream.close();
  $('message').textContent='Game saved.';
 }catch(error){
  if(error.name==='AbortError')return;
  if(!handle && error.name==='SecurityError')return downloadSave(blob,name);
  $('message').textContent='Could not save the file. Try another location.';
 }
};
$('load').onclick=()=>$('file').click();
$('file').onchange=async e=>{
 const files=Array.from(e.target.files);
 if(!files.length)return;
 e.target.value='';
 try{
  const records=await Promise.all(files.map(async file=>JSON.parse(await file.text())));
  const [next]=records;
  if(records.length===1&&next?.maps){
   $('message').textContent=places.install(next);
   return;
  }
  if(records.length===1 && next?.version!==undefined){
   if(![1,2].includes(next.version))throw Error('Unknown save version.');
   const incoming=asParty(next);
   let retrain=false;
   for(const m of incoming.roster){
    if(!archetypes.has(m.role))throw Error('Import the missing archetype first.');
    if(oldSkills(m.skills)){m.skills=[];retrain=true;}
   }
   const relocated=worldMap.migrate(incoming.world,{...debugDefaults,...incoming.debug});
   if(!validParty(incoming))throw Error('Invalid Mini DnD save.');
   game=partyGame(incoming);
   render();
   $('message').textContent=retrain?'Game loaded. Your previous skill points are available in the new tree.':'Game loaded.';
   if(relocated)$('message').textContent+=' Previous map unavailable. Moved to the starting settlement.';
   return;
  }

  if(inBattle())throw Error("Finish combat before changing archetypes.");
  // Validate the entire selection before replacing any definitions.
  records.forEach(checkArchetype);
  const incoming=new Set(records.map(data=>data.name));
  if(incoming.size!==records.length)throw Error('Choose one file per archetype name.');
  const changed=game.roster.filter(m=>incoming.has(m.role)&&
   JSON.stringify(archetypes.get(m.role))!==JSON.stringify(records.find(d=>d.name===m.role)));
  if(changed.length&&!(game.hardcore?confirmReset('Replacing an archetype'):
   window.confirm('Reset stats, skills and gear for all characters using the changed archetypes?')))return;
  for(const data of records){
   customRoles.set(data.name,data);
   archetypes.set(data.name,data);
  }
  populateRoles();
  for(const m of changed)Object.assign(m,startingPack(m.role),{stats:null});
  if(changed.length&&game.hardcore)resetRun('Archetypes updated.');
  render();
  $('message').textContent='Imported '+[...incoming].join(', ')+'.';
  try{
   localStorage.setItem(storageKey,JSON.stringify([...customRoles.values()]));
  }catch{
   $('message').textContent+=' Available for this session only.';
  }
 }catch(error){
  $('message').textContent=error instanceof SyntaxError?'Invalid JSON file.':error.message;
 }
};
// Level is derived from cumulative XP so saves cannot disagree with the rules.
const {levelXP,monsters}=JSON.parse($('balance').textContent);
const numberText=n=>n.toLocaleString('en-US');
$('levels').innerHTML=levelXP.map((total,i)=>{
 const gap=i+1<levelXP.length ? numberText(levelXP[i+1]-total) : 'Max';
 return `<tr><th scope="row">${i+1}</th><td>${numberText(total)}</td><td>${gap}</td></tr>`;
}).join('');
function renderBestiary(chapter){
 $('monsters').innerHTML=monsters.map(m=>
  `<tr><th scope="row">${monsterName(m.name,chapter)}</th><td>${m.count}</td><td>${m.ac}</td><td>${m.hp}</td><td>${m.damage}</td><td>${m.xp}</td></tr>`
 ).join('');
}

function renderXP(prefix){
 const label=prefix||'combat-';
 const next=levelXP.findIndex(total=>total>game.xp);
 const level=next===-1?levelXP.length:next;
 $(label+'level').textContent='Level '+level;
 $(label+'xp').textContent=numberText(game.xp)+' XP';
 const remaining=next===-1?'Maximum level':numberText(levelXP[next]-game.xp)+' XP to next level';
 const gauge=$(prefix+'xp-gauge');
 const start=levelXP[level-1];
 gauge.max=next===-1?1:levelXP[next]-start;
 gauge.value=next===-1?1:game.xp-start;
 $(prefix+'xp-percent').textContent=Math.floor(100*gauge.value/gauge.max)+'%';
 $(label+'next').textContent=next===-1?'Max level':numberText(levelXP[next]-game.xp)+' XP to next';
 gauge.setAttribute('aria-valuetext',remaining);
}

function render(){
 // Preserve a custom window set in a save from before automatic fitting.
 const autoView=game.debug?.autoView??((game.debug?.viewColumns??7)===7&&(game.debug?.viewRows??12)===12);
 game.debug={...debugDefaults,...game.debug,autoView};
 showDebug();
 game.difficulty??='normal';
 game.hardcore??=false;
 game.world??=worldMap.initial();
 worldMap.show(game.world);
 refreshMember();
}
// Keep browser persistence separate from full game exports. Level is derived
// from XP, and equipment and quick slots refer to the saved inventory.
const characterCache=(()=>{
 const key='miniDnDCharacter';
 const toggle=$('remember'),status=$('storage-status');
 function cookie(){
  try{
   return document.cookie.split(/;\s*/).find(s=>s.startsWith(key+'='))?.slice(key.length+1);
  }catch{return undefined;}
 }
 function clearCookie(){
  try{document.cookie=key+'=; Max-Age=0; SameSite=Strict';}catch{}
 }
 function clearFallback(){
  try{localStorage.removeItem(key);}catch{}
 }
 function save(){
  if(!toggle.checked)return;
  const json=JSON.stringify(partySnapshot());
  const encoded=encodeURIComponent(json);
  if(encoded.length<4000){
   try{
    document.cookie=key+'='+encoded+'; Max-Age=31536000; SameSite=Strict';
    if(cookie()===encoded){
     clearFallback();
     status.textContent='Saved in a browser cookie.';
     return;
    }
   }catch{}
  }
  // Local HTML pages often block cookies. Large inventories may also
  // exceed the per-cookie limit.
  try{
   localStorage.setItem(key,json);
   clearCookie();
   status.textContent='Saved in local storage because the cookie was unavailable or too large.';
  }catch{
   status.textContent='Browser storage unavailable. Export your party to keep it.';
  }
 }
 function restore(){
  toggle.checked=false;
  try{
   const encoded=cookie();
   const json=encoded?decodeURIComponent(encoded):localStorage.getItem(key);
   if(!json)return;
   const stored=JSON.parse(json);
   const candidate=asParty(stored);
   if(stored.enabled!==true||!validParty(candidate))throw Error();
   game=partyGame(candidate);
   toggle.checked=true;
  }catch{
   status.textContent='Could not restore a saved party from this browser.';
  }
 }
 toggle.onchange=()=>{
  if(toggle.checked)return save();
  clearCookie();
  clearFallback();
  status.textContent='Browser saving is off.';
 };
 return {save,restore};
})();
characterCache.restore();
bindCombat();
treasure.bind();
render();

places.load();
