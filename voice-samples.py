# Offline fixture generation. Requires espeakng-loader 0.2.4 and ffmpeg.
import sys
from pathlib import Path
from ctypes import *
output=Path(sys.argv[1])
output.mkdir(parents=True,exist_ok=False)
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
phrases=[['Go to Mars.'],['我想去','the Moon.'],['带我去','Jupiter.'],['Why is Mars red?'],['Stop!'],['靠近一点'],['I want','to go to Saturn.']]
if '--short' in sys.argv:
 phrases=[[w] for w in ('Stop!','Pause.','Mars.','Moon.','Wait!','停一下','Go.')]
for i,parts in enumerate(phrases):
 pcm=(b'\0\0'*int(hz*(.65 if i==6 else .06))).join(say(x,'cmn' if ord(x[0])>127 else 'en-us') for x in parts)
 out=subprocess.run(['ffmpeg','-loglevel','error','-f','s16le','-ar',str(hz),'-i','-','-ar','16000','-f','s16le','-'],input=pcm,stdout=subprocess.PIPE,check=True).stdout
 (output/f'{i}.pcm').write_bytes(out)
 print(i,len(out)/32000)
