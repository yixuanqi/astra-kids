const {spawn}=require('node:child_process'),assert=require('node:assert/strict'),WS=require('ws')
const child=spawn(process.execPath,['server.cjs'],{env:{...process.env,DASHSCOPE_API_KEY:''},stdio:['ignore','pipe','inherit']})
const base='http://127.0.0.1:8176'
const timer=setTimeout(()=>{child.kill();process.exit(1)},10000)
child.stdout.once('data',async()=>{
try{
 assert.equal((await fetch(base+'/status').then(x=>x.json())).ready,false)
 assert.equal((await fetch(base+'/server.cjs')).status,404)
 assert.ok((await fetch(base+'/').then(r=>r.text())).includes('ASTRA Kids'))
 for(let route of ['A','B','C'])await new Promise((resolve,reject)=>{
 const ws=new WS('ws://127.0.0.1:8176/voice',{origin:base})
 ws.on('open',()=>ws.send(JSON.stringify({route})))
 ws.on('message',r=>{assert.match(JSON.parse(r).error,/DASHSCOPE_API_KEY/);resolve()})
 ws.on('error',reject)
 })
 console.log('Local gateway denies all routes without credentials.')
}finally{clearTimeout(timer);child.kill()}
})