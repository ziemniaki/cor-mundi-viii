// Amplitude law in virtual metres. Apply before splitting dry and wet paths.
function rangeGain(distance,reference=3){
 return 1/Math.sqrt(1+(distance/reference)**2)
}
// Spatial oratorio. The bell spectrum gradually resolves into the choir's partials.
function score(ctx,start){
 const master=ctx.createGain(),lim=ctx.createDynamicsCompressor()
 master.gain.value=.59;master.connect(lim);lim.connect(ctx.destination)
 lim.threshold.value=-16;lim.ratio.value=5
 const space=ctx.createConvolver(),wet=ctx.createGain()
 wet.gain.value=.37;space.connect(wet);wet.connect(master)
 const random=Math.random
  function noise(length,decay){
 const buf=ctx.createBuffer(2,Math.floor(ctx.sampleRate*length),ctx.sampleRate)
 for(let ch=0;ch<2;ch++){
 let d=buf.getChannelData(ch)
 for(let i=0;i<d.length;i++)d[i]=(random()*2-1)*(decay?Math.exp(-7*i/d.length)*Math.min(i/800,1):1)
 }return buf
 }
 space.buffer=noise(3.9,true)
 const voices=Array.from({length:8},()=>{
 let p=ctx.createStereoPanner();p.connect(master);p.connect(space);return p
 })
 function arc(node,ch,at,dur,attack,level){
 const env=ctx.createGain(),v=env.gain,s=start+at
 v.setValueAtTime(0,s);v.linearRampToValueAtTime(level,s+attack)
 if(attack>1)v.linearRampToValueAtTime(level*.56,s+attack+(dur-attack)*.43)
 v.exponentialRampToValueAtTime(.00001,s+dur);v.linearRampToValueAtTime(0,s+dur+.02)
 node.connect(env);env.connect(voices[ch]);node.start(s);node.stop(s+dur+.03)
 }
 function tone(ch,at,dur,hz,to,level,attack,wave){
 let o=ctx.createOscillator()
 if(wave)o.setPeriodicWave(wave)
 o.frequency.setValueAtTime(hz,start+at);o.frequency.exponentialRampToValueAtTime(to,start+at+dur)
 arc(o,ch,at,dur,attack,level)
 }
 const air=noise(4,false)
 function bell(at,hz,ch,vol){
 ;[.5,1,1.187,1.502,2.01,2.764,3.98,5.42,6.83].forEach((r,i)=>{
 let f=hz*r;for(let s of [-1,1])tone(ch,at+.013*random(),23-i*2.15,f+s*.31,f*(1+s*.001),vol/(2+i),.014+i*.002)
 })
 }
 function vowel(hz,open){
 let im=new Float32Array(45)
 for(let k=1;k<45;k++){
 const band=(m,w)=>Math.exp(-(((k*hz-m)/w)**2))
 im[k]=(.65+4*band(open?730:330,105)+2.6*band(open?1150:820,140)+band(2650,240))/k
 }
 return ctx.createPeriodicWave(new Float32Array(45),im)
 }
 const chords=[[0,12,19,26],[0,7,17,22],[0,6,13,19],[0,1,13,18],[-5,2,14,21],[0,7,12,16,19,26],[0,12,19,24],[12,19,31]]
 // Schedule only the next few seconds. Pausing the context pauses this clock.
 let next=0,chord=0,previous=-1
 function phrase(at,weather){
  const root=73.415,side=Math.floor(random()*8)
  const open=weather<.45
  if(at!==0){
   previous=chord
   do chord=Math.floor(random()*chords.length)
   while(chord===previous)
  }
  const notes=chords[chord],pick=()=>root*2**(notes[Math.floor(random()*notes.length)]/12)
  const gap=10+random()*7
  tone(4,at,28,root/2,chord===3?29:root/2,.157,8)
  notes.forEach((n,j)=>{
   const f=root*2**(n/12),wave=vowel(f,open)
   for(let k=-1;k<=1;k++){
    const a=f*(1+k*.003)
    tone((j*2+k+8)%8,at+random()*2,28,a*(chord===4?.94:1.002),a,.027,9+random()*4,wave)
   }
  })
  if(at===0||random()<.65)bell(at,pick(),side,.074)
  const b=ctx.createBufferSource(),f=ctx.createBiquadFilter(),amp=ctx.createGain(),s=start+at
  b.buffer=air;b.loop=true;f.type='bandpass';f.Q.value=2.7
  f.frequency.setValueAtTime(120+180*random(),s);f.frequency.exponentialRampToValueAtTime(700+weather*2900,s+12)
  amp.gain.setValueAtTime(0,s);amp.gain.linearRampToValueAtTime(.11+weather*.12,s+11);amp.gain.linearRampToValueAtTime(0,s+24)
  b.connect(f);f.connect(amp);amp.connect(voices[side]);b.start(s);b.stop(s+24)
  if(random()<.53){
   let a=at+2+4*random()
   for(let i=0;i<12;i++){
    const hz=pick()*2
    tone((side+i)%8,a,2.4,hz*1.04,hz,.012,.034)
    a+=.09+random()*.45
   }
  }
  next=at+gap
 }
 const sound=foundry(ctx,start,master,space)
 // Let each rupture leave a different slow-moving chord in the air.
 let lastRupture=0,prelude=false,drift=0
 function resonance(s,t){
  if(!s||t<0)return
  const notes=chords[chord],base=73.415
  const local=rangeGain(Math.hypot(...s.site),8)
  if(t>drift){
   drift=t+4+random()*8
   const ch=Math.floor(random()*8),n=notes[Math.floor(random()*notes.length)]
   const f=base*2**(n/12)
   for(let j=0;j<3;j++){
    const r=[1,1.5,2.003][j]
    tone((ch+j*3)%8,t+.05+j*.85,19+j*3,f*r*(1.015-.027*random()),f*r,.022/(1+j*.6),4+random()*4)
   }
  }
  if(s.heat>.66&&!prelude){
   prelude=true
   for(let i=0;i<6;i++){
    const f=base*[.5,1,1.49,2.01,4.07,8.1][i]
    tone((i*3)%8,t+.03,10,f*.94,f*1.04,.042*local/(1+i*.36),2.45+random()*1.1)
   }
  }
  if(s.serial!==lastRupture){
   prelude=false;lastRupture=s.serial
   const startSide=Math.floor(random()*8)
   for(let j=0;j<12;j++){
    const ch=(startSide+3*j)%8,n=notes[j%notes.length]
    const f=base*2**(n/12)*(j<3?.5:j<8?1:2)
    const attack=j<3?.22+j*.42:2.2+random()*4
    tone(ch,t+.07+j*j*.048,27+random()*10,f*(1+.012*random()),f,.059*local/(1+j*.25),attack,j>5?vowel(f,true):undefined)
   }
  }
 }
 let approaching=false,nextPan=0
 return (basis,weather=.5,close=0,choir)=>{
  sound(choir,basis)
  if(ctx.currentTime<nextPan&&(!choir||choir.serial===lastRupture))return
  nextPan=ctx.currentTime+.055
  const t=ctx.currentTime-start
  resonance(choir,t)
  if(close>.46&&!approaching){
   approaching=true
   const ch=Math.floor(random()*8)
   for(let i=0;i<8;i++){
    const f=146.83*[2,3,4,5,7,9,11,13][i]
    tone((ch+i)%8,t+.06+.225*i,7.5,f*1.013,f,.024/(1+i*.16),.14+.09*i)
   }
  }
  if(close<.08)approaching=false
  if(t+2>next)phrase(Math.max(next,t+.06),weather)
  voices.forEach((v,i)=>v.pan.setTargetAtTime(.86*(Math.sin(i*Math.PI/4)*basis[0]-Math.cos(i*Math.PI/4)*basis[2]),ctx.currentTime,.065))
 }
}

