// CPU path for browsers without WebGL. Interpolate directions in small tiles.
function lantern(canvas,images){
  const world=procession(),c=canvas.getContext('2d',{alpha:false}),sheet=document.createElement('canvas'),s=sheet.getContext('2d')
 const pixels=new Uint32Array(images[0].getContext('2d').getImageData(0,0,2048,1024).data.buffer)
 let buf,out,w,h
  function size(scale){
 const k=Math.min(scale,Math.sqrt(650000/(innerWidth*innerHeight)))
 canvas.width=2*Math.round(k*canvas.clientWidth/2);canvas.height=Math.round(k*canvas.clientHeight)
 }
 const swarm=murmuration()
 function draw(t,m,dual,preview=false){
 const {data,weather,close}=world(t)
 const choir=(preview?murmuration():swarm)(t,data)
 let vw=canvas.width/(dual?2:1),vh=canvas.height,z=dual?.96:Math.min(1.09,.715*Math.max(1,Math.sqrt(vh/vw)))
 if(w!==vw||h!==vh){
 w=sheet.width=vw;h=sheet.height=vh;buf=s.createImageData(w,h);out=new Uint32Array(buf.data.buffer)
 }
 const ct=Math.cos(.009*t),st=Math.sin(.009*t),cp=Math.cos(.006*t),sp=Math.sin(.006*t)
 function uv(x,y){
 let u=(2*x-w)*z/h,v=(h-2*y)*z/h
 if(dual){let r=u*u+v*v;u*=.87+.13*r;v*=.87+.13*r}
 let X=m[0]*u+m[3]*v-m[6],Y=m[1]*u+m[4]*v-m[7],Z=m[2]*u+m[5]*v-m[8]
 const xx=X*ct-Y*st,yy=X*st+Y*ct,zz=yy*sp+Z*cp
 return [1024+325.949*Math.atan2(xx,-zz),512-325.949*Math.atan2(yy*cp-Z*sp,Math.hypot(xx,zz))]
 }
 for(let y=0;y<h;y+=6){
 let l=uv(0,y),b=uv(0,y+6)
 for(let x=0;x<w;x+=6){
 let r=uv(x+6,y),d=uv(x+6,y+6)
 for(let j=0;j<6&&y+j<h;j++){
 let q=j/6,dx=l[0]+((b[0]-l[0]+3072)%2048-1024)*q,dy=l[1]+(b[1]-l[1])*q
 let ex=r[0]+((d[0]-r[0]+3072)%2048-1024)*q
 let sx=((ex-dx+3072)%2048-1024)/6,sy=(r[1]+(d[1]-r[1])*q-dy)/6
 for(let k=0;k<6&&x+k<w;k++)out[(y+j)*w+x+k]=pixels[Math.min(1023,dy|0)*2048+(((dx+2048)%2048)|0)]||0xff120a0a,dx+=sx,dy+=sy
 }
 l=r;b=d
 }
 }
 s.putImageData(buf,0,0)
 let ramp=(a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a))),dark=weather,light=.5+.5*Math.sin(t*.18)
 for(let i=0;i<(dual?2:1);i++){
 c.save();c.translate(i*w,0);c.beginPath();c.rect(0,0,w,h);c.clip();c.drawImage(sheet,0,0)
 function wash(color,k){c.globalAlpha=k;c.fillStyle=color;c.fillRect(0,0,w,h);c.globalAlpha=1}
 wash('#091328',.13-.1*dark)
 const f=h/(2*z)
 function project(x,y,z){
 x+=.095*m[6]-.105*m[3];y+=.105+.095*m[7]-.105*m[4];z+=.095*m[8]-.105*m[5]
 let depth=-x*m[6]-y*m[7]-z*m[8]
 if(depth<.1)return
 let u=w/2+f*(x*m[0]+y*m[1]+z*m[2]-(dual?(i-.5)*.062:0))/depth,v=h/2-f*(x*m[3]+y*m[4]+z*m[5])/depth
 return [u,v,f/depth]
 }
 // Sample the closed meshes as short tangent strips, then sort per eye.
 const strips=[],tau=2*Math.PI
 for(let j=0;j<data.length;j+=24){
  const row=data[j+12],r=data[j+3],width=data[j+11],repeat=data[j+14]
  const n=repeat*Math.ceil((row===2?90:156)/repeat)
  const k=Math.max(0,Math.min(1,(r-2)/3)),e=k*k*(3-2*k)
  function point(a,v){
   const b=data[j+16]*a+data[j+18],tilt=data[j+20]*Math.sin(b+.7)
   const lat=data[j+7]+data[j+17]*Math.sin(b)+v*width*Math.cos(tilt)
   const d=1+data[j+19]*Math.cos(b)+v*width*Math.sin(tilt)
   const x=d*Math.sin(a)*Math.cos(lat)+.23*e,y=d*Math.sin(lat)+.067*e,z=-d*Math.cos(a)*Math.cos(lat)-.18*e
   return project(r*(x*data[j]+y*data[j+4]+z*data[j+8]),r*(x*data[j+1]+y*data[j+5]+z*data[j+9]),r*(x*data[j+2]+y*data[j+6]+z*data[j+10]))
  }
  for(let col=0;col<n;col++){
   const a=tau*(col+.5)/n,p=point(a,0)
   if(!p||p[0]<-.35*h||p[0]>w+.35*h||p[1]<-.35*h||p[1]>h*1.35)continue
   const q=point(a+tau/n*.01,0),b=point(a,-.01)
   if(!q||!b)continue
   const pulse=(.5+.5*Math.cos((a-data[j+15])*3))**18
   const alpha=Math.min(1,data[j+13]*(.79+.49*pulse+(row===5?data[j+21]*.37:0)))
   strips.push({p,q,b,row,alpha,sx:(col*repeat%n)*1536/n,sw:1536*repeat/n})
  }
 }
 strips.sort((a,b)=>a.p[2]-b.p[2])
 for(const {p,q,b,row,alpha,sx,sw} of strips){
  c.save()
  c.globalAlpha=alpha
  c.globalCompositeOperation=row===0||row===4?'source-over':'lighter'
  c.transform((q[0]-p[0])*100,(q[1]-p[1])*100,(b[0]-p[0])*100,(b[1]-p[1])*100,p[0],p[1])
  c.drawImage(images[1],sx,row*256,sw,256,-.535,-.5,1.07,1)
  c.restore()
 }
 c.globalCompositeOperation='source-over'
  c.globalAlpha=1
 for(let j=0;j<540;j++){
 let a=j*2.4+t*.024,r=2+j%11,y=(j*13.531+t*(.1+j%6*.045)+1.1*Math.sin(t*.12))%24-12
 let q=project(r*Math.cos(a),y,r*Math.sin(a))
 if(!q||q[0]<0||q[0]>w||q[1]<0||q[1]>h)continue
 let k=j%9?1:q[2]*.074
 c.fillStyle=j%5?'#b8e4ed99':'#ffd89cbb';c.fillRect(q[0],q[1],k,k*(1.3*Math.sin(j+t)))
 }
 for(const f of choir.flock.slice().sort((a,b)=>b.dist-a.dist))surveyor(c,project,f,t,choir.blast)
 if(choir.blast>.012){
  const [X,Y,Z]=choir.site,L=Math.hypot(X,Y,Z),k=Math.hypot(X,Z)||1
  for(const f of choir.flock){
   const j=f.rank*6.283,r=L*(.04+.72*(1-choir.blast**.62))
   const a=r*Math.cos(j),b=r*Math.sin(j),p=project(X-a*Z/k-b*X*Y/(k*L),Y+b*k/L,Z+a*X/k-b*Z*Y/(k*L))
   if(p){c.fillStyle='#ff6938';c.fillRect(p[0],p[1],5,1.3)}
  }
 }
 wash('#ffcb86',.021*light);wash('#000',1-ramp(-3,2));c.restore()
 }
 return {weather,close,choir}
 }
 return {draw,size}
}
