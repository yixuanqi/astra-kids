const $=id=>document.getElementById(id),T=THREE
const worlds=[
['Earth','地球','海洋覆盖着地球表面的大部分区域。','Earth is our home. What color is the ocean?','#62bafa','Oceans make Earth look blue.'],
['Moon','月球','月球反射太阳光。转动它，找找环形山。','Can you see a crater on the Moon?','#dae0ec','The Moon reflects sunlight.'],
['Mars','火星','尘土中的氧化铁让火星看起来像铁锈一样红。','Mars looks red. Do you know why?','#ff9061','Rust in the dust makes Mars look red.'],
['Jupiter','木星','太阳系最大的行星。大红斑是一场巨大的风暴。','Can you find the big red storm?','#e6b08a','Jupiter is the biggest planet in our solar system.'],
['Saturn','土星','土星环主要由大小不同的冰粒组成。','Let’s fly through Saturn’s rings!','#ffd898','The rings are mostly ice.']]
let current=4,flight=null,close=false,sceneUpdate=()=>{},seed=75
const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
function surface(n){
 let c=document.createElement('canvas');c.width=1024;c.height=512;let g=c.getContext('2d')
 for(let j=0;j<512;j++){
 let k=.52+.18*Math.sin(j*.08)+.11*Math.cos(j*.041)+.075*Math.sin(j*.5)+.08*random()
 g.fillStyle=n<3?['#1b81c6','#a8b0c4','#d77447'][n]:'hsl('+(n===4?34:24)+',60%,'+(n===4?40+65*k:29+74*k)+'%)';g.fillRect(0,j,1024,1)}
 function spot(x,y,r,h,color){g.fillStyle=color;g.beginPath();g.ellipse(x,y,r,h,0,0,7);g.fill()}
 if(n===3)for(let r=60;r>0;r--)spot(768,313,r,r*.51,'hsl(14,64%,'+(52+11*Math.sin(r*.33))+'%)')
 if(n<3)for(let i=0;i< (n===1?540:135);i++){
 let x=random()*1024,y=random()*512,r=2+random()**3*35
 if(n===1){spot(x,y,r,r,'#dbe2f58a');spot(x+1,y-2,r*.93,r*.93,'#53607c90');continue}
 for(let j=0;j<65;j++){let a=random()*7,s=random()*r*2
 spot(x+Math.cos(a)*s,y+Math.sin(a)*s*.76,2+random()*r,2+random()*r*.85,n===0?(y<45||y>465?'#f9ffff':'#72a966'):(i%2?'#7437280b':'#ffb2620c'))}}
 if(n===0)for(let i=0;i<360;i++)spot(random()*1024,random()*512,random()*57,random()*6,'#ffffff7b')
 if(n===0)spot(256,256,69,50,"#1788d3");if(n===1){spot(256,256,40,39,"#d6dcf3");spot(256,252,35,33,"#626f88")}if(n===2){for(let r=53;r>=1;r--)spot(256,256,r,r*.8,"hsl(18,55%,"+(42+(53-r)*.39)+"%)");spot(256,256,16,10,"#723324")}
 let map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map
}
let renderTarget=()=>{},renderLab=()=>{},viewMap=()=>{},resetScene=()=>{},nearFactor=1
function still(){return $('motion').checked}
function show(n){
 current=n;track("visit")
 $('planet').textContent=worlds[n][0];$('cn').textContent=worlds[n][1]
 $('no').textContent='SOLAR SYSTEM   /   0'+(n+1)
 $('line').textContent=worlds[n][3]
 $('hint').textContent=$('heard').textContent=''
 document.documentElement.style.setProperty('--cream',n===1?'#e2eaff':worlds[n][4])
 resetScene(n);newTrip()
}
function zoom(v){close=v;$('zoomLabel').textContent=v?'退远':'靠近';$('near').classList.toggle('on',v)}
function halt(){flight=null;$('trip').textContent='';$('stop').hidden=!active;updateMission()}
function fly(n){
 if(ringDepth())ringAction("exit")
 if($('atlas').open)$('atlas').close()
 if($('journal').open)$('journal').close()
 if($('lab').open)$('lab').close()
 zoom(false);flight={n,start:performance.now(),duration:still()?400:2850}
 $('trip').textContent='✦  Flying to '+worlds[n][0];$('stop').hidden=false
 $('target').hidden=$('tipAction').hidden=true
}
function tick(t){
 if(!flight)return 0
 let u=Math.min(1,Math.max(0,(t-flight.start)/flight.duration))
 if(u>.5&&current!==flight.n)show(flight.n)
 if(u===1){halt();arrival()}
 return still()?0:Math.sin(u*Math.PI)
}
function starscape(scene){
 const rand=()=>random()-.5
 for(const [n,size,color] of [[2150,.026,0xb4cff9],[760,.056,0xfff1d3],[83,.087,0x9ac6ff]]){
  let geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:n},()=>[rand()*66,rand()*40,-random()*30-4]).flat(),3))
  scene.add(new T.Points(geo,new T.PointsMaterial({color,size,transparent:true,opacity:size<.03?.52:.92})))
 }
 // A diagonal ribbon of softly lit dust. Generated once, with no repeating texture.
 const c=document.createElement('canvas');c.width=1536;c.height=768
 let g=c.getContext('2d')
 for(let i=0;i<490;i++){
  let x=random()*1536,y=730-x*.45+Math.sin(x*.008)*58+rand()*235,r=13+random()*123
  let grad=g.createRadialGradient(x,y,0,x,y,r)
  grad.addColorStop(0,i%3===0?'#7958ca16':'#2e96dc12');grad.addColorStop(1,'#3f509000')
  g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r)
 }
 for(let i=0;i<2400;i++){
  let x=random()*1536,y=730-x*.45+Math.sin(x*.008)*58+rand()*170
  g.fillStyle='#abc9ff60';g.fillRect(x,y,random()*1.6,.8)
 }
 let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 const dust=new T.Mesh(new T.PlaneGeometry(116,58),new T.MeshBasicMaterial({map:tex,transparent:true,opacity:.75,depthWrite:false}))
 dust.position.z=-47;scene.add(dust)
}
const tex=[]
function skin(n){return tex[n]??=surface(n)}
function saturnRings(){
 // Single indexed mesh, using a radial colour/opacity profile and actual gaps.
 let c=document.createElement('canvas');c.width=512;c.height=1;let g=c.getContext('2d')
 for(let x=0;x<512;x++){
  const r=1.17+x/512*.88
  if(r>1.755&&r<1.81||r>1.94&&r<1.956)continue
  g.fillStyle='rgba(255,'+(201+random()*42)+','+(147+random()*66)+','+((r<1.36?.27:.73)+.18*Math.sin(x*.22)+random()*.17)+')'
  g.fillRect(x,0,1,1)
 }
 const ring=new T.RingGeometry(1.17,2.05,160)
 let pos=ring.attributes.position
 for(let i=0;i<pos.count;i++)ring.attributes.uv.setXY(i,(Math.hypot(pos.getX(i),pos.getY(i))-1.17)/.88,.5)
 let m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace
 let mesh=new T.Mesh(ring,new T.MeshBasicMaterial({map:m,transparent:true,side:T.DoubleSide,depthWrite:false}))
 mesh.rotation.x=-Math.PI/2
 return mesh
}
function illuminate(scene){
 let sun=new T.DirectionalLight(0xfff2de,3.5);sun.position.set(-5,4,2);scene.add(sun,new T.HemisphereLight(0xccdfff,0x7c7baa,.65))
 let rim=new T.DirectionalLight(0x89cdff,3);rim.position.set(3,2,-4);scene.add(rim)
}
function scene3d(){
 const ren=new T.WebGLRenderer({canvas:$('sky'),alpha:true,antialias:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(42,1,.01,110)
 cam.position.z=10
 function resize(){
  ren.setPixelRatio(Math.min(1.65,devicePixelRatio));ren.setSize(innerWidth,innerHeight,false)
  cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
 }
 resize();window.addEventListener('resize',resize)
 const stars=new T.Group();scene.add(stars);starscape(stars);illuminate(scene)
 const planet=new T.Group(),ball=new T.Mesh(new T.SphereGeometry(1,84,52),new T.MeshStandardMaterial()),rings=saturnRings(),ship=createRocket()
 planet.add(ball,rings);scene.add(planet,ship.root);ship.root.rotation.set(.18,-1.17,.34,'ZYX')
 const halo=new T.Mesh(new T.SphereGeometry(1.045,64,40),new T.ShaderMaterial({
  uniforms:{glow:{value:new T.Color(0x82dcff)}},side:T.BackSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'varying float f; void main(){vec4 v=modelViewMatrix*vec4(position,1.);f=pow(1.-abs(dot(normalize(normalMatrix*normal),normalize(v.xyz))),3.); gl_Position=projectionMatrix*v;}',
  fragmentShader:'uniform vec3 glow; varying float f;void main(){gl_FragColor=vec4(glow,f*.64);}'
 }))
 planet.add(halo)
 let drag=null,spin=0,tilt=0,last=0,dial=0
 resetScene=n=>{
  ball.material.map=skin(n);ball.material.needsUpdate=true;spin=n===3?-Math.PI:0;tilt=n===4?.4:.20;rings.visible=n===4
  halo.material.uniforms.glow.value.set(worlds[n][4]);halo.visible=n!==1
 }
 const sky=$('sky')
 sky.onpointerdown=e=>{if(flight)return;drag=e;sky.setPointerCapture(e.pointerId)}
 sky.onpointermove=e=>{
  if(!drag||e.pointerId!==drag.pointerId)return
  let dx=e.clientX-drag.clientX,dy=e.clientY-drag.clientY
  spin+=dx*.011;tilt=T.MathUtils.clamp(tilt+dy*.009,-1.3,1.3)
  drag=e;observeDrag(dx,dy)
 }
 sky.onpointerup=sky.onpointercancel=()=>drag=null
 const renderDive=installRing({scene,cam,sky,planet,ship,stars})
 const v=new T.Vector3()
 renderTarget=(mode)=>{
  if(mode==='rings')v.set(1.58,0,.28).applyMatrix4(planet.matrixWorld)
  else if(mode==='storm')v.set(0,-.342,-.94).applyMatrix4(ball.matrixWorld)
  else v.set(0,0,1).applyMatrix4(ball.matrixWorld)
  const front=v.z>0
  v.project(cam)
  const x=(v.x+1)*innerWidth/2,y=(1-v.y)*innerHeight/2
  let b=$('target')
  b.hidden=!!flight||!mode||mode!=="rings"&&!front||x<25||x>innerWidth-25||y<38||y>innerHeight*.77
  b.style.left=x+'px';b.style.top=y+'px'
 }
 function frame(t){
  requestAnimationFrame(frame)
  let dt=Math.min(.075,(t-last)*.001);last=t
  if($('atlas').open){viewMap(t);return}
  let q=tick(t),w=7.68*cam.aspect,p=cam.aspect<=1
  const isSaturn=current===4
  nearFactor+=((close?1.32:1)-nearFactor)*Math.min(1,dt*7)
  planet.position.set(w*(p?0:.178),p?-.19:.58,0)
  planet.scale.setScalar(Math.min(p?1.72:1.97,w*(p?.336:.187))*(isSaturn?.73:1)*(1-.95*q*q)*nearFactor)
  if(!drag&&!still()&&(!spotMode||Math.abs(spin-(current===3?-Math.PI:0))<.5))spin+=dt*.045
  if(!still())dial+=dt
  planet.rotation.set(tilt,0,isSaturn?.34:-.18,'ZXY');ball.rotation.y=spin
  ship.root.position.set(w*((p?-.31:-.065)+q*.23),(p?-1.54:-1.09)+.065*Math.sin(dial*2)+q*1.7,.52)
  ship.root.scale.setScalar(Math.min(.46,w*.057)*(1+.35*q));ship.update(dial,{throttle:.32+q*.68})
  stars.position.z=7*q;stars.rotation.z=dial*.0017
  renderDive(t,dt,w,p,dial);ren.render(scene,cam);renderTarget(spotMode)
 }
 requestAnimationFrame(frame)
}
// The minimap has its own orthographic camera so it can be explored without moving the 3D scene.
function setupMap(){
 const root=$('orbits'),scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,5000)
 const ren=new T.WebGLRenderer({alpha:true,antialias:true})
 root.prepend(ren.domElement);ren.setPixelRatio(Math.min(devicePixelRatio,1.7));cam.position.z=1800
 illuminate(scene)
 const nodes=worlds.map((p,i)=>{
  let node=new T.Group(),ball=new T.Mesh(new T.SphereGeometry(1,48,32),new T.MeshStandardMaterial({map:skin(i)}))
  node.add(ball);node.rotation.set(.35,0,i===4?.32:0,'ZXY')
  if(i===4)node.add(saturnRings())
  scene.add(node);return node
 })
 let tracks=new T.Group();scene.add(tracks)
 let width=0,height=0
 function layout(){
  const w=width=root.clientWidth,h=height=root.clientHeight,vertical=h>w*.88
  cam.left=-w/2;cam.right=w/2;cam.top=h/2;cam.bottom=-h/2;cam.updateProjectionMatrix()
  ren.setSize(w,h,false)
  tracks.children.forEach(l=>{l.geometry.dispose();l.material.dispose()});tracks.clear()
  const positions=vertical?[[.21,.24],[.47,.16],[.76,.32],[.28,.61],[.72,.72]]:[[.105,.32],[.245,.58],[.408,.275],[.617,.565],[.84,.31]]
  const base=Math.min(w/12,h/5.25,53)
  nodes.forEach((node,i)=>{
   let [x,y]=positions[i],r=base*[.69,.4,.57,.99,.82][i]
   node.position.set((x-.5)*w,(.5-y)*h,0);node.scale.setScalar(r)
   let b=$('nav').children[i]
   b.style.left=x*100+'%';b.style.top=y*h+20+'px';b.style.setProperty('--diam',r*2+'px')
   const center=i===1?nodes[0].position:new T.Vector3(-w*.75,-h*.54,0)
   const dx=node.position.x-center.x,dy=node.position.y-center.y
   let radius=Math.hypot(dx,dy*1.3)
   const curve=new T.EllipseCurve(center.x,center.y,radius,radius/1.3,0,Math.PI*2)
   const line=new T.Line(new T.BufferGeometry().setFromPoints(curve.getPoints(180)),new T.LineBasicMaterial({color:0x88cffa,opacity:i===1?.38:.21,transparent:true}))
   line.position.z=-100;tracks.add(line)
  })
 }
 viewMap=t=>{
  if(root.clientWidth!==width||root.clientHeight!==height)layout()
  nodes.forEach((o,i)=>o.children[0].rotation.y=still()?0:t*.00013+i)
  ren.render(scene,cam)
 }
 layout()
}
function pipAvatar(){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true}),scene=new T.Scene(),cam=new T.OrthographicCamera(-1.65,1.65,1.65,-1.65,.1,20)
 renderer.setSize(180,180,false);$('pip').append(renderer.domElement);cam.position.z=6
 const head=new T.Group();scene.add(head);illuminate(scene)
 function part(x,y,z,a,b,c,color,squash=1,lit=true){
  const geometry=new T.SphereGeometry(1,36,22),pos=geometry.attributes.position
  const curve=v=>Math.sign(v)*Math.pow(Math.abs(v),squash)
  for(let i=0;i<pos.count;i++)pos.setXYZ(i,curve(pos.getX(i)),curve(pos.getY(i)),curve(pos.getZ(i)))
  geometry.computeVertexNormals()
  const m=new T.Mesh(geometry,lit?new T.MeshStandardMaterial({color}):new T.MeshBasicMaterial({color}))
  m.position.set(x,y,z);m.scale.set(a,b,c);head.add(m);return m
 }
 part(0,-.11,0,1.14,.94,.83,0xfff4d5,.67)
 part(0,-.11,.54,.99,.735,.39,0x09203a,.6)
 const eyes=[]
 for(const side of [-1,1]){
  part(1.12*side,-.11,0,.28,.43,.46,0xff8f38)
  eyes.push(part(.39*side,-.04,.952,.098,.204,.045,0x76fff4,.8,false))
 }
 part(.05,.89,0,.045,.32,.045,0xfba74b)
 part(.05,1.22,0,.16,.16,.16,0xffce60)
 const mouth=part(0,-.4,.93,.17,.045,.035,0x76fff4,1,false)
 let last=0
 function animate(t){
  requestAnimationFrame(animate)
  if(t-last<55||document.querySelector('dialog[open]'))return
  last=t
  const talk=$('pip').classList.contains('talk')
  head.rotation.z=still()?0:Math.sin(t*.0018)*.105
  head.rotation.y=still()?0:.12*Math.sin(t*.001)
  eyes.forEach(e=>e.scale.y=(!still()&&t%4300<125)?.027:.204)
  mouth.scale.y=talk?.13+.07*Math.sin(t*.022):.043
  renderer.render(scene,cam)
 }
 requestAnimationFrame(animate)
}
