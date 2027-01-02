// Synthetic signals, no external calls or stored credentials. Node 22.13+.
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import worker from '../out/worker.mjs'
const read=n=>readFileSync(new URL('../'+n,import.meta.url),'utf8')
const x=vm.createContext({crypto,TextEncoder,Uint8Array})
vm.runInContext(['mic7.js','intent.js','clips.mjs','ack.js','logbook.mjs'].map(read).join('\n'),x)
const reject=['别停 Stop','Do not stop','Do not stop the ship','Please don’t stop!','Don’t stop please','Do you know what Stop means?','等等，can I ask you something?','我没听懂 Stop','我说的是 stop','I see a bus stop','能不能别停','I want to guess','Can I take this one home?','等一下 Can we fly through that hole?','别抓 catch one','啊','Look','Top','cash one','cat one','Go home 是什么意思','Stop saying hello','不要停下来','不要帮我放大','I said stop yesterday','No, stop','不想去 Mars','这块冰会去哪儿','不要回家 go home','我想离开地球，go home']
const accept=['Stop','stop the ship please','停下 Stop','我想把它 turn it around and see the other side.','Pip, fly to Mars','带我去 Earth','请帮我 catch one','我想看清楚一点，Zoom in please.','我想开快一点，Can we go faster please?','飞进光环','抓住 Catch one','等一下','Wait!','Release it','go back','Zoom out','Turn on the light','Continue']
for(const line of reject)assert(!x.pilotRequest(line),line)
for(const line of accept)assert(x.pilotRequest(line),line)
console.log('intent positives/negatives',accept.length,reject.length)
const guard=x.speakerGuard()
const tone=(i,k=1)=>Math.sin(i*.07*k)*.5+Math.sin(i*i*.000019*k)*.25+Math.cos(i*.23*k)*.12
const pcm=Int16Array.from({length:48000},(_,i)=>tone(i)*22000)
guard.queue(pcm,1)
let hits=0,miss=0
for(const ms of [24,64,97,112,155,208,260,340]){
 const f=Float32Array.from({length:1024},(_,j)=>.12*tone((j+12000)*1.5))
 const t=1+13024/16000+ms/1000
 hits+=+guard.echo(f,t)
 miss+=+guard.echo(f.map((v,i)=>v+.35*tone(i,1.47)),t)
}
assert.equal(hits,8);assert.equal(miss,0)
console.log('echo delays rejected',hits,'of 8, overlapping voice rejected',miss)
const sql=new DatabaseSync(':memory:')
const DB={prepare(q){return {p:[],bind(...vals){this.p=vals.map(v=>v instanceof ArrayBuffer?new Uint8Array(v):v);return this},
 run(){return {meta:sql.prepare(q).run(...this.p)}},first(){return sql.prepare(q).get(...this.p)},all(){return {results:sql.prepare(q).all(...this.p)}}}},
 batch(qs){return qs.map(q=>q.run())}}
const env={DB,LOGBOOK_ADMIN:crypto.randomUUID()}
async function api(op,id,clip,status=200){
 const r=await worker.fetch(new Request('https://example.org/api/admin',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+env.LOGBOOK_ADMIN},body:JSON.stringify({op,id,clip})}),env)
 assert.equal(r.status,status,op);return op==='listen'?r.arrayBuffer():r.json()
}
const {id}=await api('create'),other=(await api('create')).id
const issue=async()=> (await api('ticket',id)).ticket
const beforeIssue=Date.now()
const {ticket,expires}=await api('ticket',id)
assert(expires>=beforeIssue+86400000 && expires<=Date.now()+86400000)
const expiry=()=>sql.prepare('SELECT expires FROM permit7 WHERE child=?').get(id).expires
assert.equal(expiry(),expires)
const beforeRedeem=Date.now()
assert(!await x.claim7(DB,other,'wrong',ticket))
assert(await x.claim7(DB,id,'socket',ticket))
assert(!await x.claim7(DB,id,'again',ticket))
assert(expiry()>=beforeRedeem+1800000 && expiry()<=Date.now()+1800000)
console.log('PASS 24h ticket, 30min recording')
const store=async(i)=>{
 await x.log5(DB,i,id,'voice','Saturn','inside',{})
 return x.store7(DB,id,'socket',i,[Uint8Array.of(1,2),Uint8Array.of(3,4)],4)
}
assert(await store('alpha'))
assert.deepEqual([...new Uint8Array(await api('listen',id,'alpha')).slice(44)],[1,2,3,4])
await api('listen',other,'alpha',404)
await api('erase',other,'alpha')
await api('listen',id,'alpha')
await api('erase',id,'alpha');await api('listen',id,'alpha',404)
for(let i=0;i<124;i++)assert(await store('v'+i))
assert.equal(sql.prepare('select count(*) n from clip7').get().n,120)
sql.exec('UPDATE clip7 SET stamp=1')
await api('listen',id,'v123',404)
assert(await store('late'))
await api('revoke',id);assert(!await store('denied'))
await api('purge',id);await api('listen',id,'late',404)
const expired=await issue();sql.exec('UPDATE permit7 SET expires=1');assert(!await x.claim7(DB,id,'late',expired))
assert(await x.claim7(DB,id,'socket',await issue()))
assert(await store('last'));await api('delete',id);await api('listen',id,'last',404)
assert.equal(sql.prepare('select count(*) n from permit7').get().n,0)
console.log('PASS single-use grants, owner isolation, replay bytes, expiry, cap, purge and delete')
const kid=await api('create')
async function sync711(op,args,status=200){
 const r=await worker.fetch(new Request('https://example.org/api/sync',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,code:kid.code,consent:true,...args})}),env)
 assert.equal(r.status,status);return r.json()
}
const redeem=async()=>{
 const {ticket}=await api('ticket',kid.id)
 await sync711('grant711',{ticket},400)
 const before=Date.now()
 const g=await sync711('grant711',{ticket,guardian24:true})
 assert(g.expires>=before+86400000 && g.expires<=Date.now()+86400000)
 await sync711('grant711',{ticket,guardian24:true},409)
 return g
}
const grant=await redeem()
for(const i of [1,2,3]){
 const v=await x.resume711(DB,kid.id,grant.proof)
 assert.equal(v.expires,grant.expires)
 assert.notEqual(v.link,grant.proof)
 assert(!await x.resume711(DB,other,grant.proof))
 assert(!await x.resume711(DB,kid.id,'0'.repeat(32)))
}
const prev=await x.resume711(DB,kid.id,grant.proof)
await x.log5(DB,'device',kid.id,'voice','Saturn','inside',{})
await sync711('revoke711',{})
assert(!await x.store7(DB,kid.id,prev.link,'device',[new Uint8Array(4)],4))
assert(!await x.resume711(DB,kid.id,grant.proof))
const replacement=await redeem()
sql.exec('UPDATE permit7 SET expires=1')
assert(!await x.resume711(DB,kid.id,replacement.proof))
const final=await redeem()
await api('revoke',kid.id)
assert(!await x.resume711(DB,kid.id,final.proof))
console.log('PASS 24h device grant, resume, no extension, expiry, guardian and admin revocation')
