'use strict';
// Prices are integer bronze pieces. Magic grants a bonus for the next encounter.
const categories={food:'Food',tool:'Tools',weapon:'Weapons',helm:'Headgear',body:'Armour & clothing',potion:'Potions',scroll:'Scrolls'};
const goods=[
 {name:'Lockpicks',type:'tool',price:90},
 ...[['Longsword',440],['Hand axe',230],['War hammer',520],['Ash wand',260],
    ['Crystal dagger',360],['Short sword',300],['Dagger',120],['Throwing knife',90]]
    .map(([name,price])=>({name,price,type:'weapon'})),
 ...[['Iron helm',220],['Silk hood',110],['Shadow hood',170]].map(([name,price])=>({name,price,type:'helm'})),
 ...[['Chain mail',650],['Arcane robes',410],['Leather armour',370]].map(([name,price])=>({name,price,type:'body'})),
 {name:'Minor healing',type:'potion',price:40,heal:5},
 {name:'Healing potion',type:'potion',price:85,heal:12},
 {name:'Greater healing',type:'potion',price:150,heal:24},
 {name:'Might potion',type:'potion',price:50,stat:'STR',bonus:2},
 {name:'Ironbark potion',type:'potion',price:50,stat:'CON',bonus:2},
 {name:'Haste potion',type:'potion',price:60,stat:'DEX',bonus:2},
 {name:'Insight potion',type:'potion',price:60,stat:'INT',bonus:2},
 {name:'Arc spark',type:'scroll',price:70,spell:'1d4+3',dc:6},
 {name:'Frost lance',type:'scroll',price:130,spell:'2d6+2',dc:9},
 {name:'Chain lightning',type:'scroll',price:210,spell:'3d4+2',chain:true,dc:13},
 {name:'Meteor',type:'scroll',price:300,spell:'4d6+3',dc:16},
 {name:'Stone skin',type:'scroll',price:120,stat:'CON',bonus:3,dc:7},
 {name:'Wind step',type:'scroll',price:150,stat:'DEX',bonus:3,dc:9},
 {name:'Clear mind',type:'scroll',price:180,stat:'INT',bonus:4,dc:12},
 {name:'Titan grip',type:'scroll',price:220,stat:'STR',bonus:4,dc:14}
];
// Exclusive dungeon rewards. Prices determine resale value only.
// Armour AC and HP are totals. Weapon damage bonuses apply in either hand.
const relicChance=1/3;
const relics=[
 {name:'Emberbrand',type:'weapon',price:900,die:8,damage:2},
 {name:'Moonfang',type:'weapon',price:800,die:6,DEX:2,damage:1},
 {name:'Starfall wand',type:'weapon',price:860,die:8,INT:2,damage:1},
 {name:'Titan hammer',type:'weapon',price:980,die:10,STR:2},
 {name:'Warden helm',type:'helm',price:700,ac:2,hp:2,CON:2},
 {name:'Oracle hood',type:'helm',price:650,ac:1,hp:3,INT:2},
 {name:'Dragon mail',type:'body',price:1200,ac:6,hp:4},
 {name:'Mistweave',type:'body',price:1050,ac:4,hp:2,DEX:2}
];
// Tower services stay separate from random drops and city stock.
// An imbue stores just its effect key on the individual inventory item.
const manaPotion={name:'Mana potion',type:'potion',price:90,mana:8};
const towerBasics=[goods.find(g=>g.name==='Healing potion'),manaPotion];
const imbues={
 STR:{bonus:1,label:'+1 STR',price:200},
 CON:{bonus:1,label:'+1 CON',price:180},
 DEX:{bonus:1,label:'+1 DEX',price:220},
 INT:{bonus:1,label:'+1 INT',price:200},
 hp:{bonus:3,label:'+3 HP',price:200},
 mana:{bonus:3,label:'+3 mana',price:180},
 ac:{bonus:1,label:'+1 AC',price:290},
 attack:{bonus:1,label:'+1 to hit',price:270},
 damage:{bonus:1,label:'+1 weapon damage',price:250}
};
const canImbue=it=>['weapon','helm','body'].includes(it?.type)&&it.imbue===undefined;
const lootPool=[...goods,...relics];
const relicFor=item=>item&&relics.find(r=>r.name===item.name&&r.type===item.type);
const isMagic=item=>item?.type==='scroll'||item?.type==='potion';
const stackable=item=>isMagic(item)||item?.type==='food';
// Tower scrolls are usable items but never enter the city or loot pools.
const magicByName=name=>name===manaPotion.name?manaPotion:goods.find(g=>isMagic(g)&&g.name===name)||places.scrolls().find(g=>g.name===name);
const definition=item=>item?.type==='food'?places.food(item.name):item&&(lootPool.find(g=>g.name===item.name&&g.type===item.type)||
 (isMagic(item)&&magicByName(item.name)?.type===item.type?magicByName(item.name):undefined));
