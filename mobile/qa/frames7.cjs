// R7.10 offline frame input. Executes the production capture callback in a test clock.
const fs=require('fs'),read=x=>fs.readFileSync('mobile/'+x,'utf8'),v=read('voice.js'),gate=v.split('const processor=await capture(audio,f=>{')[1].split('\n })')[0]
eval(read('mic7.js')+'\n'+read('intent.js')+'\n'+v.slice(v.indexOf('function endpointMs'),v.indexOf('function stopAck'))+'\n'+`
const active=true,ctx={},audio=ctx,synth={},mode='C',$=()=>({checked:false}),ws=true,state=()=>{}
let discardTail=false,noise=.002,captured=0,silent=0,pre=[],tail=[],talk=false,loud=0,last=0,began=0,pending=null,sources=[],tick=0,performance={now:()=>tick},result=[]
function begin(){pending={pausedOnSpeech:sources.length>0,start:tick,frames:[]};sources=[];reference7.cut(tick/1000)}
function dualSend(b){if(typeof b==='string'){let {frames,...r}=pending;result.push({...r,finish:tick,data:Buffer.concat(frames).toString('base64')});pending=null}else pending.frames.push(Buffer.from(b))}
function step(f){`+gate+`}
const pcm=s=>new Int16Array(Uint8Array.from(Buffer.from(s,'base64')).buffer)
require('readline').createInterface({input:process.stdin}).on('line',line=>{
 let d=JSON.parse(line)
 if(d.txt!=null)return console.log(JSON.stringify(pilotRequest(d.txt)))
 let x=pcm(d.x),y=pcm(d.y)
 reference7=speakerGuard();reference7.queue(y,0);sources=y.length?[1]:[];result=[];pre=[];noise=.002;talk=false;loud=0;pending=null
 let end=y.length/24000*1000
 for(tick=64;tick<d.pad+x.length/16+1800;tick+=64){
 if(!sources.length)end=Math.min(end,tick-64)
 if(tick>end)sources=[]
 audio.currentTime=tick/1000
 let f=Float32Array.from({length:1024},(_,i)=>{let j=tick*16-1024+i,k=(j-1792)*1.5;return ((x[j-d.pad*16]||0)+(k<end*24?(y[k|0]||0)*.1:0))/32768})
 step(f)
 }
 console.log(JSON.stringify(result))
})
`)
