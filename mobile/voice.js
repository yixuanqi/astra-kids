let probe=null
function dualSend(v){ws.push(v)}
const originalKey='astra-kids:mobile:practice'
let key=originalKey,slot=0,sessionId='',warming=0,retries=0
const synth=window.speechSynthesis,Speech=window.SpeechRecognition||window.webkitSpeechRecognition
let rows=[],active=false,mode='L',rec,stream,ctx,node,ws,sources=[],next=0,epoch=0,idle,practice='',recent=[],pending
try{rows=JSON.parse(localStorage.getItem(key)||'[]')}catch{}

function state(s){
 $('state').textContent='PIP · '+s.replace(/^C · /,'')
 $('stop').hidden=!flight&&!active&&!sources.length&&!synth?.speaking
 $('mic').setAttribute('aria-label',active?'关闭麦克风':'开启对话')
}
function persist(force=false){if(force||$('save').checked)try{localStorage.setItem(key,JSON.stringify(rows.filter(r=>r.keep)))}catch{state('本机存储不可用')}}
function add(prompt=''){
 let row={keep:$('save').checked,time:new Date().toISOString(),route:mode,sessionId,topic,txt:'',planet:worlds[current][0],prompt,practice:prompt?'':practice,ms:null,cost:null}
 rows.unshift(row);rows.length=Math.min(100,rows.length);persist();return row
}
function quiet(keep=false){
 if(probe){probe.onopen=probe.onmessage=null;probe.close();probe=null}
 if(ctx)reference7.cut(ctx.currentTime)
 epoch++;clearTimeout(idle);synth?.cancel();sources.forEach(s=>{try{s.stop()}catch{}});sources=[];next=0;$('pip').classList.remove('talk')
 if(pending){pending.interrupted=true;persist();pending=null}
 if(ws&&!keep){ws.onclose=ws.onmessage=ws.onerror=ws.onopen=null;ws.close();ws=null}
}
function voice(s,row){if(/[一-鿿]/.test(s))s=worlds[current][5];
 quiet();$('line').textContent=s;if(!synth)return state('未提供系统朗读')
 let token=epoch,u=new SpeechSynthesisUtterance(s);u.lang='en-US';u.rate=.86
 u.onstart=()=>{if(epoch!==token)return;$('pip').classList.add('talk');if(row?.end){row.ms=Math.round(performance.now()-row.end);persist()}}
 u.onend=u.onerror=e=>{if(epoch!==token)return;$('pip').classList.remove('talk');if(e.error)state('请检查系统朗读语音')}
 synth.speak(u)
}
function decide(s,execute=true){
 let t=pilotRequest(s)
 if(!t){
  if(mode==='C')return ['chat','']
  return ['ask',worlds[current][5]]
 }
 let id=-1,hits=[/\bearth\b|地球|回家|\bhome\b/,/\bmoon\b|月球|月亮/,/\bmars\b|火星/,/\bjupiter\b|木星/,/\bsaturn\b|土星/]
 hits.forEach((r,i)=>{if(r.test(t))id=i})
 let p=worlds[id<0?current:id],go=/\b(go|fly|take|visit|want|see|show|to)\b|去|飞|看|带我|回家/.test(t)
 if(/don't|do not|不想|不要|别停/.test(t))return ['chat','Where shall we go?']
 const command=ringCommand(t,execute)
 if(command)return command
 if(/\b(stop|wait|pause)\b|停|等等/.test(t)){if(execute)halt();return ['stop','Okay, Captain.']}
 if(/closer|zoom in|靠近|放大|近一点/.test(t)){if(execute)zoom(true);return ['closer','Take a closer look!']}
 if(/zoom out|back up|退远|缩小/.test(t)){if(execute)zoom(false);return ['away','Here is the whole view.']}
 if(/don't|do not|不想|不要/.test(t))return ['chat','Where shall we go?']
 if(/\b(why|how|what|which|is|does)\b|为什么|什么|多大|哪个/.test(t))return ['ask',/biggest|最大/.test(t)?worlds[3][5]:/what is (this|that)/.test(t)?'This is '+p[0]+'.':p[5]]
 if(id>=0&&(go||/^(earth|moon|mars|jupiter|saturn|地球|月球|月亮|火星|木星|土星)$/.test(t.replace(/[.!?。！？，,\s]/g,'')))){if(execute)fly(id);return ['fly:'+id,'To '+(id===1?'the Moon':p[0])+'!']}
 if(/ice|冰/.test(t)&&current===4)return ['answer','Yes! The rings are mostly ice.']
 if(/中文|chinese/.test(t))return ['translate',p[5]]
 return ['chat',id>=0?p[5]:'Try saying, “Go to Mars!”']
}
function handle(txt,row){
 row.txt=txt
 $('heard').textContent=mode==='C'&&decide(txt,false)[0]==='chat'&&row.short?'正在确认短词…':'你 · '+txt
 let [intent,response]=!row.practice&&heardAnswer(txt)?['answer',missions[current][6]]:decide(txt,!row.practice)
 if(intent.startsWith('ring:')||intent.startsWith('fly:')||['stop','closer','away'].includes(intent))row.control=response
 
 if(intent==='ring:catch'&&/^(cash|cat|cache) /i.test(txt)){row.inferredCommand='Catch';$('heard').textContent='推测你想抓冰块 · '+txt}
 if(row.control&&binding&&!row.practice)trackControl(row.control)
 row.intent=row.practice?'practice':intent
 if(row.practice){$('hint').textContent='练习已记录 · 可在练习册核对';practice='';response='Thank you, Captain!'}
 if(mode==='L')voice(response,row)
 persist()
}
function promptAI(s){if(active&&mode!=='L'){begin(s);ws.push(JSON.stringify({end:true}))}else voice(s)}
function arrival(){if(active&&rows[0]?.intent?.startsWith('fly:')&&Date.now()-Date.parse(rows[0].time)<25000)return;if($('auto').checked&&!pending&&!practice&&!sources.length&&!synth?.speaking&&!document.querySelector('dialog[open]'))promptAI(worlds[current][3])}
function finish(){
 ticket7='';record7=false;reference7=speakerGuard();active=false;clearTimeout(warming);retries=0;familyPass='';dropWarm();quiet();rec?.abort();rec=null;stream?.getTracks().forEach(t=>t.stop());stream=null;node?.disconnect();ctx?.close();ctx=null;recent=[];practice='';$('hint').textContent='';$('mic').textContent='开启对话';$('mic').classList.remove('on');state('麦克风已关闭')
}
function fail(msg){finish();state(msg)}
function browser(){
 if(!Speech)return fail('不支持识别，请使用桌面 Chrome 或 Edge')
 let r=rec=new Speech();r.lang=$('lang').value;r.interimResults=true;r.continuous=true
 let end=0
 r.onspeechstart=()=>{if(active)quiet()};r.onspeechend=()=>end=performance.now()
 r.onresult=e=>{if(!active||rec!==r)return;for(let i=e.resultIndex;i<e.results.length;i++){let x=e.results[i],s=x[0].transcript.trim();if(!s)continue
 $('heard').textContent='你 · '+s;if(x.isFinal){let row=add();row.end=end;handle(s,row);end=0}}}
 r.onerror=e=>{if(active&&rec===r&&!['aborted','no-speech'].includes(e.error))fail('识别失败 '+e.error+' · 试试键入指令')}
 r.onend=()=>{if(active&&rec===r)setTimeout(()=>{if(active&&r===rec)try{r.start()}catch{fail('请重新开麦')}},350)}
 r.onstart=()=>{state('浏览器指令 · 聆听中');if($('auto').checked&&!r.greeted){r.greeted=true;voice(worlds[current][3])}}
 r.start()
}
function play(base,row){
 let bytes=Uint8Array.from(atob(base),c=>c.charCodeAt(0)),pcm=new Int16Array(bytes.buffer)
 if(!pcm.length)return
 let b=ctx.createBuffer(1,pcm.length,24000);b.getChannelData(0).set(Float32Array.from(pcm,x=>x/32768))
 let a=ctx.createBufferSource();a.buffer=b;a.connect(ctx.destination);sources.push(a)
 next=Math.max(next,ctx.currentTime+.015)
 if(row.ms===null&&row.end){row.ms=Math.round(performance.now()-row.end+1000*(next-ctx.currentTime+(ctx.baseLatency||0)));persist()}
 reference7.queue(pcm,next);a.start(next);next+=b.duration;$('pip').classList.add('talk')
 a.onended=()=>{sources=sources.filter(v=>v!==a);if(!sources.length)$('pip').classList.remove('talk')}
}
function endpointMs(span,interrupt=false,slow=false){
 // Keep the opening fragment alive through a child's mid-sentence pause.
 if(slow)return 1408
 return span<3200?1024:640
}
function stopAck(txt,answer){
 return /^(呃|啊|嗯|uh|um|（未识别）)[。.! ]*$/i.test(txt)&&/^(?:okay,? )?(?:we are )?stopping now[.!]?$/i.test(answer.trim())
}
// Only infer a short control from a closed vocabulary. Never navigate on an AI echo.
function shortEcho(txt,answer,seconds,intent){
 if(/don't|do not|不想|不要|别停/i.test(txt))return ''
 if(seconds>1.25||!(seconds>0)||intent!=='chat')return ''
 if(!/^(呃|啊|嗯|uh|um|（未识别）|停)[。.! ]*$/i.test(txt))return ''
 if(stopAck(txt,answer))return 'Stop'
 const match=/^(Stop|Pause|Wait|Go|Mars|Moon|Earth|Jupiter|Saturn)[.!。！]?$/i.exec(answer.trim())
 if(!match)return ''
 return match[1][0].toUpperCase()+match[1].slice(1).toLowerCase()
}
let spare,discardTail=false
function dropWarm(){
 if(!spare)return
 clearTimeout(spare.timer);spare.onopen=null;spare.close();spare=null
}
function metadata(prompt=''){
 return {route:mode,planet:worlds[current][0],prompt,practice:prompt?'':practice,history:recent.slice(-4)}
}
function reconnect(){
 if(!active||spare||ws||!familyPass)return
 if(++retries>3)return fail('连接不稳定，请检查网络后重新开麦')
 clearTimeout(warming);state('连接恢复中…')
 warming=setTimeout(()=>{if(!pending&&!ws)warm()},500*retries)
}
function park(s){
 spare=s
 s.onmessage=e=>{
 if(spare!==s)return
 const d=JSON.parse(e.data)
 if(d.error){dropWarm();if(/录音授权|测试码|额度|权限|余额|免费测试|拒绝/.test(d.error))fail(d.error);else reconnect()}
 else if(d.ready&&active&&!pending){retries=0;state('已连接，聆听中')}
 }
 s.onclose=s.onerror=()=>{if(spare===s){dropWarm();reconnect()}}
 s.timer=setTimeout(()=>{if(spare===s)dropWarm()},110000)
}
function warm(){
 if(!active||mode!=='C'||spare||ws||pending)return
 const s=spare=socket()
 park(s)
 s.onopen=()=>s.send(JSON.stringify({...metadata(),persistent:true,warm:true}))
}
function begin(prompt=''){
 // Stop local sound immediately. Drain the previous reply for its usage, never replay it.
 const prior=!prompt&&pending&&(pending.prompt||pending.end)&&ws?.readyState===1?pending:null
 if(prior&&ws.draining){quiet();begin(prompt);return}
 quiet(!!prior)
 const intro=metadata(prompt),reuse=mode==='C'&&(!!prior||spare?.readyState===1)
 if(!reuse)dropWarm()
 let row=pending=add(prompt),s=ws=prior?ws:reuse?spare:socket(),q=[]
 if(reuse){clearTimeout(s.timer);spare=null;row.preconnected=true}
 function recover(msg){
 if(pending!==row||ws!==s)return
 // Never interpret the tail of a disconnected utterance as a second command.
 discardTail=!row.prompt&&!row.end
 row.error=msg;pending=null;persist()
 if(mode!=='C'||/录音授权|档案权限|测试码|免费测试|配置|权限|余额|额度|invalid|denied|quota|auth/i.test(msg))return fail(msg)
 quiet();reconnect();state(msg+' · 请重说')
 }

 s.draining=!!prior
 if(prior)s.send(JSON.stringify({interrupt:true}))
 s.push=v=>s.draining?q.push(v):s.readyState===1?s.send(v):q.push(v)
 if(mode==='C'){
 const turn=JSON.stringify({turn:true,light:ringLit(),scene:ringScene(),planet:intro.planet,topic,practice:intro.practice,prompt})
 if(reuse)s.push(turn)
 else s.onopen=()=>{
 s.send(JSON.stringify({...intro,persistent:true,prompt:''}))
 s.send(turn);q.forEach(v=>s.send(v));q=[]
 }
 }else s.onopen=()=>{s.send(JSON.stringify(intro));q.forEach(v=>s.send(v));q=[]}
 let ans='',buffered=[]
 function flush(){
  if(row.control){buffered=[];return}
  if(ans)$('line').textContent=ans
  for(const part of buffered)play(part,row)
  buffered=[]
 }
 s.onmessage=e=>{let d=JSON.parse(e.data);if(d.ready&&ws===s&&prompt)state('正在看你发现了什么…')
 if(ws!==s||pending!==row)return
 if(d.done&&record7&&!d.recording){recordingState(false);$('hint').textContent='录音已停，请由监护人重新授权'}
 if(d.error)return recover(d.error)
 if(s.draining){
   if(d.text)prior.partial=(prior.partial||'')+d.text
   if(d.transcript)prior.txt=d.transcript
   if(d.done){
    Object.assign(prior,{usage:d.usage,logged:d.logged,cost:d.cost})
    s.draining=false;persist()
    if(!d.reuse)return recover('连接轮次已满，请重说')
    for(const x of q)s.send(x)
    q.length=0
   }
   return
  }
  if(d.transcript&&!prompt){handle(d.transcript,row);flush()
  if(row.control){
   $('line').textContent=row.control
   // The navigation engine has final say. Never play a contradictory delayed model response.
   if(synth&&window.SpeechSynthesisUtterance){
    synth.cancel();let ack=new SpeechSynthesisUtterance(row.control);ack.lang='en-US';ack.rate=.92
    const turnEpoch=epoch;ack.onstart=()=>{if(epoch!==turnEpoch)return;row.ms=Math.round(performance.now()-row.end);$('pip').classList.add('talk');persist()}
    ack.onend=ack.onerror=()=>{if(epoch===turnEpoch&&!sources.length)$('pip').classList.remove('talk')}
    synth.speak(ack)
   }
  }
 }
 if(d.text){ans+=d.text;row.partial=ans;if(prompt||row.txt)flush()}
 if(d.audio){if(row.first==null&&row.end)row.first=Math.round(performance.now()-row.end);buffered.push(d.audio);if(prompt||row.txt)flush()}
 if(d.done){
 retries=0;delete row.partial;row.logged=d.logged;row.usage=d.usage;row.cost=d.cost;row.reply=row.control||ans
 if(mode==='C'&&!prompt&&!row.practice){
 const echo=shortEcho(row.txt,ans,d.usage?.sentSeconds,row.intent)
 if(echo){
 row.inferredCommand=echo
 $('heard').textContent='Pip 听到的可能是 · '+echo
 }else if(row.short&&row.intent==='chat')$('heard').textContent='没听清，可以再说一遍吗？'
 }
 recent.push([row.txt,ans]);recent=recent.slice(-4);persist();pending=null
 ws=null;if(mode==='C'&&d.reuse&&s.readyState===1){park(s)}
 else warm()
 state('聆听中');if(current!==4&&$('auto').checked&&!prompt)idle=setTimeout(()=>{if(current!==4&&active&&!pending&&!sources.length&&!flight&&!practice&&!document.querySelector('dialog[open]'))promptAI('Ask a new short question about what we see.')},45000)}
 }
 s.onclose=()=>{recover('连接中断 · 请检查服务或网络')}
 s.onerror=()=>{recover('语音服务连接失败')}
}
async function capture(audio,receive){
 // Collect fixed 64 ms PCM blocks on the audio thread even during 3D rendering.
 if(audio.audioWorklet){
 const url=URL.createObjectURL(new Blob([`
 class PipMic extends AudioWorkletProcessor {
  constructor(){super();this.block=new Float32Array(1024);this.n=0}
  process(inputs){
   const input=inputs[0][0]
   if(input)for(const x of input){
    this.block[this.n++]=x
    if(this.n===1024){
     this.port.postMessage(this.block,[this.block.buffer])
     this.block=new Float32Array(1024);this.n=0
    }
   }
   return true
  }
 }
 registerProcessor('pip-mic',PipMic)`],{type:'text/javascript'}))
 try{
 await audio.audioWorklet.addModule(url)
 const mic=new AudioWorkletNode(audio,'pip-mic')
 mic.port.onmessage=e=>receive(e.data)
 return mic
 }catch{if(audio.state==='closed')return null}
 finally{URL.revokeObjectURL(url)}
 }
 const mic=audio.createScriptProcessor(1024,1,1)
 mic.onaudioprocess=e=>receive(e.inputBuffer.getChannelData(0))
 return mic
}
async function cloud(){
 const AC=window.AudioContext||window.webkitAudioContext;let audio=ctx=new AC({sampleRate:16000});const resumed=audio.resume()
 let media=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})
 try{await resumed}catch(e){media.getTracks().forEach(t=>t.stop());throw e}
 if(!active||ctx!==audio){media.getTracks().forEach(t=>t.stop());return}
 stream=media;media.getAudioTracks()[0].onended=()=>{if(active&&stream===media)fail('麦克风已断开，请重新开麦')};let input=ctx.createMediaStreamSource(stream)
 discardTail=false
 let noise=.002
 let captured=0,silent=0,pre=[],tail=[],talk=false,loud=0,last=0,began=0
 const processor=await capture(audio,f=>{
 if(!active||ctx!==audio)return
 if(talk&&(!pending||pending.prompt))talk=false
 let p=Int16Array.from(f,v=>Math.max(-32768,Math.min(32767,v*32767))),vol=Math.sqrt(f.reduce((a,b)=>a+b*b,0)/f.length),now=performance.now()
 const playing=!!(sources.length||synth?.speaking)
 const threshold=Math.max(playing?.010:.006,Math.min(.022,noise*2.6))
 const reflected=vol>.004&&reference7.echo(f,audio.currentTime)
 if(reflected)p.fill(0)
 let hot=!reflected&&vol>threshold
 if(!talk&&!playing&&!reflected&&vol<threshold)noise=.95*noise+.05*vol
 if(discardTail){
 silent=hot?0:silent+1;talk=false;pre=[];tail=[];loud=0
 if(silent>=5){discardTail=false;silent=0}
 return
 }
 loud=hot?loud+1:0
 if(!talk){pre.push(p.buffer);if(pre.length>14)pre.shift();if(loud<2)return
 talk=true;captured=0;tail=[];began=now;last=now;begin()
 
 pre.forEach(dualSend);pre=[];state('正在听…');return}
 if(!ws||!pending){talk=false;return}
 captured+=64
 if(mode==='C'&&!hot){
 tail.push(p.buffer)
 if(tail.length<=4)dualSend(p.buffer)

 }
 else {tail.slice(4).forEach(dualSend);tail=[];dualSend(p.buffer);if(hot)last=now}
 if((mode==='C'?tail.length*64>=endpointMs(captured-tail.length*64,pending.pausedOnSpeech,$('slow').checked||!!pending.practice):now-last>=1000)||now-began>21000){
 tail=[]
 talk=false;loud=0;pending.short=captured<1100;pending.end=last;pending.endpoint=Math.round(now-last);dualSend(JSON.stringify({end:true}));state('正在回应…')}
 })
 if(!active||ctx!==audio||!processor)return
 node=processor
 input.connect(processor);processor.connect(ctx.destination);state('正在连接 Pip…')
 if($('auto').checked&&!practice)promptAI(ringLine());else {if(mode==='C')state('C · 正在连接，可以说话');warm()}
}
// This is an in-memory family pass, not a provider credential.
const endpoint='https://astra-kids-flight-test.trustworthysorbet4.chatgpt.site'
$('outside').href=endpoint
const field=$('pass')
let familyPass=''
function socket(){
 const s=new WebSocket(endpoint.replace('https:','wss:')+'/voice6')
 const send=s.send.bind(s),waiting=[]
 let first=true,ready=false
 const watchdog=setTimeout(()=>{if(!ready&&s.readyState<=1)s.close()},26000)
 s.addEventListener('close',()=>{clearTimeout(watchdog);waiting.length=0})
 s.addEventListener('message',e=>{
  const m=JSON.parse(e.data)
 if(active&&(s===ws||s===spare)&&mode==='C'&&(m.ready||m.done)&&binding){
  if(m.recording===false&&binding.grant711){
   delete binding.grant711;persist711();mark711();recordingState(false)
   $('hint').textContent='录音授权已失效，仍可正常对话'
  }else if(m.ready&&!ready&&m.recording&&grantNow()){
   recordingState(true)
   const g=binding.grant711
   setTimeout(()=>{if(active&&binding?.grant711===g)recordingState(false)},Math.max(0,m.until711-Date.now()))
  }
 }
 if(!ready&&m.ready){
   clearTimeout(watchdog);ready=true
   for(const v of waiting)send(v)
   waiting.length=0
  }
 })
 s.send=v=>{
  if(first){
   first=false
   const grant=grantNow()?{proof711:grantNow().proof}:{}
   if(!grant.proof711&&record7)recordingState(false)
   ticket7=''
   send(JSON.stringify({...grant,route:'C',planet:JSON.parse(v).planet,session:sessionId,visited,pass:familyPass,...(binding?{consent:true,code:binding.code}:{})}))
   return
  }
  if(ready)send(v)
  else if(waiting.length<365)waiting.push(v)
  else s.close()
 }
 return s
}
function syncRoute(){
 const use=$('route').value==='C'
 $('family').hidden=!use;$('fallback').hidden=use
 $('warn').textContent=''
}
function openPanel(){
 $('record7').checked=false;$('pin7').value='';$('audioOpt').open=false
 mark711()
 $('settings').showModal()
 syncRoute()
 if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia)
 $('warn').textContent='当前环境无法直接录音。请在系统浏览器中打开独立体验页。'
}
function micFailure(e){
 const msg={NotAllowedError:'麦克风权限未开启。请在浏览器网站设置和系统权限中允许麦克风，再重试。',NotFoundError:'没有找到麦克风。',NotReadableError:'麦克风被占用，请关闭其他录音应用。',SecurityError:'当前应用限制录音，请用系统浏览器打开。',OverconstrainedError:'设备不支持当前录音参数。'}
 finish()
 if(document.hidden)return
 openPanel()
 $('warn').textContent=msg[e.name]||'此环境无法开麦，请用手机系统浏览器打开独立体验页。'
}
$('route').onchange=syncRoute
$('mic').onclick=()=>active?finish():openPanel()
$('set').onclick=()=>{finish();openPanel()}
for(const b of document.querySelectorAll('.x'))b.onclick=()=>b.closest('dialog').close()
$('settings').addEventListener('close',()=>{field.value='';if(!active){practice='';$('hint').textContent=''}})
$('start').onclick=async()=>{
 if(active)return
 if(!$('agree').checked){$('warn').textContent='请先阅读并确认语音处理方式';return}
 sessionId=crypto.randomUUID?.()||'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{let n=crypto.getRandomValues(new Uint8Array(1))[0]&15;return (c==='x'?n:(n&3)|8).toString(16)});mode=$('route').value
 if(mode==='C'){
  if(!binding&&!field.value.trim()){$('warn').textContent='请输入家庭测试码';field.focus();return}
  if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){$('warn').textContent='此环境无法录音，请打开独立体验页。';return}
  if(binding&&!grantNow()&&$('record7').checked){
   ticket7=$('pin7').value.trim().toLowerCase()
   if(!/^[a-f0-9]{12}$/.test(ticket7)){$('warn').textContent='请输入管理员提供的 12 位录音码';return}
   const b=binding,epoch=bindEpoch
   $('start').disabled=true
   try{
    const g=await transmit('grant711',b.code,{guardian24:true,ticket:ticket7})
    if(b!==binding||epoch!==bindEpoch)return
    b.grant711=g;persist711();mark711()
    if(!$('settings').open||document.hidden||$('route').value!=='C')return
   }catch{$('warn').textContent='录音码无效、已使用或网络异常。可取消勾选继续对话。';return}
   finally{ticket7='';$('start').disabled=false}
  }else ticket7=''
  familyPass=binding?'paired':field.value.trim()
 }
 $('settings').close();active=true;voiceSession=mode==='C';if(practice)track('practice');recordingState(false);$('pin7').value='';$('record7').checked=false;$('mic').classList.add('on')
 state('请允许使用麦克风')
 try{if(mode==='L')browser();else await cloud()}catch(e){if(active)micFailure(e)}
}
syncRoute()
$('stop').onclick=()=>{quiet();ringAction('pause');track('stop');halt();state(active?'已停止 · 聆听中':'已停止');$('line').textContent='Stopped.'}
$('type').onclick=()=>{finish();$('typing').showModal();$('txt').focus()}
$('form').onsubmit=e=>{e.preventDefault();let s=$('txt').value.trim();if(!s)return;$('typing').close();$('txt').value='';let [,ans]=decide(s);$('heard').textContent='键入 · '+s;voice(ans)}
function renderBook(){
 profileStats()
 let speech=rows.filter(r=>!r.prompt),verified=speech.filter(r=>!r.inferredCommand&&r.check==='ok'),weak=verified.find(r=>r.flag)||verified.find(r=>!r.shadow&&r.txt&&r.txt.split(' ').length===1&&r.check==='ok')
 let focus=weak?.txt?.match(/earth|mars|moon|saturn|jupiter/i)?.[0]||weak?.planet||worlds[current][0]
 practice=weak?.flag&&/^[a-z .,!?']+$/i.test(weak.txt)&&weak.txt.split(' ').length>2?weak.txt:reviewSentence(weak,focus)
 $('tip').textContent=(weak?'复习上次标记的表达 · ':'本次练习 · ')+practice
 let table='<table><tr><th>路线</th><th>轮次</th><th>整句正确</th><th>P50 / P95 ms</th><th>估算 ¥</th></tr>'
 for(let a of ['C','L']){
 let all=rows.filter(r=>r.route===a),rs=speech.filter(r=>r.route===a),checked=rs.filter(r=>r.check),times=rs.map(r=>a==='L'?r.ms:r.first).filter(Number.isFinite).sort((x,y)=>x-y),q=f=>times[Math.ceil(times.length*f)-1]??'—',billed=all.filter(r=>Number.isFinite(r.cost))
 table+='<tr><td>'+a+'</td><td>'+rs.length+'</td><td>'+(checked.length?checked.filter(r=>r.check==='ok').length+'/'+checked.length:'未核对')+'</td><td>'+q(.5)+' / '+q(.95)+'</td><td>'+(billed.length?billed.reduce((s,r)=>s+r.cost,0).toFixed(4)+' ('+billed.length+'/'+all.length+')':'未测')+'</td></tr>'}
 $('stats').innerHTML=table+'</table><small>L 为浏览器。费用含主动轮，括号为有用量的轮次 / 全部。中断可能缺账。</small>'
 $('log').replaceChildren()
 for(let r of rows){let d=document.createElement('div');d.textContent=r.route+(r.shadow?' 对照':'')+' · '+(r.prompt?'Pip 主动交流':r.txt||'未识别')+' · '+(r.error||r.intent||'')+(r.interrupted?' · 被打断':'')+(r.ms!=null?' · '+r.ms+' ms 排播':'')
 if(r.partial&&!r.reply)d.append(document.createElement('br'),'Pip · '+r.partial+' （中断）')
 if(r.reply)d.append(document.createElement('br'),'Pip · '+r.reply)
 if(r.usage?.omni?.total_tokens)d.append(' · '+r.usage.omni.total_tokens+' Token')
 if(r.usage?.turn)d.append(' · 会话第 '+r.usage.turn+' 轮')
 if(r.inferredCommand)d.append(' · 按回复推断 '+r.inferredCommand+'，未计入转写')
 if(r.logged===false)d.append(' · 后台未记账');if(r.first!=null)d.append(' · 模型首包 '+r.first+' ms')
 if(!r.prompt){d.append(document.createElement('br'));for(let [title,k] of [['正确','ok'],['听错','wrong'],['再练','flag']]){let b=document.createElement('button');b.textContent=title;b.classList.toggle('on',k==='flag'?!!r.flag:r.check===k);b.onclick=()=>{if(k==='flag')r.flag=!r.flag;else r.check=r.check===k?null:k;persist(true);renderBook()};d.append(b)}}$('log').append(d)}
}
$('book').onclick=()=>{finish();renderBook();$('records').showModal()}
let followUp=false
$('records').onclose=()=>{if(!followUp)practice='';followUp=false}
$('demo').onclick=()=>voice(practice)
$('again').onclick=()=>{followUp=true;$('hint').textContent='请跟读 · '+practice;$('records').close();$('auto').checked=false;$('settings').showModal()}
$('clear').onclick=()=>{if(confirm('确定清除当前档案的练习、发现和用量记录？')){rows=[];progress.fill(0);updateMission();try{localStorage.removeItem(key);localStorage.removeItem(key+':missions')}catch{}$('heard').textContent='';renderBook()}}
function download(name,data){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/octet-stream'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
$('out').onclick=()=>download('ASTRA-Practice.json',JSON.stringify(rows,null,2))
document.addEventListener('visibilitychange',()=>{if(document.hidden)finish()})
window.addEventListener('pagehide',finish)
