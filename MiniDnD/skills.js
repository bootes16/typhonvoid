'use strict';
const skillLabels={
 STR:'STR',CON:'CON',DEX:'DEX',INT:'INT',hp:'max HP',ac:'AC',
 attack:'to hit',damage:'weapon damage',dual:'damage with two weapons',
 opening:'weapon damage vs full HP',heal:'HP per healing potion',
 pick:'% lockpick chance',spell:'spell damage',learn:'to learn scrolls'
};
function validBranches(branches){
 const named=x=>typeof x?.name==='string'&&x.name.trim()&&x.name.length<=40;
 return Array.isArray(branches)&&branches.length===2&&branches.every(b=>
  named(b)&&Array.isArray(b.nodes)&&b.nodes.length===4&&b.nodes.every(n=>
   named(n)&&Object.keys(skillLabels).includes(n.effect)&&Number.isInteger(n.bonus)&&n.bonus>0&&n.bonus<=20));
}
// Older imports inherit their built-in tree, or general training for a custom class.
function skillTree(){
 const role=archetypes.get(game.role);
 return role.branches??archetypeData.find(a=>a.name===role.name)?.branches??[
  {name:'Offence',nodes:[
   {name:'Precision',effect:'attack',bonus:1},{name:'Force',effect:'damage',bonus:1},
   {name:'Mastery',effect:role.priorities[0],bonus:2},{name:'First strike',effect:'opening',bonus:3}]},
  {name:'Defence',nodes:[
   {name:'Stamina',effect:'hp',bonus:4},{name:'Guard',effect:'ac',bonus:1},
   {name:'Fortitude',effect:'CON',bonus:2},{name:'Resilience',effect:'ac',bonus:2}]}
 ];
}
// One skill per row. Only the third branch skill can cross to the other side.
// A trailing + records a second rank, worth one additional point of the effect.
const tiers=[['core'],['a1','b1'],['a2','b2'],['a3','b3'],['a4','b4']];
const parents={
 core:[], a1:['core'],b1:['core'],a2:['a1'],b2:['b1'],
 a3:['a2','b2'],b3:['a2','b2'],a4:['a3'],b4:['b3']
};
function skillNode(id,tree){
 if(id==='pick')return {name:'Lockpicking',effect:'pick',bonus:20};
 if(id==='core'){
  const titles=new Map([['Fighter','Martial training'],['Mage','Arcane study'],['Rogue','Agility']]);
  return {name:titles.get(game.role)||game.role+' training',
   effect:archetypes.get(game.role).priorities[0],bonus:1};
 }
 return tree[id[0]==='a'?0:1].nodes[Number(id[1])-1];
}
function skillPoints(g){
 return levelXP.filter(x=>x<=(g.xp??0)).length-g.skills.length;
}
function connected(ids,role=game.role){
 if(ids.some(id=>typeof id!=='string'||! /^(core|pick|[ab][1-4])\+?$/.test(id)))return false;
 if(new Set(ids).size!==ids.length)return false;
 if(ids.includes('pick')&&(role!=='Rogue'||!ids.includes('core')))return false;
 if(ids.includes('pick+')&&!ids.includes('pick'))return false;
 return tiers.every(row=>{
  const chosen=row.filter(id=>ids.includes(id));
  if(chosen.length>1||row.some(id=>ids.includes(id+'+')&&!ids.includes(id)))return false;
  return !chosen.length||chosen[0]==='core'||parents[chosen[0]].some(p=>ids.includes(p));
 });
}
function oldSkills(ids){
 if(!Array.isArray(ids)||!ids.length)return false;
 if(ids.length===2&&ids.every(n=>Number.isInteger(n)&&n>=0&&n<=4))return true;
 return ids.every(id=>typeof id==='string'&&/^(master|[ab][1-4])$/.test(id))&&
  new Set(ids).size===ids.length&&(ids.includes('a1')||ids.includes('b1'));
}
function validSkills(g){
 return g.skills===undefined||(Array.isArray(g.skills)&&connected(g.skills,g.role)&&skillPoints(g)>=0);
}
function rankStep(id){return id==='pick'?20:1;}
function skillBonus(effect){
 if(effect==='pick'&&game.role!=='Rogue')return 0;
 const tree=skillTree();
 let bonus=0;
 for(const id of game.skills){
  const upgrade=id.endsWith('+');
  const node=skillNode(upgrade?id.slice(0,-1):id,tree);
  if(node.effect===effect)bonus+=upgrade?rankStep(id.slice(0,-1)):node.bonus;
 }
 return bonus;
}
function skillLinks(row){
 const x=id=>id==='core'?50:id[0]==='a'?25:75;
 const paths=row.flatMap(id=>parents[id].map(parent=>{
  const active=game.skills.includes(parent);
  const colour=active?(game.skills.includes(id)?'#205747':'#ad7025'):'#b6a687';
  const d=x(parent)===x(id)?'M'+x(id)+' 0V18':
   'M'+x(parent)+' 0V2L'+x(id)+' 16V18';
  return `<path d="${d}" fill="none" stroke="${colour}" stroke-width="2" vector-effect="non-scaling-stroke"/>`;
 }));
 return `<svg viewBox="0 0 100 18" preserveAspectRatio="none" aria-hidden="true">${paths.join('')}</svg>`;
}
function renderSkills(){
 const points=skillPoints(game),tree=skillTree(),root=$('branches');
 $('skill-role').textContent=game.role+' skills';
 $('points').textContent=points+(points===1?' point':' points')+' available';
 root.replaceChildren();
 tiers.forEach((tier,i)=>{
  if(i)root.insertAdjacentHTML('beforeend',skillLinks(tier));
  const row=document.createElement('div');
  const choices=i===0&&game.role==='Rogue'?['core','pick']:tier;
  for(const id of choices){
   const node=skillNode(id,tree);
   const card=document.createElement('div');
   if(i===1){
    const title=document.createElement('b');
    title.textContent=tree[id[0]==='a'?0:1].name;
    card.append(title);
   }
   const name=document.createElement('strong'),effect=document.createElement('span');
   name.textContent=node.name;
   effect.textContent=skillLabels[node.effect];
   card.append(name,effect);
   for(const upgrade of [false,true]){
    const key=upgrade?id+'+':id;
    const selected=game.skills.includes(key);
    const next=selected?game.skills.filter(k=>k!==key):[...game.skills,key];
    const button=document.createElement('button');
    button.textContent=(upgrade?'II':'I')+' · +'+(node.bonus+(upgrade?rankStep(id):0));
    button.setAttribute('aria-label',node.name+' '+button.textContent+' '+effect.textContent);
    button.setAttribute('aria-pressed',String(selected));
    button.disabled=inBattle()||!connected(next)||(!selected&&points<1);
    button.onclick=()=>{
     if(button.disabled||inBattle()||!root.contains(button))return;
     game.skills=next;
     renderStats();
     renderPack();
     renderSkills();
    };
    card.append(button);
   }
   row.append(card);
  }
  root.append(row);
 });
}
