// Shared gateway. Invites grant write access only, never read access.
const scenes=['orbit','approach','inside','caught','inspect','cracks','dust','glow','released','return','paused','miss','steer','rotate','zoom','quiet','resume','opened','practice','look','play','question','stop','faster','slower','visit']
const actions=scenes.concat(acknowledgements.map((_,i)=>'ack'+i))
const uid=()=>crypto.randomUUID().replaceAll('-','')
const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),x=>x.toString(16).padStart(2,'0')).join('')
const age=30*86400000
async function init(db){
 await db.batch([
 db.prepare('CREATE TABLE IF NOT EXISTS crew5 (id TEXT PRIMARY KEY, alias TEXT, digest TEXT UNIQUE, created INTEGER, active INTEGER)'),
 db.prepare('CREATE TABLE IF NOT EXISTS log5 (id TEXT PRIMARY KEY, child TEXT, stamp INTEGER, kind TEXT, planet TEXT, scene TEXT, body TEXT)'),
 db.prepare('CREATE INDEX IF NOT EXISTS by_child5 ON log5(child,stamp)'),
 db.prepare('DELETE FROM log5 WHERE stamp<?').bind(Date.now()-age)])
}
async function identify(db,code){
 if(typeof code!=='string'||!/^AK-[a-f0-9]{32}$/.test(code))return null
 return (await db.prepare('SELECT id FROM crew5 WHERE digest=? AND active=1').bind(await hash(code)).first())?.id
}
async function log5(db,id,child,kind,planet,scene,body){
 return db.prepare('INSERT INTO log5 SELECT ?,id,?,?,?,?,? FROM crew5 WHERE id=? AND active=1').bind(id,Date.now(),kind,planet,scene,JSON.stringify(body),child).run()
}
async function api(req,env,isAdmin){
 const db=env.DB
 const headers={'Cache-Control':'no-store','Content-Type':'application/json','X-Content-Type-Options':'nosniff',...isAdmin?{}:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST,OPTIONS','Access-Control-Allow-Headers':'content-type'}}
 const reply=(v,status=200)=>new Response(JSON.stringify(v),{headers,status})
 if(req.method==='OPTIONS'&&!isAdmin)return new Response(null,{headers,status:204})
 if(req.method!=='POST'||!req.headers.get('Content-Type')?.startsWith('application/json'))return reply({},405)
 if(isAdmin&&(!env.LOGBOOK_ADMIN||req.headers.get('Authorization')!=='Bearer '+env.LOGBOOK_ADMIN))return reply({},403)
 if(Number(req.headers.get('Content-Length'))>4096)return reply({},413)
 const raw=await req.text()
 if(raw.length>4096)return reply({},413)
 const d=JSON.parse(raw)
 if(isAdmin){
  await init(db);await setup7(db)
  if(d.op==='list')return reply((await db.prepare('SELECT id,alias,created,active FROM crew5 ORDER BY created DESC').all()).results)
  if(d.op==='create'){
   const code='AK-'+uid(),id=uid(),alias='宇航员 '+id.slice(0,6).toUpperCase()
   await db.prepare('INSERT INTO crew5 VALUES(?,?,?,?,1)').bind(id,alias,await hash(code),Date.now()).run()
   return reply({id,alias,code})
  }
  if(!/^[a-f0-9]{32}$/.test(d.id))return reply({},400)
  if(d.op==='read'){
   const data=(await db.prepare('SELECT rowid AS pos,stamp,kind,planet,scene,body,(SELECT id FROM clip7 WHERE id=log5.id AND child=log5.child) AS clip,(SELECT granted FROM clip7 WHERE id=log5.id AND child=log5.child) AS granted FROM log5 WHERE child=? AND rowid<? ORDER BY rowid DESC LIMIT 300').bind(d.id,Number(d.before)||Number.MAX_SAFE_INTEGER).all()).results
   return reply(data.map(r=>({...r,body:JSON.parse(r.body)})))
  }
  if(d.op==='pause'||d.op==='enable'){
   await db.prepare('DELETE FROM permit7 WHERE child=?').bind(d.id).run()
   await db.prepare('UPDATE crew5 SET active=? WHERE id=?').bind(d.op==='enable'?1:0,d.id).run()
   return reply({ok:true})
  }
  if(d.op==='delete'){
   await db.batch([db.prepare('DELETE FROM permit7 WHERE child=?').bind(d.id),db.prepare('DELETE FROM clip7 WHERE child=?').bind(d.id),db.prepare('DELETE FROM crew5 WHERE id=?').bind(d.id),db.prepare('DELETE FROM log5 WHERE child=?').bind(d.id)])
   return reply({ok:true})
  }
  return admin7(db,d,reply)
 }else{
  const id=d.consent===true&&await identify(db,d.code)
  if(!id)return reply({},403)
  if(d.op==='grant711'||d.op==='revoke711')return grant711(db,id,d,reply)
  if(d.op==='verify')return reply({ok:true,tag:id.slice(0,6).toUpperCase()})
  if(d.op==='event'&&actions.includes(d.scene)&&planets.includes(d.planet)){
   await log5(db,uid(),id,'event',d.planet,d.scene,{ack:d.scene.startsWith('ack')?acknowledgements[Number(d.scene.slice(3))]:undefined,session:String(d.session||'').replace(/[^a-f0-9-]/g,'').slice(0,36)})
   return reply({ok:true})
  }
 }
 return reply({},400)
}
