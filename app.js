const $=q=>document.querySelector(q), rate=24000
const room={w:12,h:8,a:.05,s:{x:.21,y:.37},l:{x:.76,y:.63}}
let comparing=false, uploaded, speechClip, loadId=0
const sample=$('#sample')
let result,ctx,source,clip,revision=0,custom=.75
const plan=$('#plan'),stage=$('#stage'),statusLine=$('#status')
for(const [key,name,min,max,val] of [['w','Width',5,20,12],['h','Depth',4,14,8],['a','Wall absorption',3,95,5]]){
  $('#controls').insertAdjacentHTML('beforeend','<div class=row><label for='+key+'>'+name+'</label><output id=o'+key+'></output></div><input type=range id='+key+' min='+min+' max='+max+' value='+val+'>')
  $('#'+key).oninput=e=>{
    room[key]=+e.target.value/(key==='a'?100:1)
    if(key==='a'&&room.a!==.05)custom=room.a
    if(key!=='a')$('#space').selectedIndex=3
    draw()
  }
}
$('#space').onchange=e=>{
  const [w,h]=[[12,8],[5,4],[8,6]][e.target.selectedIndex]
  Object.assign(room,{w,h});draw()
}
$('#swap').onclick=()=>{room.a=room.a===.05?custom:.05;draw()}
for(const key of ['s','l']){
  const el=$('#'+key),p=room[key]
  function move(x,y){
    p.x=Math.max(.08,Math.min(.92,x));p.y=Math.max(.1,Math.min(.85,y));draw()
  }
  el.onpointerdown=e=>el.setPointerCapture(e.pointerId)
  el.onpointermove=e=>{
    if(!el.hasPointerCapture(e.pointerId))return
    const r=plan.getBoundingClientRect()
    move((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)
  }
  el.onkeydown=e=>{
    if(!e.key.startsWith('Arrow'))return
    e.preventDefault()
    move(p.x+.02*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),p.y+.02*((e.key==='ArrowDown')-(e.key==='ArrowUp')))
  }
}
function draw(){
  stop()
  result=model(room)
  const {s,l,w,h,a}=room
  for(const key of ['w','h','a']){
    const v=Math.round(room[key]*(key==='a'?100:1))
    const slider=$('#'+key)
    slider.style.setProperty('--value',100*(v-slider.min)/(slider.max-slider.min)+'%')
    slider.value=v;$('#o'+key).textContent=v+(key==='a'?'%':' m')
  }
  const scale=Math.min((stage.clientWidth-82)/w,(stage.clientHeight-84)/h)
  plan.style.width=w*scale+'px';plan.style.height=h*scale+'px'
  plan.style.backgroundSize=scale+'px '+scale+'px'
  plan.style.borderColor=a>.35?'#ff9964':'#8394aa'
  for(const key of ['s','l'])Object.assign($('#'+key).style,{left:room[key].x*100+'%',top:room[key].y*100+'%'})
  const point=p=>p.x*plan.clientWidth+','+p.y*plan.clientHeight
  $('#rays').innerHTML=($('#reflect').checked?result.paths:[]).map(p=>`<polyline points="${point(s)} ${point(p)} ${point(l)}" stroke="#d3e4ee" stroke-opacity="${1-a*.95}" stroke-width="1.6" fill="none" stroke-dasharray="5 5"/><circle cx="${100*p.x}%" cy="${100*p.y}%" r="4" fill="#f2fcff"><title>${p.ms.toFixed(1)} ms</title></circle>`).join('')+`<polyline points="${point(s)} ${point(l)}" stroke="#ff9964" stroke-width="3"/>`
  $('#size').textContent=w+' × '+h+' m'
  $('#rt').textContent=result.rt.toFixed(2)+' s'
  $('#clarity').textContent=result.c50.toFixed(1)+' dB'
  $('#values').textContent='A 5% · B '+Math.round(custom*100)+'% absorption'
  const target=targets[$('#space').value]
  const words=verdicts(result,target)
  $('#decay').textContent=words.decay
  $('#speech').textContent=words.speech
  $('#goals').textContent='Estimated goals · '+describe(target)
  $('#time').textContent=(result.distance/343*1000).toFixed(1)+' ms'
  $('#swap').textContent=a===.05?'Apply panels · '+Math.round(custom*100)+'%':'Restore bare walls · 5%'
  const delta=1-result.rt/model({...room,a:.05}).rt
  $('#hint').textContent=a===.05?'Bare walls reflect most of the sound. Try panels to shorten the echo.':Math.round(Math.abs(delta)*100)+'% '+(delta>0?'shorter':'longer')+' decay than bare walls.'
  const c=$('canvas').getContext('2d')
  c.clearRect(0,0,850,110);c.fillStyle='#da501a'
  for(let i=0;i<850;i+=5){
    const start=Math.floor(i*rate*4/850)
    let peak=0
    for(let j=start;j<start+565;j++)peak=Math.max(peak,Math.abs(result.ir[j]||0))
    const height=Math.min(54,1+100*Math.sqrt(peak))
    c.fillRect(i,55-height,4,height*2)
  }
  $('canvas').title='Impulse response · first 4 seconds'
}
function stop(){
  revision++
  if(comparing){comparing=false;statusLine.textContent='Comparison stopped.'}
  if(source){source.onended=null;source.stop();source=null}
  plan.classList.remove('playing')
  $('#play').textContent='▶  Play '+({speech:'speech',clap:'clap',file:'clip'})[sample.value]
}
async function convolve(response){
  const off=new OfflineAudioContext(1,response.ir.length+(clip?.length||6000),rate)
  const input=off.createBufferSource(),conv=off.createConvolver()
  input.buffer=clip||off.createBuffer(1,6000,rate)
  if(!clip){
    const data=input.buffer.getChannelData(0)
    let seed=234
    for(let n=0;n<data.length;n++){
      seed=seed*16807%2147483647
      data[n]=(2*seed/2147483647-1)*(Math.exp(-n/430)+.5*Math.exp(-Math.abs(n-290)/75))
    }
  }
  const impulse=off.createBuffer(1,response.ir.length,rate)
  impulse.copyToChannel(response.ir,0)
  conv.normalize=false;conv.buffer=impulse
  input.connect(conv).connect(off.destination);input.start()
  return off.startRendering()
}
async function render(response=result){
  const buf=await convolve(response)
  applyLevels([buf.getChannelData(0)])
  return buf
}
$('#play').onclick=async()=>{
  if(source)return stop()
  const id=++revision
  ctx??=new AudioContext()
  await ctx.resume()
  const buf=await render()
  if(id!==revision)return
  source=ctx.createBufferSource();source.buffer=buf;source.connect(ctx.destination)
  source.onended=()=>{source=null;stop()}
  source.start();plan.classList.add('playing');$('#play').textContent='■  Stop'
}
$('input[type=file]').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  stop();e.target.value=''
  const id=++loadId
  try{
    const off=new OfflineAudioContext(1,1,rate)
    const buf=await off.decodeAudioData(await file.arrayBuffer())
    if(id!==loadId)return
    const mono=off.createBuffer(1,Math.min(rate*8,buf.length),rate)
    const out=mono.getChannelData(0)
    for(let ch=0;ch<buf.numberOfChannels;ch++){
      const d=buf.getChannelData(ch)
      for(let i=0;i<out.length;i++)out[i]+=d[i]/buf.numberOfChannels
    }
    uploaded={buffer:mono,name:file.name}
    sample.options[2].hidden=false
    sample.value='file'
    selectSample()
  }catch{if(id===loadId)statusLine.textContent='Could not decode this file. Try a WAV or MP3.'}
}
function selectSample(){
  loadId++
  stop()
  if(sample.value==='speech'){
    speechClip??=speechBuffer(new OfflineAudioContext(1,1,rate))
    clip=speechClip
    statusLine.textContent='Synthetic voice · “Please turn to page six. Check the first two lines.”'
  }else if(sample.value==='file'){
    clip=uploaded.buffer
    statusLine.textContent=uploaded.name+' · first '+clip.duration.toFixed(1)+' seconds · local only'
  }else{
    clip=null
    statusLine.textContent='Synthetic clap selected.'
  }
}
sample.onchange=selectSample
function wav(buf){
  const data=buf.getChannelData(0),bytes=new Uint8Array(44+data.length*2),view=new DataView(bytes.buffer)
  bytes.set(new TextEncoder().encode('RIFF....WAVEfmt ....................data'))
  for(const [i,v] of [[4,bytes.length-8],[16,16],[24,rate],[28,rate*2],[40,bytes.length-44]])view.setUint32(i,v,true)
  for(const [i,v] of [[20,1],[22,1],[32,2],[34,16]])view.setUint16(i,v,true)
  data.forEach((x,i)=>view.setInt16(44+i*2,x*32767,true))
  return bytes
}
$('#save').onclick=async()=>{
  const a=document.createElement('a')
  a.download='EchoLab.wav';a.href=URL.createObjectURL(new Blob([wav(await render())],{type:'audio/wav'}))
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}

