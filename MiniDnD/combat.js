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
 return baseGearText(item)+(item.imbue?' · Imbued '+imbues[item.imbue].label:'');
}
function baseGearText(item){
 if(item.type==='tool')return 'Pick locks';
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
  const item=game.items[game.equipped[slot]];
  const relic=relicFor(item);
  const innate=['hp','ac'].includes(key)?0:relic?.[key]||0;
  return sum+innate+(item?.imbue===key?imbues[key].bonus:0);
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
 let max=10+gearBonus('hp')+skillBonus('hp')+effectiveStat('CON')+3*(level-1), ac=10+gearBonus('ac')+mod('DEX')+skillBonus('ac');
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
 const maxMana=effectiveStat('INT')+level-1+gearBonus('mana');
 const attack=2+primary+skillBonus('attack')+gearBonus('attack');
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
function inBattle(){
 const v=game.world?.visit;
 return v?.fight?.status==='active'||!!(v?.site&&v.encounter&&!v.fight&&living().length);
}
function validCombat(g){
 if(g?.manaSpent!==undefined&&(!Number.isSafeInteger(g.manaSpent)||g.manaSpent<0))return false;
 if(!dungeons.valid(g?.world))return false;
 if(g?.wounds!==undefined&&(!Number.isSafeInteger(g.wounds)||g.wounds<0))return false;
 const visit=g?.world?.visit;
 const f=visit?.fight;
 if(f===undefined)return true;
 const m=monsters.find(x=>x.name===visit.monster);
 if(!m||!visit.encounter||!(visit.site?dungeons.matches(visit):m.terrain.includes(visit.type))||!f)return false;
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
 const item=magicByName(name);
 if(!item)return null;
 const index=game.learned.includes(name)?null:game.items.findIndex(it=>definition(it)===item);
 if(index===null&&(!hero()||hero().mana<manaCost(item)))return null;
 if(index===-1||(item.heal&&!game.wounds)||(item.mana&&(!hero()||!game.manaSpent)))return null;
 if(item.stat&&(game.effects[item.stat]||0)>=item.bonus)return null;
 return {item,index};
}
// Only chain spells carry unused damage to the next enemy.
function hurtEnemies(f,m,damage,messages,chain=false){
 // Track actual damage to this creature across rounds. Spillover starts a
 // fresh contributor list, and indivisible XP goes to the earliest hits.
 while(damage>0&&f.left){
  const dealt=Math.min(f.hp,damage);
  if(dealt>0&&!f.contributors.includes(actingId))f.contributors.push(actingId);
  f.hp-=dealt;
  damage-=dealt;
  if(f.hp)break;
  const count=f.contributors.length;
  const shares=f.contributors.map((id,i)=>{
   const xp=Math.floor(m.xp/count)+Number(i<m.xp%count);
   game.roster[id].xp+=xp;
   return memberName(id)+' +'+xp+' XP';
  });
  messages.push(shares.join(', ')+'.');
  f.contributors=[];
  f.left--;
  if(f.left)f.hp=m.hp;
  else f.status='victory';
  if(!chain)break;
 }
}
const bronzePerXP=2;
function enemyTurn(m,messages){
 const targets=living();
 if(!targets.length)return;
 const id=targets[Math.floor(Math.random()*targets.length)];
 const h=asMember(id,hero);
 const bonus=2+Math.min(4,Math.floor(m.xp/50));
 if(hits(dieRoll(20),bonus,h.ac,'enemy')){
  const damage=Math.min(h.hp,rollDamage(m.damage));
  game.roster[id].wounds+=damage;
  messages.push(monsterName(m.name,game.world.chapter)+' hits '+memberName(id)+' for '+damage+'.');
  if(damage===h.hp)messages.push(memberName(id)+' falls.');
 }else messages.push(monsterName(m.name,game.world.chapter)+' misses '+memberName(id)+'.');
}
function memberTurn(action,slot,f,m,messages){
 if(action==='pass'){
  messages.push('Passed.');
 }else if(action==='quick'){
  const magic=quickMagic(game.quick[slot]);
  if(!magic)return;
  const {item,index}=magic;
  if(item.mana){
   messages.push('Restored '+restoreMana(item)+' mana.');
  }else if(item.heal){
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
 return true;
}
function takeTurn(action,slot){
 const visit=game.world.visit;
 if(!visit?.encounter||$('encounter').hidden)return;
 const id=turnId();
 if(id===undefined)return;
 const m=monsters.find(x=>x.name===visit.monster);
 const f=visit.fight||{left:visit.count,hp:m.hp,status:'active',round:1,log:''};
 if(f.status!=='active')return;
 f.acted??=[];
 f.contributors??=[];
 const messages=[memberName(id)+' ·'];
 const before=living();
 if(action==='flee'){
  messages.push('Party retreats.');
  if(game.debug.fleeAttacks)enemyTurn(m,messages);
  f.status='escaped';
 }else{
  if(!asMember(id,()=>memberTurn(action,slot,f,m,messages)))return;
  f.acted.push(id);
  if(f.status==='active'&&before.every(i=>f.acted.includes(i))){
   enemyTurn(m,messages);
   f.acted=[];
   f.round++;
  }
 }
 if(!living().length)f.status='defeat';
 if(f.status!=='active'){
  for(const i of members())game.roster[i].effects={};
  f.acted=[];
  f.contributors=[];
 }
 if(game.hardcore&&before.some(i=>!asMember(i,hero)?.hp)){
  resetRun('Hardcore death against '+monsterName(m.name,game.world.chapter)+'. Party reset. Base rolls kept.');
  return;
 }
 if(f.status!=='active'){
  if(f.status==='victory'){
   if(!visit.site)travel.clearHex(game.world);
   const reward=m.xp*visit.count*bronzePerXP;
   game.bronze+=reward;
   messages.push('+'+gold(reward)+' gold.');
  }
  if(visit.site)messages.push(asMember(id,()=>dungeons.finish(game.world,visit,f)));
 }
 f.log=messages.join(' ').slice(0,1900);
 visit.fight=f;
 worldMap.refreshRange();
 refreshMember();
}
function renderFieldSlots(fighting,canAct){
 const panel=$('combat-items');
 panel.replaceChildren();
 game.quick.forEach((name,i)=>{
  const button=document.createElement('button');
  const magic=quickMagic(name);
  const item=magicByName(name);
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
// Keep the same line when a player inspects another member or changes tabs.
const quietLines={
 Cave:['It’s a little too quiet.','A pebble rattles down a distant shaft.','Cold air seeps through a crack in the rock.','Your footsteps echo once too often.','A drop of water rings like a tiny bell.','Something stirs beyond the torchlight.'],
 Ruins:['Dust drifts through a broken arch.','A loose tile rocks beneath your boot.','Ivy rustles in a window without glass.','The faded faces on the wall seem to watch you.','A stone shifts somewhere overhead.','A mouse vanishes into the crumbling mortar.'],
 City:['A hawker calls out the price of bread.','A cart rattles across the cobbles.'],
 Town:['A shutter clicks shut above the lane.','You catch a whiff of woodsmoke.'],
 Farm:['A gate creaks on a rusty hinge.','A sleepy dog raises its head.'],
 'Mage tower':['A faint hum rises from the stones.','A blue spark skips across the threshold.'],
 Forest:['The birds have fallen silent.'],Plains:['The grass ripples in the breeze.'],
 Mountain:['A hawk circles high above the pass.'],Swamp:['Bubbles break the still water.'],
 Desert:['The wind brushes away your tracks.']
};
function sceneText(w){
 const v=w.visit,status=v?.fight?.status;
 if(status==='victory'){
  return monsterName(v.monster,w.chapter)+' defeated. '+(v.site&&dungeons.cleared(w,w.selected)?'The dungeon falls silent.':'You move on.');
 }
 if(status==='escaped')return 'You slip away from the '+monsterName(v.monster,w.chapter).toLowerCase()+'.';
 if(status==='defeat')return 'The party falls. The fighting stops.';
 const k=worldMap.key(w),floor=w.dungeons?.[k];
 if(v?.chest)return w.chests[k].state==='broken'?'Splinters litter the ground.':'The chest lies empty.';
 const lines=quietLines[worldMap.currentSite()||v?.type]??['It’s a little too quiet.'];
 return lines[(worldMap.areaSeed(w)+w.selected+(floor?.pos??0))%lines.length];
}
function renderScene(w,fighting){
 $('encounter').hidden=!fighting;
 const text=$('scene-text');
 text.hidden=fighting||!$('treasure').hidden||!$('activity').hidden;
 text.textContent=text.hidden?'':sceneText(w);
 $('scene-panel').scrollTop=0;
}
function renderCombat(){
 treasure.show();
 renderTower();
 if(!$('dungeon').hidden)dungeons.draw(game.world);
 showMode();
 renderParty();
 const v=game.world.visit;
 const fighting=!!v?.encounter&&(!v.fight||v.fight.status==='active');
 renderScene(game.world,fighting);
 const actor=fighting?turnId():undefined;
 renderTeam(actor);
 const sheet=hero();
 $('vitals').innerHTML=sheet?'HP '+boosted(sheet.hp+' / '+sheet.max,sheet.boosts.hp)+' · Mana '+boosted(sheet.mana+' / '+sheet.maxMana,sheet.boosts.mana)+
  '<br>AC '+boosted(sheet.ac,sheet.boosts.ac)+' · Hit '+boosted(signed(sheet.attack),sheet.boosts.attack)+' · Damage '+boosted('1d'+sheet.die+signed(sheet.damage),sheet.boosts.damage):'HP – · Mana – · AC –';
 asMember(actor??inspected(),()=>renderActor(v,fighting));
}
const signed=n=>n>=0?'+'+n:String(n);
function renderActor(v,fighting){
 renderXP(false);
 const h=hero(),locked=inBattle();
 const target=v?.encounter?monsters.find(m=>m.name===v.monster):null;
 const opening=target&&(!v.fight||locked)?openingBonus(v.fight||target,target):0;
 const ac=h?'AC '+boosted(h.ac,h.boosts.ac):'AC –';
 const attack=h?'Hit '+boosted(signed(h.attack),h.boosts.attack):'Hit –';
 const damage=h?'Damage '+boosted('1d'+h.die+signed(h.damage+opening),h.boosts.damage+opening):'Damage –';
 resourceBar('hp',h?.hp,h?.max,h?.boosts.hp);
 resourceBar('mana',h?.mana,h?.maxMana,h?.boosts.mana);
 $('roll').disabled=$('role').disabled=$('seed').disabled=$('chapter').disabled=locked;
 $('rest').disabled=locked||!members().some(id=>game.roster[id].wounds||game.roster[id].manaSpent);
 $('hero-stats').innerHTML=ac+' · '+attack+' · '+damage;
 $('combat-attributes').innerHTML=keys.map(k=>`<span>${k} ${statDisplay(k)}</span>`).join('');
 $('field-actions').hidden=!$('shop').hidden;
 if($('field-actions').hidden)return;
 const encounter=!!v?.encounter;

 const canAct=fighting&&!!h?.hp;
 $('pass').disabled=$('attack').disabled=$('flee').disabled=!canAct;
 $('field-message').textContent='';
 renderFieldSlots(fighting,canAct);
 $('battle-log').hidden=!encounter;
 $('battle-log').scrollTop=0;
 if(!encounter)return;
 const m=target;
 $('monster-art').setAttribute('d',monsterArt[m.name]);
 const f=v.fight;
 const left=f?.left??v.count;
 const name=monsterName(m.name,game.world.chapter,true);
 $('enemy').textContent=left+' × '+name;
 $('enemy-stats').textContent=left?'Target HP '+(f?.hp??m.hp)+' / '+m.hp+' · AC '+m.ac+' · '+m.damage+' damage · '+m.xp+' XP each':'Group defeated';
 const result={victory:'Victory',defeat:'Defeat',escaped:'Escaped'};
 $('battle-log').textContent=f?(result[f.status]||'Round '+f.round)+' · '+f.log:
  !h?'No stats':!h.hp?'Defeated':'Your turn.';
}
function bindCombat(){
 $('pass').onclick=()=>takeTurn('pass');
 $('attack').onclick=()=>takeTurn('attack');
 $('flee').onclick=()=>takeTurn('flee');
 $('rest').onclick=()=>{
  if($('shop').hidden||inBattle())return;
  for(const id of members()){
   game.roster[id].wounds=0;
   game.roster[id].manaSpent=0;
  }
  refreshMember();
  $('receipt').textContent='Rested. HP and mana fully restored.';
 };
}
