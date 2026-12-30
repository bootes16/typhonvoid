'use strict';
// Saves store the number of learned nodes in each branch, from the top down.
const skillCosts=[1,1,2,2];
const skillLabels={
 STR:'STR',CON:'CON',DEX:'DEX',INT:'INT',hp:'max HP',ac:'AC',
 attack:'to hit',damage:'weapon damage',dual:'damage with two weapons',
 opening:'weapon damage vs full HP',heal:'HP per healing potion',
 spell:'spell damage',learn:'to learn scrolls'
};
function validBranches(branches){
 const named=x=>typeof x?.name==='string'&&x.name.trim()&&x.name.length<=40;
 return Array.isArray(branches)&&branches.length===2&&branches.every(b=>
  named(b)&&Array.isArray(b.nodes)&&b.nodes.length===skillCosts.length&&b.nodes.every(n=>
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
function skillPoints(g){
 const earned=levelXP.filter(x=>x<=(g.xp??0)).length;
 return g.skills.reduce((points,rank)=>points-skillCosts.slice(0,rank).reduce((a,b)=>a+b,0),earned);
}
function validSkills(g){
 return g.skills===undefined||(Array.isArray(g.skills)&&g.skills.length===2&&
  g.skills.every(rank=>Number.isInteger(rank)&&rank>=0&&rank<=skillCosts.length)&&skillPoints(g)>=0);
}
function skillBonus(effect){
 let bonus=0;
 skillTree().forEach((branch,i)=>{
  for(const node of branch.nodes.slice(0,game.skills[i])){
   if(node.effect===effect)bonus+=node.bonus;
  }
 });
 return bonus;
}
function renderSkills(feedback=''){
 const points=skillPoints(game);
 $('skill-role').textContent=game.role;
 $('points').textContent=points+(points===1?' point':' points')+' available';
 $('skill-help').textContent=inBattle()?'Finish combat to change skills.':
  'Learn from top to bottom. Tap the last learned skill in either branch to refund it.';
 $('branches').replaceChildren();
 skillTree().forEach((branch,i)=>{
  const column=document.createElement('div'),heading=document.createElement('h3');
  heading.textContent=branch.name;
  column.append(heading);
  const rank=game.skills[i];
  branch.nodes.forEach((node,j)=>{
   const button=document.createElement('button');
   const owned=j<rank,refund=j===rank-1,cost=skillCosts[j];
   button.disabled=inBattle()||!(refund||(j===rank&&points>=cost));
   button.className=owned?'learned':'';
   const name=document.createElement('strong'),effect=document.createElement('span'),state=document.createElement('small');
   name.textContent=node.name;
   effect.textContent='+'+node.bonus+' '+skillLabels[node.effect];
   const price=cost+(cost===1?' pt':' pts');
   state.textContent=owned?(refund&&!inBattle()?'✓ Refund '+price:'✓ Learned'):
    (j>rank?'Locked · ':points>=cost&&!inBattle()?'Learn · ':'')+price;
   button.append(name,effect,state);
   button.onclick=()=>{
    if(button.disabled||inBattle()||game.skills[i]!==rank)return;
    game.skills[i]+=refund?-1:1;
    renderStats();
    renderPack();
    renderSkills(node.name+(refund?' refunded.':' learned.'));
   };
   column.append(button);
  });
  $('branches').append(column);
 });
 $('skill-feedback').textContent=feedback;
}
