const $ = selector => document.querySelector(selector)
const visited = new Set(readSetting('read', []).filter(id => collection.some(p => p.id === id)))
const date = new Date()
const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
const daily = collection[day % collection.length]
$('time').textContent = date.toLocaleDateString('en-US', {month:'long',day:'numeric',year:'numeric'})
const token = /[\p{L}\p{M}\p{N}]+(?:[’'][\p{L}\p{M}\p{N}]+)*/gu
const normalize = str => str.toLowerCase().replaceAll('’',"'").replace(/\s+/g,' ').trim()
const vocabulary = new Map(collection.map(p => [p, new Set(p.text.match(token).map(normalize))]))
const linkTo = poem => '#/poem/' + poem.id
// The Nº readers see counts the poems published right now, so it never has gaps.
// The link keeps the poem's permanent id, so a removed poem's link stays dead.
const numberOf = poem => String(collection.indexOf(poem) + 1).padStart(3, '0')
let current, messageTimer

function pick(word, offset) {
  const others = collection.filter(p => p !== current)
  const shared = others.filter(p => vocabulary.get(p).has(word))
  const candidates = shared.length ? shared : others
  const unseen = candidates.filter(p => !visited.has(p.id))
  const pool = unseen.length ? unseen : candidates
  return pool[(seed + offset) % pool.length] || current
}
function toast(text) {
  clearTimeout(messageTimer)
  $('#status').textContent = text
  $('#status').classList.add('show')
  messageTimer = setTimeout(() => $('#status').classList.remove('show'),3000)
}
// All scroll positions share one centered tree. The cover is assembled from
// the top down, and can be taken apart by scrolling back the other way.
const grove = $('aside')
const page = $('#notebook')
const imprint = $('#imprint')
const context = imprint.getContext('2d')
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)')
const clamp = n => Math.max(0,Math.min(1,n))
const ease = n => n*n*(3-2*n)
const phase = (p,a,b) => ease(clamp((p-a)/(b-a)))
let layout, scrollFrame, treeMotion, progress=0, lastTime=0

const mix=(a,b,t)=>a+(b-a)*t

// Measure the actual heading, kerning and all. Two leaves meet the ink
// on opposite strokes of each letter. Only the title is sampled here.
function letterPoints(word,heading){
  const font=getComputedStyle(word)
  const marker=document.createElement('i')
  marker.style.display='inline-block'
  word.append(marker)
  const rect=word.getBoundingClientRect()
  const baseline=marker.getBoundingClientRect().top-rect.top
  marker.remove()
  const plate=document.createElement('canvas')
  const w=plate.width=Math.ceil(rect.width)+16
  const h=plate.height=Math.ceil(rect.height)+16
  const face=plate.getContext('2d')
  face.font=font.fontStyle+' '+font.fontSize+' '+font.fontFamily
  face.letterSpacing=font.letterSpacing
  face.fillText(word.textContent,8,baseline+8)
  const pixels=face.getImageData(0,0,w,h).data
  const range=new Range()
  return [...word.textContent].flatMap((char,index)=>{
    range.setStart(word.firstChild,index)
    range.setEnd(word.firstChild,index+1)
    const bounds=range.getBoundingClientRect()
    const start=bounds.left-rect.left+8
    // Aim for the two sides of a bowl, or the stem and serif of a capital.
    const targets={
      F:[[.22,.69],[.73,.17]], o:[[.14,.51],[.83,.78]],
      u:[[.17,.51],[.8,.86]], n:[[.15,.85],[.79,.46]],
      d:[[.14,.64],[.79,.15]], P:[[.14,.8],[.85,.17]],
      e:[[.16,.66],[.85,.45]], m:[[.15,.82],[.84,.47]],
      s:[[.25,.83],[.76,.45]]
    }
    return (targets[char] || [[.25,.42],[.75,.78]]).map(([u,v])=>{
      const aimX=start+u*bounds.width
      const aimY=8+baseline-(1-v)*rect.height*.68
      let best=Infinity, x=aimX, y=aimY
      for(let i=Math.ceil(start);i<start+bounds.width;i++){
        for(let j=0;j<h;j++){
          if(pixels[(j*w+i)*4+3]<135) continue
          const distance=(i-aimX)**2+(j-aimY)**2
          if(distance<best){best=distance;x=i;y=j}
        }
      }
      return {x:rect.left-heading.left+x-8,y:rect.top-heading.top+y-8}
    })
  })
}

// Spread the detachable leaves over real forks, keeping the paired leaves
// that open poems in place. The twigs vary with the visitor's drawing.
function branchEnds(count){
  const points=[...document.querySelectorAll('#twigs path')].flatMap(path=>{
    const length=path.getTotalLength()
    return [length,length*.48].map(distance=>{
      const end=path.getPointAtLength(distance)
      const near=path.getPointAtLength(distance-8)
      const angle=Math.atan2(end.y-near.y,end.x-near.x)
      return {x:end.x/1254,y:end.y/1254,angle:angle+(distance===length ? 0 : 1.12)}
    })
  })
  const occupied=[...document.querySelectorAll('.tip')].map(tip=>({
    x:parseFloat(tip.style.left)/100,y:parseFloat(tip.style.top)/100
  }))
  const ends=[]
  while(ends.length<count && points.length){
    const scores=points.map(a=>Math.min(...occupied.map(b=>(a.x-b.x)**2+(a.y-b.y)**2)))
    const [point]=points.splice(scores.indexOf(Math.max(...scores)),1)
    occupied.push(point)
    ends.push(point)
  }
  return ends.sort((a,b)=>a.x-b.x)
}

function makeLeaves(title,heading){
  const targets=[...title.children].filter(word=>word.tagName!=='BR')
    .flatMap(word=>letterPoints(word,heading)).sort((a,b)=>a.x-b.x)
  const ends=branchEnds(targets.length)
  let s=137
  const random=()=> (s=s*16807%2147483647)/2147483647
  return ends.map((origin,i)=>{
    const lane=i/(ends.length-1)
    const late=i%2
    return {
      origin,target:targets[i],lane,
      release:.012+.115*lane+late*.065+random()*.037,
      turn:.17+.127*lane+late*.062+random()*.03,
      land:.54+.177*lane+late*.025+random()*.018,
      spin:random()*Math.PI*2,
      length:.021+random()*.014,
      weight:.68+random()*.31,
      fall:.076+random()*.09,
      drift:.085+random()*.14
    }
  })
}

// The stem, curled blade and uninked vein share the branch tips' pen marks.
const blade=new Path2D('M.12 0 C.31 -.31 .58 -.08 1 -.17 Q.85 .03 .72 .08 L.75 .08 Q.42 .28 .12 0Z')
const stem=new Path2D('M0 .04 Q.16 -.02 .37 .01')
const vein=new Path2D('M.16 0 Q.48 .06 .87 -.1 M.34 .01 L.49 -.08 M.52 0 L.64 .064')
function drawLeaf(x,y,length,tilt,roll,opacity){
  context.save()
  context.translate(x,y)
  context.rotate(tilt)
  context.scale(length,length*roll)
  context.globalAlpha=opacity
  context.strokeStyle=context.fillStyle
  context.lineWidth=.032
  context.stroke(stem)
  context.fill(blade)
  context.strokeStyle='#faf6eb'
  context.lineWidth=.024
  context.stroke(vein)
  context.restore()
}

// Ease gusts inward near narrow edges without stopping at a hard boundary.
function insidePage(x,width){
  const inset=Math.min(width*.14,95)
  const edge=d=>inset-(inset-14)*Math.tanh((inset-d)/(inset-14))
  return x<inset ? edge(x) : x>width-inset ? width-edge(width-x) : x
}

function turnLeaves(p,remaining){
  const {leaves,width,height,treeSize,scale,dy,title,heading}=layout
  context.clearRect(0,0,width,height)
  const masks=[]
  const em=heading.height
  const drop=-em*.37*(1-phase(p,.52,.81))
  title.style.transform='translateY('+drop+'px)'
  if(p===0 || p>=.875){
    title.style.maskImage=''
    if(p) return
  }
  const size=treeSize*mix(1,scale,remaining)
  const left=(width-size)/2
  const top=height/2-dy*(1-remaining)-size/2
  const wind=Math.min(width*.62,height)
  for(const leaf of leaves){
    const {origin,target,release,turn,land,spin,lane}=leaf
    const fall=phase(p,release,turn)
    const lift=phase(p,turn,land)
    const settle=phase(p,land-.09,land)
    const soak=phase(p,land-.012,land+.112)
    const startX=left+size*origin.x, startY=top+size*origin.y
    const endX=heading.left+target.x, endY=heading.top+target.y+drop
    // A short pendulum fall, a rising current, then a soft descent from
    // above the type. One continuous path also works in reverse.
    const curl=Math.sin(fall*Math.PI)
    const sweep=Math.sin(lift*Math.PI)
    const flutter=Math.sin(fall*5+lift*8+spin)
    const side=origin.x<.5 ? -1 : 1
    const drift=wind*(leaf.drift*side*fall+curl*.045*flutter)
    const gust=wind*sweep*(.095*Math.cos(4.7*lift+lane*2.4)+.064*Math.sin(spin))
    const rawX=mix(startX+drift,endX,lift)+gust
    const x=mix(rawX,insidePage(rawX,width),fall*(1-settle))
    const crest=Math.min(endY*.69,em*(.44+.26*Math.cos(spin)))
    const y=mix(startY+fall*wind*leaf.fall,endY,phase(p,turn,land-.058))
      -crest*sweep+wind*.025*flutter*sweep
    const align=Math.atan2(Math.cos(origin.angle),Math.sin(origin.angle))
    const tilt=origin.angle+(fall+lift)*Math.PI*side+
      (.76*flutter+.38*Math.sin(spin))*(curl+sweep)+settle*align
    const roll=1-.72*(curl+sweep)*Math.sin(spin+fall*4+lift*7)**2
    const length=mix(size*leaf.length,em*.12,settle)*(1+(.35*curl+.68*sweep))
    const opacity=leaf.weight*(1-phase(p,land+.005,land+.076))
    if(opacity>0) drawLeaf(x-length*.42*settle*Math.cos(tilt),
      y-length*.42*settle*Math.sin(tilt),length,tilt,roll,opacity)
    if(soak>0){
      const radius=em*.74*soak
      masks.push('radial-gradient(circle at '+target.x+'px '+target.y+'px, black '
        +radius*.66+'px, transparent '+radius+'px)')
    }
  }
  if(p>.5) title.style.maskImage=masks.join(',') || 'linear-gradient(transparent,transparent)'
}

let stopMargins
function measureCover(){
  cancelAnimationFrame(scrollFrame)
  scrollFrame=null
  stopMargins?.()
  stopMargins=null
  if(document.body.classList.contains('reading')){
    layout=null
    document.body.classList.remove('unfolded','with-tools')
    return
  }
  grove.style.transform='none'
  const frame=grove.getBoundingClientRect()
  const size=Math.min(innerWidth*.90,innerHeight*.855,1350)
  const resolution=Math.min(devicePixelRatio,2)
  const width=page.clientWidth,height=page.clientHeight
  imprint.width=Math.ceil(width*resolution)
  imprint.height=Math.ceil(height*resolution)
  context.scale(resolution,resolution)
  context.fillStyle='#292821'
  const title=$('h1')
  title.style.transform='none'
  const heading=title.getBoundingClientRect()
  const leaves=motionPreference.matches ? [] : makeLeaves(title,heading)
  heading.y-=page.getBoundingClientRect().top
  stopMargins=drawMargins(width,height,index=>linkTo(pick(null,index+visited.size)))
  layout={
    width,height,treeSize:frame.height,
    dy:innerHeight/2-frame.top-frame.height/2+page.getBoundingClientRect().top,
    scale:size/frame.height,length:$('#unfold').offsetHeight,
    title,heading,leaves
  }
  grove.style.removeProperty('transform')
  progress=clamp(scrollY/layout.length)
  placeCover()
}

function placeCover(){
  const p=motionPreference.matches ? Number(progress>.5) : progress
  const remaining=1-phase(p,0,.69)
  page.style.setProperty('--horizon',layout.height*.078*(1-remaining)+'px')
  page.style.setProperty('--ground',layout.height*.028*(1-remaining)+'px')
  page.style.setProperty('--move-y',layout.dy*remaining+'px')
  page.style.setProperty('--size',1+(layout.scale-1)*remaining)
  page.style.setProperty('--ambient',1-phase(p,0,.17)+phase(p,.82,1))
  const header=phase(p,.8,.985)
  page.style.setProperty('--header-opacity',header)
  page.style.setProperty('--header-y',-24*(1-header)+'px')
  document.body.classList.toggle('with-tools',header>0)
  document.body.classList.toggle('unfolded',p>.5)
  turnLeaves(p,remaining)
  const subtitle=phase(p,.79,.91)
  const action=phase(p,.846,.975)
  $('#cover p').style.opacity=subtitle
  $('#cover p').style.transform='translateY('+-24*(1-subtitle)+'px)'
  $('#today').style.opacity=action
  $('#today').style.visibility=action>0 ? 'visible' : 'hidden'
  $('#today').style.transform='translateY('+-17*(1-action)+'px)'
  $('.arrow').style.translate=-18*(1-action)+'px 0'
}

// Smooth large trackpad and Page Down steps without intercepting native scroll.
function advance(now){
  scrollFrame=null
  if(!layout) return
  const target=clamp(scrollY/layout.length)
  const elapsed=Math.min(50,Math.max(1,now-lastTime))
  lastTime=now
  if(motionPreference.matches || Math.abs(target-progress)<.0007){
    progress=target
  }else{
    progress+=(target-progress)*(1-Math.exp(-elapsed/94))
    scrollFrame=requestAnimationFrame(advance)
  }
  placeCover()
}
window.addEventListener('scroll',()=>{
  closeTools()
  if(layout && !scrollFrame){
    lastTime=performance.now()-12
    scrollFrame=requestAnimationFrame(advance)
  }
},{passive:true})
window.addEventListener('resize',measureCover)
motionPreference.addEventListener('change',measureCover)
document.fonts.ready.then(measureCover)

function showPage() {
  closeTools()
  const tree = $('.tree')
  const before = tree.getBoundingClientRect()
  treeMotion?.cancel()
  const wasReading = document.body.classList.contains('reading')
  $('dialog').close()
  current = collection.find(p => linkTo(p) === location.hash)
  const reading = Boolean(current)
  document.body.classList.toggle('reading', reading)
  for(const selector of ['#cover','.date']) $(selector).hidden = reading
  for(const selector of ['.logo','#reader','footer']) $(selector).hidden = !reading
  document.title = reading ? 'Nº '+numberOf(current)+' · Found Poems' : 'Found Poems'
  if (reading) {
    visited.add(current.id)
    saveSetting('read',[...visited])
    $('#edition').textContent = current === daily ? 'Poem of the day' : 'Found poem'
    $('#number').textContent = 'Nº ' + numberOf(current)
    $('#note').hidden = !current.note
    const verse = $('#verse')
    verse.replaceChildren()
    let count = Math.floor(Math.random()*10000)
    for (const block of current.text.split(/\n\n/)) {
      const paragraph = document.createElement('p')
      let pos = 0
      for (const match of block.matchAll(token)) {
        paragraph.append(block.slice(pos, match.index))
        const a = document.createElement('a')
        a.href = linkTo(pick(normalize(match[0]), ++count))
        a.textContent = match[0]
        paragraph.append(a)
        pos = match.index + match[0].length
      }
      paragraph.append(block.slice(pos))
      verse.append(paragraph)
    }
    verse.focus({preventScroll:true})
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      verse.animate([{opacity:.1,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:480,easing:'ease-out'})
    }
  }
  $('#archive').hidden = visited.size < 2
  window.scrollTo(0,0)
  measureCover()
  if (wasReading !== reading && document.body.dataset.loaded && innerWidth > 760 &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const after = tree.getBoundingClientRect()
    treeMotion=tree.animate([
      {transform:treeOffset(before,after,after.width/tree.offsetWidth)}, {transform:'none'}
    ], {duration:850,easing:'cubic-bezier(.22,.7,.17,1)'})
  }
  document.body.dataset.loaded = 'true'
}
function ripple(event){
  if (!event.detail || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const circle = document.createElement('span')
  circle.className = 'ripple'
  circle.style.left = event.clientX-30+'px'
  circle.style.top = event.clientY-29+'px'
  document.body.append(circle)
  setTimeout(() => circle.remove(),700)
}
function go(poem) {
  history.pushState({trail:true},'',linkTo(poem))
  showPage()
}
history.scrollRestoration = 'manual'
window.addEventListener('popstate',showPage)
$('#today').onclick = () => go(daily)
$('#next').onclick = () => go(pick(null,Math.floor(Math.random()*10000)))
$('#back').onclick = () => {
  if(history.state?.trail) history.back()
  else location.hash = ''
}
document.querySelectorAll('.tip').forEach((tip,i) => {
  tip.onclick = () => {
    if (document.documentElement.classList.contains('opening')) return
    releaseLeaf(tip)
    go(pick(null,i+visited.size))
  }
})
document.addEventListener('click', event => {
  const link = event.target.closest('a')
  if(!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return
  const target = collection.find(p => linkTo(p) === link.getAttribute('href'))
  if(target){
    event.preventDefault()
    if (link.closest('#verse')) ripple(event)
    go(target)
  }
})
showPage()
if (document.documentElement.classList.contains('opening')) drawIntro()
$('#replay').onclick = () => {
  window.scrollTo(0,0)
  measureCover()
  drawIntro()
}
function updateReplay(){
  $('#replay').disabled = motionPreference.matches
}
motionPreference.addEventListener('change', updateReplay)
updateReplay()

const dialog = $('dialog')
const details = $('#details')
function closeTools(){
  const tools=$('#tools')
  if(tools.matches(':popover-open')) tools.hidePopover()
}
function openPanel(title, markup) {
  closeTools()
  $('#dialogTitle').textContent = title
  details.innerHTML = markup
  dialog.showModal()
}
$('#close').onclick = () => dialog.close()
dialog.onclick = event => {
  if(event.target !== dialog) return
  const box = dialog.getBoundingClientRect()
  if(event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close()
}
$('#about').onclick = () => openPanel('Found Poems',`
  <p>Every poem here was written by a person. We leave the names off so you can meet the words first.</p>
  <p>Choose a branch to find a poem. Touch the trunk for today’s selection. Tap any word to follow it into another poem.</p>
  ${$('#hillside').childElementCount ? '<p>There are poems in the hills, the distant trees and the grass, too.</p>' : ''}
  <p>Each visitor gets a different tree. As you read, an archive will appear.</p>
  ${motionPreference.matches ? '' : '<p class="fine">Tap the sun beside the date to watch the tree grow again.</p>'}`)
$('#note').onclick = () => {
  openPanel('Behind the poem','<p style="white-space:pre-wrap"></p>')
  details.firstChild.textContent = current.note
}
$('#who').onclick = () => {
  const poem = current
  if (location.protocol === 'file:') {
    openPanel('Who wrote this?', '<p>The poet chooses whether to reply. Open this page through the local server to leave a request.</p>')
    return
  }
  openPanel('Who wrote this?',`
    <p>You can ask the poet to introduce themselves. They choose whether to reply.</p>
    <form>
      <label for="email">Your email</label>
      <input id="email" type="email" name="email" maxlength="254" placeholder="you@example.com" autocomplete="email" required>
      <p class="fine">This preview saves your email and the poem number in a local inbox. No email will be sent.</p>
      <button type="submit">Leave a request ↗</button>
      <p role="alert"></p>
    </form>`)
  const form = details.querySelector('form')
  form.onsubmit = async event => {
    event.preventDefault()
    const submit = form.querySelector('button')
    submit.disabled = true
    try {
      const res = await fetch('/requests',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:poem.id,email:form.email.value})})
      if(res.status !== 201) throw Error()
      if (form.isConnected) form.replaceWith('Your request is in the local inbox.')
    } catch {
      submit.disabled=false
      form.querySelector('[role=alert]').textContent='Couldn’t save your request. Check that the local server is running.'
    }
  }
}
$('#archive').onclick = () => {
  openPanel('Archive','<input type="search" placeholder="Search by word or line" aria-label="Search by word or line"><div id="results" aria-live="polite"></div>')
  const input = details.querySelector('input')
  function search() {
    const list = $('#results')
    list.replaceChildren()
    for (const poem of collection.filter(p => normalize(p.text).includes(normalize(input.value)))) {
      const a = document.createElement('a')
      a.href = linkTo(poem)
      a.textContent = poem.text.split('\n')[0]
      list.append(a)
    }
    if (!list.children.length) list.textContent = 'No poems found.'
  }
  input.oninput = search
  input.focus()
  search()
}
$('#copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.href)
    toast('Poem link copied')
  } catch {
    openPanel('Poem link','<input readonly aria-label="Poem link">')
    const link = details.firstChild
    link.value=location.href
    link.select()
  }
}

