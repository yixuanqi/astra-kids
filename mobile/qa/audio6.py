from ctypes import *
import espeakng_loader as loader,subprocess
lib=CDLL(loader.get_library_path())
hz=lib.espeak_Initialize(2,0,loader.get_data_path().encode(),0)
s=[]
@CFUNCTYPE(c_int,POINTER(c_short),c_int,c_void_p)
def cb(p,n,evt):
 if p and n:s.append(string_at(p,n*2))
 return 0
lib.espeak_SetSynthCallback(cb)
lib.espeak_SetParameter(1,138,0)
def say(text,lang):
 s.clear()
 assert lib.espeak_SetVoiceByName(lang.encode())==0
 b=text.encode()
 assert lib.espeak_Synth(b,len(b)+1,0,1,0,1,None,None)==0
 return b''.join(s)
import numpy as np,audioop,json
lib.espeak_SetParameter(3,69,0)
import hashlib,sys
from pathlib import Path
assert sys.version_info[:2]==(3,12)
folder=Path("tmp/r6-audio")
folder.mkdir(exist_ok=True,parents=True)
manifest=json.loads(Path("mobile/qa/R6-inputs.json").read_text())
if "--return" in sys.argv:
 lib.espeak_SetParameter(1,132,0)
 x=np.frombuffer(audioop.ratecv(say(manifest[39]["line"],"en-us"),2,1,hz,16000,None)[0],dtype=np.int16)
 np.clip(x*1.4,-31000,31000).astype(np.int16).tofile(folder/"39.raw")
 sys.exit()
for i,a in enumerate(manifest):
 if "tap" in a:continue
 # Preserve speech engine state before the original on-the-fly correction at index 39.
 line=a['line'] if i!=39 else 'Is that one big ring|950|or lots of little rings?'
 lib.espeak_SetParameter(1,[128,145,134,118,141][i%5],0)
 out=[]
 for part in line.lstrip('!').split('|'):
  if part.isdigit():out.append(np.zeros(int(part)*16,np.int16));continue
  pcm=audioop.ratecv(say(part,'cmn' if ord(part[0])>127 else 'en-us'),2,1,hz,16000,None)[0]
  x=np.frombuffer(pcm,dtype=np.int16);ix=np.where(abs(x)>260)[0]
  x=x[max(0,ix[0]-300):ix[-1]+360];out.append(np.clip(x*1.45,-31500,31500).astype(np.int16))
 if i!=39:np.concatenate(out).tofile(folder/f"{i}.raw")
subprocess.run([sys.executable,__file__,"--return"],check=True)
for a in manifest:
 if "i" in a:
  assert hashlib.sha256((folder/f"{a['i']}.raw").read_bytes()).hexdigest()==a["sha256"],a["i"]
print("Verified all 81 R5 PCM files")
