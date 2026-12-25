const byId = id => document.getElementById(id)
const board = byId('board')
const levels = [...document.querySelectorAll('.levels button')]
const sizes = document.querySelectorAll('.sizes input')
let cols, rows, size, trim
const step = 30 * Math.sqrt(3)
const colors = ['', '#71caff','#65e2b2','#ffad71','#c7a1ff','#ff778d','#ffdc75']
let cells, difficulty = 0, mines, marked, ended, started, hold, held
function setupGrid() {
  const mobile = innerWidth <= 680
  const selected = document.querySelector('.sizes input:checked').value
  const standard = selected === 'standard'
  const scale = selected === 'extra-large' ? 2 : 1
  cols = standard ? (mobile ? 10 : 18) : (mobile ? 14 : 16)
  const baseSize = (mobile ? 150 : 198) * (standard ? 1 : 2)
  size = baseSize * scale
  rows = Math.ceil(size / cols)
  // Split unused positions between the first and last rows.
  trim = (rows * cols - size) / 2
  const width = (cols + .5) * step
  const baseHeight = Math.ceil(baseSize / cols) * 45 + 18
  const frame = standard ? width : baseHeight * 4 / 5
  const height = baseHeight * scale
  const top = (rows * 45 + 18 - height) / 2
  board.setAttribute('viewBox', [(width-frame)/2, top, frame, height].join(' '))
}

function neighbors(i) {
  i += trim
  const row = Math.floor(i/cols), col = i%cols, shift = row%2 ? 1 : -1
  return [[0,-1],[0,1],[-1,0],[-1,shift],[1,0],[1,shift]]
    .map(([r,c]) => [row+r,col+c])
    .filter(([r,c]) => r>=0 && r<rows && c>=0 && c<cols)
    .map(([r,c]) => r*cols+c-trim)
    .filter(index => index>=0 && index<size)
}

// Local file URLs often block fetch. Keep a playable copy for offline use.
let insults = [
  "failed supernova",
  "cosmic accident",
  "gravitational anomaly",
  "collapsed star with stage fright",
  "rogue asteroid with a fringe",
  "celestial disaster",
  "black hole with dimples",
  "galactic embarrassment",
  "malformed nebula",
  "meteor impact site",
  "space potato in low Earth orbit",
  "rejected planet",
  "cosmic pothole",
  "supermassive disappointment",
  "disturbance in spacetime",
  "reason aliens avoid Earth",
  "double helix tied in a granny knot",
  "Punnett square nobody saw coming",
  "recessive trait that got ambitious",
  "mitochondrion on a tea break",
  "Petri dish with eyebrows",
  "fossil from the Awkward Period",
  "missing link with Wi-Fi",
  "flightless fruit fly in a wind tunnel",
  "cell division that went sideways",
  "tectonic plate with a bad overbite",
  "fault line with a middle part",
  "volcanic eruption in slow motion",
  "sedimentary rock with trust issues",
  "sinkhole in a topographic map",
  "weather balloon mistaken for a person",
  "low-pressure system with high expectations",
  "tornado in a lab coat",
  "chemical spill with cheekbones",
  "noble gas with terrible manners",
  "free radical in need of supervision",
  "precipitate at the bottom of a coffee mug",
  "periodic table missing all the good elements",
  "covalent bond held together by tape",
  "quantum state best left unobserved",
  "particle collision caught on a doorbell camera",
  "vacuum fluctuation with a moustache",
  "standing wave having a bad hair day",
  "friction experiment on a gravel road",
  "rounding error with teeth",
  "statistical outlier even the outliers avoid",
  "bell curve drawn from memory",
  "Venn diagram of two bad decisions",
  "fractal that gets worse when you zoom in",
  "hypothesis rejected by all three reviewers"
]
if (location.protocol !== 'file:') {
  fetch('insults.json')
    .then(response => response.json())
    .then(list => {
      if (Array.isArray(list) && list.length && list.every(item => typeof item === 'string' && item.trim())) insults = list
    })
    .catch(() => console.warn('Using bundled HexSweeper insults.'))
}
const loss = byId('loss')
loss.onclick = () => { loss.hidden = true }

