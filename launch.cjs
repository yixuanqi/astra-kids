// Windows: read a Bailian CSV outside the repository. No persistence or key logging.
const fs=require('node:fs'),path=require('node:path'),{spawnSync,spawn}=require('node:child_process')
function fromCSV(file){
 const rows=fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'').split(/\r?\n/).map(s=>s.match(/(?:"(?:[^"]|"")*"|[^,]+)(?=,|$)/g)?.map(v=>v.replace(/^"|"$/g,'')))
 const get=k=>rows.find(r=>r?.[0]===k)?.[1]
 const key=get('apiKey'),id=get('workspaceId')
 if(!/^sk-[\w.-]+$/.test(key||'')||!id||!/^[-a-zA-Z0-9]+$/.test(id)||get('apiHost')!==id+'.cn-beijing.maas.aliyuncs.com')throw new Error('Invalid Beijing key CSV')
 return {key,id}
}
if(require.main===module){
 if(!process.env.DASHSCOPE_API_KEY && process.platform==='win32'){
 const result=spawnSync('powershell.exe',['-NoProfile','-STA','-Command',`[Console]::OutputEncoding=[System.Text.Encoding]::UTF8; Add-Type -AssemblyName System.Windows.Forms; $d=New-Object System.Windows.Forms.OpenFileDialog; $d.Title='Select Bailian CSV (Cancel for browser-only mode)'; $d.Filter='CSV|*.csv|All|*.*'; if($d.ShowDialog() -eq 'OK'){[Console]::WriteLine($d.FileName)}`],{encoding:'utf8'})
 const file=result.stdout?.trim()
 if(file){
 try{
 if(!path.relative(__dirname,file).startsWith('..')&&path.parse(file).root===path.parse(__dirname).root)throw Error()
 const {key,id}=fromCSV(file)
 process.env.DASHSCOPE_API_KEY=key;process.env.DASHSCOPE_WORKSPACE_ID=id
 }catch{console.error('Use the original Beijing API Key CSV outside this project.');process.exit(1)}
 }
 }
 require('./server.cjs')
 if(process.platform==='win32')spawn('explorer.exe',['http://127.0.0.1:8176/'],{env:{SystemRoot:process.env.SystemRoot,PATH:process.env.PATH}})
}
module.exports=fromCSV
