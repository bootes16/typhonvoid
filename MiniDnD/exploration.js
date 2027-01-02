'use strict';
// Only the new sites use these settings. Existing city and dungeon rolls stay fixed.
const siteDefaults={townMin:2,townMax:3,townChance:100,farmMin:1,farmMax:4,farmChance:100};
const treasureDefaults={chestChance:10,unlockedChance:40,pickChance:25};
function validExplorationSettings(d){
 if(!d)return false;
 const settings={...siteDefaults,...treasureDefaults,...d};
 return Object.keys({...siteDefaults,...treasureDefaults}).every(k=>{
  const n=settings[k];
  return Number.isInteger(n)&&n>=(k==='pickChance'?1:0)&&n<=(k.endsWith('Chance')?100:6);
 })&&settings.townMin<=settings.townMax&&settings.farmMin<=settings.farmMax;
}
function placeSites(cells,random,settings){
 const roll=(low,high)=>low+Math.floor(random()*(high-low+1));
 const chance=key=>random()*100<settings[key];
 random(); // Consume the former tower roll to preserve existing seeded layouts.
 const towns=chance('townChance')?Math.min(5,roll(settings.townMin,settings.townMax)):0;
 const used=towns+1;
 const max=Math.min(6-used,settings.farmMax);
 const min=Math.min(max,Math.max(settings.farmMin,4-used));
 const farms=chance('farmChance')?roll(min,max):0;
 const free=()=>cells.filter(c=>!c.site&&c.type!=='Water');
 const pick=list=>list[roll(0,list.length-1)];
 // Reserve one site for the tower, preferring non-farmland.
 const choices=free().filter(c=>['Mountain','Forest','Swamp'].includes(c.type));
 const woods=choices.filter(c=>c.type!=='Mountain');
 const tower=pick(woods.length?woods:choices.length?choices:free());
 if(!choices.length)tower.type='Forest';
 tower.site='Mage tower';
 for(let i=0;i<farms;i++){
  const fields=free().filter(c=>['Plains','Mountain'].includes(c.type));
  if(!fields.length)break;
  pick(fields).site='Farm';
 }
 for(let i=0;i<towns&&free().length;i++)pick(free()).site='Town';
 return cells;
}
const treasure=(()=>{
 const kinds={
  wooden:{name:'Oak chest',penalty:0,locked:false},
  iron:{name:'Ironbound chest',penalty:0,locked:true},
  vault:{name:'Runed coffer',penalty:10,locked:true}
 };
 const key=w=>worldMap.key(w);
 // New floors store independent chests by square. Legacy and outdoor chests use the hex key.
 function get(w){
  const k=key(w),p=w.dungeons?.[k];
  return p?.format===2?p.chests[p.pos]:w.chests?.[k];
 }
 function validChest(c,dungeon=false){
  const pool=dungeon?lootPool:goods;
  return c&&Object.hasOwn(kinds,c.kind)&&['closed','opened','broken'].includes(c.state)&&
   Array.isArray(c.items)&&c.items.length===2&&c.items.every(name=>pool.some(g=>g.name===name))&&
   Number.isInteger(c.coins)&&c.coins>=0&&c.coins<=500;
 }
 function valid(w){
  if(w?.chests===undefined)return true;
  return w.chests&&typeof w.chests==='object'&&!Array.isArray(w.chests)&&
   Object.entries(w.chests).every(([k,c])=>worldMap.parseKey(k)&&validChest(c,!!w.dungeons?.[k]));
 }
 function enter(w,revisit){
  const existing=get(w);
  if(existing&&!revisit&&w.visit?.chest)return true;
  if(existing?.state==='closed'){
   if(revisit||!w.visit?.chest)w.visit={chest:true};
   return true;
  }
  return false;
 }
 function discover(w,guaranteed=false,forceLock=false){
  if(get(w)||(!guaranteed&&Math.random()*100>=game.debug.chestChance))return false;
  const kind=!forceLock&&Math.random()*100<game.debug.unlockedChance?'wooden':Math.random()<.65?'iron':'vault';
  const items=Array.from({length:2},()=>goods[Math.floor(Math.random()*goods.length)].name);
  if(guaranteed&&Math.random()<.2)items[0]=relics[Math.floor(Math.random()*relics.length)].name;
  const chest={kind,state:'closed',coins:40+dieRoll(120),items};
  const k=key(w),p=w.dungeons?.[k];
  if(p?.format===2)p.chests[p.pos]=chest;
  else (w.chests??={})[k]=chest;
  w.visit={chest:true};
  return true;
 }
 function odds(c){
  return Math.max(1,Math.min(100,game.debug.pickChance+skillBonus('pick')-kinds[c.kind].penalty));
 }
 function equipped(){return game.items[game.equipped.tool]?.type==='tool';}
 function show(){
  const w=game.world,c=get(w),v=w.visit;
  $('chest-result').textContent=v?.chest?v.result||'':'';
  $('treasure').hidden=!v?.chest||c?.state!=='closed';
  if($('treasure').hidden)return;
  const kind=kinds[c.kind],closed=c.state==='closed';
  $('chest-name').textContent=kind.name;
  $('chest-lock').toggleAttribute('hidden',!kind.locked||!closed);
  $('chest-runes').toggleAttribute('hidden',c.kind!=='vault');
  $('chest-open').hidden=!closed||kind.locked;
  $('chest-pick').hidden=$('chest-force').hidden=!closed||!kind.locked;
  $('chest-pick').disabled=!equipped()||!!v.picked;
  $('chest-pick').textContent=v.picked?'Pick failed':'Pick lock · '+odds(c)+'%';
  $('chest-force').disabled=!hero()?.hp||!!v.forced;
  $('chest-force').textContent=v.forced?'Force failed':'Force lid';
  $('chest-info').textContent=closed&&kind.locked?
   (equipped()?'':'No lockpicks equipped · ')+'Force DC '+(17+kind.penalty/2):'';
 }
 function attempt(method){
  const w=game.world,c=get(w),v=w.visit;
  if(!v?.chest||c?.state!=='closed'||inBattle())return;
  const kind=kinds[c.kind];
  if(kind.locked!==(method!=='open'))return;
  if(method==='pick'){
   if(v.picked||!equipped())return;
   v.picked=true;
   const roll=dieRoll(100);
   if(roll>odds(c)){
    v.result='Rolled '+roll+'. The lock holds.';
    return show();
   }
  }
  const forced=method==='force';
  if(forced){
   const h=hero();
   if(v.forced||!h?.hp)return;
   v.forced=true;
   const roll=dieRoll(20),damage=Math.max(1,dieRoll(h.die)+h.damage);
   if(roll!==20&&roll+damage<17+kind.penalty/2){
    v.result='Rolled '+roll+' + '+damage+' damage. The lid holds.';
    return show();
   }
  }
  c.state=forced?'broken':'opened';
  game.bronze+=c.coins;
  const found=c.items.slice(0,forced?1:2);
  for(const name of found){
   if(!putInPack(lootPool.find(g=>g.name===name)))game.pendingLoot.push(name);
  }
  v.result=(forced?'Chest smashed. '+c.items[1]+' destroyed. ':'Chest opened. ')+
   'Found '+gold(c.coins)+' gold and '+found.join(', ')+'.';
  renderPack();
  renderCombat();
 }
 function bind(){
  for(const method of ['open','pick','force'])$('chest-'+method).onclick=()=>attempt(method);
 }
 return {enter,discover,get,valid,validChest,show,bind};
})();
