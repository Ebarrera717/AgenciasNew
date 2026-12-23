const fs=require('fs');(async()=>{const b=await require('puppeteer').launch({headless:true,executablePath:'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'})
try{const p=await b.newPage()
const names=fs.readdirSync('public/manual').filter(x=>!x.startsWith('MAE')||['MAE-07.webp','MAE-23.webp'].includes(x))
for(let i=0;i<names.length;i+=8){await p.setViewport({width:1200,height:600})
await p.setContent('<body style="margin:0;display:grid;grid-template-columns:1fr 1fr;align-items:start">'+names.slice(i,i+8).map(x=>'<div>'+x+'<img style="width:600px;display:block" src="data:image/webp;base64,'+fs.readFileSync('public/manual/'+x).toString('base64')+'"></div>').join(''))
await p.screenshot({path:'manual-ref'+i+'.png',fullPage:true})}
}finally{await b.close()}})()
