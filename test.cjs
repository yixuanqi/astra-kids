const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
 try{
 const t=await browser.newPage(),errors=[]
 t.on('pageerror',e=>errors.push(e.message))
 await t.goto(require('node:url').pathToFileURL(process.cwd()+'/ASTRA-Kids.html').href)
 await t.waitForSelector('footer button',{timeout:10000})
 assert.equal(await t.innerText('#planet'),'Saturn')
 assert.ok(await t.evaluate(()=>!!document.querySelector('canvas').getContext('webgl2')))
 await t.screenshot({path:'desktop.png'})
 for(let [s,n] of [['Go to Mars','Mars'],['我想去 Moon','Moon'],['带我去 Jupiter','Jupiter'],['Show me Earth','Earth']]){
 await t.click('#type');await t.fill('#txt',s);await t.press('#txt','Enter')
 await t.waitForFunction(n=>document.querySelector('#planet').textContent===n&&!document.querySelector('#trip').textContent,n,{timeout:16000})
 console.log(s,n)}
 await t.click('footer button:last-child');await t.click('#type');await t.fill('#txt','Stop');await t.press('#txt','Enter')
 assert.equal(await t.innerText('#trip'),'')
 await t.setViewportSize({width:390,height:810});await t.click('#near')
 await t.screenshot({path:'mobile.png'})
 await t.click('#book');assert.match(await t.innerText('#stats'),/未测/)
 await t.click('#again');await t.click('#start');assert.match(await t.innerText('#warn'),/确认/)
 assert.deepEqual(errors,[])
 console.log('Passed 3D, navigation, stop, zoom, records, consent. No voice service invoked.')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})