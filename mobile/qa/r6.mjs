// Offline intent, state and consent regression. No credentials needed.
import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const read=path=>fs.readFileSync(new URL(path,import.meta.url),'utf8')
const x=vm.createContext({})
vm.runInContext(read('../intent.js')+'\n'+read('../memory.mjs'),x)
for(const s of ['Can I take this home in a cup?','Wait! Is that chocolate or dirt?', 'Is it still moving?', 'No, I mean the ice I just let go.', 'Can you tell me one short thing about light?', '我想知道为什么会发光','I do not want to go home','Can light go through ice?','我现在停下来了吗？Are we still moving?','Please do not drop it','I wonder if we could go to Mars','Can the light go through ice','Where can I go to see the Moon?','Earth is my home.']){
 assert.equal(x.pilotRequest(s),'',s)
}
for(const s of ['Stop!', 'Go slowly now, please.', 'Catch one','Turn on the light.', '飞进去','飞进光环','进入土星环','穿过土星的光环','Release it!', 'Can you fly to Mars?', 'Fly inside!','我想看清楚一点，Zoom in please.', '飞到土星','带我去地球','快一点','关灯','go back']){
 assert(x.pilotRequest(s),s)
}
const facts={}
for(const line of ["Let's name our spaceship Marble.", "Let's call this ice Star.", "Let's call it Moonstone.",'My favorite color is red.','It looks like a tiny turtle.','What did I name this piece?'])x.rememberFlight(facts,line,'caught')
assert.deepEqual(facts,{ship:'marble',firstIce:'star',latestIce:'moonstone',shape:'turtle',color:'red'})
assert(x.verifySpeech('嗯。'));assert(x.verifySpeech('转一下 please.'));assert(!x.verifySpeech('Hello.'))
assert.notEqual(x.invitation('caught',0),x.invitation('caught',1))
assert.equal(JSON.parse(read('R6-inputs.json')).filter(r=>r.sha256).length,81)
console.log('PASS intent, game memory, invitations and review flags')
