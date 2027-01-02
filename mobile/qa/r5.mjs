// Node 22.13+. Run after building. Exercise the actual worker handlers using an ephemeral SQLite database.
import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import worker from '../out/worker.mjs'
const sql=new DatabaseSync(':memory:')
const DB={prepare(q){
 const stmt=()=>sql.prepare(q)
 return {params:[],bind(...args){this.params=args;return this},
  run(){return stmt().run(...this.params)},first(){return stmt().get(...this.params)},all(){return {results:stmt().all(...this.params)}}}
},batch(queries){return queries.map(q=>q.run())}}
const env={DB,LOGBOOK_ADMIN:crypto.randomUUID()}
const request=async(path,body,auth)=>{
 const req=new Request('https://example.test/'+path,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+auth},body:JSON.stringify(body)})
 return worker.fetch(req,env)
}
const admin=async(op,id)=>{const r=await request('api/admin',{op,id},env.LOGBOOK_ADMIN);assert.equal(r.status,200);return r.json()}
const one=await admin('create'),two=await admin('create')
const event=(code,consent=true,scene='inside')=>request('api/sync',{code,consent,scene,planet:'Saturn',op:'event'})
assert.equal((await request('api/admin',{op:'list'},one.code)).status,403)
assert.equal((await event(one.code,false)).status,403)
assert.equal((await event(one.code,true,'<script>')).status,400)
assert.equal((await event(one.code)).status,200)
assert.equal((await event(one.code,true,'ack4')).status,200)
assert.equal((await admin('read',two.id)).length,0)
const data=await admin('read',one.id)
assert.equal(data.length,2);assert.equal(data[0].body.ack,'Got it!')
assert(!JSON.stringify(await admin('list')).includes(one.code))
await admin('pause',one.id);assert.equal((await event(one.code)).status,403)
await admin('enable',one.id);assert.equal((await event(one.code)).status,200)
sql.exec('UPDATE log5 SET stamp=1')
assert.equal((await admin('read',one.id)).length,0)
await event(one.code);await admin('delete',one.id)
assert.equal((await admin('read',one.id)).length,0)
assert.equal((await event(one.code)).status,403)
assert.equal((await admin('list')).length,1)
for(const [path,marker] of [['','ASTRA Kids R7.10'],['r6','ASTRA Kids R6'],['r5','ASTRA Kids R5'],['r4','ASTRA Kids R4'],['admin','飞行日志']]){
 const r=await worker.fetch(new Request('https://example.test/'+path),env)
 assert.equal(r.status,200);const html=await r.text();assert(html.includes(marker));assert(!html.includes(env.LOGBOOK_ADMIN))
}
console.log('PASS access, consent, event allowlist, game acknowledgements, isolation, pause, retention, deletion and R4/R5/admin routes')
