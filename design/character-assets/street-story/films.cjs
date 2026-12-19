'use strict';
// 30 fps。按画幅分别合成镜头，每次预渲染只用一张原画和一组动作。
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('../../../.cache/mobile-qa/node_modules/playwright');
const {encode}=require('./encode.cjs');
const dir=path.resolve(__dirname,'../../flow-v1/three-lab/assets/knockout');
const samples=48000;
function audio(n,isRed,win){
  const pcm=Buffer.alloc(n*6400);
  let seed=win?839:273;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1};
  const pi=2*Math.PI;
  let lo=0,hi=0;
  for(let i=0;i<n*1600;i++){
    const time=i/samples,r=rand();lo=.885*lo+.115*r;hi=.54*hi+.46*r;
    const t=time-19/30,v=time-1.44;
    let x=.08*Math.sin(pi*(isRed?76:49)*time)+.075*lo;
    // 验保机扫描两次，零号用低频活塞上膛。
    for (const a of [time-.02,time-.27]){
      if(a>0) x+=Math.exp(-a*19)*(.13*Math.sin(pi*(isRed?1180:217)*a)+.24*hi);
    }
    if(t<0)x+=(.6*hi+lo)*Math.exp(7*t)+.12*Math.sin(pi*(isRed?410:153)*(time+.52*time*time))*Math.exp(t*3);
    if(t>=0){
      x+=(.88*Math.sin(pi*(48*t+.92*(1-Math.exp(-65*t))))+.7*lo)*Math.exp(-5.2*t);
      x+=hi*1.3*Math.exp(-12*t);
      for(const f of [203,631,1278,2053])x+=.078*Math.sin(pi*f*t*(isRed?1.64:.8))*Math.exp(-4*t);
      for(const delay of [.09,.22,.33,.48,.55])if(t>delay)x+=.38*hi*Math.exp(-32*(t-delay));
    }
    if(v>0){
      x+=.28*(Math.sin(pi*(isRed?116:63)*v)+lo)*Math.exp(-6*v);
      if(win)for(const f of [147,220,293.7])x+=.11*Math.sin(pi*f*v)*Math.exp(-1.65*v);
      else x+=.1*Math.sin(pi*(isRed?615:230)*(v-.34*v*v))*Math.exp(-2.55*v);
    }
    x=.7*Math.tanh(x)*Math.min(1,time*95,Math.max(0,(n/30-time)*4));
    const pan=.11*Math.sin(pi*time*.6);
    pcm.writeInt16LE(Math.round(x*(1-pan)*32767),4*i);pcm.writeInt16LE(Math.round(x*(1+pan)*32767),4*i+2);
  }
  return pcm;
}
async function studio({art,sprites,red}){
  const image=async(url)=>{const i=new Image();i.src=url;await i.decode();return i};
  const [plate,poses]=await Promise.all([image(art),image(sprites)]);
  const screen=document.createElement('canvas'),g=screen.getContext('2d',{alpha:false});
  const rng=i=>{const v=Math.sin(13.733*i+7.45)*43758.54;return v-Math.floor(v)};
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b));
  const color=red?'#ff6554':'#85eaff';
  window.frame=({i,phone,win})=>{
    const W=phone?720:1120,H=phone?1280:640;
    if(screen.width!==W||screen.height!==H){screen.width=W;screen.height=H}
    g.globalAlpha=1;g.fillStyle='#0c1218';g.fillRect(0,0,W,H);
    const flash=(a,c='#feead0')=>{g.fillStyle=c;g.globalAlpha=clamp(a);g.fillRect(0,0,W,H);g.globalAlpha=1};
    const focus=red?[[.294,.51],[.46,.37],[.4,.34],[.493,.53]]:[[.461,.48],[.55,.45],[.60,.37],[.55,.48]];
    function shot(k,y,h,z,offset=0,shake=0){
      const scale=Math.max(W/756,h/500)*z;
      const w=W/scale,dh=h/scale;
      const sx=clamp(focus[k][0]*756-w*.5+offset+shake*(rng(i)-.5),0,756-w);
      const sy=clamp(focus[k][1]*500-dh*.5+shake*(rng(i+20)-.5),0,500-dh);
      g.drawImage(plate,k%2*768+6+sx,Math.floor(k/2)*512+6+sy,w,dh,0,y,W,h);
    }
    function split(k,y,h,z,sign=1){
      g.save();g.beginPath();g.moveTo(0,y+h*.12*sign);g.lineTo(W,y-h*.12*sign);g.lineTo(W,y+h-h*.12*sign);g.lineTo(0,y+h+h*.12*sign);g.closePath();g.clip();
      shot(k,y-h*.12,h*1.24,z,0,0);
      g.lineWidth=14;g.strokeStyle='#0b0c12';g.stroke();g.restore();
    }
    function glow(x,y,r,a){
      g.save();g.globalCompositeOperation='lighter';g.globalAlpha=clamp(a);
      const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'#fffce8');q.addColorStop(.16,color);q.addColorStop(1,color+'00');
      g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r);g.restore();
    }
    if(i<12){
      shot(0,0,H,phone?1.04+i*.008:1.46-i*.026,(12-i)*3);
      flash(.66*Math.max(0,1-i/8),'#070e17');
      if(phone)split(win?1:2,H*.73,H*.35,1.15);
      glow(W*(phone?.49:red?.26:.46),H*.49,W*.33,.32*(1+Math.sin(i*.73)));
    }else if(i<25){
      // 先给出真实拳架，接发力、命中和折膝，4 帧停格突出冲击。
      const k=i-12;
      shot(0,0,H,1.6,k*12);
      flash(.78,'#090e15');
      const seq=win?(red?[0,4,4,5,5,5,6,6,6,6,6,7,7]:[0,0,4,5,5,1,1,2,2,2,2,3,3]):[0,0,0,1,1,0,0,12,12,12,13,13,14];
      const j=seq[k],sx=j%4*313.5,sy=Math.floor(j/4)*313.5;
      const size=Math.min(W*1.12,H*1.13)*(1+.014*k);
      const cx=W*(win?.59-.014*k:.42+.012*k),cy=H*.53;
      g.drawImage(poses,sx+1,sy+1,311,311,cx-size/2,cy-size/2,size,size);
      if(k===7)flash(.94);
      if(k===8)flash(.48,color);
    }else if(i<44){
      const t=i-25;const z=1+Math.exp(-t*.19)*.63;
      shot(win?1:2,0,H,z,0,58*Math.exp(-t*.17));
      if(phone)split(0,-H*.02,H*.255,1.25);
      glow(W*.52,H*.45,W*.52,.48*Math.exp(-t*.41));
    }else{
      const t=(i-44)/45;
      shot(win?1:3,0,H,win?1.01+t*.13:1.24-t*.21,(t-.5)*19);
      if(phone){
        split(0,-H*.025,H*.252,1.13+t*.17);
        split(win?1:3,H*.218,H*.482,1.03+t*.08);
        split(win?0:2,H*.697,H*.356,1.32+t*.16,-1);
      }
      if(i<47)flash((47-i)*.13);
      const q=g.createLinearGradient(0,H*.51,0,H);q.addColorStop(0,'#04081000');q.addColorStop(1,'#02070bdc');g.fillStyle=q;g.fillRect(0,0,W,H);
    }
    // 断裂碎屑按出射角、初速度与重力模拟，穿过镜头切换。
    if(i>18&&i<64){
      const s=H/640,time=(i-19)/30;
      g.save();g.globalCompositeOperation='lighter';
      for(let j=1;j<136;j++){
        const t=time-rng(j+329)*.21;if(t<0)continue;
        const vx=(rng(j*4)-.5)*1830*s,vy=(rng(j*3+7)-.73)*1360*s;
        const x=W*(win?.52:.39)+t*vx,y=H*.47+t*vy+455*t*t*s;
        g.globalAlpha=clamp(1.1-t*(.76+rng(j+32)*1.2));g.strokeStyle=j%4?red?'#ffb892':'#ffa45c':'#dafcff';g.lineWidth=s*(.45+rng(j*9)*2.4);
        g.beginPath();g.moveTo(x,y);g.lineTo(x-vx*.026,y-(vy+910*t*s)*.026);g.stroke();
      }g.restore();
    }
    if(i>=44&&red&&!win){
      g.save();g.strokeStyle='#c2faff55';
      for(let j=1;j<110;j++){
        const x=rng(j)*W,y=((rng(3*j+4)+i*(.015+rng(j+8)*.022))%1)*H;
        g.beginPath();g.moveTo(x,y);g.lineTo(x-2,y+H*.033);g.stroke();
      }g.restore();
    }
    return screen.toDataURL('image/jpeg',.94).split(',')[1];
  };
}
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage();
  for(const id of ['hongling','linghao']){
    if(process.argv.length>2&&!process.argv.slice(2).includes(id))continue;
    const red=id==='hongling';
    const png=name=>'data:image/png;base64,'+fs.readFileSync(path.join(__dirname,name+'.png')).toString('base64');
    await p.evaluate(studio,{art:png(red?'redKO':'zeroKO'),sprites:png(id+'Story'),red});
    for(const phone of [false,true])for(const win of [false,true]){
      const file=path.join(dir,phone?'portrait':'',id+'-'+(win?'victory':'defeat')+'.mp4');
      const n=win?91:83;
      await encode(file,n,audio(n,red,win),async i=>Buffer.from(await p.evaluate(arg=>window.frame(arg),{i,phone,win}),'base64'),{crf:20});
    }
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
