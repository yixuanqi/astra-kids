// Browser AEC stays enabled. Compare residual audio against scheduled Pip PCM.
// Audio time, not arrival time, determines the reference. Never persist this buffer.
function speakerGuard(){
 const ring=new Float32Array(65536),mask=ring.length-1
 let until=-1
 function queue(pcm,when){
  const t=Math.round(when*16000)
  for(let j=Math.max(until,t-ring.length);j<t;j++)ring[j&mask]=0
  for(let j=0;j*3+2<pcm.length;j++)ring[(t+j*2)&mask]=pcm[j*3]/32768,ring[(t+j*2+1)&mask]=(pcm[j*3+1]+pcm[j*3+2])/65536
  until=t+Math.floor(pcm.length/3)*2
 }
 function echo(f,time){
  const end=Math.round(time*16000)
  if(until<0||end>until+8000)return false
  let power=0
  for(let i=0;i<f.length;i+=8)power+=f[i]*f[i]
  if(power<.001)return false
  // Search 384 ms of possible speaker/mic and render queue delay.
  for(let start=end-f.length-6144;start<=end-f.length+256;start+=2){
   let dot=0,ref=0
   for(let i=0;i<f.length;i+=8){
    const x=start+i<until?ring[(start+i)&mask]:0
    dot+=x*f[i];ref+=x*x
   }
   if(ref>.002&&power<.55*ref&&dot*dot>.60*power*ref)return true
  }
  return false
 }
 return {queue,echo,cut(time){until=Math.min(until,Math.round(time*16000))}}
}
let reference7=speakerGuard(),ticket7='',record7=false
function recordingState(on){
 record7=on
 $('mic').textContent=on?'● 录音中 · 关麦':'关麦'
}
