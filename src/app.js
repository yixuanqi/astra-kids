let probe=null
function compare(row,meta){
 const side=probe=new WebSocket('ws://127.0.0.1:8176/voice'),q=[]
 let ref={...row,route:mode==='A'?'B':'A',shadow:true,txt:''}
 rows.splice(1,0,ref);rows.length=Math.min(100,rows.length)
 let done=false
 side.push=v=>{if(side.readyState===1)side.send(v);else if(side.readyState===0)q.push(v)}
 side.onopen=()=>{side.send(JSON.stringify({...meta,route:ref.route}));for(let v of q)side.send(v);q.length=0}
 side.onmessage=e=>{
 const d=JSON.parse(e.data)
 if(d.error)ref.error=d.error
 if(d.transcript){ref.txt=d.transcript;ref.intent=ref.practice?'practice':decide(ref.txt,false)[0]}
 if(d.text)ref.reply=(ref.reply||'')+d.text
 if(d.audio&&ref.first==null&&row.end)ref.first=Math.round(performance.now()-row.end)
 if(d.done){done=true;ref.cost=d.cost;ref.usage=d.usage}
 persist()
 }
 side.onclose=()=>{if(!done&&!ref.error)ref.interrupted=true;persist()}
}
function dualSend(v){ws.push(v);probe?.push(v)}
const key='astra-kids:m1:practice',synth=window.speechSynthesis,Speech=window.SpeechRecognition||window.webkitSpeechRecognition
let rows=[],active=false,mode='L',rec,stream,ctx,node,ws,sources=[],next=0,epoch=0,idle,practice='',recent=[],pending
try{rows=JSON.parse(localStorage.getItem(key)||'[]')}catch{}
const local=location.origin==='http://127.0.0.1:8176'
function state(s){$('state').textContent='PIP · '+s}
function persist(){if($('save').checked)try{localStorage.setItem(key,JSON.stringify(rows.filter(r=>r.keep)))}catch{state('本机存储不可用')}}
function add(prompt=''){
 let row={keep:$('save').checked,time:new Date().toISOString(),route:mode,txt:'',planet:worlds[current][0],prompt,practice:prompt?'':practice,ms:null,cost:null}
 rows.unshift(row);rows.length=Math.min(100,rows.length);persist();return row
}
function quiet(){
 if(probe){probe.onopen=probe.onmessage=null;probe.close();probe=null}
 epoch++;clearTimeout(idle);synth?.cancel();sources.forEach(s=>{try{s.stop()}catch{}});sources=[];next=0;$('pip').classList.remove('talk')
 if(pending){pending.interrupted=true;persist();pending=null}
 if(ws){ws.onclose=ws.onmessage=ws.onerror=ws.onopen=null;ws.close();ws=null}
}
function voice(s,row){
 quiet();$('line').textContent=s;if(!synth)return state('未提供系统朗读')
 let token=epoch,u=new SpeechSynthesisUtterance(s);u.lang=/[\u4e00-\u9fff]/.test(s)?'zh-CN':'en-US';u.rate=.86
 u.onstart=()=>{if(epoch!==token)return;$('pip').classList.add('talk');if(row?.end){row.ms=Math.round(performance.now()-row.end);persist()}}
 u.onend=u.onerror=e=>{if(epoch!==token)return;$('pip').classList.remove('talk');if(e.error)state('请检查系统朗读语音')}
 synth.speak(u)
}
function decide(s,execute=true){
 let t=s.trim().toLowerCase(),id=-1,hits=[/\bearth\b|地球|回家|\bhome\b/,/\bmoon\b|月球|月亮/,/\bmars\b|火星/,/\bjupiter\b|木星/,/\bsaturn\b|土星/]
 hits.forEach((r,i)=>{if(r.test(t))id=i})
 let p=worlds[id<0?current:id],go=/\b(go|fly|take|visit|want|see|show|to)\b|去|飞|看|带我|回家/.test(t)
 if(/\b(stop|wait|pause)\b|停|等等/.test(t)){if(execute)halt();return ['stop','Okay, Captain.']}
 if(/closer|zoom in|靠近|放大|近一点/.test(t)){if(execute)zoom(true);return ['closer','Take a closer look!']}
 if(/zoom out|back up|退远|缩小/.test(t)){if(execute)zoom(false);return ['away','Here is the whole view.']}
 if(/don't|do not|不想|不要/.test(t))return ['chat','Where shall we go?']
 if(/\b(why|how|what|which|is|does)\b|为什么|什么|多大|哪个/.test(t))return ['ask',/biggest|最大/.test(t)?worlds[3][5]:/what is (this|that)/.test(t)?'This is '+p[0]+'.':p[5]]
 if(id>=0&&(go||/^(earth|moon|mars|jupiter|saturn|地球|月球|月亮|火星|木星|土星)$/.test(t.replace(/[.!?。！？，,\s]/g,'')))){if(execute)fly(id);return ['fly:'+id,'To '+p[0]+'!']}
 if(/ice|冰/.test(t)&&current===4)return ['answer','Yes! The rings are mostly ice.']
 if(/中文|chinese/.test(t))return ['translate',p[2]]
 return ['chat',id>=0?p[5]:'Try saying, “Go to Mars!”']
}
function handle(txt,row){
 row.txt=txt
 $('heard').textContent=mode==='C'&&decide(txt,false)[0]==='chat'&&row.short?'正在确认短词…':'你 · '+txt
 let [intent,response]=decide(txt,!row.practice)
 if(!row.practice&&flight&&/^(呃|嗯|（未识别）)[。.! ]*$/.test(txt)){halt();intent='pause-uncertain';$('hint').textContent='没听清，已暂停飞行。请重新说出目的地。'}
 row.intent=row.practice?'practice':intent
 if(row.practice){$('hint').textContent='练习已记录 · 可在练习册核对';practice='';response='Thank you, Captain!'}
 if(mode==='L')voice(response,row)
 persist()
}
function promptAI(s){if(active&&mode!=='L'){begin(s);ws.push(JSON.stringify({end:true}))}else voice(s)}
function arrival(){if($('auto').checked&&!pending&&!practice&&!sources.length&&!synth?.speaking&&!document.querySelector('dialog[open]'))promptAI(worlds[current][3])}
function finish(){
 active=false;dropWarm();quiet();rec?.abort();rec=null;stream?.getTracks().forEach(t=>t.stop());stream=null;node?.disconnect();ctx?.close();ctx=null;recent=[];practice='';$('hint').textContent='';$('mic').textContent='开启对话';$('mic').classList.remove('on');state('麦克风已关闭')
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
 a.start(next);next+=b.duration;$('pip').classList.add('talk')
 a.onended=()=>{sources=sources.filter(v=>v!==a);if(!sources.length)$('pip').classList.remove('talk')}
}
function endpointMs(span,interrupt=false,slow=false){
 // Keep the opening fragment alive through a child's mid-sentence pause.
 if(slow)return 1152
 if(interrupt&&span<450)return 128
 return span<800?960:192
}
function stopAck(txt,answer){
 return /^(呃|啊|嗯|uh|um|（未识别）)[。.! ]*$/i.test(txt)&&/^(?:okay,? )?(?:we are )?stopping now[.!]?$/i.test(answer.trim())
}
// Only infer a short control from a closed vocabulary. Never navigate on an AI echo.
function shortEcho(txt,answer,seconds,intent){
 if(/don't|do not|不想|不要|别停/i.test(txt))return ''
 if(seconds>1.25||!(seconds>0)||intent!=='chat')return ''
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
function park(s){
 spare=s
 s.onmessage=e=>{
 if(spare!==s)return
 const d=JSON.parse(e.data)
 if(d.error)dropWarm()
 else if(d.ready&&active&&!pending)state('C · 已连接，聆听中')
 }
 s.onclose=s.onerror=()=>{if(spare===s)dropWarm()}
 s.timer=setTimeout(()=>{if(spare===s)dropWarm()},80000)
}
function warm(){
 if(!active||mode!=='C'||spare)return
 const s=spare=new WebSocket('ws://127.0.0.1:8176/voice')
 park(s)
 s.onopen=()=>s.send(JSON.stringify({...metadata(),persistent:true,warm:true}))
}
function begin(prompt=''){
 quiet()
 const intro=metadata(prompt),reuse=mode==='C'&&spare?.readyState===1
 if(!reuse)dropWarm()
 let row=pending=add(prompt),s=ws=reuse?spare:new WebSocket('ws://127.0.0.1:8176/voice'),q=[]
 if(reuse){clearTimeout(s.timer);spare=null;row.preconnected=true}
 function recover(msg){
 if(pending!==row||ws!==s)return
 // Never interpret the tail of a disconnected utterance as a second command.
 discardTail=!row.prompt&&!row.end
 row.error=msg;pending=null;persist()
 if(mode!=='C'||/配置|权限|余额|额度|invalid|denied|quota|auth/i.test(msg))return fail(msg)
 quiet();state(msg+' · 仍在听，请重说')
 }
 if(!prompt&&mode!=='C'&&$('paired').checked){row.pair=crypto.randomUUID();compare(row,intro)}
 s.push=v=>s.readyState===1?s.send(v):q.push(v)
 if(mode==='C'){
 const turn=JSON.stringify({turn:true,planet:intro.planet,practice:intro.practice,prompt})
 if(reuse)s.send(turn)
 else s.onopen=()=>{
 s.send(JSON.stringify({...intro,persistent:true,prompt:''}))
 s.send(turn);q.forEach(v=>s.send(v));q=[]
 }
 }else s.onopen=()=>{s.send(JSON.stringify(intro));q.forEach(v=>s.send(v));q=[]}
 let ans=''
 s.onmessage=e=>{let d=JSON.parse(e.data)
 if(ws!==s||pending!==row)return
 if(d.error)return recover(d.error)
 if(d.transcript&&!prompt)handle(d.transcript,row)
 if(d.text){ans+=d.text;$('line').textContent=ans}
 if(d.audio){if(row.first==null&&row.end)row.first=Math.round(performance.now()-row.end);play(d.audio,row)}
 if(d.done){
 row.usage=d.usage;row.cost=d.cost;row.reply=ans
 if(mode==='C'&&!prompt&&!row.practice){
 const echo=shortEcho(row.txt,ans,d.usage?.sentSeconds,row.intent)
 if(echo){
 row.inferredCommand=echo
 $('heard').textContent='Pip 听到的可能是 · '+echo
 if(['Stop','Pause','Wait'].includes(echo)){
 row.intent='stop-ack';halt();$('hint').textContent='已暂停 · 原话请在练习册核对'
 }
 }else if(row.short&&row.intent==='chat')$('heard').textContent='没听清，可以再说一遍吗？'
 }
 recent.push([row.txt,ans]);recent=recent.slice(-4);persist();pending=null
 if(mode==='C'&&d.reuse&&s.readyState===1){ws=null;park(s)}
 else warm()
 state(mode+' · 聆听中');if($('auto').checked&&!prompt)idle=setTimeout(()=>{if(active&&!pending&&!sources.length&&!flight&&!practice&&!document.querySelector('dialog[open]'))promptAI('Ask a new short question about what we see.')},22000)}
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
 let audio=ctx=new AudioContext({sampleRate:16000});await audio.resume()
 let media=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})
 if(!active||ctx!==audio){media.getTracks().forEach(t=>t.stop());return}
 stream=media;let input=ctx.createMediaStreamSource(stream)
 discardTail=false
 let captured=0,silent=0,pre=[],tail=[],talk=false,loud=0,last=0,began=0
 const processor=await capture(audio,f=>{
 if(!active||ctx!==audio)return

 if(talk&&(!pending||pending.prompt))talk=false
 let p=Int16Array.from(f,v=>Math.max(-32768,Math.min(32767,v*32767))),vol=Math.sqrt(f.reduce((a,b)=>a+b*b,0)/f.length),now=performance.now()
 let hot=vol>(sources.length||synth?.speaking ? .041:.016)
 if(discardTail){
 silent=hot?0:silent+1;talk=false;pre=[];tail=[];loud=0
 if(silent>=5){discardTail=false;silent=0}
 return
 }
 loud=hot?loud+1:0
 if(!talk){pre.push(p.buffer);if(pre.length>5)pre.shift();if(loud<2)return
 talk=true;captured=0;tail=[];began=now;last=now;begin()
 if(mode==='C'&&flight&&!practice){halt();pending.pausedOnSpeech=true;$('hint').textContent='听到你说话，飞船已暂停。'}
 pre.forEach(dualSend);pre=[];state('正在听…');return}
 if(!ws||!pending){talk=false;return}
 captured+=64
 if(mode==='C'&&!hot){
 tail.push(p.buffer)
 if(tail.length<=2)dualSend(p.buffer)
 }
 else {tail.slice(2).forEach(dualSend);tail=[];dualSend(p.buffer);if(hot)last=now}
 if((mode==='C'?tail.length*64>=endpointMs(captured-tail.length*64,pending.pausedOnSpeech,$('slow').checked||!!pending.practice):now-last>=1000)||now-began>13000){
 tail=[]
 talk=false;loud=0;pending.short=captured<1100;pending.end=last;pending.endpoint=Math.round(now-last);dualSend(JSON.stringify({end:true}));state('正在回应…')}
 })
 if(!active||ctx!==audio||!processor)return
 node=processor
 input.connect(processor);processor.connect(ctx.destination);state(mode+' · 聆听中')
 if($('auto').checked)promptAI(worlds[current][3]);else {if(mode==='C')state('C · 正在连接，可以说话');warm()}
}
$('mic').onclick=()=>{if(active)finish();else $('settings').showModal()}
for(let b of document.querySelectorAll('.x'))b.onclick=()=>b.closest('dialog').close()
$('set').onclick=()=>{finish();$('settings').showModal()}
$('start').onclick=async()=>{
 if(!$('agree').checked){$('warn').textContent='请先阅读并确认语音处理方式';return}
 mode=$('route').value
 if(mode!=='L'&&!local){$('warn').textContent='云端路线需运行本机服务';return}
 $('settings').close();active=true;$('mic').textContent='关麦';$('mic').classList.add('on')
 try{if(mode==='L')browser();else await cloud()}catch(e){fail('启动失败 · '+e.message)}
}
function syncRoute(){
 let allow=['A','B'].includes($('route').value)
 $('paired').disabled=!allow;if(!allow)$('paired').checked=false
}
$('route').onchange=syncRoute;syncRoute()
for(let o of [...$('route').options].slice(1))o.disabled=true
if(local)fetch('/status').then(r=>r.json()).then(d=>{
 $('cloud').textContent=!d.ready?'未配置百炼密钥。':!d.workspace?'C 需要北京业务空间 ID。':'C 使用 Qwen Audio 3.1 Flash。请先在百炼确认赠送额度并设置用完即停。'
 $('cloud').textContent+=d.ab?' A/B 已启用。':' A/B 推理已锁定。'
 for(let o of [...$('route').options].slice(1))o.disabled=!d.ready||!(o.value==='C'?d.workspace:d.ab)
 if(d.ready&&d.workspace)$('route').value='C'
 syncRoute()
}).catch(()=>state('服务不可用'))
$('stop').onclick=()=>{quiet();halt();state(active?'已停止 · 聆听中':'已停止');$('line').textContent='Stopped.'}
$('type').onclick=()=>{finish();$('typing').showModal();$('txt').focus()}
$('form').onsubmit=e=>{e.preventDefault();let s=$('txt').value.trim();if(!s)return;$('typing').close();$('txt').value='';let [,ans]=decide(s);$('heard').textContent='键入 · '+s;voice(ans)}
function renderBook(){
 let speech=rows.filter(r=>!r.prompt),verified=speech.filter(r=>!r.inferredCommand&&r.check==='ok'),weak=verified.find(r=>r.flag)||verified.find(r=>!r.shadow&&r.txt&&r.txt.split(' ').length===1&&r.check==='ok')
 let focus=weak?.txt?.match(/earth|mars|moon|saturn|jupiter/i)?.[0]||weak?.planet||worlds[current][0]
 practice=weak?.flag&&weak.check==='ok'&&weak.txt.split(' ').length>2?weak.txt:'I want to go to '+focus+'.'
 $('tip').textContent=(weak?'复习上次标记的表达 · ':'本次练习 · ')+practice
 let table='<table><tr><th>路线</th><th>轮次</th><th>整句正确</th><th>P50 / P95 ms</th><th>估算 ¥</th></tr>'
 for(let a of ['L','C','A','B']){
 let all=rows.filter(r=>r.route===a),rs=speech.filter(r=>r.route===a),checked=rs.filter(r=>r.check),times=rs.map(r=>a==='L'?r.ms:r.first).filter(Number.isFinite).sort((x,y)=>x-y),q=f=>times[Math.ceil(times.length*f)-1]??'—',billed=all.filter(r=>Number.isFinite(r.cost))
 table+='<tr><td>'+a+'</td><td>'+rs.length+'</td><td>'+(checked.length?checked.filter(r=>r.check==='ok').length+'/'+checked.length:'未核对')+'</td><td>'+q(.5)+' / '+q(.95)+'</td><td>'+(billed.length?billed.reduce((s,r)=>s+r.cost,0).toFixed(4)+' ('+billed.length+'/'+all.length+')':'未测')+'</td></tr>'}
 $('stats').innerHTML=table+'</table><small>L 为浏览器。费用含主动轮，括号为有用量的轮次 / 全部。中断可能缺账。</small>'
 $('log').replaceChildren()
 for(let r of rows){let d=document.createElement('div');d.textContent=r.route+(r.shadow?' 对照':'')+' · '+(r.prompt?'Pip 主动交流':r.txt||'未识别')+' · '+(r.error||r.intent||'')+(r.interrupted?' · 被打断':'')+(r.ms!=null?' · '+r.ms+' ms 排播':'')
 if(r.usage?.turn)d.append(' · 会话第 '+r.usage.turn+' 轮')
 if(r.inferredCommand)d.append(' · 按回复推断 '+r.inferredCommand+'，未计入转写')
 if(r.first!=null)d.append(' · 首包 '+r.first+' ms')
 if(!r.prompt){d.append(document.createElement('br'));for(let [title,k] of [['正确','ok'],['听错','wrong'],['再练','flag']]){let b=document.createElement('button');b.textContent=title;b.classList.toggle('on',k==='flag'?!!r.flag:r.check===k);b.onclick=()=>{if(k==='flag')r.flag=!r.flag;else r.check=r.check===k?null:k;persist();renderBook()};d.append(b)}}$('log').append(d)}
}
$('book').onclick=()=>{finish();renderBook();$('records').showModal()}
$('records').onclose=()=>{if(!$('hint').textContent)practice=''}
$('demo').onclick=()=>voice(practice)
$('again').onclick=()=>{$('hint').textContent='请跟读 · '+practice;$('records').close();$('auto').checked=false;$('settings').showModal()}
$('clear').onclick=()=>{if(confirm('清空本机转写和本次统计？')){rows=[];try{localStorage.removeItem(key)}catch{}$('heard').textContent='';renderBook()}}
function download(name,data){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/octet-stream'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
$('out').onclick=()=>download('ASTRA-Practice.json',JSON.stringify(rows,null,2))
$('get').onclick=()=>download('server.cjs',serverSource)
$('getHtml').onclick=()=>download('ASTRA-Kids.html',cleanHtml)
document.addEventListener('visibilitychange',()=>{if(document.hidden)finish()})
window.addEventListener('pagehide',finish)
worlds.forEach(([en,cn,,,color],n)=>{let b=document.createElement('button');b.innerHTML='<i style="background:'+color+'"></i>'+en;b.title=cn;b.onclick=()=>{quiet();fly(n);voice('To '+en+'!')};$('nav').append(b)})
$('near').onclick=()=>zoom(!close)
$('ask').onclick=()=>promptAI(worlds[current][3])
try{scene3d()}catch(e){console.warn(e);fallback()}
show(4)