$('#guide').onclick=()=>$('dialog').showModal()
$('#close').onclick=()=>$('dialog').close()
$('#load').onclick=()=>$('input[type=file]').click()
$('#reflect').onchange=draw
$('#restore').onclick=()=>{
  Object.assign(room,{w:12,h:8,a:.05})
  Object.assign(room.s,{x:.21,y:.37})
  Object.assign(room.l,{x:.76,y:.63})
  $('#space').selectedIndex=0;$('#reflect').checked=true
  custom=.75;draw()
}
function describe({rt,margin,c50}){
  return rt+' ± '+margin+' s · C50 ≥ '+c50+' dB'
}
for(const [name,target] of Object.entries(targets)){
  const item=document.createElement('li')
  item.textContent=name+' — '+describe(target)
  $('#targetList').append(item)
}
$('#target').onclick=()=>{
  room.a=fit(room,targets[$('#space').value].rt)
  if(room.a!==.05)custom=room.a
  draw()
}
$('#level').onchange=()=>{
  stop()
  statusLine.textContent=$('#level').value==='true'
    ? 'One gain for both clips preserves relative volume.'
    : 'Each clip gets the same peak so you can compare the echo.'
}
async function renderPair(treatment,mode){
  const buffers=await Promise.all([.05,treatment].map(a=>convolve(model({...room,a}))))
  applyLevels(buffers.map(buffer=>buffer.getChannelData(0)),mode)
  return buffers
}
$('#compare').onclick=async()=>{
  stop()
  comparing=true
  const id=revision
  ctx??=new AudioContext()
  await ctx.resume()
  if(id!==revision)return
  const treatment=custom
  const buffers=await renderPair(treatment,$('#level').value)
  function playPart(i){
    if(id!==revision)return
    statusLine.textContent=i?'B · Selected walls · '+Math.round(treatment*100)+'% absorption':'A · Bare walls · 5% absorption'
    source=ctx.createBufferSource()
    source.buffer=buffers[i];source.connect(ctx.destination)
    source.onended=()=>{
      source=null
      if(!i)return playPart(1)
      comparing=false;stop()
      statusLine.textContent='Compared 5% with '+Math.round(treatment*100)+'% absorption.'
    }
    source.start()
    plan.classList.add('playing')
    $('#play').textContent='■ Stop'
  }
  playPart(0)
}
window.onresize=draw
draw()

