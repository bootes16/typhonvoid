'use strict';
// Each row is one room. Pick a group from that row using the map and hex.
const dungeons=(()=>{
 const beginnerRooms={
  Cave:[['Cave bat','Rat pack'],['Goblin','Cave bat'],['Wolf','Goblin']],
  Ruins:[['Rat pack','Crows'],['Goblin','Rat pack'],['Wolf','Goblin']]
 };
 const rooms={
  Cave:[['Cave bat','Rat pack'],['Goblin','Giant spider'],['Cave troll','Orc raider']],
  Ruins:[['Rat pack','Goblin'],['Skeleton','Giant spider'],['Stone golem','Orc raider']]
 };
 const table=w=>(w.chapter??1)===1?beginnerRooms:rooms;
 const key=(world,id)=>worldMap.key(world,id);
 // Earlier saves use the original 8 × 4 plans and a single world chest.
 const legacyPlans=[
  ['S..#..T#','##a#.#.#','....b#..','.###..c#'],
  ['#..a..##','S.#.#..T','##..b#.#','#...#c..'],
  ['S.#..b..','..a.#.#.','#.##..#c','T..#...#'],
  ['S..a#..T','.#..#.##','.#b...c.','...##...'],
  ['#S#...#T','...a#...','.#.#b##.','...#..c.'],
  ['S...#..c','##a.#.#.','T.#..b#.','.....#..']
 ].map(rows=>rows.join(''));
 // Increasing sizes. Caverns have branching pockets, ruins have chambers and halls.
 const plans={
  Cave:[
   ['#..###','S...##','##....','#...#.'],
   ['##..###','...#.##','S#....#','##.#...','#...##.'],
   ['###...##','#...#..#','S.#..#..','#..#...#','##...#.#'],
   ['##..###..','#....#...','S.#....##','#...##..#','##.#....#','#...##...'],
   ['##...###..','#..#...#..','...##....#','S#...##..#','#..#..#...','#.##....#.','...##..###']
  ],
  Ruins:[
   ['..##..','S.....','#.##.#','..##..'],
   ['...#...','.#...#.','S..#...','##.##.#','#.....#'],
   ['...##...','.#....#.','S..##...','##.##.##','#......#'],
   ['...###...','.#.....#.','...#.#...','#.##.##.#','S.......#','...###...'],
   ['...####...','.#......#.','...#..#...','#.##..##.#','S..#..#...','.#......#.','...####...']
  ]
 };
 const marks='abcdef';
 const roomAt=(tiles,i)=>marks.indexOf(tiles[i]);
 const adjacent=(a,b,width)=>Math.abs(a%width-b%width)+Math.abs(Math.floor(a/width)-Math.floor(b/width))===1;
 // Fast travel starts at walked squares, never at squares known only by sight.
 // Search along open edges so a wall cannot be crossed diagonally.
 function routes(p,tiles,width,range,vision=false){
  const paths=new Map();
  const queue=[];
  const hostile=i=>roomAt(tiles,i)>=0&&p.groups[roomAt(tiles,i)]!==0;
  for(const i of p.seen){
   if(hostile(i)&&!(vision&&i===p.pos))continue;
   queue.push(i);
   paths.set(i,[]);
  }
  for(const i of queue){
   const path=paths.get(i);
   if(path.length>=range||(!vision&&hostile(i)))continue;
   for(const j of [i-width,i+width,i-1,i+1]){
    if(!tiles[j]||tiles[j]==='#'||paths.has(j)||!adjacent(i,j,width))continue;
    paths.set(j,[...path,j]);
    queue.push(j);
   }
  }
  paths.delete(p.pos);
  return paths;
 }
 const cleared=(w,id)=>{
  const p=w.dungeons?.[key(w,id)];
  return p?.room===3||p?.groups?.every(n=>n===0);
 };
 // A separate random stream keeps floor geometry and placement stable across saves.
 function plan(w,id,site,p){
  const seed=worldMap.areaSeed(w);
  if(p&&p.format!==2){
   const tiles=legacyPlans[(seed*5+id*7)%legacyPlans.length];
   return {tiles,width:8,rooms:3,chests:[tiles.indexOf('T')]};
  }
  const beginner=(w.chapter??1)===1;
  let state=Math.imul(seed,0x9e3779b1)^Math.imul(id+1,0x85ebca6b);
  function roll(n){
   state=(Math.imul(state,1664525)+1013904223)>>>0;
   return Math.floor(state/4294967296*n);
  }
  const size=roll(beginner?2:5);
  const rows=plans[site][size].slice(),width=rows[0].length;
  if(roll(2))rows.reverse();
  if(roll(2))rows.forEach((r,i)=>rows[i]=[...r].reverse().join(''));
  const tiles=[...rows.join('')],start=tiles.indexOf('S');
  // Rank encounter sites by walking distance from the entrance.
  const distance={[start]:0},queue=[start];
  for(const i of queue){
   for(const j of [i-width,i+width,i-1,i+1]){
    if(tiles[j]!=='.'||j in distance||!adjacent(i,j,width))continue;
    distance[j]=distance[i]+1;
    queue.push(j);
   }
  }
  const free=queue.slice(1);
  const take=()=>free.splice(roll(free.length),1)[0];
  const rooms=size+2;
  const count=size===0?1:size<3?1+roll(2):2+roll(2);
  const chests=Array.from({length:count},take);
  for(const i of chests)tiles[i]='T';
  Array.from({length:rooms},take).sort((a,b)=>distance[a]-distance[b]).forEach((i,r)=>tiles[i]=marks[r]);
  return {tiles:tiles.join(''),width,rooms,chests};
 }
 function chestAt(w,id,p,i){
  return p.format===2?p.chests[i]:w.chests?.[key(w,id)];
 }
 function looted(w,cell){
  const p=w.dungeons?.[key(w,cell.id)];
  if(!p?.groups)return true;
  return plan(w,cell.id,cell.site,p).chests.every(i=>{
   const chest=chestAt(w,cell.id,p,i);
   return chest&&chest.state!=='closed';
  });
 }
 function tier(room,total){
  return room===total-1?2:room<Math.floor(total/2)?0:1;
 }
 function group(world,id,site,room,p){
  const choices=table(world)[site][tier(room,p?.groups?.length??3)];
  let state=(worldMap.areaSeed(world)^Math.imul(id+1,2654435761)^Math.imul(room+1,2246822519))>>>0;
  state=Math.imul(state^(state>>>16),0x45d9f3b)>>>0;
  const monster=choices[state%choices.length];
  const m=monsters.find(m=>m.name===monster);
  const [low,high=low]=m.count.split(/[–-]/).map(Number);
  let count=low+((state>>>8)%(high-low+1));
  // A small pack can occupy the first room. Reserve one creature per other room.
  if(p?.format===2){
   const cap=(world.chapter??1)===1?3:6;
   count=room===0?Math.min(count,2,cap-p.groups.length+1):1;
  }
  return {monster,count};
 }
 function enter(w,{id,site},revisit){
  const k=key(w,id);
  w.dungeons??={};
  let p=w.dungeons[k];
  const floor=plan(w,id,site,p),{tiles}=floor;
  if(!p?.groups){
   const groups=Array(floor.rooms).fill(null),start=tiles.indexOf('S');
   groups.fill(0,0,p?.room??0);
   if(p?.remaining)groups[p.room]=p.remaining;
   const pos=!revisit&&w.visit?.site===site&&w.visit.fight?.status==='active'
    ?tiles.indexOf(marks[w.visit.room]):start;
   p=w.dungeons[k]={groups,pos,seen:[...new Set([start,pos])],...(!p?{format:2,chests:{}}:{})};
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
  const id=w.selected,p=w.dungeons[key(w,id)],site=worldMap.currentSite();
  const {tiles,width,chests}=plan(w,id,site,p);
  if(!living().length||inBattle())return;
  const path=routes(p,tiles,width,game.debug.dungeonRange).get(to);
  if(!path)return;
  const from=p.pos;
  p.pos=to;
  for(const square of path)if(!p.seen.includes(square))p.seen.push(square);
  delete w.visit;
  const room=roomAt(tiles,to);
  if(room>=0&&p.groups[room]!==0){
   const {monster,count}=group(w,id,site,room,p);
   w.visit={site,room,from,type:site,monster,count:p.groups[room]??count,encounter:true};
  }else if(tiles[to]==='T'){
   const forceLock=site==='Cave'&&chests.length>1&&chests[0]===to;
   if(!treasure.enter(w,true))treasure.discover(w,true,forceLock);
  }
  $('encounter').hidden=!w.visit?.encounter;
  worldMap.refreshRange();
  renderCombat();
  if(w.visit?.encounter)renderPack();
 }
 // Trace exposed tile edges clockwise. Shared edges are only faint grid lines.
 // Geometry depends on the floor shape, never on hidden encounters or treasure.
 function floorArt(tiles,width,cave,id){
  const size=36,w=width*size,h=tiles.length/width*size;
  const open=(x,y)=>x>=0&&x<width&&y>=0&&y<h/size&&tiles[y*width+x]!=='#';
  const edges=new Map();
  let grid='',details='';
  const motifs=cave?[
   'M-11 8l3-10 5 3 1-10 4-4 4 8-2 7 7-5-3 11-10 3ZM-2-9l3 4 1 13M-8-2l6 11M4 2l-2 6',
   'M-12 7l4-9 4-2 5 7 2-10 5 2 4 11-9 3ZM-8-2l4 3 5 2M3-7l4 9 5 4M-8 11h3',
   'M-8 5l4-12 5 10 5-5 4 8-9 2ZM-4-7v9l-4 3M-10-5l2-2M7-7l1 1'
  ]:[
   'M-10-10H10V-6H-10ZM-7-6V8H7V-6M-4-4V6M0-4V6M4-4V6M-10 8H10V11H-10ZM-7 0l5-2 3 3 6-2',
   'M-11 8V-8h8v5h7v5h7v6ZM-11-3h8M-11 2H4M-6-3v5M-2 2v6M6 2v6M-12 10h19',
   'M-9-9H9V9H-9ZM-6 0a6 6 0 1 1 12 0 6 6 0 1 1-12 0M-3 0a3 3 0 1 1 6 0 3 3 0 1 1-6 0'
  ];
  for(let i=0;i<tiles.length;i++){
   const x=i%width,y=Math.floor(i/width),X=x*size,Y=y*size;
   if(tiles[i]==='#'){
    const n=(i*7+id*13)%11;
    if(n<5)details+=`<path transform="translate(${X+18} ${Y+18}) rotate(${cave?n*6-12:n-2})" d="${motifs[n%3]}"/>`;
    continue;
   }
   const edge=(a,b,c,d)=>{
    const start=a+','+b;
    if(!edges.has(start))edges.set(start,[]);
    edges.get(start).push([c,d]);
   };
   if(!open(x,y-1))edge(X,Y,X+size,Y);
   else grid+='M'+X+' '+Y+'h36';
   if(!open(x+1,y))edge(X+size,Y,X+size,Y+size);
   if(!open(x,y+1))edge(X+size,Y+size,X,Y+size);
   if(!open(x-1,y))edge(X,Y+size,X,Y);
   else grid+='M'+X+' '+Y+'v36';
  }
  let outline='';
  while(edges.size){
   const start=edges.keys().next().value;
   let cursor=start;
   const loop=[];
   do{
    const list=edges.get(cursor);
    const point=list.pop();
    if(!list.length)edges.delete(cursor);
    loop.push(point);
    cursor=point.join(',');
   }while(cursor!==start);
   const mid=([x,y],[u,v])=>[(x+u)/2,(y+v)/2];
   outline+='M'+mid(loop.at(-1),loop[0]);
   loop.forEach(([x,y],i)=>{
    const end=mid([x,y],loop[(i+1)%loop.length]);
    if(!cave){outline+='L'+x+','+y+' '+end;return;}
    // Two pen strokes round each corner, with a repeatable uneven rock face.
    const dx=(x+id+y*3)%7-3,dy=(y+id*5+x*2)%7-3;
    const bend=mid([x+dx*2,y+dy*2],end);
    outline+='Q'+(x+dx)+','+(y+dy)+' '+bend+'L'+end;
   });
   outline+='Z';
  }
  const art=document.createElement('div');
  art.className='floor-ink';
  art.setAttribute('aria-hidden','true');
  art.innerHTML=`<svg viewBox="0 0 ${w} ${h}" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">
   <defs><path id="floor-outline" fill-rule="evenodd" d="${outline}"/></defs>
   <use href="#floor-outline" stroke-width="12" stroke-linecap="butt" stroke-dasharray="${cave?'1 3':'5 1.5'}" opacity=".58"/>
   <use href="#floor-outline" stroke-width="5" stroke="var(--shade)"/>
   <use href="#floor-outline" stroke-width="1.9" fill="var(--floor)"/>
   <path d="${grid}" stroke-dasharray="2 4" opacity=".42"/>
   <g stroke-width="1.5" fill="var(--paper)" opacity=".85">${details}</g>
  </svg>`;
  return art;
 }
 const symbols={
  entrance:'M3 21V10a9 8 0 0 1 18 0v11h-5V10a4 4 0 0 0-8 0v11ZM3 11h5m8 0h5M12 2v4M5 5l4 3m10-3-4 3',
  steps:'M6 13Q1 4 7 3q4 0 3 9ZM7 16l3-1m4 2q-2-10 3-10 6 1 1 11ZM14 20l3 1',
  won:'M3 17l17 5m-16 0 17-5M2 16l1 2m0 3-1 2m20-7-1 2m0 3 1 2M8 15v-3Q4 11 5 6C6 0 18 0 19 6q1 5-3 6v3ZM9 7a1 1 0 1 0 .1 0M15 7a1 1 0 1 0 .1 0M11 12v2m2-2v2',
  chest:'M3 20V9q0-4 4-4h10q4 0 4 4v11ZM3 11h18M7 5v15M17 5v15M11 12h2v3h-2Z',
  opened:'M3 12V5l2-2h14l2 2v7M3 12l3-4h12l3 4v9H3ZM3 12h18M7 14v7m10-7v7',
  broken:'M2 12l7 2 3-4-1 5 4-3 2 4 5-3-2 8H4ZM6 14v6m11-4v4M3 8l-1-4 7-2 2 4-5 1m11 0 4-3m-7 2 1-4',
  fighter:'M11 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM4 5h8M6 9l-2 7h9l-3-7ZM5 10l-3 4M11 10l4 3 2-3M6 16l-1 5H2M11 16l3 5h3M16 11l6-10-2 8-4 2M14 8l6 4'
 };
 function icon(mark,monster){
  const size=mark==='enemy'?96:24;
  const path=mark==='enemy'?monsterArt[monster]:symbols[mark];
  return `<svg viewBox="0 0 ${size} ${size}" aria-hidden="true"><path d="${path}"/></svg>`;
 }
 function draw(w){
  const id=w.selected,p=w.dungeons?.[key(w,id)];
  if(!p?.groups)return;
  const site=worldMap.currentSite(),{tiles,width,chests}=plan(w,id,site,p);
  const grid=$('floor-grid'),locked=inBattle(),height=tiles.length/width;
  grid.setAttribute('data-site',site);
  grid.setAttribute('data-winter',String(w.chapter===3));
  grid.style.gridTemplateColumns='repeat('+width+',1fr)';
  grid.style.gridTemplateRows='repeat('+height+',1fr)';
  grid.style.aspectRatio=width+' / '+height;
  grid.style.maxWidth=width*38+'px';
  const paths=routes(p,tiles,width,game.debug.dungeonRange);
  const visible=routes(p,tiles,width,game.debug.dungeonRange,true);
  const known=new Set([...(p.known??[]),...p.seen,...visible.keys()]);
  p.known=[...known];
  const buttons=[floorArt(tiles,width,site==='Cave',id)],ready=!!living().length;
  for(let i=0;i<tiles.length;i++){
   const position=(1+Math.floor(i/width))+' / '+(1+i%width);
   if(tiles[i]==='#')continue;
   const b=document.createElement('button'),here=i===p.pos,room=roomAt(tiles,i);
   b.type='button';
   b.style.gridArea=position;
   b.disabled=!ready||locked||!paths.has(i);
   let label='Unexplored',symbol='',monster;
   if(known.has(i)){
    if(tiles[i]==='S'){label='Entrance';symbol='entrance';}
    else if(tiles[i]==='T'){
     const state=chestAt(w,id,p,i)?.state;
     symbol=state==='broken'?'broken':state==='opened'?'opened':'chest';
     label={broken:'Smashed chest',opened:'Opened chest',chest:'Closed chest'}[symbol];
    }else if(room>=0){
     monster=group(w,id,site,room,p).monster;
     const won=p.groups[room]===0;
     label=(won?'Defeated · ':'')+monsterName(monster,w.chapter);
     symbol=won?'won':'enemy';
    }else if(p.seen.includes(i)){label='Explored';symbol='steps';}
    else label='Clear floor';
   }
   if(here){
    b.setAttribute('data-mark','fighter');
    b.innerHTML=icon('fighter')+(symbol&&symbol!=='steps'&&symbol!=='entrance'?icon(symbol,monster):'');
   }else if(symbol){
    b.setAttribute('data-mark',symbol);
    b.innerHTML=icon(symbol,monster);
   }
   b.setAttribute('aria-label',(here?'You · ':'')+label+' '+String.fromCharCode(65+i%width)+(1+Math.floor(i/width)));
   if(here)b.setAttribute('aria-current','location');
   b.onclick=()=>move(w,i);
   buttons.push(b);
  }
  grid.replaceChildren(...buttons);
  const done=p.groups.filter(n=>n===0).length;
  const opened=chests.filter(i=>{
   const chest=chestAt(w,id,p,i);
   return chest&&chest.state!=='closed';
  }).length;
  $('floor-note').textContent=(done===p.groups.length?'Dungeon cleared':done+'/'+p.groups.length+' groups defeated')+
   ' · '+opened+'/'+chests.length+(chests.length===1?' chest looted':' chests looted');
 }
 function finish(w,v,f){
  const id=w.selected,p=w.dungeons[key(w,id)];
  p.groups[v.room]=f.left;
  if(f.status!=='victory'){
   const {tiles}=plan(w,id,v.site,p);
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
   const location=worldMap.parseKey(k);
   if(!location||!p)return false;
   const {id}=location;
   const site=worldMap.siteAt(location,id);
   if(!rooms[site])return false;
   const remaining=(n,r)=>Number.isInteger(n)&&n>=0&&n<=group(location,id,site,r,p).count;
   if(p.groups===undefined)return Number.isInteger(p.room)&&p.room>=0&&p.room<=3&&
    (p.remaining===undefined||(p.room<3&&p.remaining>0&&remaining(p.remaining,p.room)));
   const floor=plan(location,id,site,p);
   if(p.format!==undefined&&p.format!==2)return false;
   if(p.format===2){
    if(!p.chests||typeof p.chests!=='object'||Array.isArray(p.chests))return false;
    for(const [pos,chest] of Object.entries(p.chests)){
     if(String(Number(pos))!==pos||!floor.chests.includes(Number(pos))||!treasure.validChest(chest,true))return false;
     if(site==='Cave'&&floor.chests.length>1&&Number(pos)===floor.chests[0]&&chest.kind==='wooden')return false;
    }
   }
   const validSquare=i=>Number.isInteger(i)&&i>=0&&i<floor.tiles.length&&floor.tiles[i]!=='#';
   if(p.known!==undefined&&(!Array.isArray(p.known)||p.known.length>floor.tiles.length||!p.known.every(validSquare)))return false;
   return Array.isArray(p.groups)&&p.groups.length===floor.rooms&&p.groups.every((n,r)=>n===null||remaining(n,r))&&
    Array.isArray(p.seen)&&p.seen.length<=floor.tiles.length&&p.seen.includes(p.pos)&&
    p.seen.every(validSquare);
  });
 }
 return {enter,finish,cleared,looted,valid,draw,isSite:site=>Object.hasOwn(rooms,site),
  matches(v,w){
   const count=w.dungeons?.[key(w,w.selected)]?.groups?.length??3;
   return Number.isInteger(v.room)&&v.room>=0&&v.room<count&&
    table(w)[v.site]?.[tier(v.room,count)]?.includes(v.monster)===true;
  }};
})();
