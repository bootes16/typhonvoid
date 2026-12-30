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
  City:'M3 21V5h3v4h4V5h4v4h4V5h3v16h-6v-5a3 3 0 0 0-6 0v5Z',
  Cave:'M1 20 5 8l6-5 7 3 5 14h-6l-2-8-4-2-3 4-1 6Z',
  Ruins:'M2 21h20M4 18V8h5v10m6 0v-7l5-2v9M2 5h10l-2-3H3Z'
 };
 const byId=id=>document.getElementById(id);
 const board=byId('world'),seed=byId('seed');
 const glyph=name=>`<path class="glyph ${name}" d="${glyphs[name]}"/>`;
 byId('legend').innerHTML=Object.keys(glyphs).map(name=>
  `<span><svg viewBox="0 0 24 24" aria-hidden="true">${glyph(name)}</svg>${name}</span>`).join('');

 // Keep the map generator independent from character rolls.
 function generate(seedNumber){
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
  return cells.concat(extra);
 }

 let current,cells;
 const describe=c=>[c.code,c.site,c.type].filter(Boolean).join(' · ');
 // Convert odd-row offset coordinates to axial coordinates.
 function hexDistance(a,b){
  const ar=Math.floor(a/columns),br=Math.floor(b/columns);
  const dq=a%columns-Math.floor(ar/2)-(b%columns-Math.floor(br/2));
  const dr=ar-br;
  return Math.max(Math.abs(dq),Math.abs(dr),Math.abs(dq+dr));
 }
 function canMove(id){
  return id!==current.selected&&explorable(cells[id])&&!inBattle()&&
   (game.debug.range===0||hexDistance(current.selected,id)<=game.debug.range);
 }
 function refreshRange(){
  for(const tile of board.children){
   const id=Number(tile.dataset.id);
   const selected=id===current.selected;
   const reachable=canMove(id);
   tile.setAttribute('data-reachable',String(reachable));
   if(explorable(cells[id])||selected)tile.setAttribute('aria-pressed',String(selected));
   if(reachable)tile.setAttribute('tabindex','0');
   else tile.removeAttribute('tabindex');
   tile.setAttribute('aria-disabled',String(!reachable));
  }
 }
 const closed=c=>dungeons.isSite(c.site)&&dungeons.cleared(current,c.id);
 const explorable=c=>c && c.type!=='Water'&&!closed(c);
 function markCleared(id){
  const tile=board.children[id];
  tile.classList.add('cleared');
  tile.removeAttribute('tabindex');
  tile.removeAttribute('aria-pressed');
  tile.setAttribute('role','img');
  tile.setAttribute('aria-label',describe(cells[id])+' · Cleared');
 }
 function select(id,revisit=true){
  if(revisit&&!canMove(id))return;
  current.selected=id;
  refreshRange();
  const {site,type}=cells[id];
  const title=site==='Ruins'?'Ruin':site||type;
  byId('action-tab').textContent=title;
  byId('action-title').textContent=title;
  const landscape=byId('landscape');
  landscape.toggleAttribute('hidden',Boolean(site));
  for(const scene of landscape.querySelectorAll('g[id]')){
   scene.style.display=scene.id==='scene-'+type?'':'none';
  }
  byId('activity').hidden=site==='City';
  byId('shop').hidden=site!=='City';
  if(site==='City')showCity(current.seed);
  if(closed(cells[id])){
   delete current.visit;
   byId('encounter').hidden=true;
   byId('activity').textContent='Dungeon cleared.';
  }else if(dungeons.isSite(site)){
   dungeons.enter(current,cells[id],revisit);
  }else if(site){
   delete current.visit;
   byId('encounter').hidden=true;
   byId('activity').textContent='Dungeon exploration';
  }else{
   travel.show(current,type,revisit);
  }
  renderCombat();
 }
 function draw(){
  cells=generate(current.seed);
  board.innerHTML=cells.map(c=>`<g class="hex ${c.type}" data-id="${c.id}" transform="translate(${c.x} ${c.y})"
    ${explorable(c)?'role="button" tabindex="0"':'role="img"'} aria-label="${describe(c)}">
    <polygon points="0,-28.87 25,-14.43 25,14.43 0,28.87 -25,14.43 -25,-14.43"/>
    ${c.site?'<circle r="18"/>':''}
    <g transform="translate(-12 -12)">${glyph(c.site||c.type)}</g>
   </g>`).join('');
  cells.filter(closed).forEach(c=>markCleared(c.id));
  select(cells[current.selected]&&cells[current.selected].type!=='Water'?current.selected:cells.find(c=>c.site==='City').id,false);
 }
 board.onclick=e=>{
  const tile=e.target.closest('.hex');
  if(tile)select(Number(tile.dataset.id));
 };
 board.onkeydown=e=>{
  if(e.key==='Enter'||e.key===' '){
   e.preventDefault();
   select(Number(e.target.dataset.id));
  }
 };
 seed.oninput=()=>{
  if(!seed.validity.valid || seed.valueAsNumber===current.seed)return;
  delete current.visit;
  current.seed=seed.valueAsNumber;
  current.selected=null;
  draw();
 };
 seed.onblur=()=>{seed.value=current.seed;};
 return {
  markCleared,count,refreshRange,
  siteAt:(seed,id)=>generate(seed)[id]?.site,
  nextRoom(){
   const cell=cells[current.selected];
   if(!dungeons.isSite(cell.site)||closed(cell)||inBattle())return;
   dungeons.enter(current,cell,true);
   renderCombat();
  },
  initial:()=>({seed:42,selected:null}),
  valid:w=>Number.isInteger(w?.seed)&&w.seed>=0&&w.seed<=4294967295&&
   Number.isInteger(w.selected)&&w.selected>=0&&w.selected<count&&
   (w.cleared===undefined||(w.cleared&&typeof w.cleared==='object'&&!Array.isArray(w.cleared)&&
    Object.entries(w.cleared).every(([key,value])=>/^\d{1,10}-\d{1,2}$/.test(key)&&
     Number(key.split('-')[1])<count&&value===true))),
  show(world){
   current=world;
   seed.value=world.seed;
   draw();
  }
 };
})();
