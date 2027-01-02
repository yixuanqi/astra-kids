// Cloudflare Worker. Only counters go to D1. No uploaded audio or transcript logging.
const MODEL='qwen-audio-3.1-realtime-flash'
const deadline=Date.parse('2027-01-25T00:00:00+08:00')
const planets=['Saturn','Mars','Earth','Jupiter','Moon']
async function reserve(db){
 const day=new Date(Date.now()+28800000).toISOString().slice(0,10)
 await db.prepare('CREATE TABLE IF NOT EXISTS flight_limit (day TEXT PRIMARY KEY, turns INTEGER NOT NULL)').run()
 const row=await db.prepare('INSERT INTO flight_limit(day,turns) VALUES (?,1) ON CONFLICT(day) DO UPDATE SET turns=turns+1 WHERE turns < 100 RETURNING turns').bind(day).first()
 return !!row
}
function bridge(client,env){
 let cloud,closed=false,phase='login',turn=0,planet='Saturn',size=0,prompt=false,gotText=false,gotAnswer=false,usage,timer,wait
 let queue=Promise.resolve(),backlog=0
 function send(d){if(!closed&&client.readyState===1)client.send(JSON.stringify(d))}
 function end(error){
  if(closed)return
  if(error)send({error})
  closed=true;clearTimeout(timer);clearTimeout(wait)
  try{cloud?.close(1000)}catch{}
  try{client.close(1000)}catch{}
 }
 function arm(ms){clearTimeout(timer);timer=setTimeout(()=>end('连接超时，请重新开麦'),ms)}
 function emit(type,args={}){cloud.send(JSON.stringify({type,event_id:'evt_'+crypto.randomUUID(),...args}))}
 function instructions(){
  return 'You are Pip, a space copilot for age six. Understand Mandarin, English and mixed speech. Speak ONLY simple English, even if asked for Chinese. One short sentence under 12 words. Answer astronomy questions with a fact. Acknowledge flight commands without claiming arrival. Confirm stop with Stop!, wait with Wait!, pause with Pause! For closer say Take a closer look! No personal information, unsafe topics or pronunciation grades. Current view: '+planet
 }
 function done(){
  if(closed||phase!=='reply'||!gotAnswer||(!gotText&&!prompt))return
  clearTimeout(wait)
  const i=usage?.input_tokens_details,o=usage?.output_tokens_details
  const cost=i&&o?.audio_tokens?((i.text_tokens||0)*1.5+(i.audio_tokens||0)*6+o.audio_tokens*12)/1e6:null
  send({done:true,reuse:turn<24,cost,usage:{turn,model:MODEL,omni:usage,sentSeconds:size/32000}})
  phase='idle';arm(90000)
  if(turn>=24)end()
 }
 function fromCloud(raw){
  const d=JSON.parse(raw)
  if(d.type==='error')return end('百炼拒绝了请求，请检查权限或免费额度')
  if(d.type==='session.updated'){send({ready:true});return}
  if(phase!=='reply')return
  if(d.type==='conversation.item.input_audio_transcription.completed'||d.type==='conversation.item.input_audio_transcription.failed'){
   if(!gotText&&!prompt)send({transcript:d.transcript?.trim()||'（未识别）'})
   gotText=true;done()
  }
  if(d.type==='response.audio.delta')send({audio:d.delta})
  if(d.type==='response.audio_transcript.delta'||d.type==='response.text.delta')send({text:d.delta})
  if(d.type==='response.done'){
   if(d.response?.status==='failed')return end('模型回复失败，请重试')
   gotAnswer=true;usage=d.response?.usage
   if(!gotText&&!prompt)wait=setTimeout(()=>end('转写超时，请重说'),3500)
   done()
  }
 }
 async function connect(meta){
  if(!env.FAMILY_PASS||meta.pass!==env.FAMILY_PASS||meta.route!=='C')return end('测试码不正确，请重新开麦')
  if(Date.now()>=deadline)return end('免费测试已结束')
  phase='connecting';arm(18000)
  const res=await fetch('https://'+env.BAILIAN_SPACE+'.cn-beijing.maas.aliyuncs.com/api-ws/v1/realtime?model='+MODEL,{headers:{Authorization:'Bearer '+env.BAILIAN_KEY,Upgrade:'websocket'},redirect:'manual'})
  cloud=res.webSocket
  if(!cloud)return end('百炼连接失败，请检查额度或权限')
  cloud.accept()
  if(closed){cloud.close(1000);return}
  cloud.addEventListener('close',()=>end('百炼连接断开，请重新说话'))
  cloud.addEventListener('error',()=>end('语音连接异常'))
  cloud.addEventListener('message',e=>{try{fromCloud(e.data)}catch{end('语音响应异常')}})
  planet=planets.includes(meta.planet)?meta.planet:'Saturn'
  emit('session.update',{session:{max_history_turns:2,modalities:['text','audio'],instructions:instructions(),turn_detection:null,input_audio_transcription:{corpus:{vocabulary:{Earth:3,Moon:3,Mars:3,Jupiter:5,Saturn:3,Stop:5,Wait:4,Pause:4}}},output_audio:{language:'en'}}})
  phase='idle';arm(90000)
 }
 async function receive(raw){
  if(closed)return
  if(typeof raw!=='string'){
   if(phase!=='input'||prompt||!(raw instanceof ArrayBuffer)||!raw.byteLength||raw.byteLength>16384||raw.byteLength%2||(size+=raw.byteLength)>480000)return end('音频超限')
   emit('input_audio_buffer.append',{audio:btoa(String.fromCharCode(...new Uint8Array(raw)))})
   return
  }
  if(raw.length>8192)return end('消息过长')
  const d=JSON.parse(raw)
  if(phase==='login')return connect(d)
  if(phase==='idle'&&d.turn===true){
   if(Date.now()>=deadline)return end('免费测试已结束')
   if(!await reserve(env.DB))return end('今日测试额度已用完')
   if(closed)return
   turn++;size=0;gotAnswer=gotText=false;usage=null;phase='input';prompt=!!d.prompt;arm(20000)
   if(planets.includes(d.planet)&&d.planet!==planet){planet=d.planet;emit('session.update',{session:{instructions:instructions()}})}
   return
  }
  if(phase!=='input'||d.end!==true||(!prompt&&!size))return end('请求顺序错误')
  phase='reply';arm(30000)
  if(prompt)emit('conversation.item.create',{item:{type:'message',role:'user',content:[{type:'input_text',text:'Ask me one fun short question about '+planet+' in English. Do not answer it.'}]}})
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
 if(path==='/voice'&&req.headers.get('Upgrade')?.toLowerCase()==='websocket'){
  const [browser,worker]=Object.values(new WebSocketPair())
  bridge(worker,env)
  return new Response(null,{status:101,webSocket:browser})
 }
 if(path!=='/')return new Response('Not found',{status:404})
 return new Response(PAGE,{headers:{...headers,'Content-Type':'text/html; charset=utf-8','Permissions-Policy':'microphone=(self), camera=()'}})
}}
