const main=document.querySelector('main'),button=document.querySelector('#full'),label=document.querySelector('strong'),note=document.querySelector('small'),canvas=document.querySelector('canvas')
const phone=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>1
const cardboard=document.querySelector('#cardboard'),windowed=document.querySelector('#windowed'),motion=document.querySelector('#motion')
cardboard.hidden=!phone
windowed.hidden=phone
motion.parentElement.hidden=!phone||!window.DeviceOrientationEvent
let vr=false,tracking=false,renderer,ctx,pose,heading,scale,width,height,started=false,manual=false
const rad=Math.PI/180,C=Math.cos,S=Math.sin
function multiply(a,b){
 return b.map((_,i)=>{let r=i%3,k=i-r;return a[r]*b[k]+a[r+3]*b[k+1]+a[r+6]*b[k+2]})
}
function X(a){return [1,0,0,0,C(a),S(a),0,-S(a),C(a)]}
function Y(a){return [C(a),0,-S(a),0,1,0,S(a),0,C(a)]}
function Z(a){return [C(a),S(a),0,-S(a),C(a),0,0,0,1]}
function sensor({alpha,beta,gamma}){
 if(beta==null||gamma==null)return
 const angle=window.orientation??screen.orientation?.angle??(innerHeight>innerWidth?0:90)
 pose=[X(-Math.PI/2),Z((alpha||0)*rad),X(beta*rad),Y(gamma*rad),Z(-angle*rad)].reduce(multiply)
}
let yaw=0,pitch=.114,last
canvas.onpointerdown=e=>{last=e;canvas.setPointerCapture(e.pointerId)}
canvas.onpointerup=canvas.onpointercancel=()=>last=null
canvas.onpointermove=e=>{
 if(vr||!last||last.pointerId!==e.pointerId)return
 manual=true;yaw+=(e.clientX-last.clientX)*2/innerHeight
 pitch=Math.max(-1.55,Math.min(1.55,pitch+(e.clientY-last.clientY)*2/innerHeight));last=e
}
function resize(){
 width=innerWidth;height=innerHeight;scale=Math.min(devicePixelRatio,Math.sqrt(1760000/(width*height)));renderer.size(scale)
}
function ready(){
 if(started||!renderer)return
 button.disabled=windowed.disabled=motion.disabled=false
 cardboard.disabled=innerHeight>innerWidth
 label.textContent='Full screen'
 note.textContent=phone?(cardboard.disabled?'Swipe to look around · Rotate for Cardboard':'Swipe to look around · Cardboard uses motion'):'Drag to look around · Press F to toggle full screen'
}
addEventListener('resize',ready)
let lock
async function wake(){try{lock=await navigator.wakeLock?.request('screen')}catch{}}
async function toggleScreen(){
 const root=document.documentElement
 try{
  if(document.fullscreenElement||document.webkitFullscreenElement){
   await (document.exitFullscreen||document.webkitExitFullscreen)?.call(document)
  }else{
   await (root.requestFullscreen||root.webkitRequestFullscreen)?.call(root)
  }
 }catch{} // The canvas also fills the viewport when browser chrome cannot hide.
}
addEventListener('keydown',e=>{
 if(started&&!vr&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.key.toLowerCase()==='f')toggleScreen()
})
button.onclick=()=>enter(false,true)
windowed.onclick=()=>enter(false,false)
cardboard.onclick=()=>enter(true,false)
async function enter(stereo,full){
 if(started||!renderer||(stereo&&innerHeight>innerWidth))return
 started=true;vr=stereo;tracking=vr||motion.checked
 button.disabled=windowed.disabled=cardboard.disabled=motion.disabled=true
 try{
  ctx??=new AudioContext()
  const resume=ctx.resume()
  let permission
  if(tracking){
   try{permission=window.DeviceOrientationEvent?.requestPermission?.()}catch{permission='denied'}
  }
  if(full&&!document.fullscreenElement&&!document.webkitFullscreenElement)void toggleScreen()
  if(tracking){
   let allowed
   try{allowed=await permission}catch{allowed='denied'}
   if(allowed&&allowed!=='granted')tracking=false
   if(tracking){
    addEventListener('deviceorientation',sensor)
    for(let i=0;!pose&&i<(vr?45:18);i++)await new Promise(r=>setTimeout(r,80))
    if(!pose){tracking=false;removeEventListener('deviceorientation',sensor)}
   }
   if(vr&&!tracking)throw Error('Motion unavailable. Allow motion or choose Full screen and swipe.')
  }
  await resume
 }catch(e){
  removeEventListener('deviceorientation',sensor)
  started=vr=tracking=motion.checked=false;pose=null
  ready();note.textContent=e.message;return
 }
 wake();document.body.classList.remove('cover');resize();main.hidden=true;main.style.display='none'
 let start=ctx.currentTime+(vr?8:.4),pan=score(ctx,start),previous=0,count=0,slow=0
 document.onvisibilitychange=()=>{
 if(document.hidden)ctx.suspend()
 else{ctx.resume();wake()}
 }
 function frame(now){
 let t=ctx.currentTime-start
 if(width!==innerWidth||height!==innerHeight)resize()
 let basis
 if(tracking){
 if((heading==null||t< -2)&&Math.abs(pose[7])<.94)heading=Math.atan2(-pose[6],pose[8])
 basis=multiply(Y((heading||0)+yaw),pose)
 if(!vr&&manual)basis=multiply(basis,X(pitch-.114))
 }else basis=multiply(Y(yaw+(manual?0:.072*S(.049*t))),X(pitch))
 const {weather,close,choir}=renderer.draw(t,basis,vr)
 pan(basis,weather,close,choir)
 if(now-previous>22)slow++
 previous=now
 if(++count%100===0){
 if(slow>34&&scale>.98){scale=Math.max(.98,scale*.84);renderer.size(scale)}
 else if(slow<3&&count%600===0){
 const cap=Math.min(devicePixelRatio,Math.sqrt(1760000/(width*height)))
 if(scale<cap-.05){scale=Math.min(cap,scale*1.08);renderer.size(scale)}
 }
 slow=0
 }
 requestAnimationFrame(frame)

 }
 requestAnimationFrame(frame)
}
function cover(){
 if(!renderer||started)return
 renderer.size(Math.min(1.7,Math.sqrt(1500000/(innerWidth*innerHeight))))
 renderer.draw(2,X(.12),false,true)
}
addEventListener('resize',cover)
materials().then(images=>{renderer=theatre(canvas,images);cover()
 // Build the long decay before the audio clock or motion countdown starts.
 if(typeof AudioBuffer==='function'){
  try{preparedVault=cathedral({createBuffer:(numberOfChannels,length,sampleRate)=>new AudioBuffer({numberOfChannels,length,sampleRate})},Math.random)}catch{}
 }
 ready()}).catch(e=>{label.textContent='Unable to load';note.textContent=e.message;console.error(e)})
