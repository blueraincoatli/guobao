'use strict';
// 原始动作帧按 60Hz 对战节拍使用。把非待机姿势做成超分序列，再按透明边界紧排，避免 8×7 整张翻倍占用显存。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'../../../.cache/mobile-qa/node_modules/playwright');
const actorDir=path.resolve(__dirname,'../../flow-v1/three-lab/assets/fighters-v2');
const out=path.join(actorDir,'motion2x');
const tool=path.resolve(process.argv[2]),scratch=path.resolve(process.argv[3]);
const idle=[0,0,0,0,0,0,0,0];
const machine=[...idle,0,1,1,2,3,3,0,0,0,13,12,12,13,4,0,0,0,4,8,9,9,15,15,15,0,4,5,6,7,4,1,0,0,8,9,10,11,8,4,0,0,8,13,13,4,0,12,8];
const person=[...idle,...Array.from({length:48},(_,i)=>i+1)];
// 进攻从第一张蓄力开始，三条进攻轨的 0 位都使用公共拳架。最后一格反应从未单独取用。
for(const k of [8,32,40,55])person[k]=0;
function name(i){return ('000'+i).slice(-3)+'.png'}
async function render(browser,id){
 const page=await browser.newPage();
 try{
 fs.mkdirSync(scratch,{recursive:true});
 const work=fs.mkdtempSync(path.join(scratch,id+'-'));
 const rgbDir=path.join(work,'color'),inDir=path.join(work,'original'),hdDir=path.join(work,'hd');
 fs.mkdirSync(rgbDir,{recursive:true});fs.mkdirSync(inDir,{recursive:true});fs.mkdirSync(hdDir,{recursive:true});
 const order=['hongling','linghao'].includes(id)?machine:person;
 const unique=Array.from(new Set(order));
 const original=path.join(actorDir,id+'.webp');
 const rects=await page.evaluate(async({data,indices})=>{
  const image=new Image();image.src='data:image/webp;base64,'+data;await image.decode();
  const c=document.createElement('canvas');c.width=c.height=448;
  const g=c.getContext('2d',{willReadFrequently:true});
  return indices.map(n=>{
    g.clearRect(0,0,448,448);g.drawImage(image,n%8*448,Math.floor(n/8)*448,448,448,0,0,448,448);
    let x=448,y=448,r=0,b=0;
    const v=g.getImageData(0,0,448,448).data;
    for(let j=0;j<448;j++)for(let i=0;i<448;i++)if(v[(j*448+i)*4+3]>10){
      x=Math.min(x,i);r=Math.max(r,i);y=Math.min(y,j);b=Math.max(b,j);
    }
    if(r<=x||b<=y)throw Error('空姿势 '+n);
    x=Math.max(0,x-3);y=Math.max(0,y-3);r=Math.min(448,r+4);b=Math.min(448,b+4);
    return {x,y,w:r-x,h:b-y,png:c.toDataURL().split(',')[1]};
  });
 },{data:fs.readFileSync(original).toString('base64'),indices:unique.map(n=>order.indexOf(n))});
 for(let i=0;i<rects.length;i++){
  const frame=rects[i];fs.writeFileSync(path.join(inDir,name(i)),Buffer.from(frame.png,'base64'));delete frame.png;
 }
 // 单独保留透明通道。部分显卡上的视频模型不能直接接收 RGBA。
 execFileSync('ffmpeg',['-v','error','-nostdin','-y','-framerate','30','-start_number','0','-i',path.join(inDir,'%03d.png'),'-pix_fmt','rgb24','-compression_level','1','-start_number','0',path.join(rgbDir,'%03d.png')],{windowsHide:true});
 execFileSync(tool,['-i',rgbDir,'-o',hdDir,'-s','2','-n','realesr-animevideov3','-m',path.join(path.dirname(tool),'models'),'-j','2:2:2','-t','384','-f','png'],{windowsHide:true,stdio:'pipe',timeout:95000});
 let best=null;
 // 每格间隔四个物理像素，避免双线性采样串格。最大单边 4096。
 for(const scale of [2,1.9375,1.875,1.8125,1.75,1.6875,1.625]){
 for(let width=1904;width<=4096;width+=16){
   let shelves=[],height=0;
   const frames=[];
   for(const i of unique.map((_,i)=>i).sort((a,b)=>rects[b].h-rects[a].h)){
     const {x,y,w,h}=rects[i],pw=Math.ceil(w*scale)+4,ph=Math.ceil(h*scale)+4;
     let row=shelves.find(row=>row.end+pw<=width&&row.height>=ph);
     if(!row){row={top:height,end:0,height:ph};shelves.push(row);height+=ph}
     frames[i]=[row.end+2,row.top+2,x,y,w,h,pw-4,ph-4];row.end+=pw;
   }
   if(height<=4096&&(!best||best.width*best.height>width*height))best={width,height,frames,scale};
 }
 if(best)break;
 }
 if(!best)throw Error('图集过大 '+id+' '+JSON.stringify(rects));
 const {width,height,frames}=best;
 await page.evaluate(({width,height})=>{
  window.atlas=document.createElement('canvas');atlas.width=width;atlas.height=height;
 },{width,height});
 for(let i=0;i<rects.length;i++){
  const filename=path.join(hdDir,name(i));
  await page.evaluate(async({box,png,alpha})=>{
   const img=new Image();img.src='data:image/png;base64,'+png;await img.decode();
   if(img.width!==896||img.height!==896)throw Error('分辨率异常');
   const g=atlas.getContext('2d',{willReadFrequently:true}),[sx,sy,x,y,w,h,dw,dh]=box;
   const mask=new Image();mask.src='data:image/png;base64,'+alpha;await mask.decode();
   g.imageSmoothingQuality='high';g.save();
   g.beginPath();g.rect(sx,sy,dw,dh);g.clip();
   g.drawImage(img,x*2,y*2,w*2,h*2,sx,sy,dw,dh);
   g.globalAlpha=.22;g.drawImage(mask,x,y,w,h,sx,sy,dw,dh);
   g.globalAlpha=1;g.globalCompositeOperation='destination-in';
   g.drawImage(mask,x,y,w,h,sx,sy,dw,dh);g.restore();
   const px=g.getImageData(sx,sy,dw,dh).data;
   let clear=0,solid=0;
   for(let k=3;k<px.length;k+=4){if(px[k]<25)clear++;if(px[k]>215)solid++}
   if(clear<.1*w*h||solid<.25*w*h)throw Error('动作透明通道异常');
  },{box:frames[i],alpha:fs.readFileSync(path.join(inDir,name(i))).toString('base64'),png:fs.readFileSync(filename).toString('base64')});
 }
 const payload=await page.evaluate(()=>atlas.toDataURL('image/webp',.905).split(',')[1]);
 const bytes=Buffer.from(payload,'base64');
 fs.writeFileSync(path.join(out,id+'.webp'),bytes);
 const data={width,height,frames:order.map(n=>frames[unique.indexOf(n)])};
 assert.equal(data.frames.length,56);fs.writeFileSync(path.join(out,id+'.json'),JSON.stringify(data)+'\n');
 console.log(id,best.scale,unique.length,width,height,Math.round(width*height/262144)+' MiB',bytes.length+' bytes');
 }finally{await page.close()}
}
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({channel:'chrome'});
 try{
  const ids=process.argv.slice(4);
  for(const id of ids.length?ids:['lishan','youzhun','baici','linjin','hongling','linghao']){
   assert(/^(?:linjin|baici|youzhun|lishan|hongling|linghao)$/.test(id));
   await render(b,id);
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
