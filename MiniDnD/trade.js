'use strict';
// Prices are integer bronze pieces. Magic grants a bonus for the next encounter.
const categories={tool:'Tools',weapon:'Weapons',helm:'Headgear',body:'Armour & clothing',potion:'Potions',scroll:'Scrolls'};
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
// Tower scrolls are usable items but never enter the city or loot pools.
const magicByName=name=>name===manaPotion.name?manaPotion:goods.find(g=>isMagic(g)&&g.name===name)||places.scrolls().find(g=>g.name===name);
const definition=item=>item&&(lootPool.find(g=>g.name===item.name&&g.type===item.type)||
 (isMagic(item)&&magicByName(item.name)?.type===item.type?magicByName(item.name):undefined));
const gold=n=>(n/1000).toFixed(3);
function magicText(g){
 if(g.mana)return 'Restore '+g.mana+' mana';
 if(g.heal)return 'Restore '+(g.heal+skillBonus('heal'))+' HP';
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
 if(!isMagic(it))return ['weapon','helm','body'].includes(it.type);
 const n=it.quantity??1;
 return !!definition(it)&&Number.isInteger(n)&&n>=1&&n<=5;
}
function validPack(g){
 if(!g.items.every(it=>it===null||(validItem(it)&&(!isMagic(it)||Number.isInteger(it.quantity)))))return false;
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
let selling=false;
function showCity(seed){
 $('skyline').innerHTML=skyline(seed);
 selling=false;
 $('receipt').textContent='';
 $('buy').onclick=()=>{selling=false;renderShop();};
 $('sell').onclick=()=>{selling=true;renderShop();};
 renderShop();
}
function buttonState(id,active){
 $(id).setAttribute('aria-pressed',String(active));
}
function destination(g,items=game.items){
 if(isMagic(g)){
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
 else game.items[dest]={name:g.name,type:g.type,...(isMagic(g)?{quantity:1}:{})};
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
 if(isMagic(it)&&--it.quantity>0)return;
 game.items[index]=null;
 if(isMagic(it)&&!available(it.name)&&!game.learned.includes(it.name)){
  game.quick=game.quick.map(q=>q===it.name?null:q);
 }
}
function trade(g,index){
 if($('shop').hidden)return;
 const price=selling?Math.floor(g.price/2):g.price;
 if(selling){
  if(Object.values(game.equipped).includes(index)||definition(game.items[index])!==g)return;
  if(!Number.isSafeInteger(game.bronze+price))return;
  removeOne(index);
  game.bronze+=price;
 }else{
  if(!goods.includes(g)||game.bronze<price||!putInPack(g))return;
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
 const mage=places.mage(game.world.seed),owner=inspected();
 const stock=$('tower-stock'),choice=$('imbue-item'),result=$('tower-result');
 const here=()=>worldMap.currentSite()==='Mage tower'&&places.mage(game.world.seed)===mage&&inspected()===owner;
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
  const rows=(selling?game.items:goods).map((it,i)=>({it,i})).filter(({it})=>it?.type===type);
  if(!rows.length)continue;
  const heading=document.createElement('h3');
  heading.textContent=title;
  list.append(heading);
  for(const {it,i} of rows){
   const g=definition(it);
   const row=document.createElement('div'),label=document.createElement('div');
   const action=document.createElement('button');
   row.className='market-row';
   label.textContent=it.name+(selling&&isMagic(it)?' ×'+it.quantity:'');
   if(g){
    const note=document.createElement('small');
    note.textContent=isMagic(g)?effectText(g):gearText(it);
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
  items[dest]=isMagic(item)?{...item,quantity:(stack?.quantity??0)+1}:{...item};
 }
 return items;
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
   if(isMagic(it))detail.textContent=it.type+' ×'+it.quantity;
   cell.setAttribute('aria-pressed',picked===i);
   cell.onclick=()=>{
    const open=picked!==i;
    resetTools();
    if(open)picked=i;
    renderItems();
   };
   const description=isMagic(it)?effectText(definition(it)):gearText(it);
   cell.append(it.name,detail,itemStats(description));
   if(relicFor(it)||it.imbue)cell.className+=' relic';
  }
  $('items').append(cell);
 });
 const item=game.items[picked];
 $('item-tools').hidden=!item;
 if(item){
  $('learn').disabled=$('consume').disabled=inBattle();
  const magic=isMagic(item),g=definition(item);
  const equipped=Object.values(game.equipped).includes(picked);
  $('item-info').textContent=item.name+' · '+(magic?effectText(g):gearText(item))+
   (equipped?' · Unequips on transfer':'');
  $('consume').hidden=!magic||!!g.spell;
  $('learn').hidden=!magic||game.role!=='Mage'||!g.dc||game.learned.includes(g.name);
  renderGiving(picked,item);
  $('learn').textContent='Learn · spend 1 scroll';
  $('learn').onclick=()=>learn(picked);
  $('consume').onclick=()=>useMagic(g,picked);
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
  useMagic(g,index);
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
 const restored=Math.min(item.heal+skillBonus('heal'),h.max-h.hp);
 game.wounds=h.max-h.hp-restored;
 return restored;
}
function useMagic(g,index){
 if(inBattle()||g.spell)return;
 if(index===null&&!game.learned.includes(g.name))return;
 if(index===null&&(!hero()||hero().mana<manaCost(g))){
  $('pack-message').textContent='Not enough mana. Rest in the City.';
  return;
 }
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
 if(index!==null)removeOne(index);
 else game.manaSpent+=manaCost(g);
 resetTools();
 $('pack-message').textContent=message;
 renderStats();
 renderPack();
 return message;
}
