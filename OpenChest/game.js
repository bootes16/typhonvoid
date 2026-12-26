const $=id=>document.getElementById(id)
function brush(canvas){
 const ctx=canvas.getContext('2d')
 return (x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
}
const ink='#130d26'
function diamond(r,x,y){
 r(x+3,y,10,1,ink)
 for(let i=0;i<12;i++){
  let a=i<4?3-i:i-4
  r(x+a,y+i+1,16-2*a,1,ink)
  r(x+a+1,y+i+1,14-2*a,1,i<4?'#99fff8':'#1185ca')
  r(x+a+1,y+i+1,7-a,1,i<4?'#41e9fa':'#19d3ed')
  let b=i<4?i:Math.floor((11-i)/2)
  r(x+7-b,y+i+1,2+2*b,1,i<4?'#edffff':'#64fff6')
 }
 r(x+7,y+13,2,1,ink)
}
diamond(brush($('icon')),0,0)
function title(){
 const r=brush($('logo')),letters=['0e11111111110e','1e11111e101010','1f10101e10101f','11191915131311','','0f10101010100f','1111111f111111','1f10101e10101f','0f10100e01011e','1f040404040404']
 for(const [offset,size,color] of [[2,1,ink],[0,1,ink],[2,0,'#b34a24'],[0,0,null]]){
 let x=3
 for(let glyph of letters){
 for(let y=0;y<7;y++)for(let i=0;i<5;i++)if(parseInt(glyph.slice(y*2,y*2+2),16)&16>>i)
 r(x+i*3-size,1+y*3-size+offset,3+2*size,3+2*size,color||['#fff7bc','#ffe98b','#ffdb60','#ffcf46','#ffba35','#ffa52b','#ff9326'][y])
 x+=glyph?16:12
 }}
}
title()
function landscape(){
 const c=$('world'),scale=Math.max(2,Math.round(c.clientHeight/300)),w=c.width=Math.ceil(c.clientWidth/scale),h=c.height=Math.ceil(c.clientHeight/scale),r=brush(c),g=Math.round(h*.68)
 let seed=18
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 const sky=c.getContext('2d').createLinearGradient(0,0,0,g)
 ;['#100f32','#25205c','#594092','#c878ad','#ffbb86'].forEach((a,i)=>sky.addColorStop([0,.4,.72,.93,1][i],a))
 r(0,0,w,g,sky)
 for(let i=0;i<w*.45;i++){
 let x=rand()*w,y=rand()*g*.8
 r(x,y,1,1,'#fff8dfaa')
 if(i%14===0){r(x-1,y,3,1,'#fff4ba');r(x,y-2,1,5,'#fff4ba')}
 }
 for(let y=-12;y<=12;y++){
 let a=Math.round(Math.sqrt(144-y*y)),b=9-Math.sqrt(Math.max(0,144-(y+5)**2))
 r(w*.83-a,h*.26+y,Math.max(0,Math.round(a+Math.min(a,b))),1,'#fff4bf')
 }
 for(let i=0;i<22;i++){
 let x=rand()*w,y=h*(.42+rand()*.2)
 for(let j=0;j<6;j++)r(x+rand()*38,y+j*2,10+Math.floor(rand()*40),2,'#ffb9db22')
 }
 for(let k=0;k<3;k++){
 let color=['#624281','#422f71','#261f51'][k]
 for(let x=0;x<w;x++){
 let y=g-h*(.16-k*.045)+Math.sin(x*.043+k*4)*10+Math.sin(x*.092+k)*4+rand()*2
 r(x,y,1,g,color)
 if(k&&rand()<.13)pine(x,y+4,6+rand()*14,color)
 }}
 function pine(x,y,s,color){
 r(x-1,y-s,3,Math.ceil(s),color)
 for(let i=0;i<s*.91;i++){
 let a=Math.floor(i*.16+(i%(s*.19))*.4)
 r(x-a,y-s+i,2*a+1,1,color)
 }}
 for(let i=0;i<w;i+=4)pine(i,g+2,10+rand()*16+Math.pow(Math.abs(i/w-.5)*2,6)*h*.34,'#14142f')
 r(0,g,w,h,'#161026')
 for(let i=0;i<w;i+=2){
 let d=Math.floor(rand()*5)
 r(i,g,2,12+d,'#382040');r(i,g,2,6+d,'#205053');r(i,g,2,3+d/2,'#39956b');r(i,g,2,2,'#85cf75')
 if(rand()<.28)r(i,g-d,1,d+1,'#76bd70')
 for(let j=0;j<4;j++)r(i,g+14+rand()*h*.28,3,2,'#2b1838')
 }
 for(let i=0;i<w/7;i++)r(rand()*w,g-rand()*40,1,1,'#ffda75')
}
landscape();window.addEventListener('resize',landscape)
const tiers=[
 ['Plain Timber','Brown Timber:ad582a','Weathered Grey:818090'],
 ['Painted Timber','Crimson:c63743','Ocean Blue:296cd0','Forest Green:309751'],
 ['Decorated Timber','Royal Violet:8639ae:ffd14a','Scarlet:c32c39:fff5be'],
 ['Two-tone Timber','Sea & Sky:138b92:5255cf','Rose & Plum:ac3061:693190'],
 ...'Rusted Iron/b05230,Iron/656876,Copper/da7748,Steel/839bb2,Brass/d0a03d,Bronze/b26b37,Lead/585674,Pewter/9499a2,Silver/cdddec,Gold/ffc335,Platinum/e4fbff'.split(',').map(s=>{
 const [name,c]=s.split('/')
 return [name,name+':'+c+':9896a9','Gilded '+name+':'+c+':ffc553']
 }),
 ['Precious Alloys','Silver & Gold:d2d8e4:ffbc23','Rose Gold:ff9774:fff1bb'],
 ['Amethyst','Amethyst:783cb0:eeeeff:bd54ff','Violet Gold:672485:ffba26:c767ff'],
 ['Emerald','Emerald:106b57:ffd060:15ff93','Jade:207f77:ddefff:14ff86'],
 ['Sapphire','Sapphire:243fb2:ffca51:249cff','Azure:236ec8:cceeff:234dff'],
 ['Ruby','Ruby:a71c34:ffc328:ff0033','Garnet:7e2245:ffe4da:ff2144'],
 ['Diamond','Diamond:417eaa:fffacc:87ffff','Crown Jewel:702699:ffd147:bcffff']
].map(([name,...styles],i)=>({name,styles,min:[1,5,11][i],max:[5,12,21][i],start:[0,10,50][i]}))
for(let i=3;i<tiers.length;i++){
 const p=tiers[i-1]
 Object.assign(tiers[i],{min:Math.round(p.max*.94),max:Math.ceil(p.max*1.46),start:p.start+Math.round((p.min+p.max)*Math.min(10,4+i*.35)/20)*10})
}
function draw(canvas,style,opened,t){
 const r=brush(canvas),[,base,trim,jewel]=style.split(':'),metal=trim||'edaa39'
 function shade(hex,d){
 return '#'+hex.replace('#','').match(/../g).map(v=>Math.min(255,Math.max(0,parseInt(v,16)+d)).toString(16).padStart(2,'0')).join('')
 }
 function block(x,y,w,h,c,b=1){
 r(x-b,y-b,w+b*2,h+b*2,ink)
 r(x,y,w,h,shade(c,-48));r(x,y,w-1,h-2,shade(c,0))
 r(x,y,w-1,1,shade(c,65));r(x,y,1,h-2,shade(c,35))
 }
 function stud(x,y){r(x,y,3,3,'#522639');r(x,y,2,2,'#fff0ac')}
 canvas.getContext('2d').clearRect(0,0,88,74)
 r(3,66,82,5,'#100c20aa');r(8,64,72,8,'#100c20bb')
 if(opened){
 for(let i=0;i<7;i++)r(9+i*4,11-i,70-i*8,32+i,'#ffed6033')
 block(11,9,66,27,metal,2);block(16,14,56,18,'36172b')
 r(9,30,70,13,'#ffdc58')
 for(let i=0;i<5;i++)diamond(r,10+i*13,24-(i%2)*5)
 }else{
 r(6,27,76,13,ink);r(8,23,72,6,ink);r(11,20,66,5,ink);r(15,18,58,4,ink)
 for(let [x,y,w,h,d] of [[16,20,56,4,30],[12,24,64,5,14],[9,29,70,9,0]])block(x,y,w,h,shade(base,d))
 }
 block(9,41,70,24,base,2)
 for(let i=0;i<3;i++){
 let y=41+8*i
 block(9,y,70,7,t===3&&i===1?trim:base)
 if(t<4){
 for(let j=0;j<5;j++)r(24+(j*19+i*7)%34,y+2+j%3,3+j,1,shade(base,-28))
 }else r(28+i*2,y+1,6,4,shade(base,34))
 }
 block(8,62,72,4,metal)
 for(let x of [13,67]){
 block(x,41,8,24,metal)
 if(!opened){
 let dir=x===13?1:-1
 block(x+4*dir,20,8,5,metal)
 block(x+dir,24,8,5,metal)
 block(x,28,8,10,metal)
 stud(x+2,31)
 }
 stud(x+2,46);stud(x+2,58)
 }
 block(7,38,74,4,metal)
 block(37,36,14,15,'ffbe35',2)
 r(39,37,10,2,'#fff5a8')
 r(42,40,4,4,ink);r(43,44,2,4,ink);r(42,47,4,1,ink)
 if(t>=2)for(let x of [26,61])stud(x,53)
 if(jewel)for(let x of [17,44,71])for(let i=-5;i<=5;i++){
 let w=5-Math.abs(i)
 r(x-w-1,52+i,2*w+3,1,ink);r(x-w,52+i,2*w+1,1,shade(jewel,i<0?55:-30))
 }
}
let save={}
try{save=JSON.parse(localStorage.openChest||'{}')}catch{}
let score=save.score||0,mode=save.mode||(save.story?"story":"normal"),busy=false,pair
let {opened=0,guesses=0,correct=0}=save
let timer,playing=false
$('stats').checked=!!save.stats
const buttons=[...document.querySelectorAll('.chest')]
const pick=a=>a[Math.floor(Math.random()*a.length)]
const format=n=>n.toLocaleString('en-US')
function hud(){
 const i=tiers.findLastIndex(t=>score>=t.start),t=tiers[i],next=tiers[i+1]
 $('total').textContent=format(score)
 $('level').textContent=(i+1)+' · '+t.name
 $('count').textContent=next?format(score)+' / '+format(next.start):'Max tier'
 $('fill').style.width=(next?100*(score-t.start)/(next.start-t.start):100)+'%'
 $('next').textContent=next?'Next tier · '+next.name:'All tiers unlocked'
 for(const id of ['auto','story','normal'])$(id).setAttribute('aria-pressed',mode===id)
 if(!busy){
  $('hint').textContent=!next?'You win, now go get a life':
   mode==='auto'?'Tap either chest to start Auto Story':
   mode==='story'?'Tap either chest for the best reward':'Choose a chest'
 }
 const stats=$('stats').checked
 $('summary').hidden=!stats
 const accuracy=guesses?Math.round(100*correct/guesses)+'%':'—'
 $('summary').textContent=format(correct)+'/'+format(guesses)+' correct · '+accuracy+' · '+format(opened)+' opened'
 try{localStorage.openChest=JSON.stringify({score,mode,opened,guesses,correct,stats})}catch{}
 return i
}
function round(){
 busy=false
 const i=hud(),mixed=i>0&&(score-tiers[i].start<tiers[i-1].max||Math.random()<.35)
 const finished=i===tiers.length-1
 $('hint').classList.toggle('finished',finished)
 if(finished)playing=false
 const lower=!finished&&mixed?pick([0,1]):-1
 pair=buttons.map((b,j)=>{
 const rank=i-Number(j===lower),tier=tiers[rank],style=score&&!finished?pick(tier.styles):tier.styles[j]
 b.className='chest';b.disabled=finished
 b.dataset.name=style.split(':')[0];b.setAttribute('aria-label','Open '+b.dataset.name)
 draw(b.firstElementChild,style,false,rank)
 return {rank,tier,style,roll:tier.min+Math.floor(Math.random()*(tier.max-tier.min+1))}
 })
}
function openChest(j){
 if(busy||buttons[j].disabled)return
 busy=true
 const story=mode!=='normal'
 playing=mode==='auto'
 $('choices').classList.toggle('autoplay',playing)
 if(story&&pair[1-j].tier.max>pair[j].tier.max)j=1-j
 const {rank,tier,style}=pair[j],b=buttons[j]
 const gain=story?tier.max:pair[j].roll
 const other=pair[1-j],missed=story?other.tier.max:other.roll
 opened++
 if(!story){
  guesses++
  if(gain>=missed)correct++
 }
 buttons.forEach(el=>el.disabled=true)
 buttons[1-j].classList.add('dim');b.classList.add('win')
 draw(b.firstElementChild,style,true,rank)
 const prize=document.createElement('div')
 prize.id='reward';prize.textContent='+'+format(gain)
 b.append(prize)
 score+=gain;hud()
 $('hint').textContent='You found '+format(gain)+(gain===1?' gem!':' gems!')
 const lost=document.createElement('div')
 lost.id='missed';lost.textContent=format(missed)
 buttons[1-j].append(lost)
 timer=setTimeout(()=>{
  nextRound()
  if(playing)openChest(pick([0,1]))
 },playing?1000:1650)
}
function nextRound(){
 clearTimeout(timer)
 $('reward')?.remove()
 $('missed')?.remove()
 round()
}
$('stats').onchange=hud
$('reset').onclick=()=>{
 if(opened||score){
  if(!confirm('Start a new game? Your gems and statistics will be cleared.'))return
 }
 playing=false
 score=opened=guesses=correct=0
 nextRound()
}
buttons.forEach((b,i)=>b.onclick=()=>openChest(i))
for(const id of ['auto','story','normal']){
 $(id).onclick=()=>{
  if(mode===id)return
  playing=false
  mode=id
  hud()
 }
}
round()
