// The orbital view and the ice field share a camera, planet, lights and rocket.
let ringLit=()=>false,ringReady=false,ringAction=()=>false,ringDepth=()=>false,ringScene=()=>current===4?'orbit':'',ringLine=()=>worlds[current][3]
function ringCommand(t,execute){
 if(current!==4||!ringReady||/why|what|how|为什么|怎么|什么/.test(t))return
 const activeRing=ringDepth()
 let op=''
 if(!activeRing&&/inside|enter|fly in|through|进去|穿过|穿越|飞进|进入|靠近光环/.test(t))op='enter'
 if(activeRing){
  if(/\b(stop|wait|pause|freeze)\b|停|等等/.test(t))op='pause'
  else if(/return|go back|leave|exit|回到|返回|出去|离开/.test(t))op='back'
  else if(/let go|release|drop|放开|释放|放下/.test(t))op='drop'
  else if(/^let['’]s go[.! ]*$/i.test(t)&&['caught','glow','inspect','dust','cracks'].includes(ringScene()))op='releaseHint'
  else if(/\b(catch|grab|pick up)\b|抓|捉|拿起/.test(t)||/^(cash|cat|cache) (one|it|the ice)[.!。 ]*$/.test(t))op='catch'
  else if(/light|shine|glow|手电|透光|开灯|关灯/.test(t))op='light'
  else if(/closer|zoom in|inspect|look closer|靠近|放大|仔细/.test(t))op='zoom'
  else if(/zoom out|退远|缩小/.test(t))op='out'
  else if(/faster|加速|快一点/.test(t))op='fast'
  else if(/slow|减速|慢点/.test(t))op='slow'
  else if(/continue|resume|keep going|继续/.test(t))op='resume'
  else if(/turn|spin|rotate|旋转|转动/.test(t))op='spin'
 }
 if(op){
  const msg={enter:"Let's fly in!",pause:'Holding still.',resume:'Off we go!',back:'Back to orbit!',catch:'Got it!',drop:'Let it go!',light:'Look at the light!',zoom:'Taking a closer look.',out:'Zooming out.',fast:'Speeding up!',slow:'Slowing down.',spin:'Watch it turn.'}
  if(op==='releaseHint')return ['ring:hint','Say release it to let go.']
  if(op==='light'&&['glow','caught','inspect','dust','cracks'].includes(ringScene())){
   const on=!/off|关灯/.test(t)
   if(ringLit()===on)return ['ring:light',on?'Look at the light!':'The light is off.']
  }
  if(execute&&!ringAction(op))return ['ring:hint',op==='light'?'Catch a piece of ice first!':ringLine()]
  return ['ring:'+op,msg[op]]
 }
}
function installRing({scene,cam,sky,planet,ship,stars}){
 const group=new T.Group();scene.add(group)
 const {clamp,lerp}=T.MathUtils
 const set=(id,txt)=>$(id).textContent=txt
 let mode='orbit',focus='orbit',depth=0,speed=1,paused=false,held=null,catchTime=0,inspect=false,lamp=false
 let ax=0,ay=0,dx=0,dy=0,distance=0,drag=null,free=null,enterAt=0,rotation=0
 const lines={orbit:"Let's fly through Saturn's rings!",approach:'We are flying into the rings!',inside:'Look at all those pieces of ice!',caught:'We caught one! Turn it around.',inspect:'Look closely at the ice.',cracks:'A thin crack runs through the ice.',dust:'Those dark specks are dust.',glow:'Light shines through the ice!',released:'There it goes!',return:'Back to Saturn!',paused:'The ice is drifting past us.',miss:'Try a piece closer to us.'}
 const names={approach:'靠近光环',inside:'冰环穿梭',caught:'抓到了！',inspect:'近距离观察',cracks:'细看裂纹',dust:'尘埃颗粒',glow:'透光观察',released:'返回冰环',return:'返回轨道',paused:'飞船悬停',miss:'伸出机械爪'}
 ringLit=()=>lamp
 ringDepth=()=>mode!=='orbit'
 ringScene=()=>current===4?focus:''
 ringLine=()=>current===4?lines[focus]||lines.inside:worlds[current][3]
 let lastSpoken=-1e5,timer,noted=new Set()
 function notice(key,auto=true){
  focus=key;track(key);clearTimeout(timer)
  if(!pending&&!sources.length&&!synth?.speaking){set('line',ringLine());set('heard','');set('hint','')}
  if(!auto||!active||!$('auto').checked||noted.has(key))return
  const token=epoch
  timer=setTimeout(()=>{
   if(epoch!==token||!active||!$('auto').checked||pending||practice||synth?.speaking||sources.length||focus!==key||document.hidden||document.querySelector('dialog[open]')||performance.now()-lastSpoken<11000)return
   noted.add(key);lastSpoken=performance.now();promptAI(ringLine())
  },800)
 }
 function hud(){
  const on=ringDepth(),driving=mode==='inside',holding=!!held&&mode==='holding'
  document.body.classList.toggle('diving',on)
  $('ringUI').hidden=!on
  for(let k of ['drift','pace','grab'])$(k).hidden=!driving
  for(let k of ['torch','lens','drop'])$(k).hidden=!holding
  $('leave').hidden=mode==='return'
  $('torch').classList.toggle('on',lamp);$('lens').classList.toggle('on',inspect)
  set('lens',inspect?'缩小':'放大');set('torch',lamp?'关灯':'透光')
  set('drift',paused?'继续':'悬停');set('pace',speed===1?'加速':'减速')
  set('stageLabel',names[focus]||'土星环')
  set('sector',holding?'ICE  /  '+String(held.index+1).padStart(2,'0'):'SATURN  /  RINGS')
  set('steerTip',driving?'拖动转向 · 点冰块抓取':holding?'拖动旋转 · 点冰面细看':mode==='grab'?'机械爪收拢中':'')
  $('marker').hidden=!driving
  $('stop').hidden=!on&&!active&&!flight
  updateMission()
 }
 const scratch=new T.Object3D(),color=new T.Color(),v=new T.Vector3()
 // A band of flecks with parallax. Distant material is cheap even on a phone.
 const dustGeo=new T.BufferGeometry(),positions=[],colors=[]
 for(let i=0;i<5100;i++){
  const x=random()*72-36,z=random()*46-43
  positions.push(x,(random()-.5)*(i%4===0?4:1.4)+x*.11-.6,z)
  color.set([0xb7dffa,0x7aa2cc,0xffd797,0xe3f4ff][i%4]);colors.push(color.r,color.g,color.b)
 }
 dustGeo.setAttribute('position',new T.Float32BufferAttribute(positions,3));dustGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const mist=new T.Points(dustGeo,new T.PointsMaterial({vertexColors:true,size:.06,transparent:true,opacity:.7,depthWrite:false}))
 group.add(mist)
 function chunk(detail,seed){
  let g=new T.IcosahedronGeometry(1,detail),p=g.attributes.position
  for(let i=0;i<p.count;i++){
   let x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   let k=1+.13*Math.sin(x*3+y*4+seed)*Math.cos(z*5+seed)+.06*Math.cos(7*z+x*6)
   p.setXYZ(i,k*x,k*y*.84,k*z*.86)
  }
  g.computeVertexNormals()
  return g
 }
 const shards=new T.InstancedMesh(chunk(0,2),new T.MeshStandardMaterial({flatShading:true,roughness:.48,metalness:.17}),340)
 shards.frustumCulled=false;group.add(shards)
 const rocks=Array.from({length:shards.count},(_,i)=>{
  shards.setColorAt(i,color.set([0x90b4cf,0x8498ac,0xd3e9f4,0xdaa981,0x7791aa][i%5]))
  return [(random()-.5)*50,(random()-.5)*4,random()*38,.04+random()**3*.39,.4+random()]
 })
 // Each pickable chunk retains its own shape, surface markings and inclusions.
 const pieces=[]
 for(let i=0;i<9;i++){
  const obj=new T.Group(),shape=chunk(2,i*3)
  let base=new T.Mesh(shape,new T.MeshStandardMaterial({flatShading:true,color:[0x78b8e0,0x91dbde,0x9aaee6][i%3],metalness:.13,roughness:.31,emissive:0x12334a}))
  let shell=new T.Mesh(shape,new T.MeshBasicMaterial({color:0xaff9ff,transparent:true,opacity:.18,depthWrite:false,side:T.BackSide}))
  shell.scale.setScalar(1.045);obj.add(base,shell)
  const vein=new T.Group(),speck=new T.Group()
  const ray=new T.Raycaster()
  function onSurface(x,y,z){
   let a=new T.Vector3(x,y,z).normalize()
   ray.set(a.clone().multiplyScalar(3),a.clone().negate())
   return (ray.intersectObject(base,false)[0]?.point||a).multiplyScalar(1.015)
  }
  const frost=new T.MeshBasicMaterial({color:0xe2ffff})
  for(let j=0;j<3;j++){
   let points=[]
   for(let u=0;u<=24;u++){
    let a=u/24
    points.push(onSurface(j===0?-.35+.48*a+.07*Math.sin(a*15+i):-.16+(j===1?-1:1)*a*.5+.04*Math.sin(a*18+i*3),j===0?.82-1.65*a:.16-.13*j-.28*a+.035*Math.sin(a*12),1))
   }
   vein.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),34,j===0?.010:.005,4,false),frost))
  }
  const grit=new T.MeshStandardMaterial({color:0x69432f,flatShading:true})
  for(let j=0;j<4+6*(i%3);j++){
   const stone=new T.Mesh(new T.IcosahedronGeometry(.013+random()*.034,0),grit)
   stone.position.copy(onSurface(.22+random()*.44,.03+random()*.5,1))
   speck.add(stone)
  }
  // Back face has a second vein and a cluster of trapped bright specks.
  const backPoints=[]
  for(let k=0;k<=28;k++)backPoints.push(onSurface(Math.cos(k*.27)*.18-.06,k/16-.9,-1))
  vein.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(backPoints),32,.009,4,false),frost))
  const core=new T.Group()
  const bubble=new T.MeshBasicMaterial({color:0xf4ffff,transparent:true,opacity:.76})
  for(let k=0;k<9;k++){
   const q=new T.Mesh(new T.IcosahedronGeometry(.017+.027*random(),1),bubble)
   q.position.set(random()*.42-.24,random()*.54-.33,random()*.48-.2)
   core.add(q)
  }
  core.visible=false
  obj.add(vein,speck,core);group.add(obj)
  pieces.push({obj,base,shell,vein,speck,core,index:i,seed:random()*6,z:2-i*2.2,anchor:new T.Vector3(),size:.44+random()*.21})
 }
 const clampGroup=new T.Group();group.add(clampGroup)
 const metal=new T.MeshStandardMaterial({color:0xf3ece0,metalness:.55,roughness:.23}),rubber=new T.MeshStandardMaterial({color:0x172c43}),brass=new T.MeshStandardMaterial({color:0xff9f38,metalness:.35}),led=new T.MeshBasicMaterial({color:0x74ffef})
 const claws=[]
 for(let side of [-1,1]){
  let finger=new T.Group();clampGroup.add(finger);claws.push(finger)
  function bar(x,y,w,h,a,mat){
   let m=new T.Mesh(new T.BoxGeometry(w,h,.22),mat);m.position.set(x*side,y,.05);m.rotation.z=a*side;finger.add(m)
  }
  bar(.59,-1.99,.26,2.3,-.17,metal);bar(.31,-.67,.26,.91,-.38,rubber);bar(.29,-.67,.15,.78,-.38,brass)
  bar(.09,-.19,.24,.41,-.52,metal);bar(-.02,-.06,.12,.24,-.52,rubber)
  for(const [r,z,mat] of [[.235,.17,rubber],[.175,.222,brass],[.092,.282,led]]){
   let m=new T.Mesh(new T.CylinderGeometry(r,r,.105,16),mat);m.rotation.x=Math.PI/2;m.position.set(side*.46,-1,z);finger.add(m)
  }
 }
 const torch=new T.PointLight(0x6feeff,0,8);group.add(torch)
 function resetPiece(h){
  h.base.material.emissive.set(0x12334a);h.base.material.transparent=false;h.base.material.opacity=1
  h.shell.material.opacity=.18;h.core.visible=false
 }
 function release(){
  if(!held)return
  resetPiece(held);held.z=-14;held=null;lamp=inspect=false;rotation=0
 }
 function startCatch(h){
  if(mode!=='inside'||!h)return false
  held=h;held.z=Math.min(5,held.z);h.anchor.copy(h.obj.position);h.initial=h.obj.quaternion.clone();catchTime=0;mode='grab';hud();return true
 }
 let nearest=null
 ringAction=(op)=>{
  if(current!==4||flight)return false
  if(op==='enter'&&mode==='orbit'){
   enterAt=performance.now();mode='approach';speed=1;paused=false;dx=dy=ax=ay=0
   zoom(false);noted.clear();notice('approach',false);hud();return true
  }
  if(!ringDepth())return false
  if(op==='exit'||op==='back'){
   drag=null;free=null
   release();mode=op==='exit'?'orbit':'return';if(mode==='orbit')depth=0
   notice('return',false);if(mode==='orbit')focus='orbit'
  }else if(op==='pause'||op==='resume'){
   if(mode==='approach'&&op==='pause'){mode='orbit';depth=0;focus='orbit';track('stop')}
   else if(mode==='inside'){paused=op==='pause';notice(paused?'paused':'inside',false)}
   else if(held){rotation=0;track('stop')}
   else return false
  }else if(mode==='inside'){
   if(op==='catch'||op==='zoom'){
    if(nearest)return startCatch(nearest)
    notice('miss');hud();return false
   }
   if(op==='fast'||op==='slow'){speed=op==='fast'?2.3:1;paused=false;focus='inside';track(op==='fast'?'faster':'slower')}
   else return false
  }else if(mode==='holding'){
   if(op==='light'){lamp=!lamp;notice(lamp?'glow':'inspect',lamp)}
   else if(op==='zoom'||op==='out'){inspect=op==='zoom';notice('inspect',false);track('zoom')}
   else if(op==='spin'){rotation=Math.PI*2;track('rotate')}
   else if(op==='drop'){free={h:held,from:held.obj.position.clone(),size:held.obj.scale.x,age:0};release();mode='inside';paused=false;notice('released')}
   else return false
  }else return false
  hud();return true
 }
 $('leave').onclick=()=>ringAction('back')
 $('drop').onclick=()=>ringAction('drop')
 $('drift').onclick=()=>ringAction(paused?'resume':'pause')
 $('pace').onclick=()=>ringAction(speed===1?'fast':'slow')
 $('grab').onclick=()=>ringAction('catch')
 $('torch').onclick=()=>ringAction('light')
 $('lens').onclick=()=>ringAction(inspect?'out':'zoom')
 const down=sky.onpointerdown,move=sky.onpointermove,up=sky.onpointerup
 sky.onpointerdown=e=>{
  if(!ringDepth())return down(e)
  drag={x:e.clientX,y:e.clientY,id:e.pointerId,total:0};sky.setPointerCapture(e.pointerId)
 }
 sky.onpointermove=e=>{
  if(!ringDepth())return move(e)
  if(!drag||drag.id!==e.pointerId)return
  let x=e.clientX-drag.x,y=e.clientY-drag.y;drag.total+=Math.hypot(x,y);drag.x=e.clientX;drag.y=e.clientY
  if(mode==='holding'){
   rotation=0;held.obj.rotateOnWorldAxis(new T.Vector3(0,1,0),x*.013);held.obj.rotateOnWorldAxis(new T.Vector3(1,0,0),y*.013)
   if(drag.total>12)track('rotate')
  }else if(mode==='inside'){
   dx=clamp(dx+x*11/innerWidth,-4,4);dy=clamp(dy-y*6/innerHeight,-2,2)
   if(drag.total>10)track('steer')
  }
 }
 const picker=new T.Raycaster()
 sky.onpointerup=e=>{
  if(!ringDepth())return up(e)
  if(!drag)return
  let tap=drag.total<9;drag=null
  if(!tap)return
  picker.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam)
  if(mode==='inside'){
   let hit=picker.intersectObjects(pieces.map(p=>p.base),false)[0]
   if(hit)startCatch(pieces.find(p=>p.base===hit.object))
   else if(nearest&&Math.hypot(e.clientX-nearest.px,e.clientY-nearest.py)<49)startCatch(nearest)
   else {dx=clamp((e.clientX/innerWidth-.5)*9,-4,4);dy=clamp((.5-e.clientY/innerHeight)*5,-2,2);track('steer')}
  }else if(mode==='holding'){
   let hit=picker.intersectObject(held.base,false)[0]
   if(!hit)return
   let p=held.obj.worldToLocal(hit.point);inspect=true
   notice(p.x>.16&&p.y>0&&p.z>0?'dust':Math.abs(p.x)<.33?'cracks':'inspect');hud()
   set('steerTip',focus==='dust'?'Dust · 微小的暗色颗粒':focus==='cracks'?'Crack · 细细的冰裂纹':'Ice · 看看另一面')
  }
 }
 sky.onpointercancel=e=>{drag=null;up(e)}
 ringReady=true
 return (t,dt,w,portrait,dial)=>{
  if(mode==='orbit'){group.visible=false;ship.root.rotation.set(.18,-1.17,.34,'ZYX');return}
  if(mode==='approach'){
   depth=still()?1:clamp((t-enterAt)/3000,0,1)
   if(depth===1){mode='inside';notice('inside');hud()}
  }else if(mode==='return'){
   depth=still()?0:Math.max(0,depth-dt*.62)
   if(depth===0){mode=focus='orbit';group.visible=false;hud();return}
  }
  const a=depth*depth*(3-2*depth)
  group.visible=a>.03;group.position.z=-32*(1-a)
  planet.position.lerp(v.set(-w*.47,6.6,-14),a)
  planet.scale.setScalar(lerp(planet.scale.x,8.4,a))
  planet.rotation.x=lerp(planet.rotation.x,.065,a);planet.rotation.z=lerp(planet.rotation.z,.12,a)
  ship.root.position.lerp(v.set(ax*.43,-1.17+ay*.35,2.6),a)
  ship.root.rotation.y=lerp(-1.17,0,a);ship.root.rotation.z=lerp(.34,dx*.085,a)
  ship.root.scale.multiplyScalar(1-a*(held?.999:.34))
  if(!group.visible)return
  let change=1-Math.exp(-dt*6)
  ax+=(dx-ax)*change;ay+=(dy-ay)*change
  let vel=mode==='inside'&&!paused&&!still()?speed:0
  distance+=dt*vel
  mist.position.set(-ax*.7,-ay*.6,Math.sin(distance*.18)*1.4)
  for(let i=0;i<rocks.length;i++){
   let [x,y,z,size,k]=rocks[i],pos=(z+distance*k*2.5)%38-30
   scratch.position.set(x-ax,y-ay+x*.107-.55,pos)
   scratch.rotation.set(i*9+distance*.1,i+distance*.14,0)
   scratch.scale.setScalar(size*clamp((7.6-pos)/3,0,1))
   scratch.updateMatrix();shards.setMatrixAt(i,scratch.matrix)
  }
  shards.instanceMatrix.needsUpdate=true
  nearest=null;let score=Infinity
  for(const h of pieces){
   if(h===held)continue
   let o=h.obj
   if(free?.h===h){
    free.age+=dt;let k=Math.min(1,free.age/1.8)
    o.position.copy(free.from).lerp(v.set(-6.1,1.1,-14),k);o.rotation.y+=dt*1.4
    o.scale.setScalar(lerp(free.size,0,k));if(k===1)free=null
    continue
   }
   h.z+=dt*vel*1.28
   if(h.z>6.7)h.z-=20
   let x=Math.sin(h.seed*5)*3.3+Math.sin(dial*.12+h.seed)*.22
   let y=.3+Math.sin(h.seed*8)*1.43
   if(h.index%3===0){x=(portrait?.24:1.29)*Math.cos(h.index*3)+ax*.86;y=.65+ay*.78}
   o.position.set(x-ax,y-ay,h.z)
   o.rotation.set(h.seed+distance*.12,h.seed+distance*.16,h.seed*.24)
   o.scale.setScalar(h.size*clamp((6.7-h.z)/1.6,0,1)*(held?.38:1))
   v.copy(o.position).project(cam);h.px=(1+v.x)*innerWidth/2;h.py=(1-v.y)*innerHeight/2
   let rank=Math.abs(v.x)*2+Math.abs(v.y-.12)+.055*(7-h.z)
   if(rank<score&&v.y>-.46&&v.y<.68&&Math.abs(v.x)<.81&&h.z<6.1){score=rank;nearest=h}
  }
  if(mode==='inside'){
   if(!nearest){
    const next=pieces.find(h=>h!==free?.h&&h.z<3)
    if(next){next.obj.position.x=.28;next.obj.position.y=.6;v.copy(next.obj.position).project(cam);next.px=(1+v.x)*innerWidth/2;next.py=(1-v.y)*innerHeight/2;nearest=next}
   }
   $('marker').hidden=!nearest
   if(nearest){$('marker').style.left=nearest.px+'px';$('marker').style.top=nearest.py+'px'}
  }
  clampGroup.visible=!!held;torch.intensity=0
  if(held){
   let h=held,o=h.obj
   catchTime=Math.min(1,catchTime+dt*(still()?12:1.04))
   let f=catchTime*catchTime*(3-2*catchTime)
   const scale=Math.min(1.05,w*.142)*(inspect?1.27:1)
   if(mode==='grab'){
    o.position.copy(h.anchor).lerp(v.set(0,.39,5.12),f)
    o.quaternion.copy(h.initial).slerp(new T.Quaternion(),f)
    o.scale.setScalar(lerp(h.size,scale,f))
    if(f===1){mode='holding';notice('caught');hud()}
   }else{
    o.scale.setScalar(lerp(o.scale.x,scale,change))
    if(rotation>0){let step=Math.min(rotation,dt*2.3);o.rotation.y+=step;rotation-=step}
   }
   clampGroup.position.copy(o.position);clampGroup.scale.setScalar(o.scale.x*(.2+.8*f))
   claws.forEach((c,i)=>c.position.set((i?1:-1)*(1.46-.67*f),-.28,0))
   torch.position.copy(o.position);torch.position.z-=1.6;torch.intensity=lamp?12:0
   h.core.visible=lamp;h.base.material.emissive.set(lamp?0x218ba4:0x12334a)
   h.base.material.transparent=lamp;h.base.material.opacity=lamp?.64:1
   h.shell.material.opacity=lamp?.4:.17
  }
 }
}
