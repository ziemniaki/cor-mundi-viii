// The witness is at the origin. Distances are in metres.
function theatre(canvas,images){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:true})
 if(!gl)return lantern(canvas,images)
 const common=`#version 300 es
 precision highp float;
 uniform float t,eye,aspect,zoom;
 uniform mat3 basis;
 uniform sampler2D horizon,icons;
 const float pi=3.14159265;
 mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 float hash(float x){return fract(sin(x*13.483)*4231.7);}
 uniform float weather;
 float fade(){return smoothstep(-3.,2.,t);}
 `
 function program(v,f){
  let p=gl.createProgram()
  for(let [type,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
   let s=gl.createShader(type);gl.shaderSource(s,common+src);gl.compileShader(s)
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
   gl.attachShader(p,s);gl.deleteShader(s)
  }
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
  gl.useProgram(p)
  let u={};for(let k of ['t','eye','aspect','basis','zoom','icons','frame','dual','layers[0]','weather'])u[k]=gl.getUniformLocation(p,k)
  gl.uniform1i(u.icons,1);gl.uniform1i(u.frame,4)
  return {p,u}
 }
 const screen=`out vec2 uv;
 void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0.,1.);}`
 const sky=program(screen,`in vec2 uv;out vec4 color;
 void main(){
 vec3 d=normalize(basis*vec3((uv*2.-1.)*vec2(aspect,1.)*zoom,-1.));
 d.xy=rot(.009*t)*d.xy;
 d.yz=rot(.006*t)*d.yz;
 float a=atan(d.x,-d.z),h=asin(clamp(d.y,-1.,1.));
 vec2 uv0=vec2(.5+a/(2.*pi),.5-h/pi);
 vec3 c=textureLod(horizon,uv0,0.).rgb;
 float wave=d.y+.21*sin(4.*a+t*.12)*cos(h)+.096*sin(9.*a-1.6*h+t*.21)*cos(h);
 float flare=pow(.5+.5*cos(t*.43+sin(t*.253)),7.);
 float veil=exp(-abs(wave)*6.);
 vec3 ink=mix(vec3(.054,.26,.38),vec3(.55,.105,.034),.5+.5*sin(t*.17+d.x*3.));
 float threads=pow(max(0.,cos(190.*wave+sin(a*14.+t)*3.)),14.);
 c+=ink*veil*(.12+.25*weather+threads*.31+flare*.55);
 c+=vec3(.4,.12,.02)*pow(max(0.,-d.z),27.)*(.46+.47*flare);
 c=mix(c,vec3(.013,.015,.038),smoothstep(1.33,1.57,abs(h)));
 color=vec4(c*fade(),1.);
 }`)
   const project=`
 void project(vec3 w){
 vec3 p=transpose(basis)*(w-vec3(0.,-.105,0.)-basis*vec3(0.,.105,-.095));p.x-=eye;
 float z=-p.z;
 gl_Position=vec4(p.xy/(zoom*vec2(aspect,1.)),z*1.002-.16,z);
 }
 vec2 quad(){int k=gl_VertexID%6;return vec2(k==1||k==2||k==4?1.:0.,k==2||k==4||k==5?1.:0.);}
 `
 // Indexed grid shared by all strands. One full turn, including both seam edges.
 const paint=program(project+`
 uniform vec4 layers[144];
 out vec2 uv;
 out float path;
 out float charge,light;
 flat out vec3 mat;
 void main(){
 int j=gl_InstanceID*6;
 vec4 X=layers[j],Y=layers[j+1],Z=layers[j+2],s=layers[j+3],wave=layers[j+4],bio=layers[j+5];
 float u=float(gl_VertexID%161)/160.,v=float(gl_VertexID/161)/4.;
 float a=2.*pi*u,b=wave.x*a+wave.z;
 float tilt=bio.x*sin(b+.7);
 float offset=(.5-v)*Z.w;
 float lat=Y.w+wave.y*sin(b)+offset*cos(tilt);
 float radius=X.w*(1.+wave.w*cos(b)+offset*sin(tilt));
 vec3 dir=vec3(sin(a)*cos(lat),sin(lat),-cos(a)*cos(lat));
 vec3 eccentric=vec3(.23,.067,-.18)*smoothstep(2.,5.,X.w);
 project(mat3(X.xyz,Y.xyz,Z.xyz)*(dir*radius+X.w*eccentric));
 uv=vec2(u*s.z,v);
 float q=a-s.w;
 path=q/(2.*pi);
 charge=pow(.5+.5*cos(q*3.),18.)+.55*pow(.5+.5*cos(q*7.+wave.z),16.);
 light=.78+.22*cos(b)+.15*bio.z+.28*weather;
 mat=vec3(s.xy,bio.y);
 }`,`in vec2 uv;in float path;in float charge,light;flat in vec3 mat;out vec4 color;
 void main(){
 float row=mat.x,v=uv.y;
 vec4 ink=texture(icons,vec2(uv.x,(row+v)/6.));
 float edge=smoothstep(0.,.098,min(v,1.-v));
 float alpha=edge*mat.y;
 float pulse=charge;
 vec3 tint=vec3(1.,.51,.14);
 if(row==1.||row==3.){
 tint=vec3(.08,.72,1.);
 ink.rgb*=vec3(.59,1.04,1.22);
 }
 if(row==5.){tint=vec3(1.,.047,.012);pulse+=mat.z*.84;}
 float d=abs(v-.5);
 float wire=exp(-d*19.);
 float glow=exp(-d*6.);
 float current=row==4.?0.:row==3.?.10:row==5.?.61:.4;
 vec3 aura=tint*(glow*(.056+.48*pulse)+wire*(.18+1.16*pulse))*current;
 // Short trains of impulses ride individual fibres.
 vec2 packet=vec2(fract(path*3.+.5)-.5,(v-.5)*.24);
 float point=length(packet);
 float echo=length(packet+vec2(.031,0.));
 aura+=current*(tint+vec3(.44))*(3.4*exp(-point*94.)+1.53*exp(-echo*162.));
 float shine=light*(.79+.72*pulse);
 if(row==4.)shine*=.81;
 if(row==5.)shine*=1.34;
 if((ink.a+aura.r+aura.b)*alpha<.012)discard;
 color=vec4((ink.rgb*shine+aura)*alpha*fade(),ink.a*alpha);
 }`)
  // Loose leaves of the book, folded around their central spine.
 const leaves=program(project+`out vec2 st;out float shade;flat out float n;
 void main(){
 float j=float(gl_InstanceID);n=hash(j+1.);
 float b=hash(j+3.);float speed=.06+.24*n;
 float phase=t*1.22+3.*sin(t*.19);
 float y=mod(b*22.+phase*speed,22.)-11.;
 float a=j*2.4+.044*phase*(.4+n)+sin(j+t*.11)*.19;
 float radius=2.4+hash(j+7.)*9.+.47*sin(t*.29+j);
 vec2 q=quad();q.x=(q.x+float(gl_VertexID/6))*.5;st=q;
 vec3 p=vec3(q-.5,abs(q.x-.5)*(.22+.39*sin(t*2.+j)));
 p.xy*=vec2(.72,1.);p.xy=rot(j+t*.28)*p.xy;p.yz=rot(a+t*.57)*p.yz;p.xz=rot(t*.31+j)*p.xz;
 shade=.53+.47*sin(a+t*.57);
 p*=.13*(1.-smoothstep(9.,11.,abs(y)))*(.74+.34*weather);
 project(p+vec3(radius*cos(a),y,radius*sin(a)));
 }`,`in vec2 st;in float shade;flat in float n;out vec4 color;
 void main(){
 vec3 c=mix(vec3(.16,.18,.23),vec3(.88,.9,.81),shade);
 if(n<.29)c*=vec3(.86,.12,.08);
 if(abs(st.x-.5)<.36&&abs(st.y-.5)<.34&&fract(st.y*19.)<.38)c*=.33;
 if(min(min(st.x,1.-st.x),min(st.y,1.-st.y))<.037)c=vec3(.87,.75,.49);
 color=vec4(c*fade(),1.);
 }`)
 const dust=program(project+`out vec3 ember;
 void main(){
 float j=float(gl_VertexID),b=hash(j+6.),k=hash(j+1.);
 float a=j*2.4+t*.015+.07*sin(t*.32+j);
 float y=mod(24.*b+t*(.078+.25*k)+1.1*sin(t*.12),24.)-12.;
 float r=1.9+10.*hash(j+9.);
 project(vec3(cos(a)*r,y,sin(a)*r));
 gl_PointSize=clamp((6.+k*14.)/max(1.,gl_Position.w),1.,21.);
 ember=mix(vec3(.28,.65,.78),vec3(1.,.82,.55),b)*fade()*(.61+.39*sin(j+t*1.1));
 }`,`in vec3 ember;out vec4 color;
 void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);color=vec4(ember*(exp(-r*22.)*2.+.27*exp(-r*4.)),1.);}`)
 const lens=program(screen,`in vec2 uv;out vec4 color;uniform sampler2D frame;uniform bool dual;
 void main(){
 vec2 q=uv;float mask=1.;
 if(dual){
 float side=step(.5,q.x);
 vec2 p=vec2(q.x*2.-side,q.y)*2.-1.;
 p.x+=(side-.5)*.084;
 float r=dot(p,p);
 p*=.806+.17*r+.046*r*r;
 mask=1.-smoothstep(.88,1.,max(abs(p.x),abs(p.y)));
 q=(p+1.)*.5;q.x=(q.x+side)*.5;
 }
 vec3 c=texture(frame,q).rgb;
 color=vec4(c*mask,1.);
 }`)
 const chassis=`
 layout(location=0) in vec4 body;
 layout(location=1) in vec4 flight;
 layout(location=2) in vec4 state;
 layout(location=3) in vec4 joint;
 layout(location=5) in vec4 aim;
 layout(location=6) in vec4 wake;
 vec3 orient(vec3 p){
  p.yz=rot(-aim.w)*p.yz;
  p.xz=rot(-flight.w)*p.xz;
  return p;
 }
 float scale(){return body.w*(1.+.013*min(30.,length(body.xyz)));}
 vec3 lamp(){
  if(wake.w<.5)return vec3(1.,.51,.086);
  if(wake.w<1.5)return vec3(.12,.9,1.);
  if(wake.w<2.5)return vec3(.67,.27,1.);
  return vec3(1.,.047,.012);
 }
 `
 const metal=program(project+chassis+`
 layout(location=4) in vec3 point;
 layout(location=7) in vec4 normal;
 out vec3 shade,metalPoint;flat out float alloy;
 void main(){
 vec3 n=orient(normal.xyz),pos=body.xyz+orient(point)*scale();
 vec3 v=normalize(-pos),r=reflect(-v,n);
 float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
 float light=max(0.,dot(n,normalize(vec3(-.5,.9,.42))));
 float strip=pow(max(0.,1.-abs(r.y-.42)),12.);
 float m=normal.w;
 vec3 c=vec3(.045,.044,.048)+vec3(.23,.204,.167)*light;
 c+=vec3(.53,.57,.60)*(strip*.69+edge*.49);
 c+=vec3(1.,.51,.21)*pow(max(0.,-r.x),13.)*.75;
 c*=m==0.?.62:m==1.?1.:1.38;
 c+=lamp()*.14*state.x;
 if(m>2.5)c=m>3.5?mix(lamp(),vec3(1.),.61):lamp()*(.81+state.x);
 metalPoint=point;alloy=m;shade=c*fade();project(pos);
 }`,`in vec3 shade,metalPoint;flat in float alloy;out vec4 color;
 void main(){
 vec3 c=shade;
 vec3 p=metalPoint;
 float detail=1.-smoothstep(.085,.29,length(fwidth(p)));
 if(alloy<2.5&&detail>0.){
  // Corrosion and incisions stay in hull coordinates as the vehicle turns.
  float pit=fract(sin(dot(floor(p*34.),vec3(13.71,53.42,37.31)))*2731.45);
  float tarnish=sin(14.*p.x+sin(21.*p.z))+cos(19.*p.y+9.*p.z)+pit;
  float oxide=smoothstep(.43,1.64,tarnish);
  c=mix(c,c*vec3(1.48,.65,.31)+vec3(.079,.024,.004)*fade(),oxide*detail*.82);
  c*=1.+detail*(pit-.5)*.32;
  float r=length(p.xy);
  float spokes=abs(sin(12.*atan(p.y,p.x)));
  float stamp=min(abs(r-.324),abs(r-.396));
  float gold=1.-smoothstep(.007,.026,stamp);
  if(r>.32&&r<.4&&spokes<.25)gold=1.;
  if(p.z>.48&&r<.45)c=mix(c,vec3(.93,.61,.215)*fade(),gold*detail);
 }
 color=vec4(c,1.);
 }`)
 const angels=program(project+chassis+`
 layout(location=4) in vec2 corner;
 out vec2 local;
 flat out int part;
 flat out vec3 hue;
 flat out float strength;
 void main(){
 vec3 pos=body.xyz,front=normalize(-pos);
 float d=length(pos),pulse=state.x,blast=state.z;
 part=gl_VertexID/6;
 vec2 q=corner;local=q*2.-1.;
 hue=lamp();
 strength=fade()*(.73+.46*pulse+.38*blast);
 if(part>=5){
  if(blast<.012){gl_Position=vec4(2.,2.,2.,1.);return;}
  // Two staggered, broken shock fronts in the tangent of the failed joint.
  vec3 axis=normalize(-joint.xyz),U=normalize(cross(vec3(.001,1.,.002),axis)),V=cross(axis,U);
  float tier=part==5?1.:.61;
  float n=floor(joint.w/20.),u=fract(joint.w/20.);
  float a=n*pi/3.,b=a+pi/3.;
  vec3 A=U*cos(a)+V*sin(a),B=U*cos(b)+V*sin(b);
  float k=state.w;
  float radius=length(joint.xyz)*(.04+.72*tier*(1.-pow(blast,.62)));
  vec3 dir=mix(A,B,u+q.x*.048);
  pos=joint.xyz+radius*(dir*(1.+local.y*(.002+.014*k)+.042*floor(k*4.))+axis*(k-.5)*.49);
  strength*=sqrt(blast)*(.55+k);
  hue=part==5?vec3(1.,.32,.08):vec3(.18,.83,1.);
 }else if(part<3){
  vec3 p=part==0?vec3(0.,0.,.75):vec3(part==1?-.96:.96,0.,.54);
  float facing=dot(front,orient(vec3(0.,0.,1.)));
  if(facing<0.)p.z=-.91;
  float width=part==0?.86:.49;
  pos+=scale()*(orient(p)+front*.09+width*(basis[0]*local.x+basis[1]*local.y));
  strength*=.75+abs(facing);
 }else{
  bool laser=part==4;
  if(laser&&(pulse<.06||blast>.002)){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec3 delta=wake.xyz-pos;
  vec3 end=pos+delta*min(1.,.92/max(.001,length(delta)));
  if(laser){
   pos+=orient(vec3(0.,0.,.74))*scale();
   end=aim.xyz;
   if(wake.w==1.)end=mix(pos,vec3(.45*sin(t*4.),.48*cos(t*3.),0.),.47);
  }
  vec3 edge=cross(end-pos,front);
  edge/=max(length(edge),.0001);
  pos=mix(pos,end,q.x)+edge*local.y*(.002*d+.005);
  strength*=(laser?pulse*1.15:min(.66,length(flight.xyz)*.19))/(1.+.08*d);
 }
 project(pos);
 }`,`in vec2 local;flat in int part;flat in vec3 hue;flat in float strength;out vec4 color;
 void main(){
 vec3 c=hue;
 if(part<3){
  float r=length(local);
  c=hue*(1.64*exp(-r*4.8)+.14*exp(-r*2.7))+mix(hue,vec3(1.),.5)*exp(-r*14.);
 }else if(part<5){
  float a=1.-abs(local.y);
  c*=a*a*(part==3?.49*(1.-local.x):1.21);
 }
 color=vec4(c*strength,1.);
 }`)
 function tex(i,img){
 gl.activeTexture(gl.TEXTURE0+i)
 let id=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,id)
 for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,img&&k==gl.TEXTURE_WRAP_S?gl.REPEAT:gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 if(img){
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
 gl.generateMipmap(gl.TEXTURE_2D)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 }
 return id
 }
 images.forEach((v,i)=>tex(i,v))
 const fb=gl.createFramebuffer(),depth=gl.createRenderbuffer(),frame=tex(4),world=procession()
 const indices=[]
 for(let y=0;y<4;y++)for(let x=0;x<160;x++){
  const i=y*161+x
  indices.push(i,i+1,i+161,i+161,i+1,i+162)
 }
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW)
 function size(scale){
 let w=canvas.width=2*Math.round(canvas.clientWidth*scale/2),h=canvas.height=Math.round(canvas.clientHeight*scale)
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
 gl.bindTexture(gl.TEXTURE_2D,frame);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,frame,0)
 gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h)
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth)
 }
 const swarm=murmuration(),workers=gl.createBuffer(),mesh=hull().vertices
 const visible=new Float32Array(120*24),bodies=gl.createBuffer()
 function geometry(vertices,solid){
  const vao=gl.createVertexArray()
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW)
  gl.enableVertexAttribArray(4);gl.vertexAttribPointer(4,solid?3:2,gl.FLOAT,false,solid?28:0,0)
  if(solid){gl.enableVertexAttribArray(7);gl.vertexAttribPointer(7,4,gl.FLOAT,false,28,12)}
  gl.bindBuffer(gl.ARRAY_BUFFER,solid?bodies:workers)
  ;[0,1,2,3,5,6].forEach((loc,i)=>{
   gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,4,gl.FLOAT,false,96,i*16)
   gl.vertexAttribDivisor(loc,1)
  })
  gl.bindVertexArray(null)
  return vao
 }
 const shell=geometry(mesh,true),vao=geometry(new Float32Array(Array(7).fill([0,0,1,0,1,1,0,0,1,1,0,1]).flat()),false)
 function draw(t,basis,dual,preview=false){
 const {data,weather,close}=world(t)
 const choir=(preview?murmuration():swarm)(t,data)
 gl.bindBuffer(gl.ARRAY_BUFFER,workers);gl.bufferData(gl.ARRAY_BUFFER,choir.stream,gl.DYNAMIC_DRAW)
 let w=canvas.width,h=canvas.height,xw=dual?w/2:w
 const field=dual?.965:Math.min(1.09,.715*Math.max(1,Math.sqrt(h/xw)))
 // One conservative frustum covers both eyes, including the neck pivot.
 let used=0
 for(let j=0;j<choir.stream.length;j+=24){
  const [x,y,z]=choir.stream.subarray(j,j+3)
  const depth=-(x*basis[6]+y*basis[7]+z*basis[8]),lim=(field)*depth
  if(depth<-.7||Math.abs(x*basis[0]+y*basis[1]+z*basis[2])>lim*xw/h+1||
     Math.abs(x*basis[3]+y*basis[4]+z*basis[5])>lim+1)continue
  visible.set(choir.stream.subarray(j,j+24),used);used+=24
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,bodies);gl.bufferData(gl.ARRAY_BUFFER,visible,gl.DYNAMIC_DRAW)
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.clear(gl.DEPTH_BUFFER_BIT)
 for(let i=0;i<(dual?2:1);i++){
 gl.viewport(i*xw,0,xw,h)
 function use({p,u}){
 gl.useProgram(p);gl.uniform1f(u.t,t);gl.uniform1f(u.weather,weather);gl.uniform1f(u.eye,dual?(i-.5)*.062:0)
 gl.uniform1f(u.aspect,xw/h);gl.uniform1f(u.zoom,field);gl.uniformMatrix3fv(u.basis,false,basis)
 }
 use(sky);gl.drawArrays(gl.TRIANGLES,0,3)
 gl.enable(gl.DEPTH_TEST)
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 use(paint);gl.uniform4fv(paint.u['layers[0]'],data)
 gl.drawElementsInstanced(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0,data.length/24)
 gl.disable(gl.BLEND)
 use(metal);gl.bindVertexArray(shell);gl.drawArraysInstanced(gl.TRIANGLES,0,mesh.length/7,used/24);gl.bindVertexArray(null)
 use(leaves);gl.drawArraysInstanced(gl.TRIANGLES,0,12,15)
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false)
 use(dust);gl.drawArrays(gl.POINTS,0,1450)
 use(angels);gl.bindVertexArray(vao)
 gl.drawArraysInstanced(gl.TRIANGLES,0,42,choir.flock.length)
 gl.bindVertexArray(null);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST)
 }
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.useProgram(lens.p);gl.uniform1i(lens.u.dual,dual?1:0);gl.drawArrays(gl.TRIANGLES,0,3)
 return {weather,close,choir}
 }
 return {draw,size}
}