const gold=n=>(n/1000).toFixed(3);
function healingAmount(item){
 return item.heal+(item.type==='food'?0:skillBonus('heal'));
}
function magicText(g){
 if(g.type==='food')return 'Restore '+g.heal+' HP outside combat';
 if(g.mana)return 'Restore '+g.mana+' mana';
 if(g.heal)return 'Restore '+healingAmount(g)+' HP';
 if(g.spell){
  const [dice,flat=0]=g.spell.split('+');
  const bonus=Number(flat)+skillBonus('spell');
  return dice+(bonus?'+'+bonus:'')+' damage'+(g.chain?' · chains':'');
 }
 return '+'+g.bonus+' '+g.stat;
}
const effectText=g=>magicText(g)+(g.dc?' · Learn '+(g.dc-skillBonus('learn'))+'+':'');
const available=name=>game.items.reduce((n,it)=>n+(isMagic(it)&&it.name===name?it.quantity:0),0);

function validItem(it){
 if(typeof it?.name!=='string'||!it.name.trim()||it.name.length>60)return false;
 if(it.imbue!==undefined&&(!['weapon','helm','body'].includes(it.type)||
   typeof it.imbue!=='string'||!Object.hasOwn(imbues,it.imbue)))return false;
 if(it.type==='tool')return it.name==='Lockpicks';
 if(!stackable(it))return ['weapon','helm','body'].includes(it.type);
 const n=it.quantity??1;
 return !!definition(it)&&Number.isInteger(n)&&n>=1&&n<=5;
}
function validPack(g){
 if(!g.items.every(it=>it===null||(validItem(it)&&(!stackable(it)||Number.isInteger(it.quantity)))))return false;
 const learned=g.learned===undefined?[]:g.learned;
 const quick=g.quick===undefined?Array(4).fill(null):g.quick;
 const effects=g.effects===undefined?{}:g.effects;
 return Array.isArray(learned)&&new Set(learned).size===learned.length&&
  learned.every(name=>g.role==='Mage'&&magicByName(name)?.type==='scroll')&&
  Array.isArray(quick)&&quick.length===4&&quick.every(name=>name===null||learned.includes(name)||
   g.items.some(it=>isMagic(it)&&it.name===name))&&
  effects&&typeof effects==='object'&&!Array.isArray(effects)&&Object.entries(effects).every(
   ([k,v])=>[...goods,...places.scrolls()].some(x=>x.stat===k&&x.bonus===v));
}

