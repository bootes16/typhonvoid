'use strict';
// Each row is one room. Pick a group from that row using the map and hex.
const dungeons=(()=>{
 const rooms={
  Cave:[['Cave bat','Rat pack'],['Goblin','Giant spider'],['Cave troll','Orc raider']],
  Ruins:[['Rat pack','Goblin'],['Skeleton','Giant spider'],['Stone golem','Orc raider']]
 };
 const key=(world,id)=>world.seed+'-'+id;
 // Eight columns, four rows. Walls, entrance, three encounters and treasure.
 const plans=[
  ['S..#..T#','##a#.#.#','....b#..','.###..c#'],
  ['#..a..##','S.#.#..T','##..b#.#','#...#c..'],
  ['S.#..b..','..a.#.#.','#.##..#c','T..#...#'],
  ['S..a#..T','.#..#.##','.#b...c.','...##...'],
  ['#S#...#T','...a#...','.#.#b##.','...#..c.'],
  ['S...#..c','##a.#.#.','T.#..b#.','.....#..']
 ].map(rows=>rows.join(''));
 const plan=(w,id)=>plans[(w.seed*5+id*7)%plans.length];
 const cleared=(w,id)=>{
  const p=w.dungeons?.[key(w,id)];
  return p?.room===3||p?.groups?.every(n=>n===0);
 };
 const roomAt=(tiles,i)=>'abc'.indexOf(tiles[i]);
 const adjacent=(a,b)=>Math.abs(a%8-b%8)+Math.abs((a>>3)-(b>>3))===1;

 const reachable=(p,to)=>to!==p.pos&&p.seen.some(i=>adjacent(i,to));

 function group(world,id,site,room){
  const choices=rooms[site][room];
  let state=(world.seed^Math.imul(id+1,2654435761)^Math.imul(room+1,2246822519))>>>0;
  state=Math.imul(state^(state>>>16),0x45d9f3b)>>>0;
  const monster=choices[state%choices.length];
  const m=monsters.find(m=>m.name===monster);
  const [low,high=low]=m.count.split(/[–-]/).map(Number);
  return {monster,count:low+((state>>>8)%(high-low+1))};
 }
 function enter(w,{id,site},revisit){
  const tiles=plan(w,id),k=key(w,id);
  w.dungeons??={};
  let p=w.dungeons[k];
  if(!p?.groups){
   // Convert saves from the old sequence of three rooms.
   const groups=[null,null,null],start=tiles.indexOf('S');
   groups.fill(0,0,p?.room??0);
   if(p?.remaining)groups[p.room]=p.remaining;
   const pos=!revisit&&w.visit?.site===site&&w.visit.fight?.status==='active'
    ?tiles.indexOf('abc'[w.visit.room]):start;
   p=w.dungeons[k]={groups,pos,seen:[...new Set([start,pos])]};
  }
  $('activity').hidden=true;
  if(revisit)delete w.visit;
  const room=roomAt(tiles,p.pos);
  if(tiles[p.pos]==='T'){
   treasure.enter(w,false);
  }else if(room<0||w.visit?.site!==site||w.visit.room!==room){
   delete w.visit;
  }
  $('encounter').hidden=!w.visit?.encounter;
 }
 function move(w,to){
  const id=w.selected,k=key(w,id),tiles=plan(w,id),p=w.dungeons[k];
  if(!living().length||inBattle()||!reachable(p,to)||tiles[to]==='#')return;
  const from=p.pos;
  p.pos=to;
  if(!p.seen.includes(to))p.seen.push(to);
  delete w.visit;
  const room=roomAt(tiles,to);
  if(room>=0&&p.groups[room]!==0){
   const site=worldMap.siteAt(w.seed,id);
   const {monster,count}=group(w,id,site,room);
   w.visit={site,room,from,type:site,monster,count:p.groups[room]??count,encounter:true};
  }else if(tiles[to]==='T'){
   if(!treasure.enter(w,true))treasure.discover(w,true);
  }
  $('encounter').hidden=!w.visit?.encounter;
  worldMap.refreshRange();
  renderCombat();
  if(w.visit?.encounter)renderPack();
 }
 function draw(w){
  const id=w.selected,k=key(w,id),tiles=plan(w,id),p=w.dungeons?.[k];
  if(!p?.groups)return;
  const grid=$('floor-grid'),locked=inBattle(),chest=w.chests?.[k];
  const buttons=[],ready=!!living().length;
  for(let i=0;i<tiles.length;i++){
   if(tiles[i]==='#')continue;
   const b=document.createElement('button'),here=i===p.pos,room=roomAt(tiles,i);
   b.type='button';
   b.style.gridArea=(1+(i>>3))+' / '+(1+i%8);
   b.disabled=!ready||locked||!reachable(p,i);
   let label='Unexplored',symbol='';
   if(p.seen.includes(i)){
    b.classList.add('seen');
    if(tiles[i]==='S'){label='Entrance';symbol='↥';}
    else if(tiles[i]==='T'){
     const opened=chest?.state!=='closed';
     label=opened?'Empty chest':'Treasure';symbol=opened?'□':'◆';
    }else if(room>=0){
     const won=p.groups[room]===0;
     label=won?'Defeated':'Monster';symbol=won?'✓':'⚔';
    }else{label='Explored';symbol='·';}
   }
   b.textContent=symbol;
   b.setAttribute('aria-label',(here?'You · ':'')+label+' '+String.fromCharCode(65+i%8)+(1+(i>>3)));
   if(here)b.setAttribute('aria-current','location');
   b.onclick=()=>move(w,i);
   buttons.push(b);
  }
  grid.replaceChildren(...buttons);
  const done=p.groups.filter(n=>n===0).length;
  $('floor-note').textContent=(done===3?'Dungeon cleared':done+'/3 defeated')+' · '+
   (!chest?'Chest hidden':chest.state==='closed'?'Chest found':'Chest looted');
 }
 function finish(w,v,f){
  const id=w.selected,p=w.dungeons[key(w,id)];
  p.groups[v.room]=f.left;
  if(f.status!=='victory'){
   const tiles=plan(w,id);
   p.pos=v.from!==p.pos&&p.seen.includes(v.from)?v.from:tiles.indexOf('S');
   return 'Retreated.';
  }
  if(!cleared(w,id))return 'Tile cleared.';
  worldMap.markCleared(id);
  return 'Dungeon cleared. '+dungeonLoot();
 }
 function valid(w){
  const data=w?.dungeons;
  if(data===undefined)return true;
  if(!data||typeof data!=='object'||Array.isArray(data))return false;
  return Object.entries(data).every(([k,p])=>{
   if(!/^\d{1,10}-\d{1,2}$/.test(k)||!p)return false;
   const [seed,id]=k.split('-').map(Number);
   if(!places.validNumber(seed)||id>=worldMap.count)return false;
   const site=worldMap.siteAt(seed,id);
   if(!rooms[site])return false;
   const remaining=(n,r)=>Number.isInteger(n)&&n>=0&&n<=group({seed},id,site,r).count;
   if(p.groups===undefined)return Number.isInteger(p.room)&&p.room>=0&&p.room<=3&&
    (p.remaining===undefined||(p.room<3&&p.remaining>0&&remaining(p.remaining,p.room)));
   const tiles=plan({seed},id);
   return Array.isArray(p.groups)&&p.groups.length===3&&p.groups.every((n,r)=>n===null||remaining(n,r))&&
    Array.isArray(p.seen)&&p.seen.length<=32&&p.seen.includes(p.pos)&&
    p.seen.every(i=>Number.isInteger(i)&&i>=0&&i<32&&tiles[i]!=='#');
  });
 }
 return {enter,finish,cleared,valid,draw,isSite:site=>Object.hasOwn(rooms,site),
  matches:v=>rooms[v.site]?.[v.room]?.includes(v.monster)===true};
})();
