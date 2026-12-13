// Local +Z points through the optic. Cross-sections are joined by flat facets.
function hull(){
 const faces=[],vertices=[]
 function face(a,b,c,material){
  const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i])
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
  const len=Math.hypot(...n)
  for(const p of [a,b,c])vertices.push(...p,...n.map(x=>x/len),material)
  faces.push({points:[a,b,c],material,shade:n[1]/len})
 }
 function solid(x,y,sides,sections){
  let last
  for(const [z,w,h,m,dx=0,dy=0] of sections){
   const ring=Array.from({length:sides},(_,i)=>{
    const a=2*Math.PI*(i+.5)/sides
    return [x+dx+w*Math.cos(a),y+dy+h*Math.sin(a),z]
   })
   if(last)for(let i=0;i<sides;i++){
    const j=(i+1)%sides
    face(last[i],last[j],ring[j],m);face(last[i],ring[j],ring[i],m)
   }
   if(!last||z===sections[sections.length-1][0])for(let i=1;i<sides-1;i++){
    if(last)face(ring[0],ring[i],ring[i+1],m)
    else face(ring[0],ring[i+1],ring[i],m)
   }
   last=ring
  }
 }
 solid(0,0,8,[[-.77,.31,.29,1],[-.54,.59,.51,2],[.24,.63,.54,0],[.52,.47,.42,1],[.56,.37,.34,0]])
 solid(0,0,8,[[.555,.28,.28,2],[.66,.25,.25,2],[.69,.195,.195,3],[.72,.071,.071,4]])
 solid(0,0,4,[[-.785,.29,.07,3],[-.77,.29,.07,3]])
 for(const side of [-1,1]){
  solid(.72*side,0,4,[[-.32,.66,.15,1],[.08,.65,.16,1]])
  solid(.96*side,0,6,[[-.87,.16,.17,3],[-.79,.27,.25,2],[-.45,.31,.32,0],[-.39,.31,.32,3],[.36,.28,.29,0],[.49,.18,.17,1]])
  solid(.96*side,0,4,[[.49,.18,.055,3],[.51,.18,.055,3]])
  for(const sign of [-1,1])solid(side,sign*.15,4,[[-.93,.115,.07,2,.29*side,.49*sign],[-.32,.17,.13,1,.13*side,.16*sign],[.04,.16,.11,0]])
 }
 return {faces,vertices:new Float32Array(vertices)}
}

// A faceted proxy for the software renderer. Depth-sort projected faces.
function surveyor(c,project,f,t,blast){
 const {x,y,z,yaw,pitch,flash,dist}=f,p=project(x,y,z)
 if(!p||p[0]<-110||p[1]<-110||p[0]>c.canvas.width+110||p[1]>c.canvas.height+110)return
 const lamp=['#ff9b24','#44eeff','#b566ff','#ff290b'][f.mode||0]
 const size=f.size*(1+.013*Math.min(30,dist)),r=size*p[2]
 const a=Math.sin(yaw),b=Math.cos(yaw),d=Math.sin(pitch),e=Math.cos(pitch)
 function point(X,Y,Z){
  const w=e*Z-d*Y
  return project(x+size*(b*X+a*w),y+size*(e*Y+d*Z),z+size*(b*w-a*X))
 }
 const beam=flash>.09&&blast<.002
 const k=Math.min(1,.92/Math.max(.001,Math.hypot(x-f.trail[0],y-f.trail[1],z-f.trail[2])))
 const end=beam?(f.scan?project(.53*x+.2*Math.sin(4*t),.53*y+.22*Math.cos(3*t),.53*z):project(...f.aim)):project(x+k*(f.trail[0]-x),y+k*(f.trail[1]-y),z+k*(f.trail[2]-z))
 if(end&&(beam||f.speedNow>.1)){
  c.strokeStyle=lamp+(beam?'98':'26');c.lineWidth=beam?1.3:1
  c.beginPath();c.moveTo(...p.slice(0,2));c.lineTo(end[0],end[1]);c.stroke()
 }
 const faces=[]
 for(const side of [-1,0,1]){
  const w=side?.28:.67,h=side?.32:.54
  const pts=Array.from({length:8},(_,j)=>point(side+(j&1?w:-w),j&2?h:-h,j&4?.56:-.74))
  if(pts.some(v=>!v))continue
  for(const [i,j,k,l,col] of [[0,1,3,2,'#3f2a22'],[4,5,7,6,'#211b1b'],[0,4,6,2,'#5b3827'],[1,5,7,3,'#3c3332'],[2,3,7,6,'#806849'],[0,1,5,4,'#0e111c']]){
   const q=[pts[i],pts[j],pts[k],pts[l]]
   faces.push({q,col,z:q.reduce((v,p)=>v+p[2],0)})
  }
 }
 c.lineWidth=.6;c.strokeStyle='#a87845'
 for(const {q,col} of faces.sort((a,b)=>a.z-b.z)){
  c.fillStyle=col;c.beginPath();for(const v of q)c.lineTo(v[0],v[1])
  c.closePath();c.fill();c.stroke()
 }
 for(let i=-1;i<=1;i++){
  const front=point(i,0,.62),rear=point(i,0,-.8)
  if(!front||!rear)continue
  const [u,v]=front[2]>rear[2]?front:rear
  const w=Math.max(.45,r*(i?.14:.24))
  if(!i&&r>6){
   c.strokeStyle='#e2b569';c.lineWidth=.8
   c.beginPath();c.arc(u,v,w*1.68,0,Math.PI*2);c.stroke()
  }
  for(const [k,col] of [[2.3,lamp+'42'],[1.2,lamp],[.46,'#ffebc5']]){
   c.fillStyle=col;c.beginPath();c.arc(u,v,w*k,0,2*Math.PI);c.fill()
  }
 }
}
