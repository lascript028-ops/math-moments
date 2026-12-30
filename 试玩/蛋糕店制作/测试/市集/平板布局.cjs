'use strict';
const {chromium}=require('playwright');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const root=process.argv[2]||path.resolve(__dirname,'../../../猫咪蛋糕店');
const injection=['营业操作.js','逐屏检查.js'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n');
(async()=>{
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 try{
  const p=await b.newPage({hasTouch:true,reducedMotion:'reduce',isMobile:true});
  p.on('pageerror',e=>{console.error(e.message);process.exitCode=1});
  await p.goto(pathToFileURL(path.join(root,'市集选关试玩.html')).href);
  await p.addScriptTag({content:injection});
  await p.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important}'});
  const sizes=process.argv[3]?process.argv[3].split(',').map(s=>s.split('x').map(Number)):[[1024,768],[768,1024],[1180,820],[820,1180],[1024,630],[390,750]];
  for(const [width,height] of sizes){
    await p.setViewportSize({width,height});
    const report=await p.evaluate(()=>measure11());console.log(JSON.stringify(report));
    if(report.warnings.length)process.exitCode=1
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
