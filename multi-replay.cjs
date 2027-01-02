// Explicit opt-in for real, potentially metered cloud inference on synthetic fixtures.
const fs=require('node:fs'),path=require('node:path'),WS=require('ws')
const {setTimeout:sleep}=require('node:timers/promises')
const {once}=require('node:events')
const [, ,dir,flag]=process.argv
if(!dir||flag!=='--send-synthetic-to-bailian')throw Error('Specify PCM directory and --send-synthetic-to-bailian')
const clips=Array.from({length:7},(_,i)=>fs.readFileSync(path.join(dir,i+'.pcm')))
if(clips.some(p=>!p.length||p.length%2||p.length>416000))throw Error('Expected 16 kHz mono PCM16 LE, up to 13 seconds')
async function run(){
 const s=new WS('ws://127.0.0.1:8176/voice',{origin:'http://127.0.0.1:8176'})
 const send=obj=>s.send(JSON.stringify(obj))
 const meta={route:'C',planet:'Saturn',practice:'',prompt:'',history:[]}
 let row,end,id,n=0
 s.on('message',raw=>{
 const d=JSON.parse(raw)
 if(d.error)throw Error(d.error)
 if(d.ready){s.emit('ready');return}
 if(d.transcript)row.txt=d.transcript
 if(d.text)row.reply+=d.text
 if(d.audio&&row.first==null)row.first=Math.round(performance.now()-end)
 if(d.done){
 const u=d.usage
 id??=u.connection
 if(!id||u.connection!==id||u.turn!==++n||!row.first)throw Error('Missing audio or connection changed')
 console.log(JSON.stringify({...row,cost:d.cost,turn:n,timing:u.timing,tokens:u.omni?.total_tokens}))
 s.emit('complete')
 }
 })
 async function until(name){
 const controller=new AbortController()
 try{
 await Promise.race([once(s,name,{signal:controller.signal}),once(s,'close',{signal:controller.signal}).then(()=>{throw Error('Premature disconnect')})])
 }finally{controller.abort()}
 }
 await until('open')
 send({...meta,persistent:true,warm:true})
 await until('ready')
 for(const index of [0,4,1,2,3,5,6]){
 row={index,reply:''}
 const clip=clips[index]
 send({...meta,turn:true})
 for(let j=0;j<clip.length;j+=2048){s.send(clip.subarray(j,j+2048));await sleep(64)}
 end=performance.now()
 await sleep(768)
 send({end:true})
 await until('complete')
 }
 s.close()
}
run().catch(e=>{console.error(e.message);process.exit(1)})
