// Device slots are local. Each has its own optional guardian pairing.
const labels=['星星','月亮','彗星']
function readLocal(k){
 try{let d=JSON.parse(localStorage.getItem(k)||'[]');return Array.isArray(d)?d:[]}catch{return []}
}
function saveDiscoveries(){
 if(!$('save').checked)return
 try{localStorage.setItem(key+':missions',JSON.stringify(progress))}catch{state('本机存储不可用')}
}
function switchSlot(i){
 if(i===slot)return
 finish();slot=i;key=originalKey+(slot?':'+slot:'')
 restoreBinding();rows=readLocal(key).slice(0,100);$('save').checked=false;$('agree').checked=false
 progress.fill(0);visited=[];sessionId=''
 readLocal(key+':missions').slice(0,5).forEach((v,i)=>progress[i]=[1,2,3].includes(v)?v:0)
 $('heard').textContent='';$('line').textContent=worlds[current][3];updateMission()
 renderBook()
}
function reviewSentence(weak,focus){
 let flagged=rows.find(r=>r.flag&&!r.prompt&&r.check!=='wrong')
 let planet=(flagged||weak)?.planet||focus
 const i=worlds.findIndex(w=>w[0]===planet)
 if(i>=0&&(flagged||weak))return missions[i][6]
 return 'I want to go to '+(planet==='Moon'?'the Moon':planet)+'.'
}
function profileStats(){
 $('profiles').replaceChildren()
 labels.forEach((n,i)=>{
  const b=button(n+'号',()=>switchSlot(i));b.classList.toggle('on',i===slot);$('profiles').append(b)
 })
 const speaking=rows.filter(r=>!r.prompt&&!r.error&&r.txt&&r.txt!=='（未识别）')
 const english=r=>r.txt.match(/[a-z]+(?:'[a-z]+)?/gi)||[]
 const some=speaking.filter(r=>english(r).length>0)
 const mixed=some.filter(r=>/[一-龥]/.test(r.txt))
 const tried=new Set(some.flatMap(r=>english(r).map(w=>w.toLowerCase())))
 const flags=rows.filter(r=>r.flag).length
 const stats=$('summary');stats.replaceChildren()
 const title=document.createElement('strong')
 title.textContent=labels[slot]+'号 · '+progress.filter(x=>x===3).length+' 枚徽章 · '+flags+' 句待复习';stats.append(title)
 const p=document.createElement('p')
 p.textContent='最近 '+rows.length+' 轮，含英语 '+some.length+' 句，其中混说 '+mixed.length+' 句，转写中出现 '+tried.size+' 个不同英文单词。'
 stats.append(p)
 const per=new Map()
 for(let r of rows){
  const id=r.sessionId||'earlier'
  if(!per.has(id))per.set(id,{time:r.time,sum:0,count:0,missing:0,fee:0,first:[],errors:0})
  const a=per.get(id),u=r.usage?.omni
  if(r.route==='C'){
   if(u?.total_tokens!=null){a.count++;a.sum+=u.total_tokens;a.fee+=r.cost||0}
   else a.missing++
   if(r.error||r.interrupted)a.errors++
   if(r.first)a.first.push(r.first)
  }
 }
 for(const [id,a] of [...per].slice(0,6)){
  if(!a.count&&!a.missing)continue
  let el=document.createElement('div')
  let label=id==='earlier'?'旧记录':new Date(a.time).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})
  el.textContent=label+' · '+a.count+' 轮已计量 · '+a.sum+' Token · 估算 ¥'+a.fee.toFixed(4)+(a.missing?' · 缺 '+a.missing+' 轮用量':'')+(a.errors?' · '+a.errors+' 轮打断或异常':'')
  stats.append(el)
 }
 let note=document.createElement('small')
 note.textContent='仅限本设备，最多 100 条。切换档案会丢弃未保存记录，开麦时请单独选择保存。词数来自转写，不代表发音评分或掌握程度。'
 stats.append(note)
}
readLocal(key+':missions').slice(0,5).forEach((v,i)=>progress[i]=[1,2,3].includes(v)?v:0)
$('save').onchange=()=>{if($('save').checked)saveDiscoveries()}
