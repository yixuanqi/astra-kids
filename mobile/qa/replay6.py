from playwright.sync_api import sync_playwright
import os,sys,json,time,base64
from pathlib import Path
if not os.getenv('CODE') or '--live' not in sys.argv:
 raise SystemExit("Provide a disposable synthetic-only test profile via CODE and pass --live. Uses real model quota.")
folder=Path('tmp/r6-audio')
proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'127.0.0.1'} if os.getenv('HTTPS_PROXY') else None
from pathlib import Path
p=Path('mobile/out/index.html').read_text()
i=p.rfind('</script>')
assert i>0
Path('tmp/r6-audio/index.html').write_text(p[:i]+"""
window.snap=()=>({clock:performance.now(),active,pending:!!pending,playing:sources.length,scene:ringScene(),synth:!!synth?.speaking,latest:rows[0],text:$('state').textContent})
window.storeRows=()=>rows
"""+p[i:])

with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--use-angle=swiftshader','--disable-gpu-watchdog','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'],proxy=proxy)
 t=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True)
 t.set_default_timeout(60000)
 t.on('pageerror',lambda e:print('error',str(e)[:125]))
 t.on('console',lambda e:print(e.text[:160]) if e.type=='error' else None)
 from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
 from functools import partial
 from threading import Thread
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=folder))
 Thread(target=server.serve_forever,daemon=True).start()
 t.goto('http://127.0.0.1:%d/'%server.server_port)
 t.wait_for_selector('#mic')

 t.tap('#menu');t.tap('#pairMenu')
 t.fill('#inviteCode',os.environ['CODE']);t.tap('#pairNow');print('guard',t.inner_text('#pairWarning'))
 t.check('#allowCloud');t.check('#rememberCloud');t.tap('#pairNow')
 t.wait_for_selector('#detach');print('paired')
 t.reload();t.wait_for_selector('#paired');print('reloaded')
 t.tap("#mic");t.check("#agree");t.check('#save')
 t.evaluate("""()=>{let c=new AudioContext({sampleRate:16000}),dest=c.createMediaStreamDestination()
 navigator.mediaDevices.getUserMedia=async()=>{await c.resume();return dest.stream}
 window.say=s=>{let samples=new Int16Array(Uint8Array.from(atob(s),ch=>ch.charCodeAt(0)).buffer)
 let buf=c.createBuffer(1,samples.length,16000);buf.getChannelData(0).set(Float32Array.from(samples,x=>x/32768))
 let a=c.createBufferSource();a.buffer=buf;a.connect(dest);window.started=performance.now();a.start()}
 window.rows=()=>JSON.parse(localStorage.getItem('astra-kids:mobile:practice')||'[]')
 }""")
 t.tap('#start')

 clock=lambda:t.evaluate('()=>performance.now()')
 start=clock();deadline=start+900000
 out=open('tmp/r6-audio/rawlog','w')
 def log(tag,**kw):
  r=dict(t=round((clock()-start)/1000,3),tag=tag,**kw);print(json.dumps(r,ensure_ascii=False),file=out,flush=True)
  if tag!='rows':print(round(r['t'],1),tag,str(kw)[:195],flush=True)
 def snap():return t.evaluate('()=>snap()')
 tasks=json.load(open('mobile/qa/R6-inputs.json'))
 import hashlib
 for a in tasks:
  if 'line' in a:
   a['scheduled']=a.pop('t')
   assert hashlib.sha256(open('tmp/r6-audio/%d.raw'%a['i'],'rb').read()).hexdigest()==a['sha256']
 time.sleep(1)
 k=0; seen=0
 def waitidle(cut=False):
  global seen
  limit=max(clock()+1800,start+(v.get("scheduled", (clock()-start)/1000+8)+1)*1000)
  while clock()<limit:
   s=snap()
   if not s['active']:raise RuntimeError(s['text'])
   if cut and s['playing']:
    time.sleep(.35);return
   if not (s['pending'] or s['playing'] or s['synth']):return
   time.sleep(.12)
 def dump():
  data=t.evaluate('()=>storeRows().slice(0,6)');log('rows',data=data)
  if data:
   a=data[0];print(' ',a.get('txt'),a.get('reply'),a.get('error'),a.get('first'),flush=True)
 while k<len(tasks):
  v=tasks[k%len(tasks)];k+=1
  cut=v.get('line','').startswith('!')
  waitidle(cut)

  dump()
  if 'tap' in v:
   sel='#'+v['tap'];s=snap()
   if t.is_visible(sel):
    t.tap(sel,timeout=4200);log('tap',sel=sel,scene=s['scene']);time.sleep(3.6 if sel=='#tipAction' else 2.5 if sel in ('#grab','#leave') else 1.55)
   else:log('skip',sel=sel,scene=s['scene'])
   continue
  if not cut:time.sleep([.38,.74,.48,.85,.54][k%5])
  if not cut:time.sleep(max(0,v['scheduled']-1-(clock()-start)/1000))
  f=base64.b64encode(open('tmp/r6-audio/%d.raw'%v['i'],'rb').read()).decode()
  s=t.evaluate('f=>{const s=snap();say(f);return s}',f)
  log('say',k=k,clock=s['clock'],scene=s['scene'],playing=s['playing'],previous=(s['latest'] or {}).get('time'),**v)
  if s['playing']:
   while clock()-s['clock']<1500:
    ss=snap()
    if not ss['playing']:break
    time.sleep(.025)
   log('cut',ms=round(ss['clock']-s['clock']),detected=ss['pending'],off=not ss['playing'])
  time.sleep(max(.05,v['d']+.25-(clock()-s['clock'])/1000))
 time.sleep(max(0,(deadline-clock())/1000))
 log('end');waitend=clock()+12000
 while snap()['pending'] and clock()<waitend:time.sleep(.15)
 dump();t.tap('#mic');time.sleep(2);b.close()
