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
const slots={head:['Helm','helm'],body:['Armour / clothes','body'],left:['Left hand','weapon'],right:['Right hand','weapon']};
const archetypeData = JSON.parse($('defaults').textContent);
const archetypes = new Map(archetypeData.map(data => [data.name, data]));
const storageKey = 'mini-dnd.archetypes.v1';

function checkArchetype(data){
 const goodName = n => typeof n==='string' && n.trim() && n.length<=60;
 if(!goodName(data?.name) || !Array.isArray(data.inventory) || data.inventory.length>8)
  throw Error('Expected an archetype name and up to eight items.');
 const pair=data.priorities;
 if(!Array.isArray(pair) || pair.length!==2 || pair[0]===pair[1] ||
    !pair.every(k=>Object.keys(names).includes(k)))
  throw Error('Choose two different priorities from STR, CON, DEX and INT.');
 const used=new Set();
 for(const item of data.inventory){
  if(!goodName(item?.name) || !Object.values(slots).some(([,type])=>type===item.type))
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
 const items=Array(8).fill(null);
 const equipped={head:null,body:null,left:null,right:null};
 archetypes.get(role).inventory.forEach(({name,type,equip},i)=>{
  items[i]={name,type};
  if(equip) equipped[equip]=i;
 });
 return {items,equipped};
}

const initialRole=archetypeData[0].name;
let game={version:1,xp:0,name:'',role:initialRole,stats:null,bronze:1203,...startingPack(initialRole)};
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

function renderStats(){
 $('stats').innerHTML=keys.map(k=>`<div class="stat">${icon(k)}<b>${k}</b><strong>${game.stats?.[k]??'–'}</strong><span>${names[k]}</span></div>`).join('');
 $('total').textContent=game.stats?'Total '+keys.reduce((s,k)=>s+game.stats[k],0):'3d6 per stat';
 $('hint').textContent='Human '+game.role+' • '+archetypes.get(game.role).priorities.map(k=>names[k]).join(' and ');
 $('roll').textContent=game.stats?'Reroll stats':'Roll stats';
}
function renderPack(){
 $('coins').innerHTML=icon('coin')+(game.bronze/1000).toFixed(3)+' gold';
 $('coins').title=Math.floor(game.bronze/1000)+' gold, '+Math.floor(game.bronze%1000/100)+' silver, '+game.bronze%100+' bronze';
 $('items').replaceChildren();
 game.items.forEach((item,i)=>{
  const cell=document.createElement('div');
  cell.className='slot';
  cell.title='Slot '+(i+1);
  if(item){
   const slot=Object.keys(slots).find(k=>game.equipped[k]===i);
   const detail=document.createElement('small');
   detail.textContent=slot?'Equipped · '+slots[slot][0]:{helm:'Helm',body:'Clothing / armour',weapon:'Weapon'}[item.type];
   cell.append(item.name,detail);
  }
  $('items').append(cell);
 });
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
  select.value=game.equipped[key]??'';
 }
}
for(const [key,[title]] of Object.entries(slots)){
 const label=document.createElement('label'),select=document.createElement('select');
 select.id=key;
 select.onchange=()=>{
  game.equipped[key]=select.value===''?null:Number(select.value);
  renderPack();
 };
 label.append(title,select);
 $('equipment').append(label);
}
const tabs=document.querySelectorAll('nav button');
tabs.forEach((tab,i)=>tab.onclick=()=>{
 tabs.forEach(t=>t.setAttribute('aria-pressed',t===tab));
 ['sheet','pack','map','action','rules','bestiary'].forEach((id,index)=>$(id).hidden=index!==i);
 $('message').textContent='';
});
$('player').oninput=e=>game.name=e.target.value;
$('role').onchange=e=>{
 game.role=e.target.value;
 game.stats=null;
 Object.assign(game,startingPack(game.role));
 render();
 $('message').textContent=game.role+' starter gear equipped.';
};
$('roll').onclick=()=>{
 game.stats=generate(game.role);
 renderStats();
 $('message').textContent='';
};
function valid(g){
 if(g?.xp!==undefined && (!Number.isSafeInteger(g.xp)||g.xp<0))return false;
 if(g?.world!==undefined && !worldMap.valid(g.world))return false;
 if(g?.version!==1 || typeof g.name!=='string'||g.name.length>60 ||
 !archetypes.has(g.role)||!Number.isSafeInteger(g.bronze)||g.bronze<0||
 !Array.isArray(g.items)||g.items.length!==8||!g.equipped)return false;
 if(g.stats!==null){
  const v=keys.map(k=>g.stats?.[k]);
  if(!v.every(inStatRange))return false;
  const sum=v.reduce((a,b)=>a+b);
  v.sort((a,b)=>b-a);
  // Import only. Older saves used totals of 42–47.
  const legacyTotal=sum>=42 && sum<=47;
  if((!inRollRange(sum) && !legacyTotal)||archetypes.get(g.role).priorities.some((k,i)=>g.stats[k]!==v[i]))return false;
 }
 if(!g.items.every(it=>it===null||(typeof it?.name==='string'&&it.name.trim()&&it.name.length<=60&&['helm','body','weapon'].includes(it.type))))return false;
 const used=new Set();
 for(const [k,[,type]] of Object.entries(slots)){
  const i=g.equipped[k];
  if(i===null)continue;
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
  if(records.length===1 && next?.version!==undefined){
   if(!archetypes.has(next.role))throw Error('Import the missing archetype first.');
   if(!valid(next))throw Error('Invalid Mini DnD save.');
   game=next;
   render();
   $('message').textContent='Game loaded.';
   return;
  }

  // Validate the entire selection before replacing any definitions.
  records.forEach(checkArchetype);
  const incoming=new Set(records.map(data=>data.name));
  if(incoming.size!==records.length)throw Error('Choose one file per archetype name.');
  const reset=incoming.has(game.role) &&
   JSON.stringify(archetypes.get(game.role))!==JSON.stringify(records.find(d=>d.name===game.role));
  if(reset && !window.confirm('Updating '+game.role+' will reset current stats and gear. Continue?'))return;
  for(const data of records){
   customRoles.set(data.name,data);
   archetypes.set(data.name,data);
  }
  populateRoles();
  if(reset)Object.assign(game,startingPack(game.role),{stats:null});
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
$('monsters').innerHTML=monsters.map(m=>
 `<tr><th scope="row">${m.name}</th><td>${m.count}</td><td>${m.ac}</td><td>${m.hp}</td><td>${m.damage}</td><td>${m.xp}</td></tr>`
).join('');

function renderXP(){
 const next=levelXP.findIndex(total=>total>game.xp);
 $('level').textContent='Level '+(next===-1?levelXP.length:next);
 $('xp').textContent=numberText(game.xp)+' XP';
 $('remaining').textContent=next===-1?'Maximum level':numberText(levelXP[next]-game.xp)+' XP to next level';
}

function render(){
 game.xp ??= 0;
 renderXP();
 game.world ??= worldMap.initial();
 worldMap.show(game.world);
 $('player').value=game.name;
 $('role').value=game.role;
 renderStats();
 renderPack();
}
render();
