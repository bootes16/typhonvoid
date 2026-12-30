'use strict';
// Each row is one room. Pick a group from that row using the map and hex.
const dungeons=(()=>{
 const rooms={
  Cave:[['Cave bat','Rat pack'],['Goblin','Giant spider'],['Cave troll','Orc raider']],
  Ruins:[['Rat pack','Goblin'],['Skeleton','Giant spider'],['Stone golem','Orc raider']]
 };
 const key=(world,id)=>world.seed+'-'+id;
 const stage=(world,id)=>world.dungeons?.[key(world,id)]?.room??0;
 const cleared=(world,id)=>stage(world,id)===3;

 function group(world,id,site,room){
  const choices=rooms[site][room];
  let state=(world.seed^Math.imul(id+1,2654435761)^Math.imul(room+1,2246822519))>>>0;
  state=Math.imul(state^(state>>>16),0x45d9f3b)>>>0;
  const monster=choices[state%choices.length];
  const m=monsters.find(m=>m.name===monster);
  const [low,high=low]=m.count.split(/[–-]/).map(Number);
  return {monster,count:low+((state>>>8)%(high-low+1))};
 }
 function enter(world,cell,revisit){
  const {id,site}=cell;
  const room=stage(world,id);
  const {monster,count}=group(world,id,site,room);
  const remaining=world.dungeons?.[key(world,id)]?.remaining??count;
  const v=world.visit;
  if(revisit||v?.site!==site||v.room!==room||v.monster!==monster||v.count!==remaining){
   world.visit={site,room,type:site,monster,count:remaining,encounter:true};
  }
  $('activity').hidden=true;
  $('encounter').hidden=false;
 }
 function finish(world,visit,fight){
  world.dungeons??={};
  const progress=world.dungeons[key(world,world.selected)]={room:visit.room};
  if(fight.status!=='victory'){
   // Kills still count on retreat, but surviving enemies recover their HP.
   progress.remaining=fight.left;
   return 'Return to retry this room.';
  }
  progress.room++;
  if(progress.room<3)return 'Room cleared. Continue or return later.';
  worldMap.markCleared(world.selected);
  return 'Dungeon cleared. '+dungeonLoot();
 }
 function valid(world){
  const data=world?.dungeons;
  if(data===undefined)return true;
  if(!data||typeof data!=='object'||Array.isArray(data))return false;
  return Object.entries(data).every(([k,p])=>{
   if(!/^\d{1,10}-\d{1,2}$/.test(k)||!Number.isInteger(p?.room)||p.room<0||p.room>3)return false;
   const [seed,id]=k.split('-').map(Number);
   if(seed>4294967295||id>=worldMap.count)return false;
   const site=worldMap.siteAt(seed,id);
   if(!rooms[site])return false;
   return p.remaining===undefined||(p.room<3&&Number.isInteger(p.remaining)&&p.remaining>=1&&
    p.remaining<=group({seed},id,site,p.room).count);
  });
 }
 return {enter,finish,cleared,valid,isSite:site=>Object.hasOwn(rooms,site),
  matches:v=>rooms[v.site]?.[v.room]?.includes(v.monster)===true};
})();
