"""Synthetic-only, BILLABLE without quota. Never use a real family profile."""
from pathlib import Path
import sys,os
if 'dry' not in sys.argv and '--live' not in sys.argv:raise SystemExit("Choose dry or --live")
src=Path(os.environ['R7_PCM'])
import json,websockets.sync.client as w,time,subprocess,base64,hashlib
tasks=json.loads(Path('mobile/qa/R7-inputs.json').read_text())
node=subprocess.Popen(['node','mobile/qa/frames7.cjs'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
def js(**kw):
 print(json.dumps(kw),file=node.stdin,flush=True);return json.loads(node.stdout.readline())
def enc(b):return base64.b64encode(b).decode()
def pc(v):
 b=(src/('%d.raw'%v['i'])).read_bytes()
 assert hashlib.sha256(b).hexdigest()==v['sha256']
 return enc(b)
if 'dry' in sys.argv:
 for v in tasks:
  if 'line' in v:
   a=js(x=pc(v),y='',pad=512)
   if len(a)!=1:print(v['i'],len(a))
 print(js(txt='请帮我 Catch one.'));quit()
c={'code':os.environ['CODE']}
def login():
 global s
 pin=os.environ.pop('PIN')
 s=w.connect('wss://astra-kids-flight-test.trustworthysorbet4.chatgpt.site/voice6',open_timeout=22,close_timeout=1,origin='https://astra-kids-flight-test.trustworthysorbet4.chatgpt.site')
 send(route='C',code=c['code'],guardian7=True,ticket=pin,consent=True,persistent=True,warm=True)
 while not recv().get('ready'):pass
def send(**o):s.send(json.dumps(o))
def recv():
 r=json.loads(s.recv(28))
 if r.get('error'):raise RuntimeError(r['error'])
 return r
clock=time.monotonic
def now():return round(clock()-t0,3)
def wait(t):time.sleep(max(0,t-now()))
def log(**kw):print(json.dumps(dict(t=now(),**kw),ensure_ascii=False),flush=True)
def run(i,p=None,base=0,cut=False):
 global last,play,scene
 prompt=p is None
 if cut:send(interrupt=True)
 send(turn=True,planet='Saturn',topic='rings',scene=scene,light=scene in ['glow','cracks'],prompt=prompt)
 if p:
  b=base64.b64decode(p['data'])
  for k in range(0,len(b),2048):
   wait(base+min(p['finish'],max(p['start'],p['end']-len(b)/32+256+k/32))/1000)
   s.send(b[k:k+2048])
  wait(base+p['finish']/1000)
 send(end=True)
 first=None;txt=ans='';audio=bytearray()
 while True:
  r=recv()
  if r.get('audio'):
   if first is None:first=now()
   audio.extend(base64.b64decode(r['audio']))
  txt+=r.get('transcript','');ans+=r.get('text','')
  if r.get('done'):break
 play=first or now();last=bytes(audio)
 action=js(txt=txt)
 log(i=i,scene=scene,txt=txt,ans=ans,action=action,first=round((play-base)*1000-p['end']) if p and first else None,cut=cut,stop=p['start'] if cut else None,ms=len(audio)//48,saved=r['saved7'],logged=r['logged'],**r['usage'])
 if action in ['stop','等一下','等等','停','停下']:scene='paused'
 if action.startswith(('catch','grab')):scene='caught'
 if action in ['go slowly','go slowly now','resume','continue']:scene='inside'
login();t0=clock();last=b'';play=0;scene='orbit'
log(start=True);run(-1)
for n,v in enumerate(tasks):
 if 'tap' in v:
  scene=dict(tipAction='inside',grab='caught',torch='glow',lens='cracks',drop='inside',leave='orbit')[v['tap']]
  log(tap=v['tap'],scene=scene)
  if tasks[n+1]['t']-now()>4:run(-n-1)
  continue
 i=v['i'];cut=v['line'].startswith('!')
 if cut:wait(play+.32)
 else:wait(max(play+len(last)/48000+.1,v['t']-.45))
 offset=max(0,round((now()-play)*24000)*2)
 ref=last[offset:] if cut else last
 pad=128 if cut else 512
 a=js(x=pc(v),y=enc(ref) if cut else '',pad=pad)
 if not cut and js(x='',y=enc(ref),pad=len(ref)//48+512):log(echofail=i)
 base=now()-pad/1000
 log(sample=i,parts=len(a),overlap=len(ref)//48 if cut else 0)
 for p in a:
  wait(base+p['start']/1000)
  try:run(i,p,base,cut and p['start']<len(ref)//48)
  except Exception as e:
   log(error=type(e).__name__,failed=i);s.close();raise
wait(900);log(end=True);s.close();node.terminate()
