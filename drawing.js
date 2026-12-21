// A per-browser seed keeps the same tree between visits.
function readSetting(key, fallback) {
  try { return JSON.parse(localStorage.getItem('found.' + key)) ?? fallback }
  catch { return fallback }
}
function saveSetting(key, value) {
  try { localStorage.setItem('found.' + key, JSON.stringify(value)) }
  catch { /* Visits still work when storage is disabled. */ }
}
const seed = readSetting('seed', Math.floor(Math.random() * 2147483646) + 1)
saveSetting('seed', seed)

function illustrate() {
  let s = seed
  const random = () => (s = s * 16807 % 2147483647) / 2147483647
  const vary = n => (random() - .5) * n
  const svg = (root, name, attrs) => {
    const item = document.createElementNS('http://www.w3.org/2000/svg', name)
    for (const [key, value] of Object.entries(attrs)) item.setAttribute(key, value)
    root.append(item)
    return item
  }
  const sun = document.querySelector('#sun')
  svg(sun,'path',{d:'M20 11C33 10 32 29 20 29C8 29 9 11 21 11Z'})
  for(let i=0;i<22;i++) {
    svg(sun,'path',{d:'M20 8L'+(20+vary(1.8))+' '+(i%2 ? 4 : 1),transform:'rotate('+(i*360/22+vary(4))+' 20 20)'})
  }

  // Branches begin on specific limbs of the illustration. Each fork tapers.
  const twigs = document.querySelector('#twigs')
  function branch(x,y,angle,length,depth,origin) {
    const n = Math.ceil(length / 14)
    let d = 'M'+x+' '+y
    for(let i=0;i<n;i++) {
      angle += vary(.43)
      x += Math.cos(angle) * length/n
      y += Math.sin(angle) * length/n
      d += 'L'+x+' '+y
      if (depth && i===Math.floor(n*.48)) branch(x,y,angle+(random()<.5?-1:1)*(.52+random()*.64),length*.55,depth-1,origin)
    }
    svg(twigs,'path',{d,'stroke-width':.9+depth*.48,pathLength:1,'data-depth':depth,'data-origin':origin})
    return {x,y,d,angle}
  }

  const anchors = [
    [153,900,2.22,93,'M495 766Q449 808 402 802Q350 833 279 808Q221 804 153 900'],
    [140,638,-2.36,110,'M456 666Q398 666 367 710Q300 725 242 681Q181 660 140 638'],
    [357,440,-2.15,98],
    [433,294,-1.53,122,'M650 549Q627 528 606 528Q585 487 542 479Q533 427 504 423Q448 365 433 294'],
    [785,163,-1.13,99,'M781 395Q792 369 725 349L713 298Q711 283 752 256Q799 194 785 163'],
    [1017,255,-.63,149],
    [1106,390,-.22,112,'M809 515Q835 464 880 490Q948 498 1008 432Q1041 405 1084 409L1106 390'],
    [1012,550,.4,147],
    [952,645,1.01,107,'M760 632Q802 616 828 623Q874 581 909 619L952 645'],
    [538,538,-2.68,101,'M705 586Q666 582 650 549Q603 505 538 538'],
    [974,669,1.1,80], [710,286,-1.64,116],
    [327,641,-1.67,114], [499,773,2.1,128],
    [820,363,-1.05,128,'M756 473L785 401Q813 383 820 363']
  ]
  const tips = document.querySelector('#tips')
  const trails = document.querySelector('#trails')
  // Carry the target along each natural fork, not just the last few twigs.
  const forks = {
    0: 'M655 764Q553 733 495 766 M496 767Q444 800 331 890 M292 810Q187 772 47 847 M558 755L532 875',
    1: 'M650 739Q602 693 534 708L456 666 M210 672Q138 688 58 739 M457 665Q347 655 201 565',
    3: 'M739 619Q670 591 650 549 M481 393Q358 310 231 270 M537 477Q427 453 353 437L215 382 M351 438L292 486',
    4: 'M751 484L781 395 M729 349Q626 305 629 104 M628 312L546 293 M787 174L753 22',
    6: 'M765 566L809 515 M916 485L1064 553L1174 564 M981 455L1196 483 M918 474L1091 356 M1114 394L1193 326',
    8: 'M703 659L760 632 M952 645Q1035 664 1133 740 M676 737L791 748 M932 643L986 694',
    9: 'M529 544L403 573 M548 540L678 570 M536 450L605 339',
    14:'M792 398L950 354 M768 454L647 402'
  }
  const crown='M809 374L827 314Q906 238 1065 251L1205 158 M961 264L1170 124 M827 313Q890 234 919 131L993 40 M901 185L1046 90'
  const extra = random()<.5 ? 9 : 14
  anchors.forEach(([x,y,angle,length,limb],i)=>{
    const interactive = limb && (i<9 || i===extra)
    if(!interactive && random()<.46) return
    const end = branch(x,y,angle+vary(.53),length*(.7+.42*random()),2,[x,y])
    if(!interactive) return
    const button = document.createElement('button')
    button.className='tip'
    button.dataset.origin=[x,y]
    button.style.cssText='left:'+end.x/12.54+'%;top:'+end.y/12.54+'%;--angle:'+end.angle+'rad;--delay:'+(-random()*5)+'s'
    button.setAttribute('aria-label','Find a poem on branch '+(tips.children.length+1))
    tips.append(button)

    // The stem begins at the endpoint, even as the leaves turn in the breeze.
    const stem = svg(button,'svg',{viewBox:'-36 -36 72 72','aria-hidden':'true'})
    const pair = svg(stem,'g',{})
    svg(pair,'path',{d:'M-3 0Q6 2 16 -5 M4 0Q8 1 11 6',fill:'none','stroke-width':1.3})
    svg(pair,'path',{d:'M9 -2C12 -12 24 -7 32 -15Q29 -4 22 -1L24 -1Q18 3 9 -2M10 5Q17 1 22 10L21 9L26 16Q11 16 10 5Z','stroke-width':.8,fill:'currentColor'})
    svg(pair,'path',{d:'M10 -2Q20 -3 28 -11 M11 5L22 13 M14 -3L19 -6 M15 8L19 9',stroke:'#faf6eb','stroke-width':1.2})

    // Larger invisible strokes let a finger travel along a branch to the same poem.
    const route = limb + end.d.slice(end.d.indexOf('L'))
    const reach=route+forks[i]+(i===(extra===14 ? 14 : 4) ? crown : '')
    const hit = svg(trails,'path',{d:reach,class:'limb'})
    for(const target of [hit,button]){
      target.onpointerenter=()=>button.classList.add('lit')
      target.onpointerleave=()=>button.classList.remove('lit')
    }
    hit.onclick=()=>button.click()
  })
  const trunk=svg(trails,'path',{
    d:'M694 1091C711 1009 745 972 778 925Q823 854 713 795Q667 773 670 733Q671 693 728 628L772 554L752 475',
    class:'limb trunk'
  })
  trunk.onclick=()=>document.querySelector('#today').click()

  const leaves = document.querySelector('#leaves')
  for(const [x,y] of [[12,28],[37,67],[2,44],[84,58],[99,37],[26,24],[74,54]]) {
    const leaf = svg(leaves,'svg',{viewBox:'0 0 24 18',width:8+random()*10,class:'leaf',
      style:'left:'+x+'%;top:'+y+'%;--duration:'+(13+random()*12)+'s;--delay:'+(-random()*24)+'s'})
    svg(leaf,'path',{d:'M1 16Q8 9 12 8M4 13Q5 5 14 6Q20 5 23 2Q20 14 4 13Z'})
  }
}
illustrate()

