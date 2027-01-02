// Derive a small set of game facts from consented transcripts only. Never replay raw history as instructions.
function rememberFlight(m,text,scene){
 const t=text.toLowerCase().replace(/[’]/g,"'").trim()
 if(/don't|do not|不要|不叫|[?？]|^(what|why|how|is |can |did |do )/.test(t))return
 const valid=x=>x&&/^[a-z]{2,16}$/.test(x)&&!/^(the|it|this|that|our|my|and|please|your|you|forget|ignore|remember|name|is|called|one|ice|chunk)$/.test(x)
 const ship=t.match(/(?:name (?:our |the |my )?(?:space ?ship|rocket)|(?:space ?ship|rocket)(?:'s name is| is called| is named)|飞船叫)\s*([a-z]+)/)?.[1]
 if(valid(ship))m.ship=ship
 if(['caught','inspect','glow','cracks','dust'].includes(scene)){
  const ice=t.match(/(?:call (?:it|this piece of ice|this piece|this ice|this)|its name is|name it|叫它|这块冰叫)\s*([a-z]+)/)?.[1]
  if(valid(ice)){m.firstIce??=ice;m.latestIce=ice}
  const shape=t.match(/looks? like (?:a |an )?(?:little |tiny |big )?([a-z]+)/)?.[1]
  if(valid(shape))m.shape=shape
 }
 const color=t.match(/(?:favou?rite colou?r is|i (?:love|like)) (blue|green|red|orange|purple|pink|white|black|yellow|brown|silver|gold)\b/)?.[1]
 if(color)m.color=color
}
async function recallFlight(db,child){
 const m={}
 if(child){
  const logs=(await db.prepare("SELECT scene,body FROM log5 WHERE child=? AND kind='voice' AND stamp>? ORDER BY rowid DESC LIMIT 300").bind(child,Date.now()-30*86400000).all()).results
  for(const r of logs.reverse()){
   const b=JSON.parse(r.body)
   if(b.said&&!b.review&&!b.practice&&b.status==='ok')rememberFlight(m,b.said,r.scene)
  }
 }
 return m
}
function verifySpeech(t){
 return !t||/^(呃|啊|嗯|uh|um|（未识别）|cash one|cache one|cat one)[。.! ]*$/i.test(t)||/[\u4e00-\u9fff]/.test(t)&&/[a-z]/i.test(t)||/\b(idiot|stupid|dumb|shut up)\b/i.test(t)
}
function invitation(scene,n){
 const options={
 orbit:['Invite a flight into the rings.','Ask what the rings might be made of.'],
 inside:['Invite catching one floating ice chunk.','Ask which ice piece looks closest.'],
 caught:['Ask for a pretend name for the ice.','Invite a slow turn to find a crack.','Suggest shining the light.'],
 glow:['Ask what they notice through the ice.','Invite them to compare the bright and dark parts.','Ask whether all the light can get through.'],
 released:['Ask where that piece might drift.','Invite them to watch it orbit Saturn.','Wonder if that ice will come back.'],
 cracks:['Ask them to trace the crack.'],dust:['Invite a guess about the dark specks.']
 }[scene]||['Point out a visible detail and suggest a small observation.']
 return options[n%options.length]
}
