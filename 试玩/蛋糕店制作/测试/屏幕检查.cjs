'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const file=process.argv[2]||path.join(__dirname,'../../猫咪蛋糕店/index.html');
const shots=process.argv[3];
const layout=require('node:fs').readFileSync(path.join(__dirname,'逐屏布局.js'),'utf8');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 const errors=[],failures=[];
 try{
  const p=await browser.newPage({viewport:{width:768,height:1024},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  p.setDefaultTimeout(3500);p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(file).href);await p.locator('#startDay').tap();
  const sizes=[[320,480],[320,548],[360,570],[375,610],[390,730],[430,932],[600,820],[600,600],[601,790],[768,1024],[820,1130],[800,968],[834,834],[850,810],[667,375],[844,390],[1024,680],[1180,750],[1366,1024],[1440,812]];
  for(const [w,h] of sizes){
    await p.setViewportSize({width:w,height:h});
    const report=JSON.parse(await p.evaluate(layout));
    if(shots&&[320,390,768,1024].includes(w)){await p.waitForTimeout(160);await p.screenshot({path:path.join(shots,'screen-'+w+'.jpg'),quality:89})}
    if(report.warnings.length)failures.push([w,h,report.warnings]);
    console.log(w+'x'+h,report.n,'个画面',JSON.stringify(report.min),report.warnings.length?'异常 '+report.warnings.length:'OK')
  }
  if(failures.length)console.log(JSON.stringify(failures));
  assert.equal(failures.length,0);assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
