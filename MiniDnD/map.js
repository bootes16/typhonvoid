'use strict';
const worldMap=(()=>{
 const columns=7, rows=12, count=columns*rows, originalCount=columns*10;
 const landTypes=['Mountain','Forest','Plains','Desert','Swamp'];
 const terrain=['Water',...landTypes];
 const glyphs={
  Water:'M2 9q2.5-3 5 0t5 0 5 0 5 0M2 15q2.5-3 5 0t5 0 5 0 5 0',
  Mountain:'M1 20 10 4l9 16ZM7 10l3 2 3-2m1 1 3-4 6 13h-4',
  Forest:'M8 3 2 12h3l-4 6h14l-4-6h3ZM8 18v4m6-15 3-4 5 9h-3l4 6h-6m0 0v4',
  Plains:'M3 19h18M5 11q4 1 5 5m2 0q-1-7 3-11m0 11q1-4 5-6',
  Desert:'M12 20V4m0 9H8q-3 0-3-3V7m7 9h4q3 0 3-3V9M7 21h10',
  Swamp:'M2 19q2.5-2 5 0t5 0 5 0 5 0M9 16V5m-1 0v4h2V5ZM15 16V3m-1 0v4h2V3ZM3 11l4 5m10 0 4-6',
  Town:'M2 20V11l6-6 6 6v9ZM7 20v-5h3v5M12 8l5-5 6 6h-2v11h-7m3-10v3',
  Farm:'M2 20V10l3-5 7-3 7 3 3 5v10ZM7 20v-8h10v8M7 12l10 8m0-8L7 20M11 7h2',
  'Mage tower':'M7 21l2-11H6l6-8 6 8h-3l2 11ZM12 14v3M20 2v5m-2-2h4M3 10v5m-2-2h4',
  City:'M3 21V5h3v4h4V5h4v4h4V5h3v16h-6v-5a3 3 0 0 0-6 0v5Z',
  Cave:'M1 20 5 8l6-5 7 3 5 14h-6l-2-8-4-2-3 4-1 6Z',
  Ruins:'M2 21h20M4 18V8h5v10m6 0v-7l5-2v9M2 5h10l-2-3H3Z'
 };
 const byId=id=>document.getElementById(id);
 const board=byId('world'),local=byId('local-map'),seed=byId('seed');
 const glyph=name=>`<path class="glyph ${name}" d="${glyphs[name]}"/>`;
 byId('legend').innerHTML=Object.keys(glyphs).map(name=>
  `<span><svg viewBox="0 0 24 24" aria-hidden="true">${glyph(name)}</svg>${name}</span>`).join('');

 // Keep the map generator independent from character rolls.
 function generate(seedNumber,settings=game.debug){
  let state=seedNumber;
  function random(){
   state=(Math.imul(1664525,state)+1013904223)>>>0;
   return state/4294967296;
  }
  const pick=list=>list[Math.floor(random()*list.length)];
  function makeCell(id){
   const row=Math.floor(id/columns),col=id%columns;
   return {id,x:27+50*col+25*(row%2),y:31+43.3*row,
    code:String.fromCharCode(65+col)+(row+1)};
  }
  // Generate the original ten rows first so saved dungeon IDs stay valid.
  const cells=Array.from({length:originalCount},(_,id)=>makeCell(id));
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  // Spread region centres apart, then roughen their borders.
  const regions=[];
  // Reserve plains for the city. Sample other biomes with replacement,
  // keeping enough land centres for every dungeon even on watery maps.
  const dungeons=Math.round(originalCount*.1);
  const types=['Plains'];
  let waterBudget=14-dungeons-1;
  while(types.length<14){
   const type=pick(waterBudget>0?terrain:landTypes);
   if(type==='Water')waterBudget--;
   types.push(type);
  }
  for(const type of types){
   const available=cells.filter(c=>!c.type);
   const score=c=>Math.min(...regions.map(r=>distance(c,r)))+random()*60;
   const centre=regions.length ? available.map(c=>({c,s:score(c)})).sort((a,b)=>b.s-a.s)[0].c : pick(available);
   centre.type=type;
   regions.push(centre);
  }
  function assignTerrain(cell){
   if(cell.type)return;
   let best=Infinity;
   for(const region of regions){
    const score=distance(cell,region)+random()*42;
    if(score<best){cell.type=region.type;best=score;}
   }
  }
  cells.forEach(assignTerrain);
  const land=cells.filter(c=>c.type!=='Water');
  const city=pick(land.filter(c=>c.type==='Plains'));
  city.site='City';
  for(let i=0;i<dungeons;i++){
   const open=land.filter(c=>!c.site);
   const rocky=open.filter(c=>c.type==='Mountain'||c.type==='Desert');
   const cave=i%2===0 && rocky.length>0;
   const free=cave?rocky:open;
   const spaced=free.filter(c=>cells.every(other=>!other.site||distance(c,other)>51));
   pick(spaced.length?spaced:free).site=cave?'Cave':'Ruins';
  }
  // Extend the existing terrain around two new region centres.
  const extra=Array.from({length:count-originalCount},(_,i)=>makeCell(originalCount+i));
  const centre=pick(extra);
  centre.type=pick(landTypes);
  regions.push(centre);
  const other=pick(extra.filter(c=>distance(c,centre)>100));
  other.type=pick(terrain);
  regions.push(other);
  extra.forEach(assignTerrain);
  const site=pick(extra.filter(c=>c.type!=='Water'));
  site.site=['Mountain','Desert'].includes(site.type)&&random()<.5?'Cave':'Ruins';
  return placeSites(cells.concat(extra),random,settings);
 }

 let current,cells;
 const townIndex=c=>cells.filter(t=>t.site==='Town').indexOf(c);
 function placeName(c){
  if(dungeons.isSite(c.site))return places.dungeon(current.seed,c.id,c.site);
  if(c.site==='Mage tower')return 'Tower of '+places.mage(current.seed).name;
  if(c.site==='City')return places.city(current.seed).name;
  if(c.site==='Town')return places.town(current.seed,townIndex(c));
  return '';
 }
 const describe=c=>[c.code,placeName(c),c.site,c.type].filter(Boolean).join(' · ');
 // Convert odd-row offset coordinates to axial coordinates.
 function hexDistance(a,b){
  const ar=Math.floor(a/columns),br=Math.floor(b/columns);
  const dq=a%columns-Math.floor(ar/2)-(b%columns-Math.floor(br/2));
  const dr=ar-br;
  return Math.max(Math.abs(dq),Math.abs(dr),Math.abs(dq+dr));
 }
 // Look straight across adjacent water in each of the six axial directions.
 // Water costs nothing, but each land hex uses one step of the movement range.
 function crossings(from,range){
  const targets=new Set();
  const row=Math.floor(from/columns),q=from%columns-Math.floor(row/2);
  for(const [dq,dr] of [[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,1]]){
   let steps=range;
   for(let n=1;steps>0;n++){
    const r=row+n*dr,col=q+n*dq+Math.floor(r/2);
    if(r<0||r>=rows||col<0||col>=columns)break;
    const id=r*columns+col;
    if(cells[id].type==='Water')continue;
    if(n===1)break;
    targets.add(id);
    steps--;
   }
  }
  return targets;
 }
 const closed=c=>dungeons.isSite(c.site)&&dungeons.cleared(current,c.id);
 const visitKey=id=>current.seed+'-'+id;
 const visited=id=>current.visited?.[visitKey(id)]===true;
 let acrossWater=new Set();
 function canMove(id,localOnly=false){
  if(!cells[id]||id===current.selected||cells[id].type==='Water'||inBattle())return false;
  const distance=hexDistance(current.selected,id);
  if(localOnly)return distance===1||acrossWater.has(id);
  return visited(id)||!game.debug.range||distance<=game.debug.range||acrossWater.has(id);
 }
 function hex(c,x,y){
  return `<g class="hex ${c.type}" data-id="${c.id}" transform="translate(${x} ${y})">
   <polygon points="0,-28.87 25,-14.43 25,14.43 0,28.87 -25,14.43 -25,-14.43"/>
   ${c.site?'<circle r="18"/>':''}
   <g transform="translate(-12 -12)">${glyph(c.site||c.type)}</g>
  </g>`;
 }
 function markCleared(id){
  current.visited[visitKey(id)]=true;
 }
 function updateTiles(svg){
  for(const tile of svg.children){
   const id=Number(tile.dataset.id),c=cells[id];
   const selected=id===current.selected;
   const reachable=canMove(id,svg===local);
   tile.setAttribute('role',c.type==='Water'?'img':'button');
   tile.setAttribute('data-visited',String(visited(id)));
   tile.setAttribute('data-reachable',String(reachable));
   tile.setAttribute('aria-label',describe(c)+(closed(c)?' · Cleared':'')+
    (selected?' · Current location':visited(id)?' · Visited':''));
   if(closed(c))tile.classList.add('cleared');
   if(c.type!=='Water')tile.setAttribute('aria-pressed',String(selected));
   const actionable=reachable||(svg===board&&selected&&hasAction(id));
   if(actionable)tile.setAttribute('tabindex','0');
   else tile.removeAttribute('tabindex');
   tile.setAttribute('aria-disabled',String(!actionable));
  }
 }
 function refreshRange(){
  const here=cells[current.selected];
  const name=placeName(here);
  if(name)byId('action-title').textContent=name;
  const lore=byId('site-saying');
  lore.hidden=!dungeons.isSite(here.site);
  lore.textContent=lore.hidden?'':places.saying(current.seed,here.id,here.site);
  if(here.site==='Mage tower')byId('landmark-copy').textContent=places.mage(current.seed).text;
  if(here.site==='Farm')byId('landmark-copy').textContent=places.farmLore(current.seed,here.id);
  if(here.site==='Town')byId('landmark-copy').textContent=places.townLore(current.seed,townIndex(here));
  if(here.site==='City')byId('city-arrival').textContent=places.city(current.seed).arrival;
  acrossWater=crossings(here.id,game.debug.range||1);
  local.innerHTML=cells.filter(c=>hexDistance(here.id,c.id)<=1)
   .map(c=>hex(c,c.x-here.x,c.y-here.y)).join('');
  updateTiles(board);
  updateTiles(local);
  const links=byId('crossings');
  links.replaceChildren();
  for(const id of crossings(here.id,1)){
   if(!canMove(id,true))continue;
   const c=cells[id],button=document.createElement('button');
   const direction=(c.y<here.y?'N':c.y>here.y?'S':'')+(c.x<here.x?'W':'E');
   button.textContent='Cross '+direction+' · '+(c.site||c.type);
   button.onclick=()=>select(id,true,true);
   links.append(button);
  }
 }
 function hasAction(id){
  return cells[id]?.site||current.visit?.encounter||current.visit?.chest;
 }
 function select(id,revisit=true,localOnly=false){
  if(revisit&&!localOnly&&id===current.selected&&hasAction(id)){
   byId('action-tab').click();
   return;
  }
  if(revisit&&!canMove(id,localOnly))return;
  current.selected=id;
  current.visited??={};
  current.visited[visitKey(id)]=true;
  const {site,type}=cells[id];
  const title=site==='Ruins'?'Ruin':site||type;
  byId('action-tab').textContent=title;
  byId('action-title').textContent=title;
  const landscape=byId('landscape');
  landscape.toggleAttribute('hidden',Boolean(site));
  for(const scene of landscape.querySelectorAll('g[id]')){
   scene.style.display=scene.id==='scene-'+type?'':'none';
  }
  showLandmark(site);
  byId('activity').hidden=site==='City'||!!landmarks[site];
  byId('shop').hidden=site!=='City';
  if(site==='City')showCity(current.seed);
  $('dungeon').hidden=!dungeons.isSite(site);
  const chest=current.chests?.[visitKey(id)];
  if(closed(cells[id])&&(!current.dungeons[visitKey(id)].groups||
    (revisit&&chest&&chest.state!=='closed'))){
   $('dungeon').hidden=true;
   delete current.visit;
   byId('encounter').hidden=true;
   byId('activity').textContent='Dungeon cleared.';
  }else if(dungeons.isSite(site)){
   dungeons.enter(current,cells[id],revisit);
  }else if(site){
   delete current.visit;
   byId('encounter').hidden=true;
   byId('activity').textContent='';
  }else{
   travel.show(current,type,revisit);
  }
  renderCombat();
  refreshRange();
  if(revisit&&!localOnly&&hasAction(id)){
   byId('action-tab').click();
  }
 }
 function draw(){
  cells=generate(current.seed);
  board.innerHTML=cells.map(c=>hex(c,c.x,c.y)).join('');
  current.visited??={};
  // Older saves already contain evidence of visits to some locations.
  for(const c of cells){
   const key=visitKey(c.id);
   if(c.site==='City'||current.dungeons?.[key]||current.cleared?.[key])current.visited[key]=true;
  }
  select(cells[current.selected]&&cells[current.selected].type!=='Water'?current.selected:cells.find(c=>c.site==='City').id,false);
 }
 for(const svg of [board,local]){
  svg.onclick=e=>{
   const tile=e.target.closest('.hex');
   if(tile)select(Number(tile.dataset.id),true,svg===local);
  };
  svg.onkeydown=e=>{
   if(e.key==='Enter'||e.key===' '){
    e.preventDefault();
    select(Number(e.target.dataset.id),true,svg===local);
   }
  };
 }
 seed.oninput=()=>{
  if(!seed.validity.valid || !places.validNumber(seed.valueAsNumber) || seed.valueAsNumber===current.seed)return;
  delete current.visit;
  current.seed=seed.valueAsNumber;
  current.selected=null;
  draw();
 };
 seed.onblur=()=>{seed.value=current.seed;};
 return {
  markCleared,count,refreshRange,
  currentSite:()=>cells[current.selected]?.site,
  rebuild(){
   current.selected=null;
   delete current.visit;
   draw();
  },
  migrate(world,settings){
   if(!world)return false;
   for(const record of [world.visited,world.cleared,world.dungeons,world.chests]){
    for(const key of Object.keys(record??{})){
     if(/^\d{1,10}-\d{1,2}$/.test(key)&&!places.validNumber(Number(key.split('-')[0])))delete record[key];
    }
   }
   const n=world.seed;
   if(places.validNumber(n)||!Number.isInteger(n)||n<0||n>4294967295)return false;
   world.seed=1;
   world.selected=generate(1,settings).find(c=>c.site==='City').id;
   delete world.visit;
   return true;
  },
  siteAt:(seed,id)=>generate(seed)[id]?.site,
  initial:()=>({seed:1,selected:null}),
  valid:w=>places.validNumber(w?.seed)&&
   Number.isInteger(w.selected)&&w.selected>=0&&w.selected<count&&
   [w.cleared,w.visited].every(data=>data===undefined||(data&&typeof data==='object'&&!Array.isArray(data)&&
    Object.entries(data).every(([key,value])=>/^\d{1,10}-\d{1,2}$/.test(key)&&
     Number(key.split('-')[1])<count&&value===true))),
  show(world){
   current=world;
   seed.value=world.seed;
   draw();
  }
 };
})();
