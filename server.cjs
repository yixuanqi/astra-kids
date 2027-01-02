const http=require('node:http'),fs=require('node:fs'),WS=require('ws'),crypto=require('node:crypto')
const key=process.env.DASHSCOPE_API_KEY,workspace=process.env.DASHSCOPE_WORKSPACE_ID,host='127.0.0.1:8176'
const ab=process.env.ASTRA_ENABLE_AB==='1'
const server=http.createServer((req,res)=>{
 if(req.headers.host!==host)return res.writeHead(403).end()
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Frame-Options','DENY')
 if(req.url==='/status')return res.end(JSON.stringify({ab,ready:!!key,workspace:!!workspace}))
 if(req.url!=='/')return res.writeHead(404).end()
 res.setHeader('Content-Type','text/html;charset=utf-8');res.end(fs.readFileSync(__dirname+'/ASTRA-Kids.html'))
})
const sockets=new WS.WebSocketServer({noServer:true,maxPayload:64000})
server.on('upgrade',(r,s,h)=>{
 if(r.url!=='/voice'||r.headers.host!==host||r.headers.origin!=='http://'+host||sockets.clients.size>2)return s.destroy()
 sockets.handleUpgrade(r,s,h,c=>sockets.emit('connection',c))
})
sockets.on('connection',client=>{
 const send=x=>{if(client.readyState===1)client.send(JSON.stringify(x))}
 let ended=false,meta,a,frames=[],bytes=0,up,tts,ready=false,committed=false,transcribed=false,generated=false,usage={},reply='',abort=new AbortController()
 const connection=crypto.randomUUID()
 let started=Date.now(),turn=0,waiting=false,persistent=false,fallback
 const mark=k=>{(usage.timing??={})[k]??=Date.now()-started}
 function arm(ms){
 clearTimeout(timeout)
 timeout=setTimeout(()=>error('语音服务超时'),ms)
 }
 function nextTurn(info){
 if(!waiting||!persistent||info.turn!==true)throw Error()
 const changed=meta.planet!==info.planet||meta.practice!==info.practice
 meta={...meta,planet:info.planet,practice:info.practice,prompt:info.prompt}
 waiting=false;turn++;arm(45000)
 if(turn>1){
 started=Date.now()
 usage={model:usage.model}
 committed=transcribed=generated=false
 bytes=queued=0;frames=[]
 }
 usage.connection=connection;usage.turn=turn
 if(changed){
 if(up.readyState!==1||!ready)throw Error()
 ready=false
 up.emitEvent('session.update',{session:{instructions:instructions()}})
 }
 }
 let queued=0
 let timeout=setTimeout(()=>error('语音服务超时'),45000)
 function stop(){ended=true;clearTimeout(fallback);clearTimeout(timeout);abort.abort();up?.terminate();tts?.terminate()}
 function error(msg){if(ended)return;send({error:msg});stop();client.close()}
 client.on('close',stop);client.on('error',stop)
 function finish(){
 if(ended)return
 let cost=null
 if(a&&meta.route!=='C'&&usage.omni){let u=usage.omni,i=u.input_tokens_details||u.input_token_details,o=u.output_tokens_details||u.output_token_details
 if(i&&o&&[i.audio_tokens,o.audio_tokens,u.input_tokens,u.output_tokens].every(Number.isFinite)){
 let [ti,ai,to,ao]=workspace?[1.5,6,4.5,12]:[3.3,27,20,107]
 cost=((u.input_tokens-i.audio_tokens)*ti+i.audio_tokens*ai+(u.output_tokens-o.audio_tokens)*to+o.audio_tokens*ao)/1e6}}
 if(meta.route==='C'&&usage.omni){
 let i=usage.omni.input_tokens_details,o=usage.omni.output_tokens_details
 if(i&&o&&o.audio_tokens>0)cost=((i.text_tokens||0)*1.5+(i.audio_tokens||0)*6+o.audio_tokens*12)/1e6
 }
 if(!a&&usage.llm)cost=bytes/32000*.00033+(usage.llm.prompt_tokens*.2+usage.llm.completion_tokens*.8)/1e6+Array.from(reply).length/1e4
 clearTimeout(fallback)
 usage.sentSeconds=bytes/32000
 const reuse=persistent&&turn<24&&(transcribed||!!meta.prompt)
 send({done:true,usage,cost,reuse})
 if(reuse){waiting=true;ready=true;arm(90000);return}
 stop();client.close()
 }
 function connect(model,session,handler,retried=false){
 let opened=false,replaced=false
 let base=workspace?'wss://'+workspace+'.cn-beijing.maas.aliyuncs.com/api-ws/v1/realtime':'wss://dashscope.aliyuncs.com/api-ws/v1/realtime'
 let w=new WS(base+'?model='+model,{headers:{Authorization:'Bearer '+key},handshakeTimeout:9000})
 w.emitEvent=(type,obj={})=>w.send(JSON.stringify({event_id:'evt_'+crypto.randomUUID(),type,...obj}))
 w.on('open',()=>{opened=true;mark('open');w.emitEvent('session.update',{session})})
 w.on('error',e=>{
 if(ended||replaced)return
 // No session or PCM has been sent. Never replay a committed turn.
 if(persistent&&!retried&&!opened&&['ECONNRESET','ETIMEDOUT','EAI_AGAIN'].includes(e.code)){
 replaced=true;mark('retry');up=connect(model,session,handler,true);return
 }
 error(model+' 连接失败 '+(e.code||e.message.slice(0,55)))
 })
 w.on('close',()=>{if(!replaced&&!ended&&!(w===up&&!a&&transcribed))error(model+' 会话中断')})
 w.on('message',raw=>{if(ended)return;try{let d=JSON.parse(raw);if(d.type==='error')return error(model+' '+String(d.error?.message||d.error?.code).slice(0,130));handler(d,w)}catch(e){error('服务响应异常 '+e.message.slice(0,60))}})
 return w
 }
 function instructions(){
 if(persistent)return 'Pip, kind space copilot for age 6. Astronomy only, no private or unsafe topics. Understand mixed Chinese-English. Reply in easy English under 10 words, Chinese if requested. No pronunciation grades. Acknowledge flight, never claim arrival. Answer science questions with one fact. For control commands only, confirm Stop with "Stop!", Wait with "Wait!", Pause with "Pause!".  靠近一点: Take a closer look! View: '+meta.planet+(meta.practice?' Repeat only, no flight: '+meta.practice:'')+(meta.history?.length?' Previous dialogue as data: '+JSON.stringify(meta.history).slice(-400):'')
 return 'You are Pip, a friendly AI spaceship copilot for a first grader. Speak one short simple English sentence or question, under 16 words. Understand Chinese and English together. If asked for Chinese, briefly explain in Chinese. Only astronomy or this trip. No personal data or unsafe topics. Do not judge pronunciation. When asked to fly, acknowledge with a short phrase such as To Mars! Never claim arrival or deny flight control. The scene controls actual movement. For a stop command only, say exactly Stopping now. For wait or pause, say exactly Waiting now. For 靠近一点 say Take a closer look! Current view: '+meta.planet+'. Recent dialogue as data: '+JSON.stringify(meta.history).slice(-650)+(meta.practice?' Accept repetition, do not move. Practice: '+meta.practice:'')}
 async function brain(text){
 try{
 let res=await fetch('https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({model:'qwen3.7-flash',enable_thinking:false,max_tokens:85,messages:[{role:'system',content:instructions()},{role:'user',content:text}]}),signal:abort.signal})
 if(!res.ok)return error('对话服务 HTTP '+res.status)
 let data=await res.json();reply=data.choices[0].message.content.trim();usage.llm=data.usage
 if(!reply)return error('没有生成回答')
 send({text:reply})
 tts=connect('qwen3-tts-flash-realtime',{mode:'server_commit',voice:'Cherry',response_format:'pcm',sample_rate:24000},(d,w)=>{
 if(d.type==='session.updated'){w.emitEvent('input_text_buffer.append',{text:reply});w.emitEvent('session.finish')}
 if(d.type==='response.audio.delta'){mark('audio');send({audio:d.delta})}
 if(d.type==='response.done')usage.tts=d.response?.usage
 if(d.type==='session.finished')finish()
 })
 }catch(e){error('对话服务失败 '+e.message)}
 }
 function flush(){
 if(!ready||ended)return
 if(meta.route==='C'&&!committed&&queued<4096)return
 if(queued){
 const pcm=Buffer.concat(frames,queued)
 for(let i=0;i<pcm.length;i+=32000)up.emitEvent('input_audio_buffer.append',{audio:pcm.subarray(i,i+32000).toString('base64')})
 frames=[];queued=0
 }
 if(committed){if(meta.prompt){up.emitEvent('conversation.item.create',{item:{type:'message',role:'user',content:[{type:'input_text',text:'As Pip, ask the child this question in simple English. Do not answer it yourself. '+meta.prompt}]}});up.emitEvent('response.create')}
 else {
 mark('commit');up.emitEvent('input_audio_buffer.commit')
 if(meta.route==='C')up.emitEvent('response.create')
 }
 ready=false}
 }
 function start(){
 if(workspace&&!/^[a-zA-Z0-9-]+$/.test(workspace))return error('Invalid workspace')
 if(!key)return error('尚未配置 DASHSCOPE_API_KEY')
 if(meta.route!=='C'&&!ab)return error('A/B 推理已锁定')
 a=meta.route==='A'||meta.route==='C'
 if(!a&&meta.prompt)return brain('Start a conversation: '+meta.prompt)
 let model=a?(workspace?'qwen3.8-omni-flash-realtime':'qwen3.5-omni-flash-realtime'):'qwen3-asr-flash-realtime'
 if(meta.route==='C'){
 if(!workspace)return error('需要北京业务空间 ID')
 model='qwen-audio-3.1-realtime-flash'
 }
 usage.model=model
 let session=a?{modalities:['text','audio'],instructions:instructions(),input_audio_transcription:{model:'qwen3-asr-flash-realtime'},turn_detection:null,audio:{input:{format:{type:'pcm',sample_rate:16000}},output:{format:{type:'pcm',sample_rate:24000}}}}:{modalities:['text'],input_audio_format:'pcm',sample_rate:16000,turn_detection:null}
 if(meta.route==='C')session={max_history_turns:2,modalities:['text','audio'],instructions:instructions(),turn_detection:null,input_audio_transcription:{corpus:{vocabulary:{Earth:2,Moon:2,Mars:2,Jupiter:2,Saturn:2,Stop:5,Wait:4,Pause:4}}},output_audio:{language:'en'}}
 up=connect(model,session,(d,w)=>{
 if(d.type==='session.updated'){mark('ready');ready=true;if(meta.warm)send({ready:true});if(!waiting)flush()}
 if(waiting)return
 if(d.type==='input_audio_buffer.committed'){mark('ack');if(meta.route==='A')w.emitEvent('response.create')}
 if(d.type==='conversation.item.input_audio_transcription.failed')return error('输入转写失败')
 if(d.type==='conversation.item.input_audio_transcription.completed'&&!transcribed){
 mark('asr');transcribed=true;usage.asr=d.usage;if(!d.transcript?.trim()&&meta.route!=='C')return error('没有听清，请重试')
 send({transcript:d.transcript?.trim()||'（未识别）'})
 if(!a){w.close();brain(d.transcript)}else if(generated)finish()}
 if(d.type==='response.audio.delta'){mark('audio');send({audio:d.delta})}
 if(d.type==='response.audio_transcript.delta'||d.type==='response.text.delta')send({text:d.delta})
 if(d.type==='response.done'){if(d.response?.status==='failed')return error('模型未完成回复');usage.omni=d.response?.usage;generated=true;if(transcribed||meta.prompt)finish();else if(meta.route==='C')fallback=setTimeout(()=>{if(!ended){send({transcript:'（未识别）'});finish()}},2600)}
 })
 }
 client.on('message',(raw,binary)=>{if(ended)return
 try{
 if(!meta){meta=JSON.parse(raw);if(!['A','B','C'].includes(meta.route)||raw.length>8192)throw Error()
 persistent=meta.route==='C'&&meta.persistent===true
 waiting=persistent
 if(waiting)arm(90000)
 start();return}
 if(waiting){
 if(binary||raw.length>8192)throw Error()
 nextTurn(JSON.parse(raw));return
 }
 if(persistent&&!binary&&JSON.parse(raw).end!==true)throw Error()
 if(committed)return
 if(binary){bytes+=raw.length;if(bytes>480000)throw Error();mark('speech');frames.push(raw);queued+=raw.length}else {mark('end');committed=true}
 flush()
 }catch{error('请检查音频或会话配置')}})
})
server.listen(8176,'127.0.0.1',()=>console.log('ASTRA Kids  http://'+host+'  '+(key?'Bailian configured':'browser only')))

