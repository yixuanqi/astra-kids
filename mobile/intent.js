// Only a complete request can move the ship. Never search free conversation for a destination.
function pilotRequest(input){
 let t=input.toLowerCase().trim().replace(/[’]/g,"'").replace(/\s+/g,' ')
 if(/^等一下[.!。！ ]*$/.test(t))return "等等"
 if(/(?:别|不|没|禁止|停止说|不要|不用|无需|不要再)|\b(?:no|not|never|stop saying|dont|don['’]t|cannot|can't)\b/.test(t))return ''
 t=t.replace(/^我想把它[，,。 ]*(?=turn it around|rotate it|spin it)/,'')
    .replace(/^(请帮我|请你|帮我|请|我想)[，,。 ]*(?=catch |grab |turn |stop[.!。！ ]*$|zoom |fly )/,'')
    .replace(/^(?:抓住|抓一个)[，,。 ]*(?:catch|grab) one[.!。！ ]*$/,'catch one')
    .replace(/^(?:停下|停)[，,。 ]*stop[.!。！ ]*$/,'stop')
    .replace(/^stop (?:the ship|flying)(?: please)?[.! ]*$/,'stop')
 if(/别停|不要|不想|不能|不要|don't|do not|can't|cannot|why|what|which|when|where|\bhow|为什么|怎么|什么|吗|呢|是不是/.test(t))return ''
 t=t.replace(/^(?:(?:hey |okay |ok )?pip|please|请你|帮我|请|我想(?:看清楚一点|开快一点|看近一点)[，。,!])[,，。! ]*/,'').replace(/^(?:can|could|would) (?:we|you) (?:please )?/,'').replace(/[ ,，]*(?:please|一下|吧|呀|啦)?[.!？?。，！ ]*$/,'').trim()
 if(/^(?:stop|wait|pause|freeze|停|停止|等等|停下|暂停|等一等|等一下)$/.test(t))return t==='等一等'?'等等':t
 if(/^(?:(?:go|fly|take me|i want to go|let's go) (?:to )?(?:the )?|visit |show me |(?:带我|我想)?(?:飞到|飞去|去|前往|回到) *)?(?:earth|moon|mars|jupiter|saturn|地球|月球|月亮|火星|木星|土星)$/.test(t))return t.replace(/^前往/,'去').replace(/^回到/,'去')
 if(/^(?:go home|take me home|fly home|回家)$/.test(t))return 'go to earth'
 if(/^(?:fly|go|let's fly|take me) (?:inside|in|through)(?: the rings?)?$|^(?:enter the rings?|(?:飞入|飞进|进入|穿过|穿越)(?:土星的?)?(?:光环|环)|飞进去|进去)$/.test(t))return 'fly inside'
 if(/^(?:catch|grab|pick up) (?:it|one|(?:that |the |a )?(?:ice|piece|ice chunk|piece of ice))$|^(?:抓住|抓取|捉住|抓)(?:它|一个|冰块|一块冰)?$/.test(t))return t
 if(/^(?:turn|switch) (?:on|off) (?:the )?(?:light|flashlight)$|^(?:turn|switch) (?:the )?light (?:on|off)$|^(?:开灯|关灯|打开手电|透光)$/.test(t))return t
 if(/^(?:go |fly )?(?:faster|slower|slowly|slow down|faster now|slowly now|back|closer|inside)$|^(?:release (?:it|the ice)|drop it|let go|let it go|resume|continue|keep going|return|exit|turn (?:it|the ice) around(?: and see the other side)?|spin (?:it|the ice)|rotate (?:it|the ice)|zoom (?:in|out)|look closer|take a closer look|back up|speed up)$/.test(t))return t.replace('let it go','let go').replace('speed up','faster')
 if(/^(?:加速|减速|快一点|慢点|继续|放开|放下|释放|转动|旋转|放大|缩小|靠近|近一点|退远|返回|出去|回到轨道)(?:它|冰块|一点)?$/.test(t))return t
 return ''
}
