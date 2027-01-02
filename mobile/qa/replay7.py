"""Synthetic inputs only. 15 min wall time. Real quota. See R7.md."""
from playwright.sync_api import sync_playwright
import os,sys,json,time,base64
from pathlib import Path
if not os.getenv('PIN') or not os.getenv('CODE') or '--live' not in sys.argv:
 raise SystemExit("Provide a disposable synthetic-only test profile via CODE and PIN and pass --live. Uses real model quota.")
from tempfile import TemporaryDirectory
tmp=TemporaryDirectory()
folder=Path(tmp.name)
pcm=Path(os.environ['R7_PCM'])
out=Path(os.environ['R7_LOG']).open('x')
os.chmod(out.name,0o600)
tasks=json.loads(Path(__file__).with_name("R7-inputs.json").read_text())
import hashlib
for a in tasks:
 if 'line' in a:
  a['scheduled']=a.pop('t')
  if hashlib.sha256((pcm/('%d.raw'%a['i'])).read_bytes()).hexdigest()!=a['sha256']:
   raise ValueError('Audio SHA mismatch for '+str(a['i']))
proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'127.0.0.1'} if os.getenv('HTTPS_PROXY') else None
from pathlib import Path
p=Path('mobile/out/index.html').read_text()
p=p.replace('new T.WebGLRenderer(', 'new (class {constructor(o){this.domElement=o?.canvas||document.createElement("canvas");this.shadowMap={}}setSize(){} setPixelRatio(){} render(s,c){s.updateMatrixWorld();c.updateMatrixWorld()}})(')
i=p.rfind('</script>')
assert i>0
(folder/'index.html').write_text(p[:i]+"""
window.snap=()=>({clock:performance.now(),active,pending:!!pending,playing:sources.length,scene:ringScene(),synth:!!synth?.speaking,latest:rows[0],text:$('state').textContent})
window.storeRows=()=>rows
window.echoes=0
const realStart=AudioBufferSourceNode.prototype.start
AudioBufferSourceNode.prototype.start=function(...a){
 if(this.context===ctx&&this.buffer?.sampleRate===24000){
  let tap=ctx.createGain(),delay=ctx.createDelay()
  tap.gain.value=0.10;delay.delayTime.value=.112
  this.connect(tap);tap.connect(delay);delay.connect(node);window.echoes++;this.addEventListener("ended",()=>setTimeout(()=>{tap.disconnect();delay.disconnect()},300),{once:true})
 }
 return realStart.apply(this,a)
}
"""+p[i:])

with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--disable-gpu','--disable-webgl','--disable-software-rasterizer','--disable-gpu-watchdog','--disable-dev-shm-usage','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'],proxy=proxy)
 t=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,device_scale_factor=0.65)
 t.set_default_timeout(60000)
 t.on('pageerror',lambda e:print('error',str(e)[:125]))
 t.on('console',lambda e:print(e.text[:160]) if e.type=='error' else None)
 from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
 from functools import partial
 from threading import Thread
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=folder))
 Thread(target=server.serve_forever,daemon=True).start()
 t.add_init_script("""const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=fn=>setTimeout(()=>raf(fn),75)""")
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
 t.locator('#audioOpt summary').click();t.check('#record7');t.fill('#pin7',os.environ['PIN'])
 t.tap('#start')

 clock=lambda:t.evaluate('()=>performance.now()')
 start=clock();deadline=start+900000

 def log(tag,**kw):
  r=dict(t=round((clock()-start)/1000,3),tag=tag,**kw);print(json.dumps(r,ensure_ascii=False),file=out,flush=True)
  if tag!='rows':print(round(r['t'],1),tag,str(kw)[:195],flush=True)
 def snap():return t.evaluate('()=>snap()')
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
  f=base64.b64encode((pcm/('%d.raw'%v['i'])).read_bytes()).decode()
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
 log('end',echoes=t.evaluate('()=>echoes'));waitend=clock()+12000
 while snap()['pending'] and clock()<waitend:time.sleep(.15)
 dump();t.tap('#mic');time.sleep(2);b.close()
