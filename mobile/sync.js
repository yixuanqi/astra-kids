// Only a verified, explicitly consented device can send activity. No read API here.
let binding=null,bindEpoch=0,tripId=nonce(),prevEvents=new Map(),voiceSession=false
function nonce(){
 return crypto.randomUUID?.()||'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{let n=crypto.getRandomValues(new Uint8Array(1))[0]&15;return (c==='x'?n:(n&3)|8).toString(16)})
}
async function transmit(op,code,data={}){
 const r=await fetch(endpoint+'/api/sync',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,code,consent:true,...data}),credentials:'omit',referrerPolicy:'no-referrer',keepalive:op==='event',signal:window.AbortSignal?.timeout?.(20000)})
 if(!r.ok)throw Error(r.status===403?'邀请码错误或已暂停':'同步失败，请检查网络')
 return r.json()
}
function persist711(){
 try{
  const k=key+':R5-consent'
  if(JSON.parse(localStorage.getItem(k))?.code===binding.code)localStorage.setItem(k,JSON.stringify(binding))
 }catch{}
}
function grantNow(){
 const g=binding?.grant711
 return g?.expires>Date.now()&&/^[a-f0-9]{32}$/.test(g.proof)?g:null
}
function mark711(){
 const g=grantNow()
 const info=g?'本机录音授权至 '+new Date(g.expires).toLocaleString('zh-CN',{hour12:false})+'。开麦自动保存原音，可在家长绑定撤销。':''
 $('grantInfo').textContent=info
 $('recordInfo').textContent=info
 $('audioOpt').hidden=!binding||!!g
 $('revoke711').hidden=!binding
}
function markSync(){
 mark711()
 $('paired').hidden=!binding
 $('paired').textContent=binding?'☁ '+binding.tag:''
 $('linkStatus').textContent=binding?'宇航员 '+binding.tag+' · 正在同步。此代号对应的管理员可查看后续记录。':'未同步 · 当前档案为本地模式'
 $('detach').hidden=!binding
 $('pairForm').hidden=!!binding
 $('guest').hidden=!!binding
 $('cloudStatus').textContent=binding?'云端档案 '+binding.tag+' · 启用后转写和模型回复对管理员可见':'家庭测试仅记匿名用量，不同步对话。'
}
function restoreBinding(){
 bindEpoch++;binding=null;tripId=nonce();prevEvents.clear()
 try{let v=JSON.parse(localStorage.getItem(key+':R5-consent'));if(v?.version===1&&/^AK-[a-f0-9]{32}$/.test(v.code))binding=v}catch{}
 markSync()
}
function trackControl(ack){
 const i=acknowledgements.indexOf(ack)
 if(i>=0)track('ack'+i)
}
function track(scene){
 if(!binding||document.hidden)return
 const now=Date.now(),id=worlds[current][0]+scene
 if(now-(prevEvents.get(id)||0)<(scene==='steer'||scene==='rotate'?3500:420))return
 prevEvents.set(id,now)
 let epoch=bindEpoch,code=binding.code,data={scene,planet:worlds[current][0],session:active&&voiceSession?sessionId:tripId}
 void (async()=>{
  if(epoch!==bindEpoch)return
  try{await transmit('event',code,data);if(epoch===bindEpoch)$('paired').textContent='☁ '+binding.tag}
  catch(e){if(epoch===bindEpoch){$('paired').textContent='同步异常';$('linkStatus').textContent=e.message+' · 此次操作未写入'}}
 })()
}
function pairing(){
 finish();$('settings').close();$('options').close();$('records').close()
 $('pairWarning').textContent='';$('allowCloud').checked=$('rememberCloud').checked=false
 $('pair').showModal()
}
for(let id of ['paired','pairEntry','pairMenu','pairBook'])$(id).onclick=pairing
$('pair').onclose=()=>{if(!binding)bindEpoch++;$('inviteCode').value='';$('pairNow').disabled=false}
$('pairNow').onclick=async()=>{
 const code=$('inviteCode').value.trim()
 if(!$('allowCloud').checked||!code)return $('pairWarning').textContent='请监护人确认授权，并输入个人邀请码'
 const epoch=++bindEpoch
 $('pairNow').disabled=true
 try{
  let a=await transmit('verify',code)
  if(epoch!==bindEpoch||!$('pair').open)return
  binding={code,tag:a.tag,version:1}
  try{if($('rememberCloud').checked)localStorage.setItem(key+':R5-consent',JSON.stringify(binding))}catch{$('pairWarning').textContent='无法在此设备记住，只在本次有效。'}
  tripId=nonce();prevEvents.clear();markSync();track('opened')
 }catch(e){if(epoch===bindEpoch)$('pairWarning').textContent=e.message}
 finally{$('pairNow').disabled=false}
}
$('revoke711').onclick=async()=>{
 const b=binding
 if(!b)return
 finish()
 delete b.grant711;persist711();mark711()
 $('pairWarning').textContent='本机已停止保存，正在撤销云端授权…'
 try{
  await transmit('revoke711',b.code)
  if(binding===b)$('pairWarning').textContent='录音授权和未用录音码已撤销。仍可对话，已保存的内容保留。'
 }catch{if(binding===b)$('pairWarning').textContent='本机已停止保存。网络异常，请联网后再次点击撤销或联系管理员。'}
}
$('detach').onclick=()=>{
 if(grantNow())$('revoke711').click()
 finish();bindEpoch++;binding=null
 try{localStorage.removeItem(key+':R5-consent')}catch{}
 markSync();$('pairWarning').textContent='已停止上传。历史数据可联系管理员删除。'
}
restoreBinding()