// Six silhouettes made from the same small set of roof and window shapes.
function skyline(seed){
 const profiles=[
  [40,74,47,115,148,115,56,80,38],[68,115,70,45,85,50,90,135,50],
  [125,80,95,62,46,65,50,60,86],[34,51,75,95,52,135,88,110,60],
  [45,105,134,108,50,76,58,90,40],[45,75,52,98,68,100,72,122,140]
 ];
 const variant=seed%profiles.length;
 const roofs=['M-4 0L20-40 44 0Z','M0 0V-12H8V-5H16V-12H24V-5H32V-12H40V0Z',
  'M0 0Q0-18 20-30Q40-18 40 0Z','M-3 0L20-17 43 0Z'];
 let art='<circle cx="'+(variant%2?110:280)+'" cy="74" r="54" opacity=".45"/>';
 profiles[variant].forEach((h,i)=>{
  const roof=roofs[(i+variant*3)%4];
  art+=`<g transform="translate(${4+i*44} ${200-h})"><path d="${roof}"/><rect width="40" height="${h}"/><path fill="#f1e6ce" d="M9 21V12a3 3 0 0 1 6 0v9zm16 0V12a3 3 0 0 1 6 0v9z"/></g>`;
 });
 return art+'<path d="M0 220V175H180V220H220V175H400V220Z"/>';
}
// All settlement traders use the same prices and item definitions.
const villageGoods=goods.filter(g=>[
 'Dagger','Hand axe','Short sword','Ash wand','Iron helm','Leather armour',
 'Minor healing','Healing potion'
].includes(g.name));
// Keep shop rolls independent of terrain generation and combat rolls.
function townGoods(world){
 let state=Math.imul(worldMap.areaSeed(world),0x9e3779b1)^Math.imul(world.selected+1,0x85ebca6b);
 function pick(pool){
  state=(Math.imul(state,1664525)+1013904223)>>>0;
  return pool[Math.floor(state/4294967296*pool.length)];
 }
 const stock=[goods.find(g=>g.name==='Healing potion')];
 for(const type of ['weapon','weapon','helm','body','potion','scroll','scroll']){
  stock.push(pick(goods.filter(g=>g.type===type&&!stock.includes(g))));
 }
 return stock;
}
// Each plan lists buildings in street order. The inn and gate are services, not shops.
const centrePlans={
 Village:[
  'centre-inn smith general bakery',
  'general centre-inn smith',
  'smith general armourer centre-inn',
  'produce smith centre-inn general',
  'centre-inn general smith'
 ],
 Town:[
  'centre-inn smith general bakery magic-shop',
  'magic-shop general smith centre-inn produce armourer',
  'general centre-inn bakery magic-shop smith apothecary',
  'smith magic-shop produce general centre-inn',
  'armourer general centre-inn smith magic-shop bakery'
 ],
 City:[
  'centre-inn smith general bakery magic-shop library armourer',
  'magic-shop general smith library bakery centre-inn apothecary produce',
  'library armourer bakery magic-shop general smith centre-inn produce apothecary',
  'smith general magic-shop library centre-inn bakery produce',
  'general library centre-inn armourer smith magic-shop apothecary bakery'
 ]
};
// Locations in SVG coordinates. The last three plots are across the river.
const plots=[
 [[150,85],[326,85],[167,177],[310,175],[80,132],[402,130],[130,290],[340,286],[236,300]],
 [[135,108],[312,82],[215,181],[307,175],[101,185],[392,135],[344,300],[155,283],[240,300]],
 [[173,181],[342,112],[163,84],[306,187],[79,127],[392,201],[113,287],[247,296],[367,282]],
 [[345,143],[147,89],[271,185],[172,181],[86,163],[390,74],[315,291],[138,300],[233,300]],
 [[292,178],[162,180],[324,86],[138,91],[76,145],[401,154],[149,299],[338,277],[243,305]]
];
const streetPlans=[
 'M76 132L150 85 240 77 326 85 402 130 310 175 240 191 167 177Z',
 'M80 55L215 181 240 191 307 175 392 135 312 82 244 83M101 185L135 108 240 77',
 'M79 127L163 84 240 95 342 112 392 201 306 187 240 183 173 181Z',
 'M86 163L147 89 242 91 390 74 345 143 271 185 172 181Z',
 'M76 145L138 91 240 84 324 86 401 154 292 178 240 167 162 180Z'
];
let activeStores=[];
function centreVariant(site){
 const w=game.world;
 if(site==='Village'&&w.chapter===1)return (w.seed-1)%5;
 const hash=Math.imul(worldMap.areaSeed(w),0x9e3779b1)^Math.imul(w.selected+1,0x85ebca6b);
 return ((hash^(hash>>>16))>>>0)%5;
}
// The first town backs onto a ridge. Its only approach is the southern bridge.
function drawTownWall(mountain,stamp){
 const south='M52 89V176L76 216 165 203 227 213M269 213L332 221 423 212 428 166V89';
 const north='M52 89L79 43 219 43M261 43H399L428 89M227 213H269';
 const wall=south+(mountain?'':north);
 const towers=[[52,89],[52,176],[76,216],[165,203],[332,221],[423,212],[428,89]];
 if(mountain)towers.push([227,213],[269,213]);
 else towers.push([79,43],[219,43],[261,43],[399,43]);
 $('town-wall').innerHTML=`<path d="${wall}" stroke="#735137" stroke-width="11"/>
  <path d="${wall}" stroke="#dbb47a" stroke-width="7" stroke-dasharray="4 2"/>`+
  towers.map(([x,y])=>stamp('bastion',x,y,0,.78)).join('');
 $('peaks').innerHTML=mountain?[[53,35,70],[109,29,51],[163,38,32],[216,25,48],[268,35,28],[325,29,39],[378,33,42],[428,28,68]]
  .map(([x,y,h])=>`<g transform="translate(${x} ${y}) scale(1 ${h/50})">
   <path fill="#c3bcb0" d="M-39 48L-21 24 -15 22 0 0 40 47 9 41 -12 50Z"/>
   <path fill="#858479" d="M0 0L40 47 9 41 1 24 6 29Z"/>
   <path fill="#fff9ea" d="M-15 22L0 0 19 22 7 17 2 22 -5 14Z"/>
  </g>`).join(''):'';
}
function drawCentre(site){
 const city=site==='City',village=site==='Village',variant=centreVariant(site);
 const ids=centrePlans[site][variant].split(' ');
 activeStores=ids.filter(id=>id!=='centre-inn');
 const town=site==='Town',mountain=town&&variant===0;
 $('centre-gate').hidden=village;
 $('village-road').hidden=!village;
 const locations={};
 if(village)locations['village-road']=[240,67];
 else locations['centre-gate']=city?[240,25]:mountain?[248,213]:[240,45];
 $('ridge').style.display=mountain?'':'none';
 $('river-bridge').style.display=town&&!mountain?'none':'';
 ids.forEach((id,i)=>locations[id]=plots[variant][i]);
 if(town&&variant===2)locations.apothecary=[394,181];
 for(const id of Object.keys(businesses))$(id).hidden=!activeStores.includes(id);
 const width=city?480:village?320:400,height=city?405:width*9/16;
 const left=240-width/2,top=city?-54:135-height/2;
 $('streets').setAttribute('viewBox',[left,top,width,height].join(' '));
 const mainRoad=town?'M78 140Q154 114 240 134T406 130'+
  (mountain?'M240 82V134L249 230 252 255':'M240 20V134L244 191'):
  'M-5 154Q121 109 240 134T485 114M240 -60V134L249 230 252 355';
 const sideRoads=town&&variant===2?'M79 127L163 84 240 95 342 112 394 181 306 187 240 183 173 181Z':streetPlans[variant];
 const roads=mainRoad+sideRoads+(city?'M0 310L110 286 247 296 351 283 490 325M86 26L143 -19 240 -12 340 -22 392 26M121 282L84 355M344 283L385 355':'');
 $('lanes').innerHTML=[['#b99d68',15],['#f4dfad',12],['#d2b881',1]].map(([stroke,size])=>
  `<path d="${roads}" stroke="${stroke}" stroke-width="${size}" stroke-dasharray="${size===1?'3 5':'none'}"/>`).join('');
 const stamp=(ref,x,y,angle=0,scale=1,colour='#c77c55')=>
  `<use href="#${ref}" transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})" color="${colour}"/>`;
 if(town)drawTownWall(mountain,stamp);
 else $('town-wall').innerHTML='';
 const houses=[[102,75,-10],[196,62,-8],[205,101,75],[272,76,10],[377,75,18],
  [117,160,70],[208,190,16],[273,167,-15],[362,179,-18]];
 if(!village)houses.push([136,46,-15],[94,60,-28],[180,106,8],[275,105,14],[353,114,10],
  [385,111,-16],[74,185,12],[117,191,16],[301,61,6],[340,197,-10],[397,176,-20]);
 if(city)houses.push([52,89,-30],[47,160,20],[81,88,-58],[115,111,-14],[142,150,4],
  [171,44,0],[209,41,0],[276,43,0],[363,47,12],[398,55,18],[423,78,36],
  [291,121,5],[280,195,7],[201,151,26],[370,154,-20],[101,169,-27],[414,165,-16]);
 if(city){
  // Workshops beyond the bridge, then a northern row of villas.
  for(let x=18;x<480;x+=32){
   houses.push([x,325+7*Math.sin(x),-9],[x,265+9*Math.cos(x),10]);
   if(Math.abs(x-240)>32)houses.push([x,-33+7*Math.cos(x),-5]);
  }
  for(const x of [55,92,176,205,275,307,388,425])houses.push([x,-3,8]);
 }
 const clearPlot=([x,y])=>(!town||y>=(mountain?84:60))&&Object.values(locations).every(([a,b])=>Math.abs(x-a)>38||Math.abs(y-b)>29);
 let art=houses.filter(clearPlot).map(([x,y,r],i)=>stamp('cottage',x,y,r,.82,['#b8724e','#c79b65','#89918a','#cf8960'][i%4])).join('');
 const groves=[[95,106],[112,55],[137,193],[182,143],[283,61],[348,110],[365,154],[206,166],
  [277,198],[225,91],[67,41],[34,53],[453,33],[420,210],[47,228],[135,252],[322,248],[388,94]];
 if(city)for(const x of [12,68,125,189,314,370,457])groves.push([x,-14],[x,307]);
 for(const [x,y] of groves.filter(clearPlot))art+=stamp('orchard',x,y)+stamp('orchard',x+10,y-8,0,.8)+stamp('orchard',x-9,y-9,0,.7);

 for(const [id,[x,y]] of Object.entries(locations)){
  const button=$(id);
  button.hidden=false;
  const px=100*(x-left)/width,py=100*(y-top)/height;
  button.style.left=px+'%';
  button.style.top=py+'%';
  if(id!=='centre-gate'&&id!=='village-road')art+=stamp('cottage',x,y,x<240?-8:9,1.95,
   ({smith:'#777f83',general:'#63957f',library:'#527992','magic-shop':'#9277a6'})[id]);
  const tip=$('centre-tip');
  const show=()=>{
   tip.textContent=button.getAttribute('aria-label');
   tip.style.left=Math.min(79,Math.max(21,px))+'%';
   tip.style.top=py+'%';
   tip.setAttribute('data-below',String(py<40));
   tip.hidden=false;
  };
  const hide=()=>{tip.hidden=true;};
  button.onpointerenter=button.onpointerdown=show;
  button.onfocus=()=>{if(button.matches(':focus-visible'))show();};
  button.onpointerleave=button.onpointercancel=button.onblur=hide;
  button.onpointerup=e=>{if(e.pointerType==='touch')hide();};
 }
 $('centre-tip').hidden=true;
 $('neighbourhood').innerHTML=art;
 $('wall-towers').innerHTML=[[87,26],[26,77],[26,173],[65,213],[161,192],[344,216],[449,173],[449,74],[392,26],[214,26],[266,26]]
  .map(([x,y])=>stamp('bastion',x,y)).join('');
}
function isArmour(g){return g.type==='body'||g.type==='helm';}
function isRemedy(g){return g.type==='potion'&&g.name!=='Healing potion';}
const businesses={
 smith:{name:'Blacksmith',accept:g=>g.type==='weapon'||(!activeStores.includes('armourer')&&isArmour(g))},
 armourer:{name:'Armourer',accept:isArmour},
 apothecary:{name:'Apothecary',accept:isRemedy},
 produce:{name:'Greengrocer',accept:g=>g.type==='food'&&!g.bakery},
 'magic-shop':{name:'Magic shop',accept:g=>g.type==='scroll'&&(worldMap.currentSite()!=='City'||g.spell)},
 library:{name:'Library',accept:g=>g.type==='scroll'&&g.stat},
 bakery:{name:'Bakery',accept:g=>g.type==='food'&&g.bakery},
 general:{name:'General store',accept:g=>g.type==='tool'||(g.type==='potion'&&(!activeStores.includes('apothecary')||!isRemedy(g)))}
};
let settlementGoods=[],marketGoods=[];
function openBusiness(key){
 if(!activeStores.includes(key))return;
 const shop=businesses[key];
 marketGoods=settlementGoods.filter(shop.accept);
 for(const id of Object.keys(businesses))buttonState(id,id===key);
 $('shop-name').textContent=shop.name;
 selling=false;
 $('receipt').textContent='';
 $('stock').scrollTop=0;
 renderShop();
}
function setupCentre(){
 drawCentre(worldMap.currentSite());
 $('village-road').onclick=$('centre-gate').onclick=()=>{
  $('centre-tip').hidden=true;
  tabs[2].click();
 };

 for(const id of ['centre-inn',...Object.keys(businesses)]){
  const button=$(id);
  button.removeAttribute('aria-pressed');
  button.onclick=()=>{
   if(id==='centre-inn'){
    if($('rest').hidden){
     $('receipt').textContent='The inn has no rooms. The village welcomes travellers.';
     $('receipt').scrollIntoView({block:'nearest'});
     return;
    }
    if($('rest').disabled)$('receipt').textContent='The party is already rested.';
    else $('rest').click();
    $('receipt').scrollIntoView({block:'nearest'});
   }else{
    openBusiness(id);
    $('stock').scrollIntoView({block:'nearest'});
   }
  };
 }
}
let selling=false;
function showShop(seed){
 const site=worldMap.currentSite();
 const farm=site==='Farm';
 $('rest').hidden=farm||(site==='Town'&&game.world.chapter===1);
 $('sell').hidden=$('buy').hidden=farm;
 settlementGoods=farm?[places.farmFood(worldMap.areaSeed(game.world),game.world.selected)]:
  site==='Village'?villageGoods:site==='Town'?townGoods(game.world):goods;
 if(!farm){
  for(const id of ['bakery','produce']){
   if(!activeStores.includes(id))continue;
   const foods=id==='bakery'?places.bakedGoods():places.produce();
   if(!foods.length){$(id).hidden=true;continue;}
   const count=id==='produce'?3:site==='Village'?2:site==='Town'?3:foods.length;
   const offset=(worldMap.areaSeed(game.world)+game.world.selected)%foods.length;
   settlementGoods=settlementGoods.concat([...foods.slice(offset),...foods.slice(0,offset)].slice(0,count));
  }
 }
 $('skyline').innerHTML=site==='City'?skyline(seed):'';
 selling=false;
 $('receipt').textContent='';
 $('buy').onclick=()=>{selling=false;renderShop();};
 $('sell').onclick=()=>{selling=true;renderShop();};
 const centre=!$('centre').hidden;
 $('shop-name').hidden=!centre;
 if(centre)openBusiness('general');
 else{
  marketGoods=settlementGoods;
  renderShop();
 }
}
function buttonState(id,active){
 $(id).setAttribute('aria-pressed',String(active));
}
function destination(g,items=game.items){
 if(stackable(g)){
  const stack=items.findIndex(it=>it?.name===g.name&&it.type===g.type&&it.quantity<5);
  if(stack>=0)return stack;
 }
 return items.indexOf(null);
}
// Purchases and dungeon loot share the same five-item stack limit.
function putInPack(g){
 const dest=destination(g);
 if(dest<0)return false;
 if(game.items[dest])game.items[dest].quantity++;
 else game.items[dest]={name:g.name,type:g.type,...(stackable(g)?{quantity:1}:{})};
 return true;
}
function dungeonLoot(){
 const pool=Math.random()<relicChance?relics:goods;
 const g=pool[Math.floor(Math.random()*pool.length)];
 const packed=putInPack(g);
 if(!packed)game.pendingLoot.push(g.name);
 const label=relicFor(g)?g.name+' ('+gearText(g)+')':g.type==='scroll'?g.name+' scroll':g.name;
 return 'Loot: '+label+(packed?'.':' (held until there is room).');
}
function collectPendingLoot(){
 game.pendingLoot=game.pendingLoot.filter(name=>!putInPack(lootPool.find(g=>g.name===name)));
 $('pending-loot').textContent=game.pendingLoot.length?
  'Waiting for pack space · '+game.pendingLoot.join(', '):'';
}
function removeOne(index){
 const it=game.items[index];
 if(stackable(it)&&--it.quantity>0)return;
 game.items[index]=null;
 if(isMagic(it)&&!available(it.name)&&!game.learned.includes(it.name)){
  game.quick=game.quick.map(q=>q===it.name?null:q);
 }
}
function trade(g,index){
 if($('shop').hidden||(selling&&worldMap.currentSite()==='Farm'))return;
 const price=selling?Math.floor(g.price/2):g.price;
 if(selling){
  if(Object.values(game.equipped).includes(index)||definition(game.items[index])!==g)return;
  if(!Number.isSafeInteger(game.bronze+price))return;
  removeOne(index);
  game.bronze+=price;
 }else{
  if(!marketGoods.includes(g)||game.bronze<price||!putInPack(g))return;
  game.bronze-=price;
 }
 $('receipt').textContent=(selling?'Sold ':'Bought ')+g.name+' · '+gold(price)+' gold';
 resetTools();
 renderPack();
 renderShop();
}
function towerStock(mage){
 return [mage.scroll,...towerBasics,...mage.potions.map(name=>magicByName(name))];
}
function towerRow(parent,title,detail,action,disabled,handler){
 const row=document.createElement('div'),label=document.createElement('div');
 const button=document.createElement('button');
 row.className='market-row';
 label.textContent=title;
 if(detail){
  const note=document.createElement('small');
  note.textContent=detail;
  label.append(note);
 }
 button.textContent=action;
 button.disabled=disabled;
 button.onclick=handler;
 row.append(label,button);
 parent.append(row);
}
function renderTower(){
 const active=worldMap.currentSite()==='Mage tower';
 $('tower-shop').hidden=!active;
 if(!active)return;
 const mage=worldMap.currentMage(),owner=inspected();
 const stock=$('tower-stock'),choice=$('imbue-item'),result=$('tower-result');
 const here=()=>worldMap.currentSite()==='Mage tower'&&worldMap.currentMage()===mage&&inspected()===owner;
 result.textContent='';
 $('tower-wallet').textContent=gold(game.bronze)+' gold';
 stock.replaceChildren();
 for(const g of towerStock(mage)){
  const full=destination(g)<0;
  towerRow(stock,g.name+(g.type==='scroll'?' scroll':'')+' ×'+available(g.name),
   effectText(g)+(game.learned.includes(g.name)?' · Learned':''),
   full?'Pack full':'Buy '+gold(g.price),full||game.bronze<g.price,()=>{
    if(!here()||game.bronze<g.price||!putInPack(g))return;
    game.bronze-=g.price;
    resetTools();
    renderPack();
    renderTower();
   });
 }
 const offers=$('imbue-offers');
 choice.replaceChildren();
 choice.add(new Option('Choose equipment',''));
 game.items.forEach((it,i)=>{
  if(canImbue(it))choice.add(new Option((i+1)+'. '+it.name+
    (Object.values(game.equipped).includes(i)?' (equipped)':''),String(i)));
 });
 choice.disabled=choice.options.length===1;
 if(choice.disabled)choice.options[0].text='No eligible equipment';
 choice.value='';
 choice.onchange=()=>{
  offers.replaceChildren();
  const index=choice.value===''?-1:Number(choice.value),it=game.items[index];
  for(const key of mage.imbues){
   const effect=imbues[key];
   towerRow(offers,effect.label,'','Imbue '+gold(effect.price),!canImbue(it)||game.bronze<effect.price,()=>{
    if(!here()||choice.value!==String(index)||game.items[index]!==it||!canImbue(it)||game.bronze<effect.price)return;
    it.imbue=key;
    game.bronze-=effect.price;
    refreshMember();
    result.textContent=it.name+' · '+effect.label;
   });
  }
 };
 choice.onchange();
}
function renderShop(){
 const list=$('stock'),top=list.scrollTop;
 list.replaceChildren();
 buttonState('buy',!selling);
 buttonState('sell',selling);
 $('purse').textContent=gold(game.bronze)+' gold';
 for(const [type,title] of Object.entries(categories)){
  const rows=(selling?game.items:marketGoods).map((it,i)=>({it,i})).filter(({it})=>it?.type===type);
  if(!rows.length)continue;
  const heading=document.createElement('h3');
  heading.textContent=title;
  list.append(heading);
  for(const {it,i} of rows){
   const g=definition(it);
   const row=document.createElement('div'),label=document.createElement('div');
   const action=document.createElement('button');
   row.className='market-row';
   label.textContent=it.name+(selling&&stackable(it)?' ×'+it.quantity:'');
   if(g){
    const note=document.createElement('small');
    note.textContent=stackable(g)?effectText(g):gearText(it);
    label.append(note);
   }
   const equipped=selling&&Object.values(game.equipped).includes(i);
   const full=!selling&&destination(g)<0;
   const price=g&&(selling?Math.floor(g.price/2):g.price);
   action.textContent=!g?'No offer':equipped?'Equipped':full?'Pack full':(selling?'Sell ':'Buy ')+gold(price);
   action.disabled=!g||equipped||full||(!selling&&game.bronze<price);
   action.onclick=()=>trade(g,i);
   row.append(label,action);
   list.append(row);
  }
 }
 if(!list.children.length)list.textContent='Your pack is empty.';
 list.scrollTop=top;
}

