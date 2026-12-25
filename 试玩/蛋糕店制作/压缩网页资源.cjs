'use strict';
// 仅做网页格式转换，保留原画的尺寸、透明通道和贴图间距。已随源代码附转换结果。
const path=require('node:path'),fs=require('node:fs');
const sharp=require('sharp');
const inputs={
  counter:'店面.png',kitten:'../制作/粥粥和蛋糕.png',cakes:'客人和巧克力.png',
  flavors:'六种新口味.png',friends:'四位新客人.png',window:'开张.png'
};
(async()=>{
 const dir=path.join(__dirname,'webp');fs.mkdirSync(dir,{recursive:true});
 for(const [tag,source] of Object.entries(inputs)){
   const input=sharp(path.join(__dirname,source));
   const meta=await input.metadata();
   const result=await input.webp({quality:88,alphaQuality:98,effort:5}).toFile(path.join(dir,tag+'.webp'));
   if(meta.width!==result.width||meta.height!==result.height||meta.hasAlpha!==(result.channels===4))throw Error('尺寸或通道不符');
   console.log(tag,result.width,result.height,result.size)
 }
})().catch(e=>{console.error(e);process.exitCode=1});
