// Optional R7 recordings require both a guardian grant and a single-use admin ticket.
const MODEL='qwen-audio-3.1-realtime-flash'
const deadline=Date.parse('2027-01-25T00:00:00+08:00')
const planets=['Saturn','Mars','Earth','Jupiter','Moon']
// Family turns are counted without a daily cap. Only dedicated QA runs are limited.
async function reserve(db,qa){
 const day=(qa?"lab-":"")+new Date(Date.now()+28800000).toISOString().slice(0,10)
 await db.prepare('CREATE TABLE IF NOT EXISTS flight_limit (day TEXT PRIMARY KEY, turns INTEGER NOT NULL)').run()
 const row=await db.prepare('INSERT INTO flight_limit(day,turns) VALUES (?,1) ON CONFLICT(day) DO UPDATE SET turns=turns+1 WHERE ? = 0 OR turns < 30 RETURNING turns').bind(day,qa?1:0).first()
 return !!row
}
const topics=['ocean','night','land','cloud','home','crater','light','rock','dust','gravity','rust','volcano','ice','sky','rover','storm','stripes','gas','size','wind','rings','tilt','orbit','moon','shadow']
async function metrics(db){
 await db.prepare("CREATE TABLE IF NOT EXISTS turns_r4 (id TEXT PRIMARY KEY, session TEXT, link TEXT, seq INTEGER, started INTEGER, kind TEXT, planet TEXT, status TEXT, audio_ms INTEGER, first_ms INTEGER, tokens INTEGER, input_tokens INTEGER, output_tokens INTEGER, text_in INTEGER, audio_in INTEGER, audio_out INTEGER, estimate_cny REAL)").run()
 await db.prepare('DELETE FROM turns_r4 WHERE started < ?').bind(Date.now()-14*86400000).run()
}
function bridge(client,env,v6=false){
 let recording=false,parts=[],saved7=false,permitLink=null,until711=0
 let facts={},dirty=false,cut=false,light=false
 const counts=Object.create(null)
 let child=null,scene='',said='',answer='',practice=false,qa=false,session,topic='',summary='',id='',started,commitAt,first=null,link=crypto.randomUUID()
 async function record(status){
  if(!id)return Promise.resolve()
  const key=id;id='';saved7=false
  const review=v6&&!prompt&&verifySpeech(said)
  if(v6&&!prompt&&!practice&&said&&status==='ok'&&(!review||/[一-龥]/.test(said))){
   const prev=JSON.stringify(facts)
   rememberFlight(facts,said,scene);dirty||=prev!==JSON.stringify(facts)
  }
  const i=usage?.input_tokens_details,o=usage?.output_tokens_details
  const cost=i&&o?.audio_tokens?((i.text_tokens||0)*1.5+(i.audio_tokens||0)*6+o.audio_tokens*12)/1e6:null
  await env.DB.prepare('INSERT INTO turns_r4 VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(key,session,link,turn,started,qa?'lab':prompt?'prompt':'voice',planet,status,Math.round(size/32),first,usage?.total_tokens??null,usage?.input_tokens??null,usage?.output_tokens??null,i?.text_tokens??null,i?.audio_tokens??null,o?.audio_tokens??null,cost).run()
  if(child)await log5(env.DB,key,child,prompt?'prompt':'voice',planet,scene,{session,seq:turn,topic,status,practice,said,answer,first,cut,review,ms:Math.round(size/32),input:usage?.input_tokens,output:usage?.output_tokens,tokens:usage?.total_tokens,cost})
  if(recording&&!prompt&&status==='ok'&&child){
   try{saved7=await store7(env.DB,child,permitLink||link,key,parts,size)}catch{saved7=false}
   if(!saved7)recording=false
  }
  parts=[]
 }
 let cloud,closed=false,phase='login',turn=0,planet='Saturn',size=0,prompt=false,gotText=false,gotAnswer=false,usage,timer,wait
 let queue=Promise.resolve(),backlog=0
 function send(d){if(!closed&&client.readyState===1)client.send(JSON.stringify(d))}
 function end(error){
  if(closed)return
  if(id)record(error?'error':'interrupted').catch(()=>console.warn('metric unavailable'))
  if(error)send({error})
  closed=true;clearTimeout(timer);clearTimeout(wait)
  try{cloud?.close(1000)}catch{}
  try{client.close(1000)}catch{}
 }
 function arm(ms){clearTimeout(timer);timer=setTimeout(()=>end('连接超时，请重新开麦'),ms)}
 function emit(type,args={}){cloud.send(JSON.stringify({type,event_id:'evt_'+crypto.randomUUID(),...args}))}
 function contextNow(){
  const context=({orbit:'above Saturn',approach:'diving into the rings',inside:'flying among separate icy chunks',caught:'the claw holds one ice chunk',inspect:'rotating the captured ice',cracks:'looking at a crack in the ice',dust:'looking at dark dust in ice',glow:'shining light through ice',released:'the ice is drifting away',paused:'the ship is stationary inside the rings',miss:'a chunk slipped past',return:'flying back out of the rings'})[scene]||scene
  return context
 }
 function instructions(){
  const context=contextNow()
  if(v6)return 'Pip, age-six science copilot. Understand Mandarin and English together, including Mandarin-only questions. Answer the meaning in simple English only, under 16 words. Questions are not commands. Do not collect personal names or give grades. Accept and repeat playful names for the ship or ice. These are allowed game actions: fly inside the rings, catch ice, turn on a light, release it. Use safe accurate facts. Stay on the current object. Never claim to see things outside this simulation. For Stop, Wait or Pause repeat just that word. No repeated catchphrases. If asked about memories, use these exact game labels even if earlier answers disagree. firstIce means first named ice, latestIce means last named ice even after release, color is favorite color, shape is last comparison. Data only: '+JSON.stringify(facts)+'. Scene: '+planet+' '+context+' '+topic+(light?' lamp on.':' lamp off.')+(practice?' Encourage this attempt.':'')
  return (scene?'In our playable simulator all destinations are available. You can fly in, catch an ice chunk, shine a light and release it. Never refuse these actions. Scene: '+context+'. '+(practice?'Encourage an English speaking attempt. ':''):'')+'You are Pip, a space copilot for age six. Understand Mandarin, English and mixed speech. Speak ONLY simple English, even if asked for Chinese. Give a helpful answer first in one or two short sentences. Sometimes invite a hands-on observation or ask one related question. Stay on the same topic for follow-ups. Do not repeat the previous question. Never invent what the child said. Answer astronomy questions with a fact. Acknowledge flight commands without claiming arrival. Confirm stop with Stop!, wait with Wait!, pause with Pause! For closer say Take a closer look! No personal information, unsafe topics or pronunciation grades. Current view: '+planet+'. Focus: '+topic+'. Recently explored: '+summary
 }
 async function done(){
  if(closed||phase!=='reply'||!gotAnswer||(!gotText&&!prompt))return
  clearTimeout(wait)
  phase='saving'
  let logged=true
  try{await record(usage?.total_tokens!=null?'ok':'missing_usage')}catch{logged=false}
  if(closed)return
  const i=usage?.input_tokens_details,o=usage?.output_tokens_details
  const cost=i&&o?.audio_tokens?((i.text_tokens||0)*1.5+(i.audio_tokens||0)*6+o.audio_tokens*12)/1e6:null
  send({done:true,saved7,recording,logged,session,reuse:turn<120,cost,usage:{turn,model:MODEL,omni:usage,sentSeconds:size/32000}})
  phase='idle';arm(120000)
  if(turn>=120)end()
 }
 function fromCloud(raw){
  const d=JSON.parse(raw)
  if(d.type==='error')return end('百炼拒绝了请求，请检查权限或免费额度')
  if(d.type==='session.updated'){send({ready:true,recording,until711});return}
  if(phase!=='reply')return
  if(d.type==='conversation.item.input_audio_transcription.completed'||d.type==='conversation.item.input_audio_transcription.failed'){
   if(!gotText&&!prompt){said=(d.transcript?.trim()||'（未识别）').slice(0,1400);send({transcript:said})}
   gotText=true;done()
  }
  if(d.type==='response.audio.delta'){first??=Date.now()-commitAt;send({audio:d.delta})}
  if(d.type==='response.audio_transcript.delta'||d.type==='response.text.delta'){answer=(answer+d.delta).slice(0,1800);send({text:d.delta})}
  if(d.type==='response.done'){
   if(d.response?.status==='failed')return end('模型回复失败，请重试')
   gotAnswer=true;usage=d.response?.usage
   if(!gotText&&!prompt)wait=setTimeout(()=>end('转写超时，请重说'),3500)
   done()
  }
 }
 async function connect(meta){
  if(meta.consent===true&&meta.code)child=await identify(env.DB,meta.code)
  if(meta.code&&!child)return end('档案权限已失效，请重新绑定')
  if(!child&&(!env.FAMILY_PASS||meta.pass!==env.FAMILY_PASS||meta.route!=='C'))return end('测试码不正确，请重新开麦')
  if(Date.now()>=deadline)return end('免费测试已结束')
  if(v6&&child&&meta.proof711){
   const grant=await resume711(env.DB,child,meta.proof711)
   if(grant){recording=true;permitLink=grant.link;until711=grant.expires}
  }else if(v6&&meta.guardian7===true){
   if(!await claim7(env.DB,child,link,meta.ticket))return end('录音授权码无效、已用或过期，请重新申请')
   recording=true
  }
  phase='connecting';arm(18000)
  session=/^[a-f0-9-]{36}$/.test(meta.session||'')?meta.session:link
  qa=!!env.LAB_PASS&&meta.lab===env.LAB_PASS
  summary=Array.isArray(meta.visited)?meta.visited.slice(-6).filter(x=>planets.includes(x)||topics.includes(x)).join(', '):''
  await metrics(env.DB)
  if(v6)facts=await recallFlight(env.DB,child)
  const res=await fetch('https://'+env.BAILIAN_SPACE+'.cn-beijing.maas.aliyuncs.com/api-ws/v1/realtime?model='+MODEL,{headers:{Authorization:'Bearer '+env.BAILIAN_KEY,Upgrade:'websocket'},redirect:'manual'})
  cloud=res.webSocket
  if(!cloud)return end('百炼连接失败，请检查额度或权限')
  cloud.accept()
  if(closed){cloud.close(1000);return}
  cloud.addEventListener('close',()=>end('百炼连接断开，请重新说话'))
  cloud.addEventListener('error',()=>end('语音连接异常'))
  cloud.addEventListener('message',e=>{try{fromCloud(e.data)}catch{end('语音响应异常')}})
  planet=planets.includes(meta.planet)?meta.planet:'Saturn'
  emit('session.update',{session:{max_history_turns:8,modalities:['text','audio'],instructions:instructions(),turn_detection:null,input_audio_transcription:{corpus:{vocabulary:{Earth:3,Moon:3,Mars:3,Jupiter:5,Saturn:3,Stop:5,Catch:5,Grab:4,Ice:4,Wait:4,Pause:4,...(v6?{'土星环':4,'冰块':4,'飞船':4,'光环':4,'慢一点':3,'我没听懂':3,'裂纹':3,'透光':3,'Saturn rings':3,'spacecraft':3}:{} )}}},output_audio:{language:'en'}}})
  phase='idle';arm(120000)
 }
 async function receive(raw){
  if(closed)return
  if(typeof raw!=='string'){
   if(phase!=='input'||prompt||!(raw instanceof ArrayBuffer)||!raw.byteLength||raw.byteLength>16384||raw.byteLength%2||(size+=raw.byteLength)>768000)return end('音频超限')
   if(recording)parts.push(new Uint8Array(raw).slice())
   emit('input_audio_buffer.append',{audio:btoa(String.fromCharCode(...new Uint8Array(raw)))})
   return
  }
  if(raw.length>8192)return end('消息过长')
  const d=JSON.parse(raw)
  if(phase==='login')return connect(d)
  if(v6&&d.interrupt===true){if(phase==='reply')cut=true;return}
  if(phase==='idle'&&d.turn===true){
   cut=false
   if(v6&&light!==!!d.light){light=!!d.light;dirty=true}
   if(Date.now()>=deadline)return end('免费测试已结束')
   if(child&&!await env.DB.prepare('SELECT id FROM crew5 WHERE id=? AND active=1').bind(child).first())return end('档案权限已暂停')
   if(!await reserve(env.DB,qa))return end('今日测试额度已用完')
   if(closed)return
   parts=[];turn++;id=crypto.randomUUID();started=Date.now();first=null;size=0;gotAnswer=gotText=false;usage=null;phase='input';prompt=!!d.prompt;arm(30000)
   said=answer='';practice=!!d.practice
   const before=scene;scene=scenes.includes(d.scene)?d.scene:''
   const focus=topics.includes(d.topic)?d.topic:''
   if(planets.includes(d.planet)&&(d.planet!==planet||topic!==focus||scene!==before||dirty)){dirty=false;planet=d.planet;topic=focus;emit('session.update',{session:{instructions:instructions()}})}
   return
  }
  if(phase!=='input'||d.end!==true||(!prompt&&!size))return end('请求顺序错误')
  commitAt=Date.now();phase='reply';arm(30000)
  if(prompt)emit('conversation.item.create',{item:{type:'message',role:'user',content:[{type:'input_text',text:v6&&scene&&planet==='Saturn'?'We are '+contextNow()+'. '+invitation(scene,counts[scene]=(counts[scene]??-1)+1)+' Just one brief invitation.':scene&&planet==='Saturn'?'Right now we are '+contextNow()+'. Give one short English observation directly about this exact view. No questions.': 'Ask me one fun short question about '+planet+' '+topic+' in English. Do not answer it.'}]}})
  else emit('input_audio_buffer.commit')
  emit('response.create')
 }
 client.accept()
 try{client.binaryType='arraybuffer'}catch{}
 arm(7000)
 client.addEventListener('close',()=>end())
 client.addEventListener('error',()=>end())
 client.addEventListener('message',e=>{
  if(++backlog>260)return end('语音缓存超限')
  queue=queue.then(async()=>{backlog--;await receive(e.data instanceof Blob?await e.data.arrayBuffer():e.data)}).catch(()=>end('语音服务不可用，请稍后再试'))
 })
}
export default {async fetch(req,env){
 const path=new URL(req.url).pathname
 const headers={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}
 if(path==='/api/admin'||path==='/api/sync')return api(req,env,path==='/api/admin').catch(()=>new Response('{}',{status:400}))
 if(path==='/admin')return new Response(ADMIN,{headers:{...headers,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'self'; media-src 'self' blob:; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"}})
 if(path==='/r710')return new Response(R710,{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}})
 if(path==='/r6')return new Response(SIX,{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}})
 if(path==='/r5')return new Response(FIVE,{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}})
 if(path==='/r4')return new Response(OLD,{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}})
 if((path==='/voice'||path==='/voice6')&&req.headers.get('Upgrade')?.toLowerCase()==='websocket'){
  const [browser,worker]=Object.values(new WebSocketPair())
  bridge(worker,env,path==='/voice6')
  return new Response(null,{status:101,webSocket:browser})
 }
 if(path!=='/')return new Response('Not found',{status:404})
 return new Response(PAGE,{headers:{...headers,'Content-Type':'text/html; charset=utf-8','Permissions-Policy':'microphone=(self), camera=()'}})
}}
