// Radius, initial roll and pitch, spin, unit-axis seed, impulse velocity.
const shells=[
 [39,.29,.15,.014,.1,1,.4,.18],
 [26,-.84,.54,-.023,1,.2,-.4,-.23],
 [17,.09,-.05,.021,.3,1,.1,.26],
 [11,1.31,-.42,-.036,1,-.4,.28,.41],
 [7.6,-.52,.03,.046,.2,.6,1,-.33],
 [5.1,.38,-.08,-.028,.24,1,.3,.28],
 [3.65,.91,.06,.053,.5,.5,-1,-.52],
 [2.55,-.24,.39,-.056,1,.3,.2,.65],
 [1.93,-.33,-.28,.074,.3,1,-.42,-.42]
]
function procession(random=Math.random){
 const {sin,cos,PI:pi}=Math,tau=2*pi
 const passes=shells.map(([r,roll,pitch,s,x,y,z,speed])=>{
  const l=Math.hypot(x,y,z)
  return {r,roll,pitch,s,x:x/l,y:y/l,z:z/l,speed,phase:random()*tau,charge:random()*tau,rate:1,target:1,next:0}
 })
 const buf=new Float32Array(24*24)
 const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
 let last=0,next=0,from=.4,to=.4,wind=0,span=1
 return function sample(time){
  const t=Math.max(0,time),dt=Math.max(0,t-last);last=t
  if(t>=next){span=11+random()*19;next=t+span;from=to;to=random()}
  const weather=from+(to-from)*ease(1+(t-next)/span)
  wind+=dt*(.8+.47*weather)
  const close=ease((.5-.5*cos(wind*.141)-.58)/.39)
  const breath=sin(wind*.77+.5*sin(t*.24))
  const beat=wind*5.2+.67*sin(wind*.95)
  const heart=(.5+.5*cos(beat))**10+.54*(.5+.5*cos(beat-1.6))**13
  let k=0
  passes.forEach((p,index)=>{
   const {r,roll,pitch,s,x,y,z,phase,speed}=p
   if(t>=p.next){p.next=t+1.6+random()*6;p.target=.32+random()**2*2.4}
   p.rate+=(p.target-p.rate)*(1-Math.exp(-dt*1.6))
   p.charge=(p.charge+dt*speed*(p.rate+.46*weather))%tau
   const a=s*wind+.047*(sin(t*.19+phase)-sin(phase)),C=cos(a),S=sin(a),K=1-C
   const R=cos(roll),U=sin(roll),B=cos(pitch),D=sin(pitch)
   function vector(i,j,l){
    const dot=(i*x+j*y+l*z)*K
    buf[k++]=i*C+(y*l-z*j)*S+x*dot
    buf[k++]=j*C+(z*i-x*l)*S+y*dot
    buf[k++]=l*C+(x*j-y*i)*S+z*dot
   }
   // Longitude traces a small circle or a closed spherical braid.
   // Paired strands exchange depth a quarter-cycle ahead of latitude.
   function band(row,lat,width,alpha,repeats,waves=0,amp=0,offset=0,depth=0,bank=0){
    vector(R,U,0);buf[k++]=index===8?1.95-.73*close:r*(1+.035*breath+.024*sin(phase+t*.38))
    vector(-U*B,R*B,D);buf[k++]=lat
    vector(U*D,-R*D,B);buf[k++]=width
    buf[k++]=row;buf[k++]=alpha;buf[k++]=repeats;buf[k++]=p.charge
    buf[k++]=waves;buf[k++]=amp;buf[k++]=offset+.13*sin(phase+wind*.39)+wind*s*1.4;buf[k++]=depth
    buf[k++]=bank;buf[k++]=heart;buf[k++]=breath;buf[k++]=index
   }
   switch(index){
    case 0:
     for(let i=-3;i<=3;i++)band(2,i*.34,.051,.19,5,4,.055,i*.49)
     break
    case 1:
     for(let i of [-1,1])band(2,i*.48,.142,.37,4,3,.18,i*1.57)
     break
    case 2:
     for(let i of [-1,1])band(4,i*.77,.38,.72,3)
     break
    case 3:
     band(0,.1,.235,.74,4)
     band(2,-.12,.08,.72,5)
     break
    case 4:
     for(let i of [0,pi])band(2,.05,.097,.69,5,5,.17+.025*breath,i,.16,.28)
     break
    case 5:
     band(1,.05,.39+.074*breath,.84,3,3,.27,0,.29,.83)
     band(0,.05,.32,1,4,3,.27,pi,.29,.83)
     break
    case 6:
     for(let i of [0,pi])band(5,-.33,.22,.93,3,6,.086+.017*heart,i,.14,.24)
     break
    case 7:
     band(2,.03,.159,.62,3,2,.29,1.2,.23,.69)
     break
    case 8:
     band(3,.035,.23+.29*close,.8+.2*close,2,2,.17,2,.08,.32)
     break
   }
  })
  return {data:buf.subarray(0,k),weather,close}
 }
}