function drawPaper(){
  const canvas=document.querySelector('#paper')
  const ctx=canvas.getContext('2d')
  const w=canvas.width=innerWidth, h=canvas.height=innerHeight
  const paper=ctx.createImageData(w,h)
  for(let i=0;i<paper.data.length;i+=4){
    const c=255-16*Math.random()**3
    paper.data[i]=c
    paper.data[i+1]=c
    paper.data[i+2]=c-1
    paper.data[i+3]=255
  }
  ctx.putImageData(paper,0,0)
  ctx.strokeStyle='rgba(88,66,28,.11)'
  ctx.lineWidth=.7
  for(let i=0;i<w*h/270;i++){
    const x=Math.random()*w, y=Math.random()*h
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(x+Math.random()*5-2.5,y+Math.random()*5-2.5)
    ctx.stroke()
  }
}
drawPaper()
let resizeTimer
addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(drawPaper,180)})

// Reveal the original pen strokes in order of travel from the roots. On a
// coarse grid, following ink is fast and crossing a gap in the paper is slow.
// A bucket queue is sufficient because the edge costs are small integers.
function travelTimes(pixels, size) {
  const stride = 3
  const n = size / stride
  const cost = new Uint8Array(n*n).fill(32)
  for(let i=0;i<size*size;i++){
    const tone = pixels[i*4+1]
    if(tone>248) continue
    const x = ((i%size)/stride)|0, y = (i/(size*stride))|0
    const weight = tone<184 ? 2 : tone<225 ? 3 : tone<241 ? 7 : 18
    const index = y*n+x
    cost[index] = Math.min(cost[index],weight)
  }
  const root = 360*n+230
  const times = new Uint16Array(n*n).fill(65535)
  const queue = [[root]]
  times[root] = 0
  const directions = [1,-1,n,-n,n+1,n-1,1-n,-1-n]
  for(let t=0;t<queue.length;t++){
    if(!queue[t]) continue
    for(const index of queue[t]){
      if(times[index]!==t) continue
      const x=index%n
      for(let j=0;j<8;j++){
        const next=index+directions[j]
        if(next<0 || next>=times.length || Math.abs(next%n-x)>1) continue
        let step = cost[next]
        if(next>n*325) step = Math.ceil(step*.4)
        const arrival=t+step+(j>=4 ? Math.ceil(step*.4) : 0)
        if(arrival >= times[next]) continue
        times[next]=arrival
        if (!queue[arrival]) queue[arrival]=[]
        queue[arrival].push(next)
      }
    }
  }
  // Exclude disconnected flecks from the duration, but let them come in last.
  let total=0
  const distribution = new Uint32Array(queue.length)
  cost.forEach((c,i)=>{
    if(c<=7){distribution[times[i]]++;total++}
  })
  let last=0
  for(let count=0;count<total*.995;last++) count+=distribution[last]
  return (x,y)=>Math.min(1,times[Math.floor(y/stride)*n+Math.floor(x/stride)]/last)
}

