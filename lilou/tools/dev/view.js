// node view.js "m=otter" sortie.png
const {chromium}=require('playwright');(async()=>{const [q,out]=process.argv.slice(2);const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1700,height:1200}});
p.on('console',m=>{const t=m.text();if(!/GPU stall|swiftshader/i.test(t))console.log(t.slice(0,1500))});p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('http://localhost:8123/tools/dev/viewer.html?'+q);try{await p.waitForFunction(()=>document.title=='ok',null,{timeout:50000})}catch(e){console.log('timeout')}
await (await p.$('canvas')).screenshot({path:out});await b.close()})()
