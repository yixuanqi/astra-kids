const $=id=>document.getElementById(id),T=THREE
const worlds=[
['Earth','地球','海洋覆盖着地球表面的大部分区域。','Earth is our home. What color is the ocean?','#62bafa','Oceans make Earth look blue.'],
['Moon','月球','月球反射太阳光。转动它，找找环形山。','Can you see a crater on the Moon?','#dae0ec','The Moon reflects sunlight.'],
['Mars','火星','尘土中的氧化铁让火星看起来像铁锈一样红。','Mars looks red. Do you know why?','#ff9061','Rust in the dust makes Mars look red.'],
['Jupiter','木星','太阳系最大的行星。大红斑是一场巨大的风暴。','Can you find the big red storm?','#e6b08a','Jupiter is the biggest planet in our solar system.'],
['Saturn','土星','土星环主要由大小不同的冰粒组成。','Look at those rings! Ice or fire?','#ffd898','The rings are mostly ice.']]
let current=4,flight=null,close=false,sceneUpdate=()=>{},seed=75
const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
function show(n){
 current=n;let [en,cn,desc]=worlds[n]
 $('planet').textContent=en;$('cn').textContent=cn;$('info').textContent=desc;$('no').textContent='SOLAR SYSTEM   /   0'+(n+1)
 Array.from($('nav').children).forEach((b,i)=>b.classList.toggle('on',n===i));sceneUpdate(n)
}
function zoom(b){close=b;$('near').textContent=b?'退远一点':'靠近看看'}
function fly(n){zoom(false);flight={n,start:performance.now()};$('trip').textContent='✦  Flying to '+worlds[n][0]+' …'}
function halt(){flight=null;$('trip').textContent=''}
function tick(t){
 if(!flight)return 0
 let u=Math.min(1,Math.max(0,(t-flight.start)/2600))
 if(u>.5&&current!==flight.n)show(flight.n)
 if(u===1){halt();arrival()}
 return Math.sin(u*Math.PI)
}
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
 let map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map
}
function scene3d(){
 let ren=new T.WebGLRenderer({canvas:$('sky'),alpha:true,antialias:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(42,1,.01,110)
 cam.position.z=10;function resize(){ren.setPixelRatio(Math.min(1.7,devicePixelRatio));ren.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
 resize();window.addEventListener('resize',resize)
 let field=new T.BufferGeometry();field.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:7600},()=>[(random()-.5)*65,(random()-.5)*44,-random()*36-3]).flat(),3))
 let stars=new T.Points(field,new T.PointsMaterial({color:0xb7ddff,size:.054}));scene.add(stars)
 let sun=new T.DirectionalLight(0xfff2de,3.5);sun.position.set(-5,4,2);scene.add(sun,new T.HemisphereLight(0xccdfff,0x7c7baa,.68))
 let rim=new T.DirectionalLight(0x89cdff,3);rim.position.set(3,2,-4);scene.add(rim)
 let planet=new T.Group(),ball=new T.Mesh(new T.SphereGeometry(1,96,64),new T.MeshStandardMaterial()),rings=new T.Group(),ship=createRocket()
 planet.add(ball,rings);scene.add(planet,ship.root);ship.root.rotation.set(.18,-1.17,.34,'ZYX')
 for(let i=0;i<104;i++){let r=1.17+i*.0084;if(r>1.76&&r<1.81||r>1.94&&r<1.955)continue
 let m=new T.Mesh(new T.RingGeometry(r,r+.0085,160),new T.MeshBasicMaterial({color:i%5?'#f5d9af':'#fff2db',transparent:true,opacity:(.38+.6*random())*(r<1.35?.46:1),side:T.DoubleSide,depthWrite:false}));m.rotation.x=-Math.PI/2;rings.add(m)}
 let tex=[],drag=null
 sceneUpdate=n=>{ball.material.map=tex[n]??=surface(n);ball.material.needsUpdate=true;ball.rotation.y=n===3?-Math.PI:0;rings.visible=n===4;planet.rotation.set(.32,0,n===4?.36:-.22,'ZXY')}
 $('sky').onpointerdown=e=>{drag=e;$('sky').setPointerCapture(e.pointerId)}
 $('sky').onpointermove=e=>{if(drag){ball.rotation.y+=(e.clientX-drag.clientX)*.009;planet.rotation.x=Math.max(-1.2,Math.min(1.2,planet.rotation.x+(e.clientY-drag.clientY)*.009));drag=e}}
 $('sky').onpointerup=$('sky').onpointercancel=()=>drag=null
 function frame(t){
 let q=tick(t),w=7.68*cam.aspect,p=cam.aspect<.92
 planet.position.set(w*(p?.065:.167),p?-.1:.73,0)
 planet.scale.setScalar(Math.min(1.88,w*(p?.32:.165))*(current===4?.78:1)*(1-.95*q*q)*(close?1.48:1))
 if(!drag)ball.rotation.y+=.001
 ship.root.position.set(w*(p?-.31:-.056),-1.03+.06*Math.sin(t*.002)+q,.52)
 ship.root.scale.setScalar(Math.min(.49,w*.067)*(1+.35*q));ship.update(t*.001,{throttle:.3+q*.7})
 stars.position.z=8*q;stars.rotation.z=t*.000003
 ren.render(scene,cam);requestAnimationFrame(frame)}
 requestAnimationFrame(frame)
}
function fallback(){
 let g=$('sky').getContext('2d')
 function frame(t){let q=tick(t),w=g.canvas.width=innerWidth,h=g.canvas.height=innerHeight,x=w*.66,y=h*.44,r=Math.min(w,h)*.18*(1-.95*q)*(close?1.4:1)
 g.fillStyle='#fff';for(let i=0;i<360;i++)g.fillRect((i*191.32)%w,(i*173.23)%h,1.4,1.4)
 g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=worlds[current][4];g.fill()
 if(current===4){g.beginPath();g.ellipse(x,y,1.8*r,.4*r,-.3,0,7);g.strokeStyle='#ffd8aa';g.lineWidth=r*.17;g.stroke()}
 requestAnimationFrame(frame)}
 requestAnimationFrame(frame);$('state').textContent='PIP · 当前环境使用二维预览'
}