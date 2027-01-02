let mapReady=false
function openMap(){
 if(flight)halt()
 $('atlas').showModal()
 Array.from($('nav').children).forEach((b,i)=>{
  b.classList.toggle('on',i===current);b.querySelector('small').textContent=worlds[i][1]+' '+(progress[i]===3?'✦':progress[i]+'/3')
 })
 if(!mapReady){
  try{setupMap()}catch(err){console.warn(err);$('nav').classList.add('flatMap')}
  mapReady=true
 }
}
$('map').onclick=openMap
$('menu').onclick=()=>$('options').showModal()
for(const name of ['type','book','set']){
 const b=$(name),action=b.onclick
 b.onclick=()=>{$('options').close();action()}
}
$('motion').checked=matchMedia('(prefers-reduced-motion: reduce)').matches
$('motion').onchange=()=>document.body.classList.toggle('still',still())
$('motion').onchange()
worlds.forEach(([en,cn,,,color],n)=>{
 let b=button(en,()=>{quiet();fly(n);voice('To '+(n===1?'the Moon':en)+'!')})
 b.append(document.createElement('small'));b.style.setProperty('--color',color);b.title=cn;$('nav').append(b)
})
$('near').onclick=()=>{track('zoom');zoom(!close)}
$('ask').onclick=()=>{track('question');promptAI(current===4?ringLine():stage()===2?missions[current][2]:worlds[current][3])}
function fallback(){
 const c=document.createElement('canvas');$('sky').replaceWith(c);c.id='sky'
 const g=c.getContext('2d')
 let angle=.32
 c.onpointermove=e=>{if(e.buttons)angle+=e.movementY*.02}
 function loop(t){
  let q=tick(t),w=c.width=innerWidth,h=c.height=innerHeight,x=w*(w>h?.68:.5),y=h*(w>h?.43:.52),r=Math.min(w,h)*(current===4?.17:.23)*(1-.95*q)*(close?1.25:1)
  g.fillStyle='#fff';for(let i=0;i<270;i++)g.fillRect((i*191.32)%w,(i*173.23)%h,1.4,1.4)
  g.save();g.beginPath();g.arc(x,y,r,0,7);g.clip()
  g.drawImage(skin(current).image,x-r,y-r,2*r,2*r);g.restore()
  if(current===4){g.beginPath();g.ellipse(x,y,1.8*r,.4*r,-angle,0,7);g.strokeStyle='#ffd8aa';g.lineWidth=r*.17;g.stroke()}
  $('target').hidden=!spotMode||!!flight;$('target').style.left=x+'px';$('target').style.top=y+'px'
  requestAnimationFrame(loop)
 }
 requestAnimationFrame(loop);state('二维兼容模式')
}
try{scene3d()}catch(e){console.warn(e);fallback()}
try{pipAvatar()}catch{$('pip').textContent='Pip'}
show(4)
