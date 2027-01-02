const WS=require('ws'),agent=process.env.HTTPS_PROXY ? new(require('https-proxy-agent').HttpsProxyAgent)(process.env.HTTPS_PROXY) : undefined,fs=require('fs')
const url=process.env.QA_ENDPOINT, session=require('crypto').randomUUID()
if(!url?.startsWith('https://')||!process.env.FAMILY_PASS||!process.env.LAB_PASS)throw Error('Configure private test endpoint and credentials first')
const samples=[-1,1,5,4,0,3,2,5,6,4,1,0,3,2,-1,5,4,6,1,0,3,2,5,6,4,1,6]
let origin=Date.now(),w,seq=0,attempt=0,active=false,ready=false,planet='Saturn',links=0,started=0
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const log=v=>console.log(JSON.stringify({at:new Date(),elapsed:Date.now()-origin,seq,links,...v}))
log({session});let row={}
function open(){
 if(seq>=samples.length||links>=8||attempt>=30)return
 let s=w=new WS(url.replace('https','wss')+'/voice',{agent,origin:url,handshakeTimeout:15000});links++;ready=false
 s.on('open',()=>s.send(JSON.stringify({route:'C',planet,session,pass:process.env.FAMILY_PASS,lab:process.env.LAB_PASS})))
 s.on('error',e=>log({err:e.code}))
 s.on('close',code=>{log({closed:code});if(w===s&&seq<samples.length){ready=active=false;setTimeout(open,1500)}})
 s.on('message',r=>{let d=JSON.parse(r)
 if(d.error){log({error:d.error});if(/额度|测试码|拒绝/.test(d.error))process.exit(2)}
 if(d.ready&&!ready){ready=true;log({ready});return}
 if(!active)return
 if(d.text)row.answer+=d.text
 if(d.audio){row.first??=Date.now()-started;row.audio+=Buffer.from(d.audio,'base64').length}
 if(d.transcript)row.txt=d.transcript
 if(d.done){
 log({...row,done:true,turn:d.usage.turn,usage:d.usage.omni,cost:d.cost,logged:d.logged})
 active=false;seq++
 if(seq===samples.length){s.close();setTimeout(()=>process.exit(0),1500)}
 }
 })
}
async function play(){
 if(!ready||active||seq>=samples.length||Date.now()-origin<seq*35000)return
 if(++attempt>30)process.exit(3)
 active=true
 let s=w,n=samples[seq]
 planet=({1:'Moon',0:'Mars',2:'Jupiter',6:'Saturn'})[samples[seq-1]]||planet
 row={sample:n,planet,audio:0,answer:''}
 s.send(JSON.stringify({turn:true,prompt:n<0,planet,topic:({Saturn:'rings',Moon:'crater',Mars:'rust',Jupiter:'storm'})[planet]}))
 if(n>=0){let pcm=fs.readFileSync('tmp/'+n+'.pcm')
 for(let k=0;k<pcm.length;k+=2048){if(s.readyState!==1||w!==s)return;s.send(pcm.subarray(k,k+2048));await wait(64)}}
 if(s.readyState===1&&s===w){started=Date.now();s.send(JSON.stringify({end:true}))}
}
setInterval(play,150);open();setTimeout(()=>process.exit(4),1000000)
