// Five observations per world. The model gets only an allow-listed topic, never a profile.
const pages=[
[
 ['ocean','蓝色海洋','Oceans cover most of Earth.','地表约七成被海水覆盖。从太空望去，大片蓝色就是海洋。'],
 ['night','白天与黑夜','Earth turns once a day.','面向太阳的一侧是白天。地球自转让同一个地方经历白天和黑夜。'],
 ['land','陆地','We live on land.','大陆和岛屿都是露出水面的陆地。地球上还有许多海底山脉。'],
 ['cloud','白云','Clouds hold tiny drops or ice.','空中的小水滴或冰晶聚在一起，就能形成云。'],
 ['home','我们的家','Earth is our home.','空气、水和合适的温度，让许多生命能在这里生长。']
],[
 ['crater','环形山','A space rock hit the Moon.','许多月坑来自太空岩石的撞击。月球缺少风雨，这些痕迹能保留很久。'],
 ['gravity','轻轻一跳','I can jump higher on the Moon.','月面重力加速度约为地球的六分之一。同样的起跳速度，可以跳得更高。'],
 ['light','月光','The Moon reflects sunlight.','月亮不自己发出可见光。我们看到的是它反射的阳光。'],
 ['rock','月岩','The dark patches are old lava plains.','古老的熔岩流冷却后形成了暗色平原。人们称它们为月海。'],
 ['dust','脚印','Dust can keep a footprint.','月尘很细，又没有风把它吹走，宇航员的脚印能保留很久。']
],[
 ['volcano','巨型火山','Olympus Mons is a huge volcano.','火星上有一座巨大的盾状火山，叫奥林帕斯山。它的山坡很缓。'],
 ['rust','红色尘土','Rust makes Mars look red.','含铁矿物氧化，让尘土染上铁锈般的红色。'],
 ['rover','火星车','A rover explores Mars.','火星车用相机观察地形，分析岩石，还能寻找曾经有水的线索。'],
 ['ice','极地冰盖','Mars has ice at its poles.','火星两极可以找到水冰和冻结的二氧化碳。'],
 ['sky','日落','Sunsets can look blue on Mars.','火星大气中的尘埃会散射阳光。日落时太阳附近可能呈蓝色。']
],[
 ['storm','大红斑','The red spot is a giant storm.','这场风暴已经持续了很久。转动木星，在南半球找找它。'],
 ['wind','风带','Winds blow in different directions.','木星相邻的云带常常向相反的方向运动。'],
 ['stripes','条纹','The stripes are bands of clouds.','浅色和深色的云带沿着东西方向排列，像交替的彩带。'],
 ['gas','气态巨行星','Jupiter has no solid ground to walk on.','它主要由氢和氦组成。飞船无法像降落在月球上那样着陆。'],
 ['size','大个子','Jupiter is the biggest planet here.','木星是太阳系最大的行星，直径约为地球的十一倍。']
],[
 ['rings','冰做的光环','The rings are mostly ice.','远看像一整张圆盘，近看却是许多大小不同的冰粒，还有少量岩石和尘埃。'],
 ['tilt','消失的光环','The rings look thin from the side.','光环很宽却很薄。从侧面看，它们好像只剩一条线。'],
 ['orbit','绕行','Inner pieces move faster.','同样绕着土星转，内圈的冰块比外圈的冰块转得更快。'],
 ['moon','土卫六','Titan has a thick atmosphere.','土卫六是土星最大的卫星。它有浓厚的大气，表面还有液态烃形成的湖。'],
 ['shadow','阴影','Rings can cast shadows.','当光环挡住阳光，土星的云层上就会出现光环的影子。']
]]
const missions=[
 ['点亮蓝色海洋','转动地球，让小屋迎来日出','What color is the ocean?','Blue','Red',/\bblue\b|蓝/i,'The ocean is blue.'],
 ['找一找月球上的环形山','和地球比一比，谁能跳得高？','Where can you jump higher?','The Moon','Earth',/\bmoon\b|月球|月亮/i,'I can jump higher on the Moon.'],
 ['扫描火星上的火山口','驾驶火星车采集红色样本','What makes Mars look red?','Rust','Snow',/\brust(y)?\b|铁锈|氧化/i,'Rust makes Mars look red.'],
 ['转动木星，点亮大红斑','跟踪云带里的风暴','What is the red spot?','A storm','A mountain',/\bstorm\b|风暴/i,'It is a giant storm.'],
 ['点亮土星环上的光标','让内圈冰块追上外圈冰块','What are the rings made of?','Ice','Fire',/\bice\b|冰/i,'The rings are made of ice.']
]
const progress=[0,0,0,0,0]
let spotMode='',topic='',distanceMoved=0,visited=[],startedLab=0
function stage(){return progress[current]}
function remember(s){visited=[...visited.filter(x=>x!==s),s].slice(-6)}
function newTrip(){
 distanceMoved=0;remember(worlds[current][0]);updateMission()
 if(stage()===2)$('line').textContent=missions[current][2]
}
function updateMission(){
 document.body.classList.toggle('saturn',current===4&&ringReady)
 if(current===4&&ringReady){
  spotMode=ringDepth()?'':'rings';topic='rings';$('count').textContent='冰环探险'
  $('objective').textContent='沿着光环，飞进冰块之间'
  $('tipAction').hidden=!!flight||!!ringDepth()
  $('tipAction').textContent='飞入光环  ↗'
  if(ringDepth())$('target').hidden=true
  return
 }
 const n=current,m=missions[n],k=stage()
 topic=pages[n][k===1?[1,1,2,1,2][n]:0][0]
 $('steps').replaceChildren()
 for(let j=0;j<3;j++){
  let dot=document.createElement('span');dot.className=j<k?'found':j===k?'next':'';$('steps').append(dot)
 }
 $('count').textContent='探索 '+k+' / 3'
 $('objective').textContent=[m[0],m[1],'用英语告诉 Pip 你的发现','已收集 '+worlds[n][1]+' 徽章 ✦'][k]
 spotMode=k===0?topic:''
 if(!spotMode||flight)$('target').hidden=true
 const action=$('tipAction');action.hidden=!!flight||k===0
 action.textContent=['','开始实验  ›','说一说  /  选择答案','下一站  ↗'][k]
 if(k===2)$('line').textContent=m[2]
}
function advance(k){
 if(stage()!==k)return
 remember(topic);progress[current]++;saveDiscoveries();updateMission()
 if(stage()===3){
  $('line').textContent=missions[current][6]
  $('hint').textContent='✦ 发现成功 · '+progress.filter(x=>x===3).length+' / 5 枚徽章'
 }
}
function observeDrag(dx,dy){
 distanceMoved+=Math.abs(dx)+Math.abs(dy)
 if(distanceMoved>35)track('rotate');if(!ringReady&&distanceMoved>35&&stage()===0&&current===4)$('objective').textContent='试试从侧面看光环，再点光标'
}
function button(label,run){
 let b=document.createElement('button');b.textContent=label;b.onclick=run;return b
}
function speakFact(en){
 if(!pending&&!sources.length)voice(en)
}
function journal(which=-1){
 const page=pages[current]
 $('pageTitle').textContent=worlds[current][1]+'  ·  '+worlds[current][0]
 $('entries').replaceChildren()
 page.forEach(([tag,cn,en,desc],i)=>{
  let el=document.createElement('article')
  el.innerHTML='<b>'+cn+' · '+tag+'</b><p>'+desc+'</p><div>'+en+'</div>'
  if(i===which)el.className='selected'
  el.append(button('▶ 听英语',()=>{topic=tag;remember(tag);voice(en)}))
  el.append(button('问 Pip',()=>{topic=tag;remember(tag);$('journal').close();promptAI(en)}))
  if(i===0&&stage()===1&&!(ringReady&&current===4))el.append(button('开始实验  ›',()=>{$('journal').close();experiment()}))
  $('entries').append(el)
 })
 $('entries').append(button('重新探索本星球',()=>{$('journal').close();progress[current]=0;saveDiscoveries();resetScene(current);zoom(false);newTrip()}))
 $('journal').showModal();$('journal').scrollTop=0
}
$('notes').onclick=()=>journal()
$('target').onclick=()=>{
 if(current===4&&ringReady&&!flight)return ringAction('enter')
 if(flight||stage()!==0)return
 advance(0);journal(0);speakFact(pages[current][0][2])
}
$('tipAction').onclick=()=>{if(current===4&&ringReady)return ringAction('enter');if(stage()===1)experiment();else if(stage()===2)challenge();else openMap()}
function heardAnswer(text){
 if(current===4&&ringReady||stage()!==2||flight||/\b(?:not|isn't|why|what|no)\b|不是|为什么|什么/i.test(text))return false
 let m=missions[current]
 if(!m[5].test(text))return false
 advance(2)
 if($('lab').open)$('lab').close()
 return true
}
function challenge(){
 const m=missions[current];$('experiment').hidden=true
 $('labTitle').textContent='轮到你啦 · Your turn'
 $('labQuestion').textContent=m[2]
 $('labResult').textContent='开麦后可以直接回答，也可以先点选答案。'
 $('labNext').hidden=true
 $('labControls').replaceChildren()
 for(const v of Math.random()<.5?[3,4]:[4,3]){
  $('labControls').append(button(m[v],()=>{
   if(v===3){$('lab').close();advance(2);speakFact(m[6])}
   else{$('labResult').textContent='再想一下 · '+pages[current][current===1||current===2?1:0][3];speakFact('Try again!')}
  }))
 }
 $('labControls').append(button(active?'返回说话':'开麦回答',()=>{$('lab').close();if(!active)openPanel()}))
 $('lab').showModal();speakFact(m[2])
}
// Mini experiments use the same coordinate system for touch and drawing.
function experiment(){
 const n=current,m=missions[n],canvas=$('experiment'),g=canvas.getContext('2d')
 canvas.hidden=false;$('labTitle').textContent=['追逐日出','月球跳跃','火星取样','风暴追踪','冰环追逐'][n]
 $('labQuestion').textContent=['转动地球，把房子从夜晚转到白天。','用一样的起跳速度，看看两边会跳多高。','向右驾驶，停在红色岩石上方采样。','两条云带方向相反。等大红斑进入光框，再拍照。','加快时间，让内圈冰块追上外圈。'][n]
 $('labNext').hidden=true;$('labResult').textContent=''
 const controls=$('labControls');controls.replaceChildren()
 const token=++startedLab
 let won=false,x=0,k=0,clock=0,run=false,prev=0
 function dot(x,y,r,fill,h=r){
  g.fillStyle=fill;g.beginPath();g.ellipse(x,y,r,h,0,0,7);g.fill()
 }
 function text(str,x,y,c='#eaf6ff'){g.fillStyle=c;g.textAlign='center';g.font='bold 24px sans-serif';g.fillText(str,x,y)}
 function outline(x,y,rx,ry){g.strokeStyle='#a7dfed90';g.lineWidth=3;g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.stroke()}
 function win(msg){
  if(won)return
  won=true;run=false;$('labResult').textContent=msg;$('labNext').hidden=false;advance(1)
 }
 function action(s,f){controls.append(button(s,()=>{if(!won)f()}))}
 if(n===0){
  let r=document.createElement('input');r.type='range';r.min=0;r.max=100;r.value=0;r.setAttribute('aria-label','转动地球')
  r.oninput=()=>{x=+r.value;if(x>65)win('日出啦！地球转动，让小屋进入阳光。')};controls.append(r)
 }else if(n===1)action('一起跳！',()=>{run=true})
 else if(n===2){
  action('←',()=>x=Math.max(0,x-1));action('采样',()=>{if(x===5)win('红色样本含有氧化铁。');else $('labResult').textContent='车底没有红色样本，再移动一下。'});action('→',()=>x=Math.min(6,x+1))
 }else if(n===3){
  run=!still();action('拍照',()=>{if(Math.abs(k-375)<87)win('拍到了！这是一场巨大的风暴。');else $('labResult').textContent='再等等，让风暴移到中间。'})
  action('移动一步',()=>{run=false;clock+=.4})
 }else{
  action('时间 ×1',()=>{run=true;x=1});action('时间 ×4',()=>{run=true;x=4})
 }
 $('lab').showModal()
 $('labNext').onclick=()=>{$('lab').close();challenge()}
 function draw(t){
  if(!$('lab').open||token!==startedLab||canvas.hidden)return
  if(run)clock+=Math.min(.06,(t-prev)/1000)*(x||1)
  prev=t;g.clearRect(0,0,750,300)
  for(let j=0;j<50;j++)dot(j*257%749,j*457%299,1.5,'#94aed4')
  if(n===0){
   dot(77,150,50,'#ffcf76');dot(400,150,112,'#26588e')
   g.fillStyle='#091736dd';g.beginPath();g.arc(400,150,112,-Math.PI/2,Math.PI/2);g.fill()
   let a=x*.01*Math.PI,cx=400+124*Math.cos(a),cy=150-124*Math.sin(a)
   dot(cx,cy,16,'#fff2ca');text('⌂',cx,cy+7,'#102a46');text('Day',338,160);text('Night',457,160)
  }else if(n===1){
   ;[9.81,1.62].forEach((gravity,i)=>{
    let z=Math.max(0,3.5*clock-gravity*clock*clock/2),a=200+i*350
    dot(a,231,150,i?'#a3aac1':'#468ebd',12);dot(a,209-z*46,17,'#ffcf76')
    if(clock>3.5/gravity)outline(a,209-46*3.5**2/(2*gravity),18,18)
    text(i?'Moon':'Earth',a,277)
   });if(clock>=4.33)win('同样起跳，月球上跳得更高、落得更慢。')
  }else if(n===2){
   g.fillStyle='#a54836';g.fillRect(0,209,750,100)
   for(let j=0;j<7;j++)dot(75+j*100,211,27,j===5?'#ff5739':'#754239',18)
   let a=75+100*x;g.fillStyle='#f8d58f';g.fillRect(a-44,134,88,44);g.fillRect(a+20,103,6,38);dot(a+25,105,14,'#78dbe6')
   for(let d of [-28,28])dot(a+d,181,17,'#2d2944')
   text('▼',a,96);text('SAMPLE',575,269)
  }else if(n===3){
   for(let j=0;j<4;j++){
    g.fillStyle=['#f0b779','#b87754','#e5b07c','#c18467'][j];g.fillRect(0,j*75,750,75)
    for(let a=0;a<10;a++)dot((a*111+clock*78*(j%2?1:-1)+750000)%990-80,j*75+34,40,'#ffdeb15c',6)
   }
   k=55+clock*90%690;dot(k,113,55,'#a93423',34);dot(k,113,34,'#dd6c41',20)
   g.strokeStyle='#fff';g.lineWidth=6;g.strokeRect(286,53,178,120)
  }else{
   const speed=Math.pow(2,1.5)
   const a=clock*speed*.23,b=clock*.23+Math.PI
   for(const [r,angle,color] of [[215,b,'#ffda90'],[107.5,a,'#8ff8f8']]){
    outline(375,152,r,r*.6);dot(375+r*Math.cos(angle),152+r*.6*Math.sin(angle),14,color)
   }
   dot(375,152,41,'#e5ab75');text('Inner',79,98,'#8ff8f8');text('Outer',79,192,'#ffda90')
   if(a>=b)win('追上了！内圈绕一周花的时间更短。')
  }
  if(!won)requestAnimationFrame(draw)
 }
 requestAnimationFrame(draw)
}
