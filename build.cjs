function bundle(shell,three,rocket,space,app,server,license){
 const lib=three.replace(/export\s*\{([^}]+)\};?\s*$/,(_,s)=>'return {'+s.split(',').map(t=>t.trim().split(/\s+as\s+/).reverse().join(':')).join(',')+'}')
 const code='/*'+license+'*/\nconst THREE=(()=>{'+lib+'})();\nconst serverSource='+JSON.stringify(server)+';\nconst cleanHtml="<!doctype html>"+document.documentElement.outerHTML;\n'+[rocket,space,app].join('\n')
 return shell.replace('<!--APP-->',()=>'<script type="module">\n'+code.replace(/<\/script/gi,'<\\/script')+'</script>')
}
const fs=require('fs')
let html=bundle(...['src/shell.html','node_modules/three/build/three.module.min.js','src/rocket.js','src/space.js','src/app.js','server.cjs','node_modules/three/LICENSE'].map(p=>fs.readFileSync(p,'utf8')))
fs.writeFileSync('ASTRA-Kids.html',html)
