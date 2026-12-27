'use strict';
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),path=require('node:path');
const file=process.argv[2]||path.join(__dirname,'../../猫咪蛋糕店/index.html');
const act=fs.readFileSync(path.join(__dirname,'营业操作.js'),'utf8');
const check=fs.readFileSync(path.join(__dirname,'庆典布局.js'),'utf8');
const sizes=[[320,480],[375,615],[390,730],[430,932],[390,539],[400,500],[590,710],[600,689],[600,600],[601,820],[667,375],[844,390],[768,1024],[820,1180],[834,834],[1024,683],[1080,810],[1180,820],[1366,1024]];
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 try{
  const p=await browser.newPage({hasTouch:true,isMobile:true,offline:true,reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(file).href);
  const final=await p.evaluate('(()=>{let i=0;while(!directFinish()&&i++<240){'+act+'}return JSON.stringify(progressData())})()');
  for(const [width,height] of sizes){
    await p.setViewportSize({width,height});
    await p.evaluate(data=>{restore(JSON.parse(data));openShop();remember()},final);
    const row=JSON.parse(await p.evaluate(check));
    console.log(width,height,JSON.stringify(row.sizes),[...new Set(row.warnings)].slice(0,6).join(' | ')||'OK');
    if(row.warnings.length)process.exitCode=1
  }
  if(errors.length)throw Error(errors.join('\n'))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
