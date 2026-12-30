'use strict';
// Equipment bonuses. Custom armour and weapons use the defaults below.
const protection=new Map([
 ['Iron helm',[1,2]],['Shadow hood',[1,0]],['Silk hood',[0,3]],
 ['Chain mail',[4,3]],['Leather armour',[3,1]],['Arcane robes',[2,4]]
]);
const weaponDice=new Map([
 ['Longsword',8],['Hand axe',6],['War hammer',10],['Ash wand',8],
 ['Crystal dagger',6],['Short sword',6],['Dagger',4],['Throwing knife',4]
]);
function gearText(item){
 const relic=relicFor(item);
 if(relic){
  const parts=relic.die?['1d'+relic.die]:['+'+relic.ac+' AC','+'+relic.hp+' HP'];
  if(relic.damage)parts.push('+'+relic.damage+' damage');
  for(const k of keys)if(relic[k])parts.push('+'+relic[k]+' '+k);
  return parts.join(' · ');
 }
 if(item.type==='weapon')return '1d'+(weaponDice.get(item.name)||6)+' damage';
 const [ac,hp]=protection.get(item.name)||[1,0];
 return '+'+ac+' AC · +'+hp+' HP';
}
// Derive bonuses from the current equipment, never modify rolled stats.
function gearBonus(key){
 return Object.keys(slots).reduce((sum,slot)=>{
  const relic=relicFor(game.items[game.equipped[slot]]);
  return sum+(relic?.[key]||0);
 },0);
}
function effectiveStat(k){
 return game.stats[k]+skillBonus(k)+gearBonus(k)+(game.effects[k]||0);
}
function hero(){
 if(!game.stats)return null;
 const mod=k=>Math.floor((effectiveStat(k)-10)/2);
 const equipment=k=>game.items[game.equipped[k]];
 const level=levelXP.filter(x=>x<=game.xp).length;
 let max=10+skillBonus('hp')+effectiveStat('CON')+3*(level-1), ac=10+mod('DEX')+skillBonus('ac');
 for(const item of [equipment('head'),equipment('body')]){
  if(!item)continue;
  const relic=relicFor(item);
  const [defence,health]=relic?[relic.ac,relic.hp]:protection.get(item.name)||[1,0];
  ac+=defence;
  max+=health;
 }
 const weapon=equipment('right')||equipment('left');
 const die=weapon?(relicFor(weapon)?.die||weaponDice.get(weapon.name)||6):3;
 const primaryKey=archetypes.get(game.role).priorities[0];
 const primary=mod(primaryKey);
 const damage=primary+gearBonus('damage')+skillBonus('damage')+
  (equipment('left')&&equipment('right')?1+skillBonus('dual'):0);
 const maxMana=effectiveStat('INT')+level-1;
 const attack=2+primary+skillBonus('attack');
 // Compare against the rolled character at this level, before equipment and skills.
 const baseMod=k=>Math.floor((game.stats[k]-10)/2);
 const boosts={
  hp:max-(10+game.stats.CON+3*(level-1)),
  mana:maxMana-(game.stats.INT+level-1),
  ac:ac-(10+baseMod('DEX')),
  attack:attack-(2+baseMod(primaryKey)),
  damage:damage-baseMod(primaryKey)
 };
 return {maxMana,mana:Math.max(0,maxMana-game.manaSpent),max,hp:Math.max(0,max-game.wounds),ac,die,damage,attack,boosts};
}
function openingBonus(f,m){
 return f.hp===m.hp?skillBonus('opening'):0;
}
const inBattle=()=>game.world?.visit?.fight?.status==='active';
function validCombat(g){
 if(g?.manaSpent!==undefined&&(!Number.isSafeInteger(g.manaSpent)||g.manaSpent<0))return false;
 if(!dungeons.valid(g?.world))return false;
 if(g?.wounds!==undefined&&(!Number.isSafeInteger(g.wounds)||g.wounds<0))return false;
 const visit=g?.world?.visit;
 const f=visit?.fight;
 if(f===undefined)return true;
 const m=monsters.find(x=>x.name===visit.monster);
 if(!m||!visit.encounter||!(visit.site?dungeons.matches(visit):m.terrain.includes(visit.type))||!f||!g.stats)return false;
 const [lo,hi=lo]=m.count.split(/[–-]/).map(Number);
 return Number.isInteger(visit.count)&&visit.count>=lo&&visit.count<=hi&&
  ['active','victory','defeat','escaped'].includes(f.status)&&
  Number.isInteger(f.left)&&f.left>=0&&f.left<=visit.count&&
  (f.left===0)===(f.status==='victory')&&
  Number.isInteger(f.hp)&&f.hp>=0&&f.hp<=m.hp&&(f.hp===0)===(f.left===0)&&
  Number.isSafeInteger(f.round)&&f.round>=0&&typeof f.log==='string'&&f.log.length<2000;
}
const dieRoll=sides=>1+Math.floor(Math.random()*sides);
// Relative hit rates as percentages of the normal number of winning d20 faces.
const difficultyRates={
 easy:{player:110,enemy:90},
 normal:{player:100,enemy:100},
 hard:{player:90,enemy:105}
};
function hits(roll,bonus,ac,side){
 const faces=Math.max(1,Math.min(19,21+bonus-ac));
 const adjusted=Math.max(100,Math.min(1900,faces*difficultyRates[game.difficulty][side]));
 // Only the boundary face needs a fractional roll. Natural 1/20 stay fixed.
 const margin=adjusted-(20-roll)*100;
 return margin>=100||(margin>0&&Math.random()*100<margin);
}
function rollDamage(formula){
 const dice=/^(\d+)d(\d+)(?:\+(\d+))?$/.exec(formula);
 if(!dice)return Number(formula);
 let total=Number(dice[3]||0);
 for(let i=0;i<Number(dice[1]);i++)total+=dieRoll(Number(dice[2]));
 return total;
}
const manaCost=item=>Math.ceil(item.dc/4);
function quickMagic(name){
 const item=goods.find(g=>isMagic(g)&&g.name===name);
 if(!item)return null;
 const index=game.learned.includes(name)?null:game.items.findIndex(it=>definition(it)===item);
 if(index===null&&(!hero()||hero().mana<manaCost(item)))return null;
 if(index===-1||(item.heal&&!game.wounds))return null;
 if(item.stat&&(game.effects[item.stat]||0)>=item.bonus)return null;
 return {item,index};
}
// Only chain spells carry unused damage to the next enemy.
function hurtEnemies(f,m,damage,messages,chain=false){
 let kills=0;
 while(damage>0&&f.left){
  const dealt=Math.min(f.hp,damage);
  f.hp-=dealt;
  damage-=dealt;
  if(f.hp)break;
  kills++;
  f.left--;
  if(f.left)f.hp=m.hp;
  else f.status='victory';
  if(!chain)break;
 }
 if(kills){
  const earned=kills*m.xp;
  game.xp+=earned;
  messages.push((kills===1?'Enemy defeated.':kills+' enemies defeated.')+' +'+earned+' XP.');
 }
}
// Coin rewards are paid once per victory, never on a partial kill or redraw.
const bronzePerXP=2;
function takeTurn(action,slot){
 const visit=game.world.visit;
 if(!visit?.encounter||$('encounter').hidden||!hero()?.hp)return;
 const m=monsters.find(x=>x.name===visit.monster);
 const f=visit.fight||{left:visit.count,hp:m.hp,status:'active',round:0,log:''};
 if(f.status!=='active')return;
 const messages=[];
 if(action==='flee'){
  if(!game.debug.fleeAttacks)f.status='escaped';
  messages.push(game.debug.fleeAttacks?'You try to escape.':'You escaped safely.');
 }else if(action==='quick'){
  const magic=quickMagic(game.quick[slot]);
  if(!magic)return;
  const {item,index}=magic;
  if(item.heal){
   messages.push('Restored '+restoreHealth(item)+' HP.');
  }else if(item.spell){
   const damage=rollDamage(item.spell)+skillBonus('spell');
   messages.push(item.name+' hits for '+damage+'.');
   hurtEnemies(f,m,damage,messages,item.chain);
  }else{
   game.effects[item.stat]=item.bonus;
   messages.push(item.name+' grants '+magicText(item)+'.');
  }
  if(index!==null)removeOne(index);
  else game.manaSpent+=manaCost(item);
 }else if(action==='attack'){
  const h=hero(),roll=dieRoll(20);
  if(hits(roll,h.attack,m.ac,'player')){
   const damage=Math.max(1,dieRoll(h.die)+h.damage+openingBonus(f,m));
   messages.push('You rolled '+roll+' and hit for '+damage+'.');
   hurtEnemies(f,m,damage,messages);
  }else messages.push('You rolled '+roll+' and missed.');
 }else return;
 f.round++;
 if(f.status==='active'){
  const h=hero();
  let damage=0,landed=0;
  const bonus=2+Math.min(4,Math.floor(m.xp/50));
  for(let i=0;i<f.left&&damage<h.hp;i++){
   if(hits(dieRoll(20),bonus,h.ac,'enemy')){
    damage+=rollDamage(m.damage);
    landed++;
   }
  }
  game.wounds+=Math.min(h.hp,damage);
  messages.push(landed?landed+' enemy hit'+(landed===1?'':'s')+' for '+damage+' damage.':'All enemy attacks missed.');
  if(!hero().hp)f.status='defeat';
  else if(action==='flee')f.status='escaped';
 }
 if(f.status!=='active'){
  game.effects={};
  if(game.hardcore&&!hero().hp){
   resetRun('Hardcore death against '+m.name+'. Progress reset. Your base rolls remain.');
   return;
  }
  if(f.status==='victory'){
   if(!visit.site)travel.clearHex(game.world);
   const reward=m.xp*visit.count*bronzePerXP;
   game.bronze+=reward;
   messages.push('+'+gold(reward)+' gold.');
  }
  if(visit.site)messages.push(dungeons.finish(game.world,visit,f));
  else if(f.status==='victory')messages.push('Choose your next hex.');
  if(!hero().hp)messages.push('Return to the City and rest to recover.');
 }
 f.log=messages.join(' ');
 visit.fight=f;
 worldMap.refreshRange();
 resetTools();
 renderXP();
 renderStats();
 renderPack();
}
function renderFieldSlots(fighting,canAct){
 const panel=$('combat-items');
 panel.replaceChildren();
 game.quick.forEach((name,i)=>{
  const button=document.createElement('button');
  const magic=quickMagic(name);
  const item=goods.find(g=>isMagic(g)&&g.name===name);
  const quantity=game.learned.includes(name)?'': ' ×'+available(name);
  button.textContent=(i+1)+'. '+(item?name+quantity:'Empty');
  if(item){
   const note=document.createElement('small');
   const cost=game.learned.includes(name)?' · '+manaCost(item)+' mana':'';
   note.textContent=item.spell&&!fighting?'Combat only':magicText(item)+cost;
   button.append(note);
  }
  button.disabled=!magic||(fighting?!canAct:!!item.spell||!!(item.heal&&!game.stats));
  button.onclick=()=>{
   if(button.disabled)return;
   if(fighting)takeTurn('quick',i);
   else $('field-message').textContent=useMagic(magic.item,magic.index)||'';
  };
  panel.append(button);
 });
}
function boosted(value,bonus){
 return bonus?`<span class="boost" title="+${bonus} included">${value}</span>`:value;
}
function resourceBar(id,value,max,bonus){
 const bar=$(id+'-bar');
 bar.max=max||1;
 bar.value=value||0;
 $(id+'-text').innerHTML=max?boosted(value+' / '+max,bonus):'–';
}
function renderCombat(){
 showMode();
 const h=hero(),locked=inBattle();
 const v=game.world.visit;
 const target=v?.encounter?monsters.find(m=>m.name===v.monster):null;
 const opening=target&&(!v.fight||locked)?openingBonus(v.fight||target,target):0;
 const signed=n=>n>=0?'+'+n:String(n);
 const ac=h?'AC '+boosted(h.ac,h.boosts.ac):'AC –';
 const attack=h?'Hit '+boosted(signed(h.attack),h.boosts.attack):'Hit –';
 const damage=h?'Damage '+boosted('1d'+h.die+signed(h.damage+opening),h.boosts.damage+opening):'Damage –';
 $('vitals').innerHTML=h?'HP '+boosted(h.hp+' / '+h.max,h.boosts.hp)+' · Mana '+boosted(h.mana+' / '+h.maxMana,h.boosts.mana)+
  '<br>'+ac+' · '+attack+' · '+damage:'HP – · Mana – · AC –';
 resourceBar('hp',h?.hp,h?.max,h?.boosts.hp);
 resourceBar('mana',h?.mana,h?.maxMana,h?.boosts.mana);
 $('roll').disabled=$('role').disabled=$('seed').disabled=locked;
 $('map-lock').hidden=!locked;
 $('rest').disabled=!h||(!game.wounds&&!game.manaSpent)||locked;
 $('field-actions').hidden=!$('shop').hidden;
 if($('field-actions').hidden)return;
 const encounter=!!v?.encounter&&!$('encounter').hidden;
 const fighting=encounter&&(!v.fight||locked);
 const canAct=fighting&&!!h?.hp;
 $('attack').disabled=$('flee').disabled=!canAct;
 $('hero-stats').innerHTML=ac+' · '+attack+' · '+damage;
 $('combat-attributes').innerHTML=keys.map(k=>`<span>${k} ${statDisplay(k)}</span>`).join('');
 $('field-message').textContent='';
 renderFieldSlots(fighting,canAct);
 $('battle-log').hidden=!encounter;
 $('continue-room').hidden=true;
 if(!encounter)return;
 const m=target;
 $('monster-art').setAttribute('d',monsterArt[m.name]);
 const f=v.fight;
 $('room').hidden=!v.site;
 $('room').textContent=v.site?'Encounter '+(v.room+1)+' of 3':'';
 $('continue-room').hidden=!(v.site&&v.room<2&&f?.status==='victory'&&h?.hp);
 const left=f?.left??v.count;
 const name=m.name==='Rat pack'?'Rat':m.name==='Crows'?'Crow':m.name;
 $('enemy').textContent=left+' × '+name;
 $('enemy-stats').textContent=left?'Target HP '+(f?.hp??m.hp)+' / '+m.hp+' · AC '+m.ac+' · '+m.damage+' damage · '+m.xp+' XP each':'Group defeated';
 const result={victory:'Victory',defeat:'Defeat',escaped:'Escaped'};
 $('battle-log').textContent=f?(result[f.status]||'Round '+f.round)+' · '+f.log:
  !h?'Roll stats on the Character tab to begin.':!h.hp?'Return to the City and rest.':
  'Your turn. Attack, use a prepared item or flee.';
}
function bindCombat(){
 $('continue-room').onclick=()=>{
  if(!$('continue-room').hidden)worldMap.nextRoom();
 };
 $('attack').onclick=()=>takeTurn('attack');
 $('flee').onclick=()=>takeTurn('flee');
 $('rest').onclick=()=>{
  if($('shop').hidden||inBattle())return;
  game.wounds=0;
  game.manaSpent=0;
  renderCombat();
  $('receipt').textContent='Rested. HP and mana fully restored.';
 };
}
