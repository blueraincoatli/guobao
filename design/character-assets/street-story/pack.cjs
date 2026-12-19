'use strict';
// 源图按动作从左到右，行依次为直拳、角色技、重击、受击与取胜。像素坐标以两张 1254 方图为准。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('../../../.cache/mobile-qa/node_modules/playwright');
const out=path.resolve(__dirname,'../../flow-v1/three-lab/assets/fighters-v2');
const cell=448;
// 选角、战绩与减少动态效果时共用同一张透明立绘。
async function portrait(url){
  const img=new Image();img.src=url;await img.decode();
  const canvas=document.createElement('canvas');
  canvas.height=1024;canvas.width=Math.round(img.width*canvas.height/img.height);
  const g=canvas.getContext('2d');g.imageSmoothingQuality='high';
  g.drawImage(img,0,0,canvas.width,canvas.height);
  return canvas.toDataURL('image/webp',.92).split(',')[1];
}
const spec={
  hongling:{name:'红绫',tint:'#fa735e',h:.966,unit:302,split:[0,316,622,926,1254],
    names:['探针直拳','剪线高踢','俯冲钩拳'],targets:['head','head','body'],angles:[-4,-28,33],
    hit:[[646,105],[638,365],[647,804]]},
  linghao:{name:'零号',tint:'#9fdefb',h:1.077,unit:271,split:[0,303,617,923,1254],
    names:['活塞重拳','冲压上勾','双锤落闸'],targets:['body','lift','smash'],angles:[-1,-44,54],
    hit:[[632,99],[666,342],[673,883]]}
};
const clips={
  idle:[0,0,0,0,0,0,0,0],base:[0,1,1,2,3,3,0,0],hit:[0,13,12,12,13,4,0,0],
  win:[0,4,8,9,9,15,15,15],second:[0,4,5,6,7,4,1,0],third:[0,8,9,10,11,8,4,0],
  react:[0,8,13,13,4,0,12,8]
};
async function render({url,id,ref,cell,clips}){
  const img=new Image();img.src=url;await img.decode();
  if(img.width!==1254||img.height!==1254)throw Error('动作源图尺寸变化');
  const sheet=document.createElement('canvas');sheet.width=sheet.height=1254;
  const g=sheet.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);
  const px=g.getImageData(0,0,1254,1254),bits=px.data;
  const alpha=(x,y)=>bits[4*(x+y*1254)+3];
  const parts=[];
  for(let k=0;k<16;k++){
    const row=k>>2,col=k%4;
    const [x0,x1]=[0,315,621,944,1254].slice(col,col+2);
    const [y0,y1]=ref.split.slice(row,row+2);
    let l=x1,t=y1,r=x0,b=y0;
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(alpha(x,y)>120){
      l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
    }
    let a=r,z=l;
    for(let y=b-13;y<=b;y++)for(let x=l;x<=r;x++)if(alpha(x,y)>151){a=Math.min(a,x);z=Math.max(z,x)}
    if(a>=z||r-l<125||b-t<132)throw Error(id+' 错帧 '+k);
    const center=(a+z)/2;
    const scale=370/ref.unit, w=Math.round((r-l+3)*scale),h=Math.round((b-t+3)*scale);
    const left=Math.min(cell-w-3,Math.max(3,Math.round(224-(center-l+1)*scale)));
    const top=418-h,anchor=left+(center-l+1)*scale;
    if(top<0||left<0||left+w>cell)throw Error('动作越界 '+k);
    const meta=[anchor,417,370,(a-center)/ref.unit,(z-center)/ref.unit,(l-center)/ref.unit,(r-center)/ref.unit,(b-t)/ref.unit].map(v=>+v.toFixed(4));
    parts.push({src:[Math.max(x0,l-1),Math.max(y0,t-1),r-l+3,b-t+3],dest:[left,top,w,h],meta,center,b});
  }
  // 去掉分帧边缘的低透明度噪点，保留黑色勾线。
  for(let i=3;i<bits.length;i+=4)bits[i]=Math.max(0,Math.min(255,(bits[i]-80)*1.52));
  g.putImageData(px,0,0);
  const canvas=document.createElement('canvas');canvas.width=8*cell;canvas.height=7*cell;
  const ctx=canvas.getContext('2d');ctx.imageSmoothingQuality='high';
  const keys={},order=['base','second','third'],attacks={};
  Object.entries(clips).forEach(([name,frames],row)=>{
    const poses=frames.map((k,i)=>{
      const {src,dest,meta}=parts[k];
      ctx.drawImage(sheet,...src,i*cell+dest[0],row*cell+dest[1],...dest.slice(2));
      return meta;
    });
    keys[name]={row,poses};
    if(!order.includes(name))return;
    const n=order.indexOf(name),part=parts[frames[3]],point=ref.hit[n];
    attacks[name]={pose:3,target:ref.targets[n],angle:ref.angles[n],at:[(point[0]-part.center)/ref.unit,(point[1]-part.b)/ref.unit].map(v=>+v.toFixed(3))};
  });
  return {parts,actor:{name:ref.name,h:ref.h,dir:-1,tint:ref.tint,order,names:ref.names,attacks,keys},data:canvas.toDataURL('image/webp',.92).split(',')[1]};
}
(async()=>{
 const b=await chromium.launch({channel:'chrome'}),manifest={size:cell,actors:{}};
 try{
  const page=await b.newPage();
  const stand='data:image/png;base64,'+fs.readFileSync(path.join(__dirname,'linghaoOlive.png')).toString('base64');
  const art=await page.evaluate(portrait,stand);
  fs.writeFileSync(path.resolve(__dirname,'../../flow-v1/assets/street/linghao.webp'),Buffer.from(art,'base64'));
  for(const [id,ref] of Object.entries(spec)){
    const url='data:image/png;base64,'+fs.readFileSync(path.join(__dirname,id+'Story.png')).toString('base64');
    const {parts,actor,data}=await page.evaluate(render,{url,id,ref,cell,clips});
    manifest.actors[id]=actor;
    console.log(id,parts[0],actor.attacks,'bytes',Math.round(data.length*.75));
    assert(Object.values(actor.attacks).every(a=>a.at[0]<-.1 && a.at[1]<0));
    fs.writeFileSync(path.join(out,id+'.webp'),Buffer.from(data,'base64'));
  }
  fs.writeFileSync(path.join(__dirname,'base.json'),JSON.stringify(manifest));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
