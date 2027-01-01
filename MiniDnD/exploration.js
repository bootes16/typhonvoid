'use strict';
// Only the new sites use these settings. Existing city and dungeon rolls stay fixed.
const siteDefaults={townMin:2,townMax:3,townChance:100,farmMin:1,farmMax:4,farmChance:100,towerChance:40};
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
 const tower=chance('towerChance');
 const towns=chance('townChance')?Math.min(6-Number(tower),roll(settings.townMin,settings.townMax)):0;
 const used=towns+Number(tower);
 const max=Math.min(6-used,settings.farmMax);
 const min=Math.min(max,Math.max(settings.farmMin,4-used));
 const farms=chance('farmChance')?roll(min,max):0;
 const free=()=>cells.filter(c=>!c.site&&c.type!=='Water');
 const pick=list=>list[roll(0,list.length-1)];
 if(tower){
  const choices=free().filter(c=>['Mountain','Forest','Swamp'].includes(c.type));
  // Prefer non-farmland to preserve mountain space for farms.
  const woods=choices.filter(c=>c.type!=='Mountain');
  const cell=pick(woods.length?woods:choices);
  if(cell)cell.site='Mage tower';
 }
 for(let i=0;i<farms;i++){
  const fields=free().filter(c=>['Plains','Mountain'].includes(c.type));
  if(!fields.length)break;
  pick(fields).site='Farm';
 }
 for(let i=0;i<towns&&free().length;i++)pick(free()).site='Town';
 return cells;
}
const landmarks={
 Town:{
  text:'A bell rings above the tiled roofs. A cart rattles through the gate, trailing the smell of warm bread and woodsmoke.',
  path:'M6 116H314M14 116V73L51 41 89 73V116M6 79L51 36 96 79M39 116V88H60V116M25 76H35V86H25ZM104 116V53H137V116M99 53L120 10 143 53ZM120 10V3L139 7 120 10M117 72V61H124V72ZM136 92L175 58 211 92M145 85V116M201 85V116M166 116V94H180V116M221 116V65L261 26 304 65V116M212 68L261 20 312 68M251 116V88Q261 75 271 88V116M235 72H244V84H235ZM279 72H288V84H279Z'
 },
 Farm:{
  text:'A dog lifts its head from the gatepost as you approach. Beyond the split rails, a farmer stacks hay beneath the slow turn of a windmill.',
  path:'M5 104Q67 88 152 106T315 99M14 116Q99 92 172 116M34 99V58L84 23 135 58V102M25 62L84 18 143 62M62 96V65H107V99M62 65L107 99M107 65L62 96M78 42H91V54H78ZM199 110L212 51H246L260 110M208 51L229 30 250 51M229 45L194 9 187 19 229 45 265 10 255 4 229 45 266 81 274 70 229 45 193 81 203 86ZM11 82H50M18 73V99M44 73V98M265 88H315M278 76V103M300 76V100'
 },
 'Mage tower':{
  text:'Blue sparks drift upwards past a solitary tower. Its brass door has no handle, yet a soft knock echoes from the other side.',
  path:'M8 114L84 99 119 107 132 101H190L210 108 245 98 312 115M132 101L141 55 130 45H190L179 55 190 101M141 55H179M125 45L160 6 195 45ZM160 6V1M151 101V86Q160 69 169 86V101M153 66Q160 54 167 66V72H153ZM70 41L76 27 81 41 95 46 81 51 76 66 70 51 56 46ZM232 22V41M222 32H242M259 70V85M251 78H267M41 90V78M35 84H47'
 }
};
function showLandmark(site){
 const info=landmarks[site];
 $('landmark').hidden=!info;
 if(!info)return;
 $('landmark-art').setAttribute('d',info.path);
 $('landmark-copy').textContent=info.text;
}

const treasure=(()=>{
 const kinds={
  wooden:{name:'Oak chest',penalty:0,locked:false},
  iron:{name:'Ironbound chest',penalty:0,locked:true},
  vault:{name:'Runed coffer',penalty:10,locked:true}
 };
 const key=w=>w.seed+'-'+w.selected;
 const get=w=>w.chests?.[key(w)];
 function valid(w){
  if(w?.chests===undefined)return true;
  return w.chests&&typeof w.chests==='object'&&!Array.isArray(w.chests)&&
   Object.entries(w.chests).every(([k,c])=>/^\d{1,10}-\d{1,2}$/.test(k)&&Number(k.split('-')[1])<worldMap.count&&
    c&&Object.hasOwn(kinds,c.kind)&&['closed','opened','broken'].includes(c.state)&&
    Array.isArray(c.items)&&c.items.length===2&&c.items.every(name=>goods.some(g=>g.name===name))&&
    Number.isInteger(c.coins)&&c.coins>=0&&c.coins<=500);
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
 function discover(w,guaranteed=false){
  if(get(w)||(!guaranteed&&Math.random()*100>=game.debug.chestChance))return false;
  const kind=Math.random()*100<game.debug.unlockedChance?'wooden':Math.random()<.65?'iron':'vault';
  w.chests??={};
  w.chests[key(w)]={kind,state:'closed',coins:40+dieRoll(120),
   items:Array.from({length:2},()=>goods[Math.floor(Math.random()*goods.length)].name)};
  w.visit={chest:true};
  return true;
 }
 function odds(c){
  return Math.max(1,Math.min(100,game.debug.pickChance+skillBonus('pick')-kinds[c.kind].penalty));
 }
 function equipped(){return game.items[game.equipped.tool]?.type==='tool';}
 function show(){
  const w=game.world,c=get(w),v=w.visit;
  $('treasure').hidden=!v?.chest||!c;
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
  $('chest-result').textContent=v.result||'';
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
   if(!putInPack(goods.find(g=>g.name===name)))game.pendingLoot.push(name);
  }
  v.result=(forced?'Chest smashed. '+c.items[1]+' destroyed. ':'Chest opened. ')+
   'Found '+gold(c.coins)+' gold and '+found.join(', ')+'.';
  renderPack();
  if(!$('dungeon').hidden)dungeons.draw(w);
  show();
 }
 function bind(){
  for(const method of ['open','pick','force'])$('chest-'+method).onclick=()=>attempt(method);
 }
 return {enter,discover,valid,show,bind};
})();