let picked=null,quickIndex=null;
function resetTools(){
 picked=null;
 quickIndex=null;
 $('pack-message').textContent='';
}
function itemStats(description){
 const stats=document.createElement('small');
 stats.className='item-stats';
 stats.textContent=description;
 return stats;
}
// Stage a transfer in a separate pack so a stack either fits in full
// (including partial stacks) or leaves both inventories untouched.
function receivingPack(member,item,count){
 const items=member.items.slice();
 for(let i=0;i<count;i++){
  const dest=destination(item,items);
  if(dest<0)return null;
  const stack=items[dest];
  items[dest]=stackable(item)?{...item,quantity:(stack?.quantity??0)+1}:{...item};
 }
 return items;
}
function renderUseTargets(index,item,g){
 const owner=inspected();
 const list=$('use-members');
 list.replaceChildren();
 game.lineup.forEach((id,slot)=>{
  const button=document.createElement('button');
  const name=document.createElement('strong'),detail=document.createElement('small');
  name.textContent=id===null?'Slot '+(slot+1):memberName(id);
  const h=id===null?null:asMember(id,hero);
  button.disabled=!h||activeEncounter()||inBattle();
  if(!h)detail.textContent=id===null?'Empty':'Roll stats';
  else if(g.heal||g.mana){
   const [label,value,max]=g.heal?['HP',h.hp,h.max]:['Mana',h.mana,h.maxMana];
   detail.textContent=label+' '+value+'/'+max;
   if(value>=max)button.disabled=true;
  }else{
   const bonus=game.roster[id].effects[g.stat]||0;
   detail.textContent=bonus>=g.bonus?'Already active':'+'+g.bonus+' '+g.stat;
   if(bonus>=g.bonus)button.disabled=true;
  }
  button.append(name,detail);
  button.onclick=()=>{
   if(button.disabled||inspected()!==owner||game.lineup[slot]!==id||
      picked!==index||game.items[index]!==item)return;
   useConsumable(g,index,id);
  };
  list.append(button);
 });
}
function renderGiving(index,item){
 const owner=inspected(),recipients=members().filter(id=>id!==owner);
 $('give-tools').hidden=!recipients.length;
 if(!recipients.length)return;
 const size=item.quantity??1;
 $('give-count').hidden=size===1;
 $('give-total').textContent='Entire stack (×'+size+')';
 const list=$('give-members');
 function showRecipients(){
  list.replaceChildren();
  const count=$('give-all').checked?size:1;
  for(const id of recipients){
   const target=game.roster[id],button=document.createElement('button');
   const fits=!!receivingPack(target,item,count);
   button.textContent=memberName(id);
   const detail=document.createElement('small');
   detail.textContent=!fits?'Not enough room':target.role+' · Slot '+(game.lineup.indexOf(id)+1);
   button.append(detail);
   button.disabled=!fits||inBattle();
   button.onclick=()=>{
    if(inBattle()||inspected()!==owner||!members().includes(id)||game.roster[id]!==target||
       picked!==index||game.items[index]!==item||count>(item.quantity??1))return;
    const updated=receivingPack(target,item,count);
    if(!updated)return;
    target.items=updated;
    for(const slot of Object.keys(game.equipped)){
     if(game.equipped[slot]===index)game.equipped[slot]=null;
    }
    for(let i=0;i<count;i++)removeOne(index);
    refreshMember();
    $('pack-message').textContent='Gave '+item.name+(count>1?' ×'+count:'')+' to '+memberName(id)+'.';
   };
   list.append(button);
  }
 }
 $('give-one').checked=true;
 $('give-all').checked=false;
 $('give-one').onchange=$('give-all').onchange=showRecipients;
 showRecipients();
}
function renderItems(){
 $('items').replaceChildren();
 game.items.forEach((it,i)=>{
  const cell=document.createElement(it?'button':'div');
  cell.className='slot';
  if(it){
   const equipped=Object.keys(slots).find(k=>game.equipped[k]===i);
   const detail=document.createElement('small');
   detail.textContent=equipped?'✓ '+slots[equipped][0]:it.type;
   if(stackable(it))detail.textContent=it.type+' ×'+it.quantity;
   cell.setAttribute('aria-pressed',picked===i);
   cell.onclick=()=>{
    const open=picked!==i;
    resetTools();
    if(open)picked=i;
    renderItems();
   };
   const description=stackable(it)?effectText(definition(it)):gearText(it);
   cell.append(it.name,detail,itemStats(description));
   if(relicFor(it)||it.imbue)cell.className+=' relic';
  }
  $('items').append(cell);
 });
 const item=game.items[picked];
 $('item-tools').hidden=!item;
 if(item){
  $('learn').disabled=$('consume').disabled=inBattle();
  const consumable=stackable(item),g=definition(item);
  const equipped=Object.values(game.equipped).includes(picked);
  $('item-info').textContent=item.name+' · '+(consumable?effectText(g):gearText(item))+
   (equipped?' · Unequips on transfer':'');
  const targeted=(item.type==='food'||item.type==='potion')&&members().length>1;
  $('use-tools').hidden=!targeted;
  if(targeted)renderUseTargets(picked,item,g);
  $('consume').hidden=targeted||!consumable||!!g.spell;
  if(item.type==='food')$('consume').disabled=activeEncounter();
  $('consume').textContent=item.type==='food'?'Eat':'Use';
  $('learn').hidden=!isMagic(item)||game.role!=='Mage'||!g.dc||game.learned.includes(g.name);
  renderGiving(picked,item);
  $('learn').textContent='Learn · spend 1 scroll';
  $('learn').onclick=()=>learn(picked);
  $('consume').onclick=()=>useConsumable(g,picked);
 }
 $('spellbook').textContent=game.learned.length?'Learned spells · '+game.learned.join(', '):'';
 $('quick').replaceChildren();
 game.quick.forEach((name,i)=>{
  const cell=document.createElement('button');
  cell.className='slot';
  cell.setAttribute('aria-pressed',i===quickIndex);
  const note=document.createElement('small');
  note.textContent=name?(game.learned.includes(name)?'Spell':'×'+available(name)):'Slot '+(i+1);
  cell.append(name||'+',note);
  if(name)cell.append(itemStats(magicText(magicByName(name))));
  cell.onclick=()=>{
   const open=quickIndex!==i;
   resetTools();
   if(open)quickIndex=i;
   renderItems();
  };
  $('quick').append(cell);
 });
 $('quick-tools').hidden=quickIndex===null;
 if(quickIndex===null)return;
 const choice=$('quick-choice');
 $('quick-label').textContent='Slot '+(quickIndex+1);
 choice.replaceChildren(new Option('Empty',''));
 const options=new Set([...game.learned,...game.items.filter(isMagic).map(it=>it.name)]);
 for(const name of options){
  choice.add(new Option(name+(game.learned.includes(name)?' · Spell':' ×'+available(name)),name));
 }
 const selected=game.quick[quickIndex];
 choice.value=selected||'';
 choice.onchange=()=>{
  game.quick[quickIndex]=choice.value||null;
  characterCache.save();
  $('pack-message').textContent='';
  renderItems();
 };
 choice.disabled=inBattle();
 const offensive=!!magicByName(selected)?.spell;
 $('quick-use').disabled=!selected||inBattle()||offensive;
 $('quick-use').textContent=offensive?'Combat only':game.learned.includes(selected)?'Cast':'Use';
 $('quick-use').onclick=()=>{
  const g=magicByName(selected);
  const index=game.learned.includes(selected)?null:game.items.findIndex(it=>it&&definition(it)===g);
  useConsumable(g,index);
 };
}
function learn(index){
 const g=definition(game.items[index]);
 if(!g.dc||game.role!=='Mage'||game.learned.includes(g.name))return;
 const roll=1+Math.floor(Math.random()*20);
 const bonus=skillBonus('learn');
 const success=roll+bonus>=g.dc;
 if(success)game.learned.push(g.name);
 removeOne(index);
 resetTools();
 $('pack-message').textContent='Rolled '+roll+(bonus?' + '+bonus:'')+' vs '+g.dc+' · '+(success?'Learned '+g.name:'Learning failed')+'. One scroll spent.';
 renderPack();
}
function restoreMana(item){
 const h=hero();
 if(!h)return 0;
 const amount=Math.min(item.mana,h.maxMana-h.mana);
 if(amount)game.manaSpent=h.maxMana-h.mana-amount;
 return amount;
}
function restoreHealth(item){
 const h=hero();
 if(!h||!game.wounds)return 0;
 const restored=Math.min(healingAmount(item),h.max-h.hp);
 game.wounds=h.max-h.hp-restored;
 return restored;
}
function useConsumable(g,index,recipient=inspected()){
 if(!members().includes(recipient))return;
 if(recipient!==inspected()&&(index===null||!['food','potion'].includes(g.type)||activeEncounter()))return;
 if(index!==null&&definition(game.items[index])!==g)return;
 if(inBattle()||g.spell||(g.type==='food'&&activeEncounter()))return;
 if(index===null&&!game.learned.includes(g.name))return;
 if(index===null&&(!hero()||hero().mana<manaCost(g))){
  $('pack-message').textContent='Not enough mana. Rest at the village, a town or a city.';
  return;
 }
 // Calculate healing and buffs on the recipient, then spend from the owner's pack.
 const result=asMember(recipient,()=>applyConsumable(g));
 if(!result)return;
 const message=recipient===inspected()?result:memberName(recipient)+' · '+result;
 if(index!==null)removeOne(index);
 else game.manaSpent+=manaCost(g);
 resetTools();
 $('pack-message').textContent=message;
 renderStats();
 renderPack();
 return message;
}
function applyConsumable(g){
 let message;
 if(g.mana){
  const amount=restoreMana(g);
  if(!amount){
   $('pack-message').textContent=game.stats?'Already at full mana.':'Roll your stats first.';
   return;
  }
  message='Restored '+amount+' mana.';
 }else if(g.heal){
  const amount=restoreHealth(g);
  if(!amount){
   $('pack-message').textContent=game.stats?'Already at full HP.':'Roll your stats first.';
   return;
  }
  message='Restored '+amount+' HP.';
 }else if((game.effects[g.stat]||0)>=g.bonus){
  $('pack-message').textContent='An equal or stronger bonus is active. Nothing spent.';
  return;
 }else{
  game.effects[g.stat]=g.bonus;
  message=g.name+' · '+magicText(g)+' for the next encounter.';
 }
 return message;
}