// Buffers are made once. All subsequent voices share them, including the
// sub-frame stutters, whose spacing is specified on the audio clock.
function foundry(ctx,start,master,space,random=Math.random){
 const sr=ctx.sampleRate,{sin,cos,exp,PI}=Math,tau=2*PI
 function buffer(seconds,sample){
  const b=ctx.createBuffer(1,Math.round(seconds*sr),sr),a=b.getChannelData(0)
  for(let i=0;i<a.length;i++)a[i]=sample(i/sr,i,a.length)
  return b
 }
 const tools=Array.from({length:24},(_,j)=>{
  const length=.022+.106*random(),f=380+random()*2100
  let phase=0,held=0
  return buffer(length,(t,i,n)=>{
   const u=i/n,k=exp(-6*u)
   phase+=tau*(f+(j%3===0?5400*k:1500*u))/sr
   if(i%(2+j%7)===0)held=random()*2-1
   const sig=sin(phase+2.7*k*sin(phase*1.423))
   const gate=j%3===2&&u%.19>.103?.06:1
   return (.64*sig+.22*held+.13*sin(phase*2.7))*exp(-4*u)*gate*Math.min(1,t*2800,(n-i)/70)
  })
 })
 const vault=preparedVault||cathedral(ctx,random)
 // Two damped recirculating paths feed the existing stereo impulse response.
 const sky=ctx.createGain()
 for(const dt of [.347,.529]){
  const delay=ctx.createDelay(1),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
  delay.delayTime.value=dt;filter.type='lowpass';filter.frequency.value=3700
  gain.gain.value=.73
  sky.connect(delay);delay.connect(filter);filter.connect(gain);gain.connect(delay);gain.connect(space)
 }
 const send=ctx.createGain();send.gain.value=.16;send.connect(space)
 function channel(){
  const p=ctx.createStereoPanner()
  p.connect(master);p.connect(send)
  return p
 }
 const impact=channel(),wet=ctx.createGain()
 wet.gain.value=.83;impact.connect(wet);wet.connect(sky);wet.connect(space)
 function play(b,p,level,rate,time){
  const node=ctx.createBufferSource(),g=ctx.createGain()
  node.buffer=b;node.playbackRate.value=rate;g.gain.value=level
  node.connect(g);g.connect(p);node.start(time)
 }
 const motors=Array.from({length:10},(_,i)=>{
  const p=channel(),gain=ctx.createGain(),loop=ctx.createBufferSource()
  const f=147+23*i
  loop.buffer=buffer(1,(t,k,n)=>{
   const a=tau*k/n
   return (.34+.21*sin(a*(17+i))+.15*cos(3*a))*sin(f*a+1.4*sin(a*(f+41))+.3*sin(7*a))
  })
  gain.gain.value=0;loop.loop=true;loop.connect(gain);gain.connect(p);loop.start(start)
  return {p,gain,loop}
 })
 let serial=0,nextCut=0,nextMove=0,nextPan=0
 const nearest=Array(10)
 const pick=()=>tools[Math.floor(random()*tools.length)]
 return (s,m)=>{
  const time=ctx.currentTime
  if(!s||time<start)return
  const side=(x,y,z)=>.95*(x*m[0]+y*m[1]+z*m[2])/Math.max(.001,Math.hypot(x,y,z))
  if(time>=nextPan){
   nextPan=time+.032
   impact.pan.setTargetAtTime(side(...s.site),time,.036)
   nearest.fill(null)
   for(const f of s.flock)if(!nearest[f.team]||nearest[f.team].dist>f.dist)nearest[f.team]=f
   for(let j=0;j<10;j++){
    // The nearest worker in each pod takes over its Doppler voice.
    const f=nearest[j]
    if(!f.dist)continue
    const {p,gain,loop}=motors[j],v=Math.min(1,f.speedNow/8)
    const near=rangeGain(f.dist,2.4)
    p.pan.setTargetAtTime(side(f.x,f.y,f.z),time,.032)
    gain.gain.setTargetAtTime((.012+.031*v+.002*s.heat)*near,time,.042)
    loop.playbackRate.setTargetAtTime(Math.max(.52,Math.min(2.4,.74+.67*v-.039*f.radial+.34*s.heat)),time,.038)
   }
  }
  if(s.serial!==serial){
   serial=s.serial
   const at=time+.008
   // A long stereo decay stays in the room as the swarm departs.
   const rate=.72+random()*.31,level=rangeGain(Math.hypot(...s.site),8)
   play(vault,master,.37*level,rate,at)
   play(vault,impact,.24*level,rate,at)
   play(vault,master,.122*level,rate*.749,at+.39+random()*.52)
   for(let j=0;j<18;j++){
    const p=j<7?impact:motors[j%10].p
    play(pick(),p,.059*level*(1-j/24),.35+random()*1.34,at+2.7*(j/18)**2+random()*.007)
   }
   nextCut=time+.75
  }
  if(s.events.length&&time>=nextCut){
   const f=s.events[0],p=motors[f.team].p
   const rate=.52+.39*random()+.036*Math.min(12,f.speedNow)
   const level=.096*rangeGain(f.dist)
   const b=pick()
   if(f.scan){
    play(tools[1],p,level*.55,.49,time+.016)
    play(tools[1],p,level*.36,.735,time+.157)
   }
   play(b,p,level,rate,time+.006)
   if(random()<s.heat*.48){
    for(let k=1;k<=3;k++)play(b,p,level*.58,rate*(1+.07*k),time+.006+.013*k)
   }
   nextCut=time+(.023+random()*.076)*(1.36-s.heat)
  }
  if(time>=nextMove){
   const i=Math.floor(random()*10),f=nearest[i]
   if(f?.dist)play(pick(),motors[i].p,.046*rangeGain(f.dist),.36+.07*Math.min(13,f.speedNow),time+.006)
   nextMove=time+.07+random()*.29
  }
 }
}

