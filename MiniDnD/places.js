// Map entries reference city, mage and town IDs. Town slots follow hex order.
const places=(()=>{
 const key='mini-dnd.places.v1';
 const validNumber=n=>Number.isInteger(n)&&n>=1&&n<=32;
 const filled=s=>typeof s==='string'&&s.trim().length>0;
 const defaults=JSON.parse(document.getElementById('place-defaults').textContent);
 function validate(data){
  // Older custom city and town files can use the built-in dungeon lists.
  for(const field of ['ruinTypes','historicNames','caveTypes','omens','farmLore']){
   if(data[field]===undefined)data[field]=defaults[field];
   if(!Array.isArray(data[field])||!data[field].length||!data[field].every(filled))
    throw Error('Check the name list for '+field+'.');
  }
  data.villages??=defaults.villages;
  if(!Array.isArray(data.villages)||data.villages.length!==32||!data.villages.every(filled)||new Set(data.villages).size!==32)
   throw Error('Provide a distinct village name for each of the 32 seeds.');
  data.farmFood??=defaults.farmFood;
  if(!Array.isArray(data.farmFood)||data.farmFood.length!==data.farmLore.length||
     new Set(data.farmFood.map(f=>f?.name)).size!==data.farmFood.length||
     !data.farmFood.every(f=>filled(f?.name)&&f.name.length<=60&&Number.isSafeInteger(f.price)&&
      f.price>0&&Number.isInteger(f.heal)&&f.heal>0&&f.heal<=100))
   throw Error('Provide one distinct food with a price and healing amount per farm description.');
  // Older food lists have no bakery flags. Match their goods by name.
  const marked=data.farmFood.some(f=>f.bakery===true);
  data.farmFood=data.farmFood.map(({name,price,heal,bakery})=>({name,price,heal,type:'food',
   bakery:marked?bakery===true:defaults.farmFood.some(f=>f.name===name&&f.bakery)}));
  data.caveLore??=defaults.caveLore;
  for(const omen of data.omens){
   const lines=data.caveLore[omen];
   if(!Array.isArray(lines)||!lines.length||!lines.every(filled))
    throw Error('Add sayings for '+omen+' in caveLore.');
  }
  data.ruinLore??=defaults.ruinLore;
  const assigned=new Set();
  for(const group of Object.values(data.ruinLore)){
   if(!Array.isArray(group?.types)||!Array.isArray(group.sayings)||
      !group.sayings.length||!group.sayings.every(filled))
    throw Error('Each ruin class needs types and sayings.');
   for(const type of group.types){
    if(assigned.has(type))throw Error('A ruin type can belong to only one class.');
    assigned.add(type);
   }
  }
  if(data.ruinTypes.some(type=>!assigned.has(type)))throw Error('Assign each ruin type to a class in ruinLore.');
  data.townLore??=defaults.townLore;
  for(const id of Object.keys(data.towns??{})){
   if(!filled(data.townLore[id]))throw Error('Add a townLore description for town '+id+'.');
  }
  data.mages??=defaults.mages;
  const namesInUse=new Set([...lootPool,manaPotion].map(item=>item.name));
  for(const [id,mage] of Object.entries(data.mages)){
   mage.scroll??=defaults.mages[id]?.scroll;
   const fallback=defaults.mages[id]??defaults.mages[1];
   mage.potions??=fallback.potions;
   mage.imbues??=fallback.imbues;
   if(!Array.isArray(mage.potions)||mage.potions.length!==2||new Set(mage.potions).size!==2||
      mage.potions.some(n=>!goods.some(g=>g.name===n&&g.type==='potion'&&!towerBasics.includes(g)))||
      !Array.isArray(mage.imbues)||![2,3].includes(mage.imbues.length)||
      new Set(mage.imbues).size!==mage.imbues.length||
      mage.imbues.some(k=>typeof k!=='string'||!Object.hasOwn(imbues,k)))
    throw Error('Check potions and imbues for mage '+id+'.');
   const g=mage.scroll;
   const range=(n,max)=>Number.isInteger(n)&&n>0&&n<=max;
   if(g?.type!=='scroll'||!filled(g.name)||g.name.length>60||namesInUse.has(g.name)||
      !range(g.price,999999)||!range(g.dc,20)||
      [g.heal,g.spell,g.stat].filter(v=>v!==undefined).length!==1||
      !(range(g.heal,100)||typeof g.spell==='string'&&/^[1-9]d(?:4|6|8|10|12|20)(?:[+]\d{1,2})?$/.test(g.spell)||
        ['STR','DEX','CON','INT'].includes(g.stat)&&range(g.bonus,10))||
      (g.chain!==undefined&&(!g.spell||typeof g.chain!=='boolean')))
    throw Error('Invalid or duplicate signature scroll for mage '+id+'.');
   namesInUse.add(g.name);
  }
  const cities=new Set();
  for(let n=1;n<=32;n++){
   const row=data?.maps?.[n],city=data?.cities?.[row?.city];
   if(!filled(city?.name)||!filled(city.arrival)||cities.has(city.name.trim().toLowerCase()))
    throw Error('Check the city name and arrival text for map '+n+'. Each city needs a unique name.');
   cities.add(city.name.trim().toLowerCase());
   row.mage??=defaults.maps[n].mage;
   const mage=data.mages[row.mage];
   if(!filled(mage?.name)||!filled(mage?.text))
    throw Error('Check the mage name and description for map '+n+'.');
   const names=Array.isArray(row?.towns)?row.towns.map(id=>data.towns?.[id]):[];
   if(names.length!==6||!names.every(filled)||new Set(names.map(s=>s.trim().toLowerCase())).size!==6)
    throw Error('Map '+n+' needs six distinct town names.');
  }
  return data;
 }
 let data=validate(defaults);
 const offline=typeof location==='undefined'||location.protocol==='file:';
 if(offline){
  try{
   const saved=localStorage.getItem(key);
   if(saved)data=validate(JSON.parse(saved));
  }catch{} // Direct file access may disallow storage.
 }
 // A running character may still hold or know a spell from the previous file.
 function apply(config){
  const old=data;
  data=config;
  if(!game.roster.every(validPack)){
   data=old;
   throw Error('The new file removes a spell or food this party uses.');
  }
  worldMap.refreshNames();
  renderPack();
  renderCombat();
 }
 let imported=false;
 async function load(){
  if(offline)return;
  try{
   const response=await fetch('places.json',{cache:'no-store'});
   if(!response.ok)throw Error();
   const config=validate(await response.json());
   if(imported)return;
   apply(config);
  }catch{
   if(!imported)document.getElementById('message').textContent='Could not load places.json. Using built-in names.';
  }
 }
 function install(config){
  apply(validate(config));
  imported=true;
  if(offline){
   try{
    localStorage.setItem(key,JSON.stringify(data));
    return 'Place names saved in this browser.';
   }catch{}
  }
  return 'Place names loaded for this session.';
 }
 // Independent of terrain rolls. The stride permutes the 576 default pairs
 // without repeating one within an 84-hex map.
 function dungeonParts(seed,id,site){
  const cave=site==='Cave';
  const types=cave?data.caveTypes:data.ruinTypes;
  const names=cave?data.omens:data.historicNames;
  const offset=Math.imul(seed,0x9e3779b1)>>>0;
  const pair=(offset+id*197)%(types.length*names.length);
  return {type:types[Math.floor(pair/names.length)],name:names[pair%names.length]};
 }
 function dungeon(seed,id,site){
  const {type,name}=dungeonParts(seed,id,site);
  return type+(site==='Cave'?' of the ':' of ')+name;
 }
 function saying(seed,id,site){
  const {type,name}=dungeonParts(seed,id,site);
  const sayings=site==='Cave'?data.caveLore[name]:
   Object.values(data.ruinLore).find(group=>group.types.includes(type)).sayings;
  return localLine(seed,id,sayings);
 }
 function localLine(seed,id,lines){
  // Mix the map and hex separately from the name so edits never move sites.
  let hash=Math.imul(seed,0x9e3779b1)^Math.imul(id+1,0x85ebca6b);
  hash=Math.imul(hash^(hash>>>16),0x7feb352d);
  return lines[((hash^(hash>>>15))>>>0)%lines.length];
 }
 return {validNumber,load,install,dungeon,saying,
  village:seed=>data.villages[seed-1],
  produce:()=>data.farmFood.filter(f=>!f.bakery),
  bakedGoods:()=>data.farmFood.filter(f=>f.bakery),
  food:name=>data.farmFood.find(f=>f.name===name),
  farmFood:(seed,id)=>localLine(seed,id,data.farmFood),
  farmLore:(seed,id)=>localLine(seed,id,data.farmLore),
  scrolls:()=>Object.values(data.mages).map(m=>m.scroll),
  mage:n=>data.mages[data.maps[n].mage],
  city:n=>data.cities[data.maps[n].city],
  townRecord(n,index,used){
   const preferred=data.maps[n].towns[index];
   const ids=Object.keys(data.towns),start=ids.indexOf(String(preferred));
   for(let i=0;i<ids.length;i++){
    const id=ids[(start+i)%ids.length];
    if(!used.has(data.towns[id]))return {name:data.towns[id],text:data.townLore[id]};
   }
   return {name:data.towns[preferred],text:data.townLore[preferred]};
  }
 };
})();
