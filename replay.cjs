// Optional real inference. Run against a local gateway only after checking the model quota.
const fs=require('node:fs'),path=require('node:path'),WS=require('ws')
const {setTimeout:sleep}=require('node:timers/promises')
const [, ,dir,profile,consent]=process.argv
if(!dir||!['baseline','warm','cold'].includes(profile)||consent!=='--send-synthetic-to-bailian')
 throw Error('Usage: node replay.cjs PCM_DIRECTORY baseline|warm|cold --send-synthetic-to-bailian')
const samples=Array.from({length:7},(_,i)=>fs.readFileSync(path.join(dir,i+'.pcm')))
if(samples.some(p=>!p.length||p.length%2||p.length>416000))throw Error('Expected mono PCM16 LE at 16 kHz, up to 13 seconds.')
async function replay(pcm,index){
 const result={profile,index,ms:null,done:false}
 const s=new WS('ws://127.0.0.1:8176/voice',{origin:'http://127.0.0.1:8176'})
 let end
 s.on('error',()=>result.failed=true)
 s.on('open',async()=>{
  s.send(JSON.stringify({route:'C',warm:profile==='warm',planet:'Saturn',history:[],prompt:''}))
  if(profile==='warm')await sleep(4000)
  for(let i=0;i<pcm.length&&s.readyState===1;i+=2048){
   s.send(pcm.subarray(i,i+2048))
   await sleep(64)
  }
  end=performance.now()
  await sleep(profile==='baseline'?1000:768)
  if(s.readyState===1)s.send('{"end":true}')
 })
 s.on('message',data=>{
  const d=JSON.parse(data)
  if(d.audio&&result.ms===null)result.ms=Math.round(performance.now()-end)
  if(d.transcript)result.transcript=d.transcript
  if(d.text)result.reply=(result.reply||'')+d.text
  if(d.error)result.failed=true
  if(d.done)Object.assign(result,{done:true,timing:d.usage?.timing,estimatedCNY:d.cost})
 })
 await new Promise(resolve=>s.once('close',resolve))
 console.log(JSON.stringify(result))
 return result.done
}
;(async()=>{for(const [i,p] of samples.entries())if(!await replay(p,i)){process.exitCode=1;break}})()