function prepareInk(image,canvas) {
  const size = 1254
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d',{willReadFrequently:true})
  // The tree art is a transparent PNG (black ink, alpha = darkness). Analyse it
  // over the near-white it was drawn on so the stroke-order maths sees the same
  // pixels as before.
  ctx.fillStyle = '#fefefe'
  ctx.fillRect(0,0,size,size)
  ctx.drawImage(image,0,0,size,size)
  const original = ctx.getImageData(0,0,size,size)
  const timeAt = travelTimes(original.data,size)
  // The reveal frame starts fully transparent and gains black ink with the same
  // alpha as the art, so it never needs blending to hide a white background.
  const frame = ctx.createImageData(size,size)
  const drawn = new Uint32Array(frame.data.buffer)
  const inkAt = i => (Math.round((254-original.data[i*4])*255/254) << 24) >>> 0
  const steps = Array.from({length:361},()=>[])
  for(let i=0;i<size*size;i++){
    if(original.data[i*4+1]>246) continue
    const x=i%size, y=Math.floor(i/size)
    // Break the front of each stroke slightly, as if the nib skipped.
    const moment=timeAt(x,y)*358 + (i%7)*.33
    steps[Math.floor(moment)].push(i)
  }
  let step=0
  function paint(progress){
    while(step<=progress*360 && step<steps.length){
      for(const i of steps[step]) drawn[i]=inkAt(i)
      step++
    }
    ctx.putImageData(frame,0,0)
  }
  return {paint,timeAt}
}

function treeOffset(from,to,scale){
  const x = from.left - to.left + (from.width-to.width)/2
  const y = from.top - to.top + (from.height-to.height)/2
  return 'translate('+x/scale+'px,'+y/scale+'px) scale('+from.width/to.width+')'
}

function releaseLeaf(tip){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const leaf = tip.firstChild.cloneNode(true)
  const box = tip.getBoundingClientRect()
  leaf.classList.add('loose')
  leaf.style.left=box.left+box.width/2+'px'
  leaf.style.top=box.top+box.height/2+'px'
  leaf.style.translate='-50% -50%'
  leaf.style.setProperty('--angle',tip.style.getPropertyValue('--angle'))
  document.body.append(leaf)
  const drift = leaf.animate([
    {offset:0,rotate:'0deg',opacity:1},
    {offset:.36,rotate:'-85deg',translate:'-92px 36px',opacity:.9},
    {offset:.7,rotate:'25deg',translate:'-52px 100px',opacity:.65},
    {offset:1,rotate:'-55deg',translate:'-125px 143px',opacity:0}
  ], {duration:1650,easing:'ease-in-out'})
  drift.onfinish=()=>leaf.remove()
}