let preparedVault
// An excited metal plate and the space around it. Render once, off the
// animation path. The eight delay lines exchange energy through a Householder
// reflection. Air absorbs high frequencies faster on each traversal.
function cathedral(ctx,random){
 const sr=24000,n=sr*18,tau=2*Math.PI
 const out=ctx.createBuffer(2,n,sr),left=out.getChannelData(0),right=out.getChannelData(1)
 const lines=[1559,1879,2131,2543,2939,3253,3761,4283].map(n=>new Float32Array(n))
 const cursor=new Int32Array(8),tap=new Float64Array(8)
 const modes=[.5,.752,1,1.008,1.49,2.025,2.71,3.98,5.41,6.807,8.17,11.43,16.9,24.27,37.11,53.06]
 const y=new Float64Array(16),old=y.slice(),gain=y.slice(),a=y.slice(),b=y.slice()
 modes.forEach((r,j)=>{
  const decay=Math.exp(-1/(sr*(3.3/(1+.17*r)+random()*.83)))
  a[j]=2*decay*Math.cos(tau*73.415*r/sr);b[j]=decay*decay
  gain[j]=Math.sin(tau*73.415*r/sr)/Math.sqrt(1+r*.57)
 })
 const stress=new Float32Array(n)
 for(let j=0;j<93;j++){
  const at=j===0?0:Math.floor(sr*5.2*random()**3)
  const len=Math.floor(sr*(.018+random()*.16)),amp=j===0?1:(.05+.31*random())*Math.exp(-at/sr*.62)
  for(let i=0;i<len;i++)stress[at+i]+=amp*(random()*2-1)*Math.min(1,i/41)*Math.exp(-5*i/len)
 }
 let low=0,sub=0,air=0,peak=0
 for(let i=0;i<n;i++){
  const t=i/sr,noise=2*random()-1
  low+=.032*(noise-low);sub+=.008*(low-sub);air+=.21*(noise-air)
  const pressure=(low-sub)*Math.min(1,t*13)*Math.exp(-.56*t)
  const excite=stress[i]+pressure*.33
  let plate=0
  for(let j=0;j<16;j++){
   const h=a[j]*y[j]-b[j]*old[j]+gain[j]*excite
   old[j]=y[j];y[j]=h;plate+=h
  }
  const direct=.008*plate+.36*stress[i]+1.73*pressure+.14*air*Math.min(1,t*2)*Math.exp(-t*.71)
  let sum=0
  for(let j=0;j<8;j++){
   tap[j]+=.59*(lines[j][cursor[j]]-tap[j]);sum+=tap[j]
  }
  for(let j=0;j<8;j++){
   const line=lines[j],k=cursor[j]
   line[k]=.948*(tap[j]-.25*sum)+direct*(j%3===0?.34:-.29)
   cursor[j]=k+1===line.length?0:k+1
  }
  const fade=Math.min(1,(n-i)/(sr*2),i/50)
  left[i]=fade*(direct+tap[0]+tap[2]-tap[4]-tap[7])
  right[i]=fade*(direct+tap[1]-tap[3]+tap[5]-tap[6])
  peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]))
 }
 for(let i=0;i<n;i++){left[i]/=peak;right[i]/=peak}
 return out
}
