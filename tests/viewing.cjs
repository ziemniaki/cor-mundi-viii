const vm=require('node:vm'),assert=require('node:assert/strict')
const code=require('node:fs').readFileSync(__dirname+'/../ritual.js','utf8')
async function check(phone,mode,permission,blocked=false){
 const el={},events={},frames=[]
 let requests=0,sizes=0
 const document={body:{classList:{remove(){}}},querySelector:k=>el[k]??={parentElement:{},style:{},setPointerCapture(){}},
  documentElement:{requestFullscreen:async()=>{requests++;if(blocked)throw Error();document.fullscreenElement=true}},exitFullscreen:()=>document.fullscreenElement=false}
 const env={document,screen:{},innerWidth:phone?375:1440,innerHeight:phone?812:900,devicePixelRatio:2,
  navigator:{},matchMedia:()=>({matches:phone}),AudioContext:class{currentTime=1;resume(){}},
  addEventListener:(k,fn)=>{(events[k]??=[]).push(fn);if(k==='deviceorientation')fn({alpha:0,beta:90,gamma:0})},
  removeEventListener(){},materials:async()=>[],theatre:()=>({size(){sizes++},draw(t,b,dual,preview){if(!preview)frames.push([b,dual]);return {}}}),
  score:()=>()=>{},requestAnimationFrame:fn=>env.frame=fn,window:{orientation:0,DeviceOrientationEvent:{requestPermission:async()=>permission}}}
 vm.runInNewContext(code,env);await new Promise(r=>setImmediate(r))
 assert.equal(el['#cardboard'].hidden,!phone);assert.equal(el['#windowed'].hidden,phone)
 assert.equal(el['#full'].disabled,false)
 function turn(){[env.innerWidth,env.innerHeight]=[env.innerHeight,env.innerWidth];events.resize.forEach(f=>f())}
 if(phone)assert(el['#cardboard'].disabled)
 if(mode==='cardboard'){turn();assert(!el['#cardboard'].disabled)}
 el['#motion'].checked=!!permission
 await el['#'+mode].onclick()
 if(mode==='cardboard'&&permission==='denied'){assert(!el['#full'].disabled);return}
 assert.equal(requests,Number(mode==='full'));env.frame(1)
 assert.equal(frames[0][1],mode==='cardboard')
 if(mode!=='cardboard'){
  const n=sizes
  el.canvas.onpointerdown({pointerId:1,clientX:10,clientY:20})
  el.canvas.onpointermove({pointerId:1,clientX:60,clientY:10})
  turn();env.frame(17)
  assert(sizes>n);assert(!frames[1][1]);assert.notDeepEqual(frames[0][0],frames[1][0])
  if(!phone){events.keydown[0]({key:'f'});assert.equal(document.fullscreenElement,mode==='windowed')}
 }
}
;(async()=>{
 for(const args of [[false,'windowed'],[false,'full'],[true,'full'],[true,'full','denied',true],[true,'full','granted'],[true,'cardboard','denied'],[true,'cardboard','granted']])await check(...args)
 console.log('7 viewing mode checks passed')
})()