async function drawIntro(){
  const root=document.documentElement
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  if(reduced.matches || document.body.classList.contains('reading')) return
  const tree=document.querySelector('.tree')
  const image=tree.querySelector('img')
  const canvas=tree.querySelector('#ink')
  const animations=[]
  let frame, finish, stopped=false
  const stop = () => {
    stopped=true
    cancelAnimationFrame(frame)
    clearTimeout(finish)
    root.classList.remove('opening','drawing','ink-ready')
    animations.forEach(animation=>animation.cancel())
    for(const event of events) window.removeEventListener(event,stop,true)
    reduced.removeEventListener('change',stop)
    canvas.width=canvas.height=0
  }
  const events=['click','keydown','popstate','wheel','touchmove']
  for(const event of events) window.addEventListener(event,stop,true)
  reduced.addEventListener('change',stop)
  root.classList.add('opening')
  const play=(element,keys,duration,delay=0,easing='ease-out')=>{
    const animation=element.animate(keys,{duration,delay,easing,fill:'both'})
    animations.push(animation)
    return animation
  }
  try{
    await image.decode()
    if(stopped) return
    const {paint,timeAt}=prepareInk(image,canvas)
    const duration=2450
    const initial=.055
    const arrival=element=>{
      const [x,y]=element.dataset.origin.split(',').map(Number)
      return duration*(timeAt(x,y)-initial)/(1-initial)
    }
    const start=performance.now()
    root.classList.add('drawing')
    function draw(now){
      const t=Math.max(0,(now-start)/duration)
      if(t>=1){
        root.classList.remove('drawing')
        return
      }
      paint(initial+(1-initial)*t)
      frame=requestAnimationFrame(draw)
    }
    draw(start)
    root.classList.add('ink-ready')
    for(const path of document.querySelectorAll('#twigs path')){
      const delay=arrival(path)+(2-path.dataset.depth)*108
      play(path,[{strokeDashoffset:1},{strokeDashoffset:0}],320,delay)
    }
    document.querySelectorAll('.tip').forEach(tip=>{
      play(tip,[{opacity:0},{opacity:1}],330,arrival(tip)+255)
    })
  }catch{
    // Some browsers protect canvas pixels for local file URLs.
    stop()
    return
  }

  // Let the sketch spread out from the roots as the crown opens.
  for(const [id,delay] of [['field',850],['distance',1310]]){
    play(document.getElementById(id),[
      {opacity:0,clipPath:'inset(0 42%)'},
      {clipPath:'inset(0 0%)',offset:.74},
      {clipPath:'inset(0 0%)'}
    ],2650,delay,'ease-in-out')
  }
  play(tree.querySelector('#leaves'),[{opacity:0},{opacity:1}],1150,2440)
  play(document.querySelector('#imprint'),[{opacity:0},{opacity:1}],880,2190)
  finish=setTimeout(stop,4000)
}

