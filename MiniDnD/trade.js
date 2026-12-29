'use strict';
// Prices are integer bronze pieces. Magic grants a bonus for the next encounter.
const categories={weapon:'Weapons',helm:'Headgear',body:'Armour & clothing',potion:'Potions',scroll:'Scrolls'};
const goods=[
 ...[['Longsword',440],['Hand axe',230],['War hammer',520],['Ash wand',260],
    ['Crystal dagger',360],['Short sword',300],['Dagger',120],['Throwing knife',90]]
    .map(([name,price])=>({name,price,type:'weapon'})),
 ...[['Iron helm',220],['Silk hood',110],['Shadow hood',170]].map(([name,price])=>({name,price,type:'helm'})),
 ...[['Chain mail',650],['Arcane robes',410],['Leather armour',370]].map(([name,price])=>({name,price,type:'body'})),
 {name:'Might potion',type:'potion',price:50,stat:'STR',bonus:2},
 {name:'Ironbark potion',type:'potion',price:50,stat:'CON',bonus:2},
 {name:'Haste potion',type:'potion',price:60,stat:'DEX',bonus:2},
 {name:'Insight potion',type:'potion',price:60,stat:'INT',bonus:2},
 {name:'Stone skin',type:'scroll',price:120,stat:'CON',bonus:3,dc:7},
 {name:'Wind step',type:'scroll',price:150,stat:'DEX',bonus:3,dc:9},
 {name:'Clear mind',type:'scroll',price:180,stat:'INT',bonus:4,dc:12},
 {name:'Titan grip',type:'scroll',price:220,stat:'STR',bonus:4,dc:14}
];
const isMagic=item=>item?.type==='scroll'||item?.type==='potion';
const definition=item=>item&&goods.find(g=>g.name===item.name&&g.type===item.type);
const gold=n=>(n/1000).toFixed(3);
const effectText=g=>'+'+g.bonus+' '+g.stat+(g.dc?' · Learn '+g.dc+'+':'');
const available=name=>game.items.reduce((n,it)=>n+(isMagic(it)&&it.name===name?it.quantity:0),0);

function validItem(it){
 if(typeof it?.name!=='string'||!it.name.trim()||it.name.length>60)return false;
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
  learned.every(name=>g.role==='Mage'&&goods.some(x=>x.type==='scroll'&&x.name===name))&&
  Array.isArray(quick)&&quick.length===4&&quick.every(name=>name===null||learned.includes(name)||
   g.items.some(it=>isMagic(it)&&it.name===name))&&
  effects&&typeof effects==='object'&&!Array.isArray(effects)&&Object.entries(effects).every(
   ([k,v])=>goods.some(x=>x.stat===k&&x.bonus===v));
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
function destination(g){
 if(isMagic(g)){
  const stack=game.items.findIndex(it=>it?.name===g.name&&it.type===g.type&&it.quantity<5);
  if(stack>=0)return stack;
 }
 return game.items.indexOf(null);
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
  const dest=destination(g);
  if(dest<0||game.bronze<price)return;
  if(game.items[dest])game.items[dest].quantity++;
  else game.items[dest]={name:g.name,type:g.type,...(isMagic(g)?{quantity:1}:{})};
  game.bronze-=price;
 }
 $('receipt').textContent=(selling?'Sold ':'Bought ')+g.name+' · '+gold(price)+' gold';
 resetTools();
 renderPack();
 renderShop();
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
   if(isMagic(g)){
    const note=document.createElement('small');
    note.textContent=effectText(g);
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
function renderItems(){
 $('items').replaceChildren();
 game.items.forEach((it,i)=>{
  const cell=document.createElement(isMagic(it)?'button':'div');
  cell.className='slot';
  if(it){
   const equipped=Object.keys(slots).find(k=>game.equipped[k]===i);
   const detail=document.createElement('small');
   detail.textContent=equipped?'✓ '+slots[equipped][0]:it.type;
   if(isMagic(it)){
    detail.textContent=it.type+' ×'+it.quantity;
    cell.setAttribute('aria-pressed',picked===i);
    cell.onclick=()=>{
     const open=picked!==i;
     resetTools();
     if(open)picked=i;
     renderItems();
    };
   }
   cell.append(it.name,detail);
  }
  $('items').append(cell);
 });
 const item=game.items[picked];
 $('item-tools').hidden=!item;
 if(item){
  const g=definition(item);
  $('item-info').textContent=g.name+' · '+effectText(g);
  $('learn').hidden=game.role!=='Mage'||!g.dc||game.learned.includes(g.name);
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
  $('pack-message').textContent='';
  renderItems();
 };
 $('quick-use').disabled=!selected;
 $('quick-use').textContent=game.learned.includes(selected)?'Cast':'Use';
 $('quick-use').onclick=()=>{
  const g=goods.find(g=>isMagic(g)&&g.name===selected);
  const index=game.learned.includes(selected)?null:game.items.findIndex(it=>it&&definition(it)===g);
  useMagic(g,index);
 };
}
function learn(index){
 const g=definition(game.items[index]);
 if(!g.dc||game.role!=='Mage'||game.learned.includes(g.name))return;
 const roll=1+Math.floor(Math.random()*20);
 const success=roll>=g.dc;
 if(success)game.learned.push(g.name);
 removeOne(index);
 resetTools();
 $('pack-message').textContent='Rolled '+roll+' vs '+g.dc+' · '+(success?'Learned '+g.name:'Learning failed')+'. One scroll spent.';
 renderPack();
}
function useMagic(g,index){
 if(index===null&&!game.learned.includes(g.name))return;
 if((game.effects[g.stat]||0)>=g.bonus){
  $('pack-message').textContent='An equal or stronger bonus is active. Nothing spent.';
  return;
 }
 game.effects[g.stat]=g.bonus;
 if(index!==null)removeOne(index);
 resetTools();
 $('pack-message').textContent=g.name+' · +'+g.bonus+' '+g.stat+' for the next encounter.';
 renderStats();
 renderPack();
}
