const fs=require('node:fs'),assert=require('node:assert/strict')
const app=fs.readFileSync('src/app.js','utf8')
const body=app.slice(app.indexOf('function endpointMs'),app.indexOf('function begin('))
const {endpointMs,stopAck}=new Function(body+';return {endpointMs,stopAck}')()
assert.ok(endpointMs(510)>800,'preserve a long pause after I want')
assert.ok(endpointMs(1750)<800)
for(const s of ['Stopping now.','Okay, we are stopping now.'])assert.ok(stopAck('呃。',s))
for(const s of ['Do we stop?','Do not stop.','We are flying.','Stop on Mars!'])assert.ok(!stopAck('呃。',s))
assert.ok(!stopAck('Go to Mars','Stopping now.'))
console.log('Endpoint and ambiguous stop checks passed.')
const vm=require('node:vm')
let Mic
const code=app.match(/class PipMic extends AudioWorkletProcessor[\s\S]*?registerProcessor\('pip-mic',PipMic\)/)[0]
const blocks=[]
vm.runInNewContext(code,{
 AudioWorkletProcessor:class{port={postMessage:x=>blocks.push(x)}},
 registerProcessor:(name,processor)=>{Mic=processor}
})
const mic=new Mic()
for(let i=0;i<16;i++)assert.equal(mic.process([[new Float32Array(128).fill(i)]]),true)
assert.equal(blocks.length,2)
assert.equal(blocks[0][1023],7)
assert.equal(blocks[1][0],8)
assert.equal(blocks[1][1023],15)
assert.ok(stopAck('啊。','Stopping now.'))
console.log('Audio thread preserves sample order between PCM blocks.')
assert.ok(endpointMs(1200,false)<=320)
assert.ok(endpointMs(400,true)<=320)
assert.ok(endpointMs(650,false)>=896)
assert.equal(endpointMs(2000,false,true),1152)
assert.equal(endpointMs(1100),192)
assert.equal(endpointMs(300,true),128)
const echo=new Function(body+';return shortEcho')()
for(const word of ['Stop','Pause','Wait','Mars','Moon','Go']){
 assert.equal(echo('（未识别）',word+'!',.8,'chat'),word)
 assert.equal(echo('（未识别）',word+'!',2,'chat'),'')
 assert.equal(echo('Do not stop',word+'!',.8,'chat'),'')
}
assert.equal(echo('呃','Stop on Mars!',.9,'chat'),'')
assert.equal(echo('Go to Mars','Stop!',.9,'fly:2'),'')
console.log('Slow speech and short-word confirmation checks passed.')