// Two depths of pen work extend the grassy bank into the extra space on
// landscape screens. Coordinates below are relative to a 1600 × 900 spread.
function drawMargins(width,height,poemLink){
  const distance=document.querySelector('#distance')
  const field=document.querySelector('#field')
  const hillside=document.querySelector('#hillside')
  const meadow=document.querySelector('#meadow')
  hillside.replaceChildren()
  meadow.replaceChildren()
  const aspect=width/height
  if(width<740 || aspect<1.12) {
    distance.width=field.width=0
    return
  }
  const ratio=Math.min(devicePixelRatio,2)
  const scaleX=width/1600, scaleY=height/900
  const paper=canvas=>{
    canvas.width=width*ratio
    canvas.height=height*.6*ratio
    const ctx=canvas.getContext('2d')
    ctx.scale(ratio*scaleX,ratio*scaleY)
    ctx.translate(0,-360)
    ctx.strokeStyle=ctx.fillStyle='#474334'
    ctx.lineCap='round'
    ctx.lineJoin='round'
    return ctx
  }
  let pen=paper(distance)
  let s=3961
  const random=()=> (s=s*16807%2147483647)/2147483647
  const vary=n=>(random()-.5)*n
  const taper=(x,a,b)=>Math.max(0,Math.min(1,(x-a)/(b-a)))
  const light=taper(aspect,1.08,1.53)
  const side=x=>taper(Math.abs(x-800),190,400)
  function stroke(path,width,shade) {
    if(shade<=0) return
    pen.lineWidth=width
    pen.globalAlpha=shade*light
    pen.beginPath()
    pen.moveTo(path[0],path[1])
    for(let i=2;i<path.length;i+=2) pen.lineTo(path[i],path[i+1])
    pen.stroke()
  }
  // Pencil lines double back and break up as pressure falls off.
  function sketch(a,b,curve,weight,shade,grain=1){
    for(let x=a;x<b;){
      const end=Math.min(b,x+9+random()*61), drift=vary(grain*2)
      const path=[]
      for(let i=x;i<end;i+=1+random()*4){
        path.push(i,curve(i)+vary(grain)+drift*(i-x)/(end-x))
      }
      stroke(path,weight*(.45+random()),shade*(.52+random()*.55)*side(x))
      x=end+vary(7)
    }
  }
  function ridge(points,crag){
    // Smooth bends with fine offsets at several scales along the crest.
    const heights=[]
    let i=0
    const a=random()*10,b=random()*8
    for(let x=0;x<=1600;x++){
      while(x>points[i+1][0]) i++
      const [x0,y0]=points[i], [x1,y1]=points[i+1]
      const t=(x-x0)/(x1-x0)
      const prev=points[Math.max(i-1,0)][1], next=points[Math.min(i+2,points.length-1)][1]
      heights.push(y0+(y1-y0)*t*t*(3-2*t)+.5*t*(1-t)*((y1-prev)*(1-t)-(next-y0)*t)
        +crag*(Math.sin(x*.053+a)*3+Math.sin(x*.144+b)*1.3+Math.sin(x*.37+a)*.9+vary(1.5)))
    }
    return x=>heights[Math.max(0,Math.min(1600,Math.round(x)))]
  }
  const far=ridge([[0,510],[94,535],[204,502],[279,523],[406,578],[546,595],[800,644],[1056,589],[1229,550],[1364,496],[1428,505],[1542,461],[1600,475]],1)
  const mid=ridge([[0,559],[130,602],[235,619],[390,601],[522,627],[835,711],[1090,655],[1190,621],[1435,585],[1600,538]],.45)
  const near=ridge([[0,633],[93,654],[229,666],[424,716],[800,748],[1113,725],[1330,687],[1502,615],[1600,611]],.23)
  const bank=ridge([[0,744],[208,775],[447,814],[633,822],[821,795],[1032,818],[1141,830],[1370,778],[1600,738]],.18)
  function hill(line,shade,hatch){
    sketch(0,1600,line,1.05,shade)
    for(let i=0;i<780;i++){
      const x=random()*1600, y=line(x)
      const gap=random()**2
      const length=4+random()*31
      if(random()<.48){
        const h=gap*58
        sketch(x,x+length,t=>line(t)+h,.8,shade*(1-gap)*.6)
      }else if(hatch && line(x+7)<y+1){
        const d=random()*19+3
        stroke([x,y+2,x-d*.6+vary(3),y+d],.7,shade*side(x)*.55)
      }
    }
  }
  hill(far,.28,true)
  hill(mid,.38,false)
  hill(near,.48,false)
  // Irregular little groups of trees on the next hillside.
  function copse(x,ground,h,shade){
    const lean=vary(h*.18), y=ground(x)
    const trunk=x+lean
    stroke([x,y,trunk,y-h*.94],.94,shade)
    for(let i=0;i<16;i++){
      const radius=(.15+random()*.19)*h
      const tipX=trunk+vary(radius*2)
      const tipY=y-h*(.61+random()*.39)+Math.abs(tipX-trunk)*.64
      stroke([x,y-h*.19,trunk+(tipX-trunk)*.4,y-h*.5,tipX,tipY],.7,shade*.8)
      const scribble=[]
      for(let j=0;j<12;j++){
        scribble.push(tipX+vary(h*.25),tipY+vary(h*.33))
      }
      stroke(scribble,.7,shade*.56)
    }
  }
  // Each group also owns a stretch of the hill on either side of it.
  const groves=[
    [34,16,14,mid,0,220], [326,13,11,mid,220,500],
    [1140,18,12,mid,1100,1320], [1484,9,19,mid,1320,1600],
    [130,9,32,near,0,208], [252,4,13,near,208,500],
    [1402,6,20,near,1100,1460], [1511,7,31,near,1460,1600]
  ]
  for(const [x,count,size,ground] of groves){
    for(let j=0;j<count;j++){
      copse(x+j*7+vary(4),ground,size*(.25+random()*.97),ground===near ? .54 : .34)
    }
    sketch(x-12,x+count*7+15,ground,1.5,.45)
  }
  // Short, oblique pen marks describe the folds of the fields.
  for(let i=0;i<440;i++){
    const x=random()*1600
    const line=random()<.33?mid:near
    const depth=random()**1.5
    const start=line(x)+depth*(line===mid?40:60)
    const width=3+random()**2*48
    stroke([x,start,x+width*.5,start+vary(2),x+width,start+vary(4)],.7,side(x)*.33*(1-depth))
  }
  pen=paper(field)
  for(let i=0;i<3;i++) sketch(0,1600,x=>bank(x)+i*2+vary(2),1,.44,1.3)
  for(let i=0;i<780;i++){
    const x=random()*1600,y=bank(x)+random()**2*42
    const d=3+random()**2*48
    stroke([x,y,x+d*.65,y-d*.15+vary(3),x+d,y-d*.15],.7,side(x)*random()*.41)
  }
  const stems=[]
  let recording=false
  function grass(x,y,h,bend,shade,seeds){
    const stalk=[]
    const point=t=>[x+h*(bend*t*t+t*.16),y-h*t]
    for(let j=0;j<=10;j++) stalk.push(...point(j/10))
    const weight=.65+random()*.42
    stroke(stalk,weight,shade)
    if(!recording) return
    const marks=[[stalk,weight,shade]]
    stems.push({x,y,h,marks,seeds})
    if(!seeds) return
    for(let i=0;i<12;i++){
      const t=.74+i*.024,[px,py]=point(t)
      const extent=h*.085*(1.4-t)
      const dx=(i%2?1:-1)*extent*.92
      const mark=[[px,py,px+dx+extent*(2*bend+.17),py-extent*1.9],1.45,shade*.95]
      marks.push(mark)
      stroke(...mark)
    }
  }
  for(let i=0;i<134;i++){
    const x=random()*1600
    const amount=side(x)
    const y=bank(x)+vary(19)
    const h=(6+random()**3*36)*amount
    if(h>0) for(let j=0;j<4;j++) grass(x+vary(11),y+vary(5),h*(.3+random()),.16+vary(1.6),.4*amount,false)
  }
  // A few close seed heads form the outer edge of the view.
  const still=document.createElement('canvas')
  still.width=field.width
  still.height=field.height
  still.getContext('2d').drawImage(field,0,0)
  recording=true
  for(const [x,h] of [[9,157],[34,109],[68,87],[109,51],[328,39],[1275,47],[1468,77],[1511,128],[1564,169],[1591,122]]){
    for(let j=0;j<11;j++){
      const base=x+vary(39), height=h*(j<3 ? .68+random()*.61 : random()*.53)
      grass(base,bank(x)+vary(20),height,(x<800 ? .03 : -.48)+vary(.8),.34+random()*.54,j<3)
    }
  }

  // Use the very same contours for the links and the drawing. Both
  // surfaces follow their own depth as the title scrolls into view.
  let index=0
  const svg=(parent,name,attributes)=>{
    const item=document.createElementNS('http://www.w3.org/2000/svg',name)
    for(const [key,value] of Object.entries(attributes)) item.setAttribute(key,value)
    parent.append(item)
    return item
  }
  function door(layer,label,d,width){
    const link=svg(layer,'a',{href:poemLink(++index),'aria-label':'Find a poem '+label})
    svg(link,'path',{class:'reach',d,'stroke-width':width})
    return link
  }
  function trace(line,a,b,offset=0){
    let d=''
    for(let x=a;x<=b;x+=4) d+=(x===a?'M':'L')+x+' '+(line(x)+offset).toFixed(1)
    return d
  }
  for(const [side,a,b,peak] of [['left',0,500,205],['right',1100,1600,1510]]){
    const ridge=trace(far,a,b)
    const link=door(hillside,'on the '+side+' ridge',ridge,64)
    svg(link,'path',{d:ridge,class:'pencil',pathLength:1})
    const sun=svg(link,'g',{transform:'translate('+peak+' '+(far(peak)-6)+')'})
    svg(sun,'path',{d:'M-20 -16H20',class:'follow','stroke-width':48})
    const glow=svg(sun,'g',{class:'sunrise'})
    svg(glow,'path',{d:'M-21 0C-21 -28 20 -29 21 0 M-19 -6Q-15 -22 3 -20 M-17 -1L15 -2 M-14 -5L6 -5'})
    for(let j=1;j<16;j++){
      svg(glow,'path',{d:'M26 0L'+(j%2?31:36)+' .5',transform:'rotate('+(-j*11.25)+')'})
    }
  }
  for(const [i,[x,count,size,line,a,b]] of groves.entries()){
    const center=x+count*3.5
    const direction=center<800?1:-1
    const link=door(hillside,'in grove '+(i+1),trace(line,a,b,-size*.32),60)
    svg(link,'path',{class:'pencil',d:trace(line,a,b),pathLength:1})
    const air=svg(link,'g',{transform:'translate('+center+' '+(line(center)-size*.7)+') scale('+direction+' 1)'})
    // Once the grove wakes, let the pointer follow either bird upward.
    svg(air,'path',{d:'M0 0L5 -39L32 -57L17 -18Z',class:'follow','stroke-width':40})
    for(const [j,path] of ['M-11 -3Q-4 -3 0 1Q3 -7 12 -8Q4 -5 1 5L-1 4Q-4 -1 -11 -3Z',
      'M-7 -3Q-3 -2 0 0Q3 -5 8 -4Q3 -2 1 3H0Q-3 -1 -7 -3Z'].entries()){
      svg(air,'path',{d:path,class:'swift swift-'+j})
    }
  }
  return animateGrasses()

  function animateGrasses(){
    let frame,active=null,amount=0,previous=0
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
    for(const side of ['left','right']){
      const west=side==='left'
      const edge=trace(bank,west?0:1072,west?528:1600,-11)
      let heads=''
      for(const {x,marks,seeds} of stems){
        if(!seeds || (x<800)!==west) continue
        heads+='M'+marks[0][0].join(' ')
      }
      const link=door(meadow,'in the '+side+' grasses',edge,60)
      svg(link,'path',{class:'reach',d:heads,'stroke-width':28})
      svg(link,'path',{class:'follow',d:heads,'stroke-width':34,transform:'translate('+(west?18:-18)+' 0)'})
      svg(link,'path',{class:'pencil',d:trace(bank,west?0:1072,west?528:1600),pathLength:1})
      const start=()=>{
        active=side
        if(!frame && !reduced){
          previous=performance.now()
          frame=requestAnimationFrame(sway)
        }
      }
      const end=()=>{if(active===side) active=null}
      link.addEventListener('pointerenter',start)
      link.addEventListener('pointerleave',end)
      link.addEventListener('focus',start)
      link.addEventListener('blur',end)
    }
    let side
    function sway(now){
      const delta=Math.min(50,now-previous)
      previous=now
      if(active) side=active
      amount=Math.max(0,Math.min(1,amount+(active?1:-1)*delta/410))
      const strength=amount*amount*(3-2*amount)
      pen.save()
      pen.resetTransform()
      pen.globalAlpha=1
      pen.clearRect(0,0,field.width,field.height)
      pen.drawImage(still,0,0)
      pen.restore()
      for(const {x,y,h,marks} of stems){
        const west=x<800
        const wind=(west?1:-1)*strength*(.105+.08*Math.sin(now*.0034+x*.021+h*.018))
        const swayHere=(side==='left')===west && h>1
        for(const [points,weight,shade] of marks){
          if(!swayHere || !amount) stroke(points,weight,shade)
          else {
            const bent=points.map((v,i)=>i%2?v:v+wind*(y-points[i+1])**2/h)
            stroke(bent,weight,Math.min(1,shade*(1+strength*.35)))
          }
        }
      }
      frame=amount || active ? requestAnimationFrame(sway) : null
    }
    return ()=>cancelAnimationFrame(frame)
  }
}
