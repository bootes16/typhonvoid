'use strict';
const worldMap=(()=>{
 // World dimensions use the original 7 × 12 region, independent of zoom.
 const largeMap={columns:21,rows:24,regions:[[0,0],[7,0],[14,0],[0,12],[7,12],[14,12]]};
 const chapters={
  1:{columns:14,rows:18,regions:[[0,0],[7,0],[0,12,14]]},
  2:largeMap,
  3:{...largeMap,winter:true}
 };
 const regionSize=84;
 const chapterOf=w=>w.chapter??1;
 // Keep legacy seed-hex keys and local IDs in the first region.
 const key=(w,id=w.selected)=>w.seed+'-'+(chapterOf(w)===1?'':chapterOf(w)+'-')+id;
 function parseKey(value){
  const match=/^([1-9]\d?)-(?:([2-5])-)?(0|[1-9]\d{0,2})$/.exec(value);
  if(!match)return null;
  const seed=Number(match[1]),chapter=Number(match[2]??1),id=Number(match[3]);
  if(!places.validNumber(seed)||!chapters[chapter]||id>=chapters[chapter].regions.length*regionSize)return null;
  return {seed,chapter,id};
 }
 let columns,rows,grid;
 const chapter=document.getElementById('chapter');
 const winterNames={Water:'Frozen water',Mountain:'Snow-covered mountain',Forest:'Snow-dusted forest',Plains:'Snow-dusted plains'};
 const terrainName=c=>c.winter?winterNames[c.type]:c.type;
 const glyphs={
  Ice:'M12 2V22M3.34 7L20.66 17M3.34 17L20.66 7M9 5L12 8 15 5M9 19L12 16 15 19M4.5 11L8.5 10 7.5 6M16.5 18L15.5 14 19.5 13M4.5 13L8.5 14 7.5 18M16.5 6L15.5 10 19.5 11',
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
 const board=byId('world'),seed=byId('seed');
 const glyph=name=>`<path class="glyph ${name}" d="${glyphs[name]}"/>`;
 byId('legend').innerHTML=Object.keys(glyphs).map(name=>
  `<span><svg viewBox="0 0 24 24" aria-hidden="true">${glyph(name)}</svg>${name}</span>`).join('');

 // Keep the map generator independent from character rolls.
 function region(seedNumber,settings,chapterNumber,index){
  const winter=!!chapters[chapterNumber].winter;
  const landTypes=winter?['Mountain','Forest','Plains']:['Mountain','Forest','Plains','Desert','Swamp'];
  const terrain=['Water',...landTypes];
  const [left,top,columns=7]=chapters[chapterNumber].regions[index];
  const count=regionSize,originalCount=70;
  const offset=(chapterNumber-1)*8+index;
  let state=(seedNumber^Math.imul(offset,0x9e3779b1))>>>0;
  function random(){
   state=(Math.imul(1664525,state)+1013904223)>>>0;
   return state/4294967296;
  }
  const pick=list=>list[Math.floor(random()*list.length)];
  function makeCell(id){
   const row=top+Math.floor(id/columns),col=left+id%columns;
   return {id:index*regionSize+id,row,col,winter,region:index,x:27+50*col+25*(row%2),y:31+43.3*row,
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
  // Use the same final 14 cells as the original generator, including on the 14 × 6 strip.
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

 function generate(seedNumber,settings=game.debug,chapterNumber=1){
  return chapters[chapterNumber].regions.flatMap((_,i)=>region(seedNumber,settings,chapterNumber,i));
 }
 let current,cells;
 // Place assignments use independent streams so editing names never moves a site.
 function assignNames(){
  const usedTowns=new Set(),usedMages=new Set();
  chapters[chapterOf(current)].regions.forEach((_,index)=>{
   let n=1+(current.seed-1+13*(index+8*(chapterOf(current)-1)))%32;
   for(let j=0;j<32&&usedMages.has(places.mage(n).name);j++)n=n%32+1;
   usedMages.add(places.mage(n).name);
   let slot=0;
   for(const c of cells.slice(index*regionSize,(index+1)*regionSize)){
    c.placeSeed=n;
    if(c.site==='Town'){
     c.town=places.townRecord(n,slot++,usedTowns);
     usedTowns.add(c.town.name);
    }
   }
  });
 }
 const areaSeed=w=>w.seed+32*(chapterOf(w)-1);
 function placeName(c){
  if(dungeons.isSite(c.site))return places.dungeon(areaSeed(current),c.id,c.site);
  if(c.site==='Mage tower')return 'Tower of '+places.mage(c.placeSeed).name;
  if(c.site==='City')return places.city(c.placeSeed).name;
  if(c.site==='Town')return c.town.name;
  return '';
 }
 const describe=c=>[c.code,placeName(c),c.site,terrainName(c)].filter(Boolean).join(' · ');
 // Convert odd-row offset coordinates to axial coordinates.
 function hexDistance(a,b){
  const ar=cells[a].row,br=cells[b].row;
  const dq=cells[a].col-Math.floor(ar/2)-(cells[b].col-Math.floor(br/2));
  const dr=ar-br;
  return Math.max(Math.abs(dq),Math.abs(dr),Math.abs(dq+dr));
 }
 // Look straight across adjacent water in each of the six axial directions.
 // Water costs nothing, but each land hex uses one step of the movement range.
 function crossings(from,range){
  const targets=new Set();
  const row=cells[from].row,q=cells[from].col-Math.floor(row/2);
  for(const [dq,dr] of [[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,1]]){
   let steps=range;
   for(let n=1;steps>0;n++){
    const r=row+n*dr,col=q+n*dq+Math.floor(r/2);
    if(r<0||r>=rows||col<0||col>=columns)break;
    const id=grid[r*columns+col];
    if(cells[id].type==='Water')continue;
    if(n===1)break;
    targets.add(id);
    steps--;
   }
  }
  return targets;
 }
 const closed=c=>dungeons.isSite(c.site)&&dungeons.cleared(current,c.id);
 const visitKey=id=>key(current,id);
 const visited=id=>current.visited?.[visitKey(id)]===true;
 let acrossWater=new Set();
 function canMove(id){
  if(!cells[id]||id===current.selected||cells[id].type==='Water'||inBattle())return false;
  const distance=hexDistance(current.selected,id);
  return visited(id)||!game.debug.range||distance<=game.debug.range||acrossWater.has(id);
 }
 function hex(c,x,y){
  const snow=c.winter&&(c.type==='Forest'||c.type==='Plains');
  const icon=c.site||(c.winter&&c.type==='Water'?'Ice':c.type);
  return `<g class="hex ${c.type}${c.winter?' winter':''}" data-id="${c.id}" transform="translate(${x} ${y})">
   <polygon points="0,-28.87 25,-14.43 25,14.43 0,28.87 -25,14.43 -25,-14.43"/>
   ${snow?'<path class="snow" d="M-22 7Q-16 4 -6 10T22 6L22 12 0 25 -22 12ZM-18 -14L0 -25 13 -17Q4 -18 -3 -14T-18 -14Z"/>':''}
   ${c.site?'<circle r="18"/>':''}
   <g transform="translate(-12 -12)">${glyph(icon)}</g>
  </g>`;
 }
 function markCleared(id){
  current.visited[visitKey(id)]=true;
 }
 function updateTiles(){
  for(const tile of board.children){
   const id=Number(tile.dataset.id),c=cells[id];
   const selected=id===current.selected;
   const reachable=canMove(id);
   tile.setAttribute('role',c.type==='Water'?'img':'button');
   tile.setAttribute('data-visited',String(visited(id)));
   tile.setAttribute('data-reachable',String(reachable));
   tile.setAttribute('aria-label',describe(c)+(closed(c)?' · Cleared':'')+
    (selected?' · Current location':visited(id)?' · Visited':''));
   if(closed(c))tile.classList.add('cleared');
   if(c.type!=='Water')tile.setAttribute('aria-pressed',String(selected));
   const actionable=reachable||(selected&&hasAction(id));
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
  lore.textContent=lore.hidden?'':places.saying(areaSeed(current),here.id,here.site);
  if(here.site==='Mage tower')byId('landmark-copy').textContent=places.mage(here.placeSeed).text;
  if(here.site==='Farm')byId('landmark-copy').textContent=places.farmLore(areaSeed(current),here.id);
  if(here.site==='Town')byId('landmark-copy').textContent=here.town.text;
  if(here.site==='City')byId('city-arrival').textContent=places.city(here.placeSeed).arrival;
  acrossWater=crossings(here.id,game.debug.range||1);
  updateTiles();
 }
 function hasAction(id){
  return cells[id]?.site||current.visit?.encounter||current.visit?.chest;
 }
 function select(id,revisit=true){
  if(revisit&&id===current.selected&&hasAction(id)){
   byId('action-tab').click();
   return;
  }
  if(revisit&&!canMove(id))return;
  current.selected=id;
  follow(cells[id],!revisit);
  current.visited??={};
  current.visited[visitKey(id)]=true;
  const {site,type}=cells[id];
  const title=site==='Ruins'?'Ruin':site||type;
  byId('action-tab').textContent=site==='Mage tower'?'Tower':title;
  byId('action-tab').title=title;
  byId('action-title').textContent=site?title:terrainName(cells[id]);
  const landscape=byId('landscape');
  landscape.toggleAttribute('hidden',Boolean(site));
  for(const scene of landscape.querySelectorAll('g[id]')){
   scene.style.display=scene.id==='scene-'+type?'':'none';
  }
  showLandmark(site);
  byId('activity').hidden=site==='City'||!!landmarks[site];
  byId('city-arrival').hidden=byId('shop').hidden=site!=='City';
  if(site==='City')showCity(cells[id].placeSeed);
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
  if(revisit&&hasAction(id)){
   byId('action-tab').click();
  }
 }
 function draw(){
  current.chapter??=1;
  chapter.value=String(current.chapter);
  renderBestiary(current.chapter);
  ({columns,rows}=chapters[current.chapter]);
  cells=generate(current.seed,game.debug,current.chapter);
  grid=[];
  for(const c of cells)grid[c.row*columns+c.col]=c.id;
  assignNames();
  resize();
  byId('world-size').textContent=columns+' × '+rows;
  board.innerHTML=cells.map(c=>hex(c,c.x,c.y)).join('');
  current.visited??={};
  // Older saves already contain evidence of visits to some locations.
  for(const c of cells){
   const key=visitKey(c.id);
   if((c.site==='City'&&c.region===0)||current.dungeons?.[key]||current.cleared?.[key])current.visited[key]=true;
  }
  select(cells[current.selected]&&cells[current.selected].type!=='Water'?current.selected:cells.find(c=>c.site==='City').id,false);
 }
 // Pan the SVG viewBox in world units. Resizing never regenerates cells.
 const view={x:0,y:0,width:380,height:539};
 const widthOf=n=>50*n+30;
 const heightOf=n=>Math.ceil(43.3*(n-1)+62);
 const clamp=(n,max)=>Math.max(0,Math.min(max,n));
 function pan(x,y){
  view.x=clamp(x,widthOf(columns)-view.width);
  view.y=clamp(y,heightOf(rows)-view.height);
  board.setAttribute('viewBox',[view.x,view.y,view.width,view.height].join(' '));
 }
 function follow(cell,centre=false){
  const offset=(pos,start,size,margin)=>centre?pos-size/2:
   Math.max(pos-size+margin,Math.min(start,pos-margin));
  pan(offset(cell.x,view.x,view.width,Math.min(78,view.width/2)),
      offset(cell.y,view.y,view.height,Math.min(74,view.height/2)));
 }
 const frame=byId('map-frame');
 const portrait=window.matchMedia?.('(max-width:520px) and (orientation:portrait)');
 // Debug hides the map, so keep the last measured portrait frame for
 // resetting the controls or changing just one dimension on that tab.
 let portraitFrame;
 function resize(){
  const width=frame.clientWidth,height=frame.clientHeight;
  if(portrait?.matches&&width&&height)portraitFrame={width,height};
  if(game.debug.autoView){
   let {viewColumns,viewRows}=debugDefaults;
   if(portrait?.matches&&portraitFrame){
    const {width,height}=portraitFrame;
    const scale=Math.max(.76,Math.min(1.18,width/widthOf(viewColumns)));
    viewColumns=Math.min(columns,14,Math.max(4,Math.floor((width/scale-30)/50+1e-6)));
    viewRows=Math.min(rows,18,Math.max(5,1+Math.floor((height/scale-62)/43.3)));
   }
   Object.assign(game.debug,{viewColumns,viewRows});
   showWindowSettings();
  }
  const {viewColumns,viewRows}=game.debug;
  const w=widthOf(viewColumns),h=heightOf(viewRows);
  byId('view-size').textContent=viewColumns+' columns × '+viewRows+' rows';
  if(portrait?.matches&&width&&height){
   const fit=Math.min(width/w,height/h);
   board.style.width=w*fit+'px';
   board.style.height=h*fit+'px';
  }else{
   frame.style.setProperty?.('--map-ratio',w+' / '+h);
   board.style.width=board.style.height='100%';
  }
  if(view.width===w&&view.height===h)return;
  const cx=view.x+view.width/2,cy=view.y+view.height/2;
  const party=cells[current.selected];
  const visible=party&&Math.abs(party.x-cx)<=view.width/2&&Math.abs(party.y-cy)<=view.height/2;
  view.width=w;
  view.height=h;
  pan(cx-w/2,cy-h/2);
  if(visible)follow(party);
 }
 // A breakpoint can change even when the capped tab width stays the same.
 portrait?.addEventListener?.('change',()=>{
  if(current)resize();
 });
 if(typeof ResizeObserver!=='undefined'){
  new ResizeObserver(()=>{
   if(current&&frame.clientWidth&&frame.clientHeight)resize();
  }).observe(frame);
 }
 byId('locate-party').onclick=()=>follow(cells[current.selected],true);
 // Paint the whole live SVG in world coordinates. Removing the board's
 // screen transform cancels both the current pan and the viewport scale.
 function mapCanvas(){
  const scale=2,canvas=document.createElement('canvas');
  canvas.width=widthOf(columns)*scale;
  canvas.height=heightOf(rows)*scale;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle=getComputedStyle(byId('map')).backgroundColor;
  ctx.fillRect(0,0,canvas.width,canvas.height);
  const toWorld=board.getScreenCTM().inverse();
  for(const shape of board.querySelectorAll('polygon,circle,path')){
   const style=getComputedStyle(shape);
   ctx.setTransform(scale,0,0,scale,0,0);
   const {a,b,c,d,e,f}=toWorld.multiply(shape.getScreenCTM());
   ctx.transform(a,b,c,d,e,f);
   const path=new Path2D(shape.getAttribute('d')||'');
   if(shape.localName==='polygon'){
    for(const point of shape.points)path.lineTo(point.x,point.y);
    path.closePath();
   }else if(shape.localName==='circle'){
    path.arc(shape.cx.baseVal.value,shape.cy.baseVal.value,shape.r.baseVal.value,0,2*Math.PI);
   }
   ctx.lineJoin=style.strokeLinejoin;
   ctx.lineCap=style.strokeLinecap;
   ctx.lineWidth=parseFloat(style.strokeWidth);
   if(style.fill!=='none'){ctx.fillStyle=style.fill;ctx.fill(path);}
   if(style.stroke!=='none'){ctx.strokeStyle=style.stroke;ctx.stroke(path);}
  }
  return canvas;
 }
 byId('export-map').onclick=async()=>{
  const button=byId('export-map'),status=byId('map-export-status');
  const name='Mini-DnD-seed-'+current.seed+'-chapter-'+current.chapter+'.png';
  button.disabled=true;
  status.textContent='';
  try{
   const png=await new Promise(resolve=>mapCanvas().toBlob(resolve,'image/png'));
   if(!png)throw Error();
   downloadSave(png,name);
  }catch{
   status.textContent='Could not export the map. Try again in another browser.';
  }finally{
   button.disabled=false;
  }
 };
 let drag=null,suppressClick=false;
 board.onpointerdown=e=>{
  if(e.button!==0||drag)return;
  suppressClick=false;
  drag={id:e.pointerId,startX:e.clientX,startY:e.clientY,x:view.x,y:view.y,scale:board.getScreenCTM().a};
 };
 board.onpointermove=e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const dx=e.clientX-drag.startX,dy=e.clientY-drag.startY;
  if(!suppressClick){
   if(Math.hypot(dx,dy)<6)return;
   suppressClick=true;
   board.setPointerCapture(e.pointerId);
   board.setAttribute('data-panning','true');
  }
  pan(drag.x-dx/drag.scale,drag.y-dy/drag.scale);
 };
 board.onpointerup=board.onpointercancel=board.onlostpointercapture=e=>{
  // On touch, capture passes from the tapped SVG child to the board.
  if(e.type==='lostpointercapture'&&e.target!==board)return;
  if(drag?.id!==e.pointerId)return;
  drag=null;
  board.removeAttribute('data-panning');
 };
 board.onfocusin=e=>{
  const cell=cells[e.target.dataset.id];
  if(!drag&&cell&&e.target.matches(':focus-visible'))follow(cell);
 };
 chapter.onchange=()=>{
  const next=Number(chapter.value);
  if(inBattle()||!chapters[next]||next===current.chapter)return;
  delete current.visit;
  current.chapter=next;
  current.selected=null;
  draw();
 };
 board.onclick=e=>{
  if(suppressClick){suppressClick=false;return;}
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
  if(!seed.validity.valid || !places.validNumber(seed.valueAsNumber) || seed.valueAsNumber===current.seed)return;
  delete current.visit;
  current.seed=seed.valueAsNumber;
  current.selected=null;
  draw();
 };
 seed.onblur=()=>{seed.value=current.seed;};
 return {
  markCleared,refreshRange,resize,key,parseKey,areaSeed,
  refreshNames(){assignNames();refreshRange();},
  currentMage:()=>places.mage(cells[current.selected].placeSeed),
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
     if(/^\d{1,10}-\d{1,3}$/.test(key)&&!places.validNumber(Number(key.split('-')[0])))delete record[key];
    }
   }
   const n=world.seed;
   if(places.validNumber(n)||!Number.isInteger(n)||n<0||n>4294967295)return false;
   world.seed=1;
   world.selected=generate(1,settings).find(c=>c.site==='City').id;
   delete world.visit;
   return true;
  },
  siteAt:(w,id)=>region(w.seed,siteDefaults,chapterOf(w),Math.floor(id/regionSize))[id%regionSize]?.site,
  initial:()=>({seed:1,chapter:1,selected:null}),
  valid:w=>places.validNumber(w?.seed)&&Number.isInteger(chapterOf(w))&&!!chapters[chapterOf(w)]&&
   Number.isInteger(w.selected)&&w.selected>=0&&w.selected<chapters[chapterOf(w)].regions.length*regionSize&&
   [w.cleared,w.visited].every(data=>data===undefined||(data&&typeof data==='object'&&!Array.isArray(data)&&
    Object.entries(data).every(([k,value])=>parseKey(k)&&value===true))),
  show(world){
   current=world;
   seed.value=world.seed;
   draw();
  }
 };
})();
