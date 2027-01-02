"""Replay synthetic clips through the local ASTRA browser, with explicit cloud opt-in."""
import base64
import json
import os
from pathlib import Path
import sys
import time
from playwright.sync_api import sync_playwright

if len(sys.argv)!=3 or sys.argv[2]!='--send-synthetic-to-bailian':
    sys.exit('Usage: python browser-replay.py PCM_DIRECTORY --send-synthetic-to-bailian')
clips=[(Path(sys.argv[1])/f'{i}.pcm').read_bytes() for i in range(7)]
if any(not c or len(c)%2 or len(c)>416000 for c in clips):
    sys.exit('Expected 16 kHz mono PCM16 LE up to 13 seconds')
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),
        args=['--enable-unsafe-swiftshader','--use-fake-ui-for-media-stream'])
    page=browser.new_page(viewport={'width':780,'height':560})
    page.goto('http://127.0.0.1:8176/')
    page.wait_for_selector('#nav button')
    page.evaluate("""()=>{
      const c=new AudioContext({sampleRate:16000}),dest=c.createMediaStreamDestination()
      navigator.mediaDevices.getUserMedia=async()=>{await c.resume();return dest.stream}
      window.say=s=>{
        const samples=new Int16Array(Uint8Array.from(atob(s),ch=>ch.charCodeAt(0)).buffer)
        const buf=c.createBuffer(1,samples.length,16000)
        buf.getChannelData(0).set(Float32Array.from(samples,x=>x/32768))
        const a=c.createBufferSource()
        a.buffer=buf;a.connect(dest);window.started=performance.now();a.start()
      }
      window.rows=()=>JSON.parse(localStorage.getItem('astra-kids:m1:practice')||'[]')
    }""")
    page.click('#mic')
    page.wait_for_function("document.querySelector('#route').value==='C'")
    page.check('#agree')
    page.check('#save')
    page.uncheck('#auto')
    page.click('#start')
    for index in [0,4,1,2,3,5,6]:
        count=page.evaluate('rows().length')
        if index==4:
            page.click('footer button:last-child')
        else:
            time.sleep(4.5)
        page.evaluate('s=>say(s)',base64.b64encode(clips[index]).decode())
        cut=None
        if index==4:
            page.wait_for_function("!document.querySelector('#trip').textContent",timeout=7000)
            cut=round(page.evaluate('performance.now()-started'))
        for _ in range(120):
            time.sleep(.4)
            rows=page.evaluate('rows()')
            if len(rows)>count and (rows[0].get('error') or rows[0].get('reply')):
                break
        else:
            sys.exit(f'Timeout for clip {index}')
        row=rows[0]
        print(json.dumps(dict(index=index,flightEndMs=cut,rowsAdded=len(rows)-count,**row),
                         ensure_ascii=False),flush=True)
        if row.get('error'):
            sys.exit('Voice test stopped on service error')
    page.click('#mic')
    browser.close()