function newGame() {
  setupGrid()
  loss.hidden = true
  clearTimeout(hold)
  started = null
  ended = false
  marked = 0
  byId('time').textContent = '00:00'
  byId('status').textContent = ''
  levels.forEach((button,i)=>button.setAttribute('aria-pressed',i===difficulty))
  mines = Math.round(size*[.10,.15,.20][difficulty])
  const pool = Array.from({length:size},(_,i)=>i)
  cells = pool.map(i=>({near:neighbors(i)}))
  for(let i=0;i<mines;i++) {
    const [index] = pool.splice(Math.floor(Math.random()*pool.length),1)
    cells[index].mine = true
  }
  cells.forEach(cell=>cell.number=cell.near.filter(i=>cells[i].mine).length)
  if(byId('auto').checked) {
    const empty = pool.filter(i=>!cells[i].number)
    const choices = empty.length ? empty : pool
    reveal(choices[Math.floor(Math.random()*choices.length)])
  }
  draw()
}

function reveal(i) {
  const cell = cells[i]
  if(cell.open || cell.flag) return
  cell.open = true
  if(!cell.number && !cell.mine) cell.near.forEach(reveal)
}

function play(i, flag) {
  const cell = cells[i]
  if(ended || cell.open || (!flag && cell.flag)) return
  if(started===null) started = Date.now()
  if(flag) {
    cell.flag = !cell.flag
    marked += cell.flag ? 1 : -1
    if(marked===mines && cells.every(c=>!c.mine || c.flag)) finish(true)
  } else {
    reveal(i)
    if(cell.mine) finish(false)
  }
  draw()
}

function finish(won) {
  ended = true
  if (!won) {
    const phrase = insults[Math.floor(Math.random() * insults.length)]
    byId('quip').textContent = 'Your face is a ' + phrase + '.'
    loss.hidden = false
    byId('quip').focus()
  }
  byId('status').textContent = won ? 'You win! All mines marked.' : 'Game over! You hit a mine.'
  byId('status').style.color = won ? '#64eac7' : '#ff8989'
}

function draw() {
  byId('count').textContent = marked
  byId('total').textContent = '/ '+mines
  board.innerHTML = '<defs><linearGradient id="surface" x2="0" y2="1"><stop stop-color="#305967"/><stop offset="1" stop-color="#234452"/></linearGradient></defs>'
  + cells.map((c,i)=>{
    const position = i + trim
    const row = Math.floor(position/cols)
    const x = step*(position%cols+.5+row%2*.5), y = 29+45*row
    const shown = ended || c.open
    const wrong = ended && c.flag && !c.mine
    const bomb = shown && c.mine
    const icon = bomb ? 'mine' : c.flag ? 'flag' : ''
    const color = wrong || (bomb && !c.flag) ? '#ff8484' : '#ffc365'
    const label = wrong ? 'Incorrect flag' : bomb ? 'Mine' : c.flag ? 'Flagged' : shown ? c.number+' nearby mines' : 'Covered'
    const points = '0,-27.8 24,-13.9 24,13.9 0,27.8 -24,13.9 -24,-13.9'
    return `<g class="tile" data-i="${i}" transform="translate(${x} ${y})" tabindex="0" role="button" aria-label="${label}">
    ${shown?'':`<polygon points="${points}" transform="translate(0 3)" fill="#142f3d"/>`}
    <polygon points="${points}" class="${shown?'':'cover'}" fill="${wrong||c.open&&bomb?'#742e39':'#142732'}" stroke="#203946"/>
    ${icon ? `<use href="#${icon}" x="-12" y="-12" width="24" height="24" color="${color}"/>` : shown && c.number ? `<text y="8" fill="${colors[c.number]}">${c.number}</text>` : ''}
    </g>`
  }).join('')
}

const tile = event => event.target.closest('.tile')
board.onpointerdown = e=>{
  held = false
  const target = tile(e)
  if(target && e.pointerType==='touch') {
    hold = setTimeout(()=>{held=true; play(+target.dataset.i,true)},450)
  }
}
board.onpointerup = board.onpointercancel = board.onpointerleave = ()=>clearTimeout(hold)
board.onclick = e=>{if(!held && tile(e)) play(+tile(e).dataset.i,false)}
board.oncontextmenu = e=>{
  e.preventDefault()
  clearTimeout(hold)
  if(!held && tile(e)) { held=true; play(+tile(e).dataset.i,true) }
}
board.onkeydown = e=>{
  if(tile(e) && ['Enter',' ','f','F'].includes(e.key)) {
    e.preventDefault()
    const i = +tile(e).dataset.i
    play(i,e.key.toLowerCase()==='f')
    board.querySelector('[data-i="'+i+'"]').focus()
  }
}
levels.forEach((button,i)=>button.onclick=()=>{difficulty=i; newGame()})
sizes.forEach(input => input.onchange = newGame)
byId('new').onclick = newGame
setInterval(()=>{
  if(started===null || ended) return
  const seconds = Math.floor((Date.now()-started)/1000)
  byId('time').textContent = [Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':')
},250)
newGame()
