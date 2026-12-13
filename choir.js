// Pick a point on the moving centreline using the same coordinates as the weave.
function mooring(data,index,a){
 const j=index*24,r=data[j+3],b=data[j+16]*a+data[j+18]
 const lat=data[j+7]+data[j+17]*Math.sin(b),d=1+data[j+19]*Math.cos(b)
 const k=Math.max(0,Math.min(1,(r-2)/3)),e=k*k*(3-2*k)
 const x=d*Math.sin(a)*Math.cos(lat)+.23*e,y=d*Math.sin(lat)+.067*e,z=-d*Math.cos(a)*Math.cos(lat)-.18*e
 return [0,1,2].map(i=>r*(x*data[j+i]+y*data[j+i+4]+z*data[j+i+8]))
}
function murmuration(rand=Math.random){
 const {sin,cos,PI,abs,hypot}=Math,tau=2*PI
 const grid=.21,snap=x=>grid*Math.round(x/grid)
 const origin=[0,0,0],axes=['x','y','z']
 const teams=Array.from({length:10},(_,i)=>({
  a:i*2.4+.84,ring:i,mode:'survey',until:0,
  anchor:null,step:0,next:0,turn:i%2?1:-1
 }))
 const flock=Array.from({length:120},(_,i)=>{
  const team=i%10,slot=Math.floor(i/10),a=teams[team].a
  const r=12+rand()*18
  const x=snap(r*sin(a)+(slot%4-1.5)*.51),y=snap((team%3-1)*r*.58+(Math.floor(slot/4)-1)*.63),z=snap(-r*cos(a))
  return {x,y,z,team,slot,trail:[x,y,z],vx:0,vy:0,vz:0,size:.088+rand()*.035,
   yaw:-a,pitch:0,rank:rand(),speed:.74+rand()*.58,dist:hypot(x,y,z),radial:0,speedNow:0,
   axis:-1,until:rand()*.55,flash:0,aim:origin,pulse:rand(),dest:null,route:0}
 })
 const stream=new Float32Array(flock.length*24)
 const s={stream,flock,site:[0,0,-5],events:[],heat:0,blast:0,serial:0,teams,swaps:0}
 let now=0,begin=0,span=14+rand()*3,ring=11,angle=.19,release=-50,rest=0,change=4
 // Stagger foreground visits. A single crew can send three inspectors.
 let inspection=23+rand()*13,crews=4
 const lamps={survey:0,scan:1,probe:2,repair:3}
 const corners=[[-1,-1],[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0]]
 function assign(p,i,working,progress){
  if(working&&i>=10-crews&&progress>(i-10+crews)*.083){
   p.mode='repair';p.anchor=s.site
  }else if(p.mode==='repair'||now>p.until||!p.anchor){
   const visit=i===0&&now>=inspection
   if(visit)inspection=now+37+rand()*29
   p.mode=visit?'scan':rand()<.48?'probe':'survey'
   p.ring=i===0?10+Math.floor(rand()*5):Math.floor(rand()*13)
   p.a+=1+rand()*3
   p.until=now+(visit?9:10+rand()*9)
   p.anchor=p.mode==='scan'?[snap(sin(p.a)*2.1),snap(.42*sin(p.a*3)),snap(-cos(p.a)*2.1)]:mooring(dataNow,p.ring,p.a)
   p.next=now
  }
  if(p.mode==='probe')p.anchor=mooring(dataNow,p.ring,p.a)
  if(now>p.next){
   p.step=(p.step+p.turn+8)%8
   p.next=now+(p.mode==='scan'?1.65:p.mode==='survey'?.86:.64)+.25*rand()
   if(p.mode==='survey'){
    p.a+=p.turn*.32
    p.anchor=mooring(dataNow,p.ring,p.a)
   }
  }
 }
 function dispatch(f,p){
  const [x,y,z]=p.anchor,j=f.slot
  let a=j%4-1.5,b=Math.floor(j/4)-1,c=0
  if(p.mode==='scan'){
   // Three instruments close in. Their escorts hold a wider perimeter.
   const k=j<3?1:4.7
   a=(j<3?j-1:a*1.6)+.5*corners[p.step][0]
   b=j<3?.43*corners[p.step][1]:b*1.7
   f.dest=[k*x+.55*a*cos(p.a),k*y+.58*b,k*z+.55*a*sin(p.a)].map(snap)
   f.aim=origin
  }else{
   const [u,v]=corners[(p.step+Math.floor(j/4)*2)%8]
   const width=Math.min(2.1,.64+hypot(x,y,z)*.09)
   if(p.mode==='repair'){
    a=(Math.floor(rand()*7)-3)*.43;b=(Math.floor(rand()*7)-3)*.43;c=(Math.floor(rand()*5)-2)*.43
   }else{
    a=.34*a+1.24*u;b=.39*b+1.24*v;c=.28*(j%3-1)
   }
   const offsets=[[a,b,c],[c,a,b],[b,c,a]][f.team%3]
   f.dest=offsets.map((o,k)=>snap(p.anchor[k]+width*o))
   f.aim=p.anchor
  }
  if(Math.max(...f.dest.map(abs))<1.26)f.dest[2]=f.dest[2]<0?-1.47:1.47
  f.route=Math.floor(rand()*3)
 }
 function fly(f,p,dt){
  if(f.axis<0&&now>=f.until){
   if(!f.dest||f.task!==p.mode){dispatch(f,p);f.task=p.mode;f.flash=0}
   // Traverse one edge at a time. Never cut a corner through the viewer.
   let best=0
   for(let j=0;j<3;j++){
    const k=(f.route+j)%3,x=f[axes[k]],to=f.dest[k]
    const other=Math.max(abs(f[axes[(k+1)%3]]),abs(f[axes[(k+2)%3]]))
    if(other<1.24&&(x*to<=0||abs(to)<1.24))continue
    // Prefer the outward leg before crossing to another sector.
    const weight=abs(to-x)*(j===0?1.38:1)*(abs(to)>abs(x)&&x*to>=0?2.8:1)
    if(weight>best){best=weight;f.axis=k}
   }
   if(f.axis<0){
    // Detour around the central exclusion cube when crossing to its opposite face.
    if(f.dest.some((x,k)=>x!==f[axes[k]])){
     const k=axes.findIndex(key=>abs(f[key])<1.24)
     if(k>=0){f.dest[k]=1.47;return}
    }
    f.dest=null
    f.until=now+(p.mode==='scan'?.79:p.mode==='probe'?.38:.13)*(.52+rand())*(1-.78*s.heat)
    if(p.mode!=='survey'&&(p.mode==='scan'?f.slot<3:hypot(f.x-p.anchor[0],f.y-p.anchor[1],f.z-p.anchor[2])<4.2)&&rand()<(p.mode==='scan'?.91:.58)){
     f.flash=1;s.events.push(f)
    }
   }else{
    f.trail=[f.x,f.y,f.z]
    f.rate=f.speed*(p.mode==='scan'&&f.dist<5?2.45:3.6+rand()*2.9+Math.min(11,f.dist*.33)+(p.mode==='repair'?10*s.heat:0))
   }
  }
  if(f.axis>=0){
   const key=axes[f.axis],d=f.dest[f.axis]-f[key],step=f.rate*dt
   if(abs(d)<=step){
    f[key]=f.dest[f.axis];f.route=(f.axis+1)%3;f.axis=-1
    f.until=now+.018*(1-s.heat)
   }else f[key]+=Math.sign(d)*step
  }
 }
 let dataNow
 function step(dt){
  now+=dt
  if(now>begin+span&&release<begin){
   release=now;s.serial++;rest=5+rand()*5
   for(const f of flock)if(teams[f.team].mode==='repair'&&hypot(f.x-s.site[0],f.y-s.site[1],f.z-s.site[2])<6){
    const a=rand()*tau,b=rand()*2-1,k=(7+rand()*16)*(.6+Math.min(1,hypot(...s.site)/9))
    const r=k*Math.sqrt(1-b*b)
    f.kick=[r*sin(a),k*b,r*cos(a)];f.flash=1;f.axis=-1;f.dest=null
   }
  }
  if(release>=begin&&now>release+rest){
   begin=now;span=13+rand()*15
   let next
   // Keep inner repairs brief and separate them with at least one distant job.
   do next=ring<13&&rand()<.26?13+Math.floor(rand()*6):Math.floor(rand()*13)
   while(next===ring)
   crews=next>=15?2:next>=12?3:4+Math.floor(rand()*2)
   ring=next;angle+=1.4+rand()*3.5
  }
  const age=now-release,work=release<begin,progress=Math.min(1,(now-begin)/span)
  s.heat=work?progress**2:0;s.blast=Math.exp(-age*3.1)
  if(work)s.site=mooring(dataNow,ring,angle+.095*sin(now*.83))
  teams.forEach((p,i)=>assign(p,i,work,progress))
  if(now>=change){
   change=now+2+rand()*4
   for(let i=0;i<4;i++){
    const a=flock[Math.floor(rand()*120)],b=flock[Math.floor(rand()*120)]
    if(a.team===b.team)continue
    ;[a.team,b.team]=[b.team,a.team];[a.slot,b.slot]=[b.slot,a.slot];s.swaps++
    for(const f of [a,b]){f.dest=null;f.axis=-1}
   }
  }
  for(const f of flock){
   const p=teams[f.team],{x,y,z}=f
   f.flash*=Math.exp(-dt*(p.mode==='scan'?3.4:15))
   if(f.kick){
    const k=dt*Math.exp(-age*2.6)
    if(Math.max(abs(x+k*f.kick[0]),abs(y+k*f.kick[1]),abs(z+k*f.kick[2]))>1.24){
     f.x+=k*f.kick[0];f.y+=k*f.kick[1];f.z+=k*f.kick[2]
    }
    f.trail=[x-f.kick[0]*k*3,y-f.kick[1]*k*3,z-f.kick[2]*k*3]
    if(age>1.06)f.kick=null
   }else fly(f,p,dt)
   f.vx=(f.x-x)/dt;f.vy=(f.y-y)/dt;f.vz=(f.z-z)/dt
   f.speedNow=hypot(f.vx,f.vy,f.vz)
   const d=hypot(f.x,f.y,f.z)
   f.radial=(d-f.dist)/dt;f.dist=d
   f.scan=p.mode==='scan'&&f.slot<3
   f.mode=f.kick?3:p.mode==='scan'&&!f.scan?0:lamps[p.mode]
   f.aim=f.scan?origin:p.anchor
   const aim=f.scan||f.flash>.04||f.speedNow<.2
   const u=aim?f.aim[0]-f.x:f.vx,v=aim?f.aim[1]-f.y:f.vy,w=aim?f.aim[2]-f.z:f.vz
   const turn=Math.atan2(u,w)-f.yaw,blend=1-Math.exp(-dt*12)
   f.yaw+=blend*Math.atan2(sin(turn),cos(turn))
   f.pitch+=blend*(Math.atan2(v,hypot(u,w))-f.pitch)
  }
 }
 return (t,data)=>{
  dataNow=data;s.events.length=0
  const delta=Math.min(.25,Math.max(0,t-now))
  if(t>now+.25){
   const skip=t-now-.25
   now+=skip;begin+=skip;release+=skip;change+=skip;inspection+=skip
   for(const p of teams){p.until+=skip;p.next+=skip}
   for(const f of flock)f.until+=skip
  }
  const steps=Math.ceil(delta*60)
  for(let k=0;k<steps;k++)step(delta/steps)
  for(let i=0;i<flock.length;i++){
   const f=flock[i],j=i*24
   stream.set([f.x,f.y,f.z,f.size,f.vx,f.vy,f.vz,f.yaw,f.flash,s.heat,s.blast,f.rank,
    ...s.site,i,...f.aim,f.pitch,...f.trail,f.mode||0],j)
  }
  return s
 }
}
