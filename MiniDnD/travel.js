'use strict';
const travel=(()=>{
 const hexKey=world=>worldMap.key(world);
 function clearHex(world){
  world.cleared??={};
  world.cleared[hexKey(world)]=true;
 }
 const terrain={
  Plains:['the rolling grasslands','the wide fields of wild rye','the low, grassy hills','the meadows along the old drove road'],
  Mountain:['the jagged peaks','the high passes','the steep slopes of loose shale','the granite ridges'],
  Forest:['the ancient oak woods','the dark stands of pine','the ferny woodland hollows','the birch groves'],
  Desert:['the copper dunes','the salt flats','the sunbaked badlands','the dry riverbeds'],
  Swamp:['the flooded cypress groves','the reed beds','the misty fens','the blackwater marshes']
 };
 // Weather phrases follow "in". Terrain phrases include their own article.
 const winterTerrain={
  Plains:['the frost-speckled fields','the patchy snow on the grasslands','the frozen meadows','the windswept stubble'],
  Forest:['the snow-dusted pines','the frosty woods','the birches under a dusting of snow','the ice-rimmed thickets'],
  Mountain:['the snowbound pass','the white peaks','the deep drifts along the ridge','the snowfields above the tree line']
 };
 const winterWeather=['a light snowfall','a bitter north wind','the pale winter sun','a flurry of snow',
  'the still air after a blizzard','a freezing fog','the blue light of dawn','the last light of a short day'];
 const mildWeather=['clear morning light','a cool breeze','the still air of a hot afternoon',
  'a fine drizzle','a gusty west wind','the grey light of an overcast sky',
  'a thin morning haze','the first chill of evening'];
 const templates=[
  'You cross {terrain} in {weather}. The only tracks you find are your own.',
  'In {weather}, you follow an old trail through {terrain}. It takes you safely to the other side.',
  'A raven keeps you company for a mile in {weather}, then wheels away. You have {terrain} to yourself again.',
  'You stop to tighten a bootlace in {weather}. It proves the only delay on your way through {terrain}.',
  'In {weather}, you take the long way through {terrain}. You reach the far side without drawing your blade.',
  'You make good time through {terrain} in {weather}. For once, the map is right.',
  'An old cairn marks your way through {terrain}. You add a stone in {weather} and walk on undisturbed.',
  'In {weather}, you pause to listen. Nothing stirs in {terrain}, and you pass in peace.',
  'You spend a quiet hour in {weather}, picking your way through {terrain} and humming an old tavern song.',
  'The trail forks in {terrain}. In {weather}, you choose the narrower path and find it clear all the way.',
  'In {weather}, you spot a patch of red ahead. Just a scrap of cloth on a stick. The rest of {terrain} is quiet.',
  'You count a hundred paces in {weather}, lose count, and start again. The miles through {terrain} slip by quietly.',
  'A weathered sign points the way through {terrain}. In {weather}, you follow its advice and meet no trouble.',
  'In {weather}, the last traces of a cart track fade away. You cross the rest of {terrain} without seeing a soul.',
  'You eat a heel of bread as you walk through {terrain} in {weather}. Nothing interrupts your meal.',
  'In {weather}, you find the cold ashes of a campfire. Whoever passed through {terrain} is long gone.',
  'You keep an easy pace in {weather}. By the time you leave {terrain}, you have learned a new tune on your whistle.',
  'A squeak follows you through {terrain} in {weather}. A dab of grease on a buckle restores the peace.',
  'In {weather}, you trace your route through {terrain} on the map. The way ahead is as quiet as the way behind.',
  'You pass a milestone worn smooth by time. In {weather}, the walk through {terrain} feels shorter than you expected.',
  'In {weather}, a lone hawk circles above {terrain}. It finds nothing worth a closer look. Neither do you.',
  'You take a moment in {weather} to shift the weight of your pack. The rest of your passage through {terrain} is easy.',
  'The path winds through {terrain} in {weather}. Around each bend lies another quiet stretch of trail.',
  'In {weather}, you catch yourself talking aloud. Nothing in {terrain} answers back.',
  'You follow a line of small white stones through {terrain}. In {weather}, they lead you safely onward.',
  'In {weather}, you find an old horseshoe half buried beside the trail. You leave it for luck and cross {terrain} in peace.',
  'You practise a few knots as you walk in {weather}. By the far edge of {terrain}, you have mastered three.',
  'Your flask gives a soft slosh with every step. In {weather}, it is the only sound you hear in {terrain}.',
  'In {weather}, you find a sheltered spot for a brief rest. You leave {terrain} refreshed and unchallenged.',
  'You watch for movement in {terrain} as you walk in {weather}. The only thing that moves is a loose strap on your pack.',
  'In {weather}, you recall a warning about {terrain} from an innkeeper. Today at least, the tale seems tall.',
  'You pencil a single word beside {terrain} on your map after a peaceful crossing in {weather}. “Quiet.”'
 ];
 const roll=list=>Math.floor(Math.random()*list.length);
 const inRange=(n,list)=>Number.isInteger(n)&&n>=0&&n<list.length;
 function show(world,type,revisit){
  const panel=document.getElementById('encounter');
  const activity=document.getElementById('activity');
  if(treasure.enter(world,revisit)){
   panel.hidden=activity.hidden=true;
   return;
  }
  const weather=world.chapter===3?winterWeather:mildWeather;
  const places=world.chapter===3?winterTerrain[type]:terrain[type];
  let visit=world.visit;
  if(revisit||!visit||visit.type!==type||!inRange(visit.place,places)||
     !inRange(visit.weather,weather)||!inRange(visit.text,templates)){
   const skip=game.debug.skipCleared&&world.cleared?.[hexKey(world)];
   visit=world.visit={type,encounter:!skip&&Math.random()*100<game.debug.chance,
    weather:roll(weather),place:roll(places),text:roll(templates)};
  }
  panel.hidden=!visit.encounter;
  activity.hidden=!!visit.encounter;
  if(!visit.encounter){
   if(revisit&&treasure.discover(world)){
    activity.hidden=true;
    return;
   }
   activity.textContent=templates[visit.text].replace('{terrain}',places[visit.place]).replace('{weather}',weather[visit.weather]);
   return;
  }

  // Reuse the Bestiary for habitats, group sizes and combat stats.
  const maxXP=(world.chapter??1)===1?monsters.find(m=>m.name==='Wolf').xp:Infinity;
  const pool=monsters.filter(m=>m.terrain.includes(type)&&m.xp<=maxXP);
  const monster=pool.find(m=>m.name===visit.monster) || pool[roll(pool)];
  const [min,max=min]=monster.count.split(/[–-]/).map(Number);
  if(visit.monster!==monster.name || !Number.isInteger(visit.count) ||
     visit.count<min || visit.count>max){
   delete visit.fight;
   visit.monster=monster.name;
   visit.count=min+Math.floor(Math.random()*(max-min+1));
  }

 }
 return {show,clearHex};
})();
