'use strict';
// 将本机字体栅格化为印刷贴花，不在发行包中分发系统字体。
const fs=require('node:fs'),path=require('node:path');
(async()=>{
 const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE});
 try{
  const page=await browser.newPage();
  const assets=await page.evaluate(()=>{
   let seed=90817;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
   const outputs={};
   const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')];};
   const erode=(ctx,w,h,count)=>{ctx.save();ctx.globalCompositeOperation='destination-out';for(let i=0;i<count;i++){ctx.globalAlpha=.2+rnd()*.65;ctx.fillRect(rnd()*w,rnd()*h,.5+rnd()*3,.5+rnd()*2);}for(let i=0;i<18;i++){const x=rnd()*w,y=rnd()*h;ctx.strokeStyle='#000';ctx.lineWidth=.3+rnd()*1.5;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+12+rnd()*48,y-2-rnd()*5);ctx.stroke();}ctx.restore();};
   {
    const [c,g]=canvas(3072,384);g.fillStyle='#727577';g.fillRect(22,26,1000,325);g.fillStyle='#111315';g.font='900 340px "Arial Black", Arial, sans-serif';g.fillText('BUS',40,310,950);
    g.fillStyle='#c1c3c3';g.font='900 310px "Arial Black", Arial, sans-serif';g.fillText('03',2600,316);g.font='900 58px Arial, sans-serif';g.fillText('SHARED INTERFACE ARRAY',1110,86);
    g.font='500 21px Arial, sans-serif';const lines=['GUOBAO / MODULAR SYSTEMS DIVISION','15 PORTS. THREE LANES. ONE SHARED BUS.','ISOLATE THE LOAD BEFORE SERVICING.','CHECK CONTACTS / LOCKS / RETURN PATH.','FIELD REPAIRS RECORDED BY THE OPERATOR.','REV. 03  /  SERVICE ACCESS  /  2076'];lines.forEach((line,i)=>g.fillText(line,1114,135+i*29));
    g.fillStyle='#858887';for(let i=0;i<75;i++){const x=2310+i*3.1;g.fillRect(x,74,1+(i%3),130);}g.font='bold 22px Arial';g.fillText('GB-03 / 015',2305,243);
    g.strokeStyle='#b2b4b5';g.lineWidth=2;g.strokeRect(1104,28,1430,314);g.fillStyle='#959898';g.fillRect(1115,321,1380,2);
    erode(g,c.width,c.height,18000);g.save();g.globalCompositeOperation='destination-out';g.fillRect(1015,0,20,384);g.fillRect(2039,0,20,384);g.restore();outputs['frame-print.png']=c.toDataURL();
   }
   {
    const [c,g]=canvas(1024,1024);g.fillStyle='#b3b6b5';g.font='900 430px "Arial Black",Arial,sans-serif';g.fillText('I/O',28,360,960);g.font='bold 52px Arial';g.fillText('SERVICE / 07',34,457);g.font='24px Arial';
    ['LOCAL CONTROL MODULE','DISCONNECT BEFORE REMOVAL','INSPECT SEALS AND CONTACTS','GB / FIELD SERVICE / REV.03'].forEach((s,i)=>g.fillText(s,36,520+i*40));
    for(let i=0;i<65;i++)g.fillRect(45+i*12,743,2+i%4,117);
    g.font='bold 36px Arial';g.fillText('0714 - 03 - 02',40,924);g.lineWidth=3;g.strokeStyle='#989c9d';g.strokeRect(16,16,990,990);
    erode(g,c.width,c.height,13000);outputs['module-print.png']=c.toDataURL();
   }
   {
    const [c,g]=canvas(768,768);g.fillStyle='#c7c8c1';g.font='600 350px STXingkai, KaiTi, serif';g.textAlign='center';g.save();g.translate(384,374);g.rotate(-.13);g.fillText('过',-90,-25);g.fillText('保',105,250);g.restore();g.fillStyle='#693e30';g.fillRect(576,598,110,116);g.fillStyle='#c5aaa0';g.font='bold 39px KaiTi,serif';g.fillText('返修',632,646);g.fillText('勿拆',632,690);erode(g,768,768,18000);outputs['calligraphy-print.png']=c.toDataURL();
   }
   {
    const [c,g]=canvas(640,800),sx=640/1.66,sz=800/2.08;
    const line=(x,y,dx,dy,alpha,color)=>{g.strokeStyle=color;g.globalAlpha=alpha;g.lineWidth=.3+rnd()*.8;g.beginPath();g.moveTo(x,y);g.lineTo(x+dx,y+dy);g.stroke();};
    for(let i=0;i<120;i++){const side=rnd()<.5?-1:1,x=(.83+side*(.72+rnd()*.10))*sx,y=rnd()*800;line(x,y,(rnd()-.5)*8,2+rnd()*22,.12+rnd()*.3,'#a1a5a7');}
    for(let i=0;i<55;i++){const x=rnd()*640,y=rnd()<.5?rnd()*50:750+rnd()*50;line(x,y,2+rnd()*22,(rnd()-.5)*6,.1+rnd()*.25,'#93999c');}
    g.globalAlpha=1;
    for(const dx of [-.792,.792])for(const dz of [-.86,.86]){const x=(dx+.83)*sx,y=(dz+1.04)*sz;for(let i=0;i<300;i++){const a=rnd()*Math.PI*2,r=rnd()*18;g.fillStyle=i%3?'#583927':'#805034';g.globalAlpha=rnd()*.4;g.fillRect(x+Math.cos(a)*r,y+Math.sin(a)*r,1+rnd()*3,1+rnd()*3);}for(let i=0;i<30;i++)line(x+(rnd()-.5)*30,y+(rnd()-.5)*30,rnd()*12,rnd()*2,rnd()*.55,'#93999c');}
    g.globalAlpha=1;outputs['rim-wear.png']=c.toDataURL();
   }
   {
    const [c,g]=canvas(1024,1024);for(let i=0;i<15;i++){const x=i%4*256,y=Math.floor(i/4)*256;g.fillStyle='#abadab';g.font='900 84px Arial,sans-serif';g.fillText(String(i+1).padStart(2,'0'),x+12,y+92);g.font='bold 21px Arial';g.fillText('PORT / GB-03',x+12,y+137);g.font='14px Arial';g.fillText('CHECK LOCK BEFORE LOAD',x+12,y+176);for(let k=0;k<38;k++)g.fillRect(x+12+k*5,y+195,1+k%2,34);}erode(g,1024,1024,8000);outputs['port-serials.png']=c.toDataURL();
   }
   return outputs;
  });
  const out=path.resolve(__dirname,'../../flow-v1/three-lab/marks');fs.mkdirSync(out,{recursive:true});
  for(const [name,url] of Object.entries(assets)){const bytes=Buffer.from(url.split(',')[1],'base64');fs.writeFileSync(path.join(out,name),bytes);console.log(name+': '+bytes.length+' bytes');}
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
