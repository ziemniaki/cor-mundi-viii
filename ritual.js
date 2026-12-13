const main=document.querySelector('main'),button=document.querySelector('button'),label=document.querySelector('strong'),note=document.querySelector('small'),canvas=document.querySelector('canvas')
const phone=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>1
let vr=phone,renderer,ctx,pose,heading,scale,width,height,started=false,manual=false
const rad=Math.PI/180,C=Math.cos,S=Math.sin
function multiply(a,b){
 return b.map((_,i)=>{let r=i%3,k=i-r;return a[r]*b[k]+a[r+3]*b[k+1]+a[r+6]*b[k+2]})
}
function X(a){return [1,0,0,0,C(a),S(a),0,-S(a),C(a)]}
function Y(a){return [C(a),0,-S(a),0,1,0,S(a),0,C(a)]}
function Z(a){return [C(a),S(a),0,-S(a),C(a),0,0,0,1]}
function sensor({alpha,beta,gamma}){
 if(beta==null||gamma==null)return
 const angle=window.orientation??screen.orientation?.angle??90
 pose=[X(-Math.PI/2),Z((alpha||0)*rad),X(beta*rad),Y(gamma*rad),Z(-angle*rad)].reduce(multiply)
}
let yaw=0,pitch=.114,last
canvas.onpointerdown=e=>{last=e;canvas.setPointerCapture(e.pointerId)}
canvas.onpointerup=canvas.onpointercancel=()=>last=null
canvas.onpointermove=e=>{
 if(vr||!last)return
 manual=true;yaw+=(e.clientX-last.clientX)*2/innerHeight
 pitch=Math.max(-1.55,Math.min(1.55,pitch+(e.clientY-last.clientY)*2/innerHeight));last=e
}
function resize(){
 width=innerWidth;height=innerHeight;scale=Math.min(devicePixelRatio,Math.sqrt(1760000/(width*height)));renderer.size(scale)
}
function ready(){
 if(started||!renderer)return
 button.disabled=vr&&innerHeight>innerWidth
 label.textContent=button.disabled?'Rotate to landscape':vr?'Enter Cardboard':'Enter the vision'
 note.textContent=vr?'Allow motion, then put on your viewer. Look around freely.':'Drag to look around · Sound on'
}
addEventListener('resize',ready)
let lock
async function wake(){try{lock=await navigator.wakeLock?.request('screen')}catch{}}
button.onclick=async()=>{
 if(started)return
 started=true;button.disabled=true
 try{
 ctx??=new AudioContext()
 const resume=ctx.resume()
 if(vr){
 const permission=await window.DeviceOrientationEvent?.requestPermission?.()
 if(permission&&permission!=='granted')throw Error('Motion permission denied.')
 addEventListener('deviceorientation',sensor)
 for(let i=0;!pose&&i<45;i++)await new Promise(r=>setTimeout(r,80))
 if(!pose)throw Error('No orientation data received.')
 }
 await resume
 }catch(e){
 started=false;vr=false;ready();note.textContent=e.message+' Reload in Safari to retry VR, or enter and drag.';return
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
 if(vr){
 if((heading==null||t< -2)&&Math.abs(pose[7])<.94)heading=Math.atan2(-pose[6],pose[8])
 basis=multiply(Y(heading||0),pose)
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
