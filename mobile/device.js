// This is an in-memory family pass, not a provider credential.
const endpoint='https://astra-kids-flight-test.trustworthysorbet4.chatgpt.site'
$('outside').href=endpoint
const field=$('pass')
let familyPass=''
function socket(){
 const s=new WebSocket(endpoint.replace('https:','wss:')+'/voice')
 const send=s.send.bind(s),waiting=[]
 let first=true,ready=false
 const watchdog=setTimeout(()=>{if(!ready&&s.readyState<=1)s.close()},26000)
 s.addEventListener('close',()=>{clearTimeout(watchdog);waiting.length=0})
 s.addEventListener('message',e=>{
  if(!ready&&JSON.parse(e.data).ready){
   clearTimeout(watchdog);ready=true
   for(const v of waiting)send(v)
   waiting.length=0
  }
 })
 s.send=v=>{
  if(first){
   first=false
   send(JSON.stringify({route:'C',planet:JSON.parse(v).planet,pass:familyPass}))
   return
  }
  if(ready)send(v)
  else if(waiting.length<245)waiting.push(v)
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
$('settings').addEventListener('close',()=>{field.value=''})
$('start').onclick=async()=>{
 if(active)return
 if(!$('agree').checked){$('warn').textContent='请先阅读并确认语音处理方式';return}
 mode=$('route').value
 if(mode==='C'){
  if(!field.value.trim()){$('warn').textContent='请输入家庭测试码';field.focus();return}
  if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){$('warn').textContent='此环境无法录音，请打开独立体验页。';return}
  familyPass=field.value.trim()
 }
 $('settings').close();active=true;$('mic').textContent='关麦';$('mic').classList.add('on')
 state('请允许使用麦克风')
 try{if(mode==='L')browser();else await cloud()}catch(e){if(active)micFailure(e)}
}
syncRoute()