// Filtered, slowly modulated noise creates a breeze. Audio starts on demand only.
let audio
$('#sound').onclick = async () => {
  if(!audio){
    audio = new AudioContext()
    const buffer = audio.createBuffer(1,audio.sampleRate*7,audio.sampleRate)
    const samples = buffer.getChannelData(0)
    for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1
    const wind = audio.createBufferSource()
    wind.buffer=buffer
    wind.loop=true
    const filter=audio.createBiquadFilter()
    filter.type='lowpass'
    filter.frequency.value=530
    const breeze=audio.createOscillator()
    const depth=audio.createGain()
    depth.gain.value=190
    breeze.frequency.value=.075
    breeze.connect(depth).connect(filter.frequency)
    const volume=audio.createGain()
    volume.gain.setValueAtTime(0,audio.currentTime)
    volume.gain.linearRampToValueAtTime(.15,audio.currentTime+1.8)
    wind.connect(filter).connect(volume).connect(audio.destination)
    breeze.start()
    wind.start()
  }
  const enable = $('#sound').getAttribute('aria-pressed') !== 'true'
  if(enable) await audio.resume()
  else await audio.suspend()
  $('#sound').setAttribute('aria-pressed',String(enable))
  $('#soundLabel').textContent = enable ? 'Sound on' : 'Sound off'
  $('#sound').setAttribute('aria-label',$('#soundLabel').textContent)
}
