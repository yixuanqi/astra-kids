// A one-time ticket may be redeemed for a scoped, non-renewable device grant.
async function grant711(db,id,d,reply){
 if(d.op==='revoke711'){
  await db.prepare('DELETE FROM permit7 WHERE child=?').bind(id).run()
  return reply({ok:true})
 }
 if(d.guardian24!==true||typeof d.ticket!=='string'||!/^[a-f0-9]{12}$/.test(d.ticket))return reply({},400)
 const proof=uid(),now=Date.now(),expires=now+86400000
 const r=await db.prepare("UPDATE permit7 SET digest=NULL,link=?,granted=?,expires=? WHERE child=? AND digest=? AND expires>? RETURNING child").bind(await hash(proof),now,expires,id,await hash(d.ticket),now).first()
 return r?reply({proof,expires}):reply({},409)
}
async function resume711(db,id,proof){
 if(!id||typeof proof!=='string'||!/^[a-f0-9]{32}$/.test(proof))return null
 return db.prepare("SELECT link,expires FROM permit7 WHERE child=? AND link=? AND granted IS NOT NULL AND expires>?").bind(id,await hash(proof),Date.now()).first()
}
const life7=7*86400000
async function setup7(db){
 await db.batch([
 db.prepare('CREATE TABLE IF NOT EXISTS permit7(child TEXT PRIMARY KEY, digest TEXT, link TEXT, granted INTEGER, expires INTEGER)'),
 db.prepare('CREATE TABLE IF NOT EXISTS clip7(id TEXT PRIMARY KEY, child TEXT, stamp INTEGER, granted INTEGER, pcm BLOB)'),
 db.prepare('CREATE INDEX IF NOT EXISTS clipOwner ON clip7(child,stamp)'),
 db.prepare('DELETE FROM permit7 WHERE expires<=?').bind(Date.now()),
 db.prepare('DELETE FROM clip7 WHERE stamp<=?').bind(Date.now()-life7)])
}
async function claim7(db,child,link,ticket){
 if(!child||typeof ticket!=='string'||!/^[a-f0-9]{12}$/.test(ticket))return false
 const now=Date.now()
 return !!(await db.prepare("UPDATE permit7 SET digest=NULL,link=?,granted=?,expires=? WHERE child=? AND digest=? AND expires>? RETURNING child").bind(link,now,now+1800000,child,await hash(ticket),now).first())
}
async function store7(db,child,link,id,chunks,size){
 if(!chunks.length||!size)return false
 const pcm=new Uint8Array(size)
 let n=0
 for(const x of chunks){pcm.set(x,n);n+=x.byteLength}
 if(n!==size)return false
 const now=Date.now()
 const [r]=await db.batch([
 db.prepare("INSERT INTO clip7 SELECT ?,p.child,?,p.granted,? FROM permit7 p JOIN crew5 c ON c.id=p.child JOIN log5 l ON l.child=p.child WHERE l.id=? AND l.kind='voice' AND c.active=1 AND p.child=? AND p.link=? AND p.expires>?").bind(id,now,pcm.buffer,id,child,link,now),
 db.prepare("DELETE FROM clip7 WHERE id IN (SELECT id FROM clip7 WHERE child=? ORDER BY stamp DESC LIMIT -1 OFFSET 120)").bind(child)])
 return r.meta.changes===1
}
async function admin7(db,d,reply){
 if(d.op==='ticket'){
  const ticket=uid().slice(-12),expires=Date.now()+24*60*60*1000
  const r=await db.prepare('INSERT OR REPLACE INTO permit7 SELECT id,?,NULL,NULL,? FROM crew5 WHERE id=? AND active=1').bind(await hash(ticket),expires,d.id).run()
  return r.meta.changes?reply({ticket,expires}):reply({},409)
 }
 if(d.op==='purge'||d.op==='revoke'){
  const ops=[db.prepare('DELETE FROM permit7 WHERE child=?').bind(d.id)]
  if(d.op==='purge')ops.push(db.prepare('DELETE FROM clip7 WHERE child=?').bind(d.id))
  await db.batch(ops)
  return reply({ok:true})
 }
 if(d.op==='erase'){
  await db.prepare('DELETE FROM clip7 WHERE child=? AND id=?').bind(d.id,d.clip).run()
  return reply({ok:true})
 }
 if(d.op==='listen'){
  const c=await db.prepare('SELECT pcm FROM clip7 WHERE child=? AND id=? AND stamp>?').bind(d.id,d.clip,Date.now()-life7).first()
  if(!c)return reply({},404)
  const pcm=new Uint8Array(c.pcm),wav=new Uint8Array(44+pcm.length),view=new DataView(wav.buffer)
  const str=(i,s)=>wav.set(new TextEncoder().encode(s),i)
  str(0,'RIFF');str(8,'WAVEfmt ');str(36,'data')
  for(const [i,v] of [[4,wav.length-8],[16,16],[24,16000],[28,32000],[40,pcm.length]])view.setUint32(i,v,true)
  for(const [i,v] of [[20,1],[22,1],[32,2],[34,16]])view.setUint16(i,v,true)
  wav.set(pcm,44)
  return new Response(wav,{headers:{'Content-Type':'audio/wav','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
 }
 return reply({},400)
}
