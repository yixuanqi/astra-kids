const list=[]
for(const [i,[name,zh]] of [['Earth','地球'],['Moon','月球'],['Mars','火星'],['Jupiter','木星'],['Saturn','土星']].entries()){
 const target=i===1?'the Moon':name
 const push=(type,expected,text)=>list.push({type,expected,text})
 for(const s of [name,zh,name+'!',name+'?',name+'.',zh+'。',name.toLowerCase(),name.toUpperCase()])push('word','fly:'+i,s)
 for(const s of ['Go to ','Fly to ','Take me to ','Show me ','Visit ','Go… to '])push('command','fly:'+i,s+target)
 for(const s of ['I want to see ','Can we visit ','I want to go to ','Let’s fly to ','Could you take me to ','I would like to see '])push('sentence','fly:'+i,s+target+'.')
 for(const s of ['我想去 '+target,'带我飞到 '+target,'Go to '+zh,'我想看看 '+name,'Can we visit '+zh])push('mixed','fly:'+i,s)
 for(const s of ['Me go '+name,'I want '+name,'Fly '+name,'See '+name])push('fragment','fly:'+i,s)
 for(const s of ['I … want … '+target,'Can we … go to '+target,'飞……去 '+name,'Um, take me … to '+target])push('pause','fly:'+i,s)
 for(const s of ['What color is '+target+'?','Why '+name+'?','How big is '+target+'?','为什么要去'+name+'？'])push('question','ask',s)
 for(const s of ['Stop! Not '+target,'Wait! '+name+'?','停一下，不去'+name])push('interrupt','stop',s)
}

const fs=require('node:fs'),assert=require('node:assert/strict')
const app=fs.readFileSync('src/app.js','utf8'),space=fs.readFileSync('src/space.js','utf8')
const decide=new Function(space.slice(space.indexOf('const worlds'),space.indexOf('let current='))+'let current=4;'+app.slice(app.indexOf('function decide'),app.indexOf('function handle'))+'return s=>decide(s,false)[0]')()
assert.equal(list.length,200)
for(let c of list)assert.equal(decide(c.text),c.expected,c.text)
console.log('200 generated text routing cases passed. No ASR scores.')
if(process.argv.includes('--export'))fs.writeFileSync('prompts.json',JSON.stringify(list,null,2))
