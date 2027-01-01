// Map entries reference city and town IDs. Town slots follow hex order.
const places=(()=>{
 const key='mini-dnd.places.v1';
 const validNumber=n=>Number.isInteger(n)&&n>=1&&n<=32;
 const filled=s=>typeof s==='string'&&s.trim().length>0;
 const defaults=JSON.parse(document.getElementById('place-defaults').textContent);
 function validate(data){
  // Older custom city and town files can use the built-in dungeon lists.
  for(const field of ['ruinTypes','historicNames','caveTypes','omens']){
   if(data[field]===undefined)data[field]=defaults[field];
   if(!Array.isArray(data[field])||!data[field].length||!data[field].every(filled))
    throw Error('Check the name list for '+field+'.');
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
  const cities=new Set();
  for(let n=1;n<=32;n++){
   const row=data?.maps?.[n],city=data?.cities?.[row?.city];
   if(!filled(city?.name)||!filled(city.arrival)||cities.has(city.name.trim().toLowerCase()))
    throw Error('Check the city name and arrival text for map '+n+'. Each city needs a unique name.');
   cities.add(city.name.trim().toLowerCase());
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
 let imported=false;
 async function load(){
  if(offline)return;
  try{
   const response=await fetch('places.json',{cache:'no-store'});
   if(!response.ok)throw Error();
   const config=validate(await response.json());
   if(imported)return;
   data=config;
   worldMap.refreshRange();
  }catch{
   if(!imported)document.getElementById('message').textContent='Could not load places.json. Using built-in names.';
  }
 }
 function install(config){
  data=validate(config);
  imported=true;
  worldMap.refreshRange();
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
 function saying(seed,id){
  const {type}=dungeonParts(seed,id,'Ruins');
  const {sayings}=Object.values(data.ruinLore).find(group=>group.types.includes(type));
  // Mix the map and hex separately from the name so edits never move sites.
  let hash=Math.imul(seed,0x9e3779b1)^Math.imul(id+1,0x85ebca6b);
  hash=Math.imul(hash^(hash>>>16),0x7feb352d);
  return sayings[((hash^(hash>>>15))>>>0)%sayings.length];
 }
 return {validNumber,load,install,dungeon,saying,
  city:n=>data.cities[data.maps[n].city],
  town:(n,index)=>data.towns[data.maps[n].towns[index]]
 };
})();
