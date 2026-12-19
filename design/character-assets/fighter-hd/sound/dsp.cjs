'use strict';
const path=require('node:path'),{execFileSync}=require('node:child_process');
const R=48000, tau=2*Math.PI, frames=s=>Math.round(s*R);
const audioDir=path.resolve(__dirname,'../../../flow-v1/three-lab/assets/audio');
const wave=s=>new Float32Array(frames(s));
function rng(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1};
}
function synth(sec,fn){
  const w=wave(sec);
  for(let i=0;i<w.length;i++)w[i]=fn(i/R,i/w.length,i);
  return w;
}
function ffmpeg(args,input){
  return execFileSync('ffmpeg',['-v','error','-nostdin','-y',...args.map(String)],{input,maxBuffer:100000000,windowsHide:true});
}
function read(file,channels=1){
  const b=ffmpeg(['-i',file,'-vn','-ac',channels,'-ar',R,'-f','f32le','pipe:1']);
  return new Float32Array(b.buffer,b.byteOffset,b.length/4);
}
function encode(file,samples,channels=1,bitrate='160k'){
  ffmpeg(['-f','f32le','-ar',R,'-ac',channels,'-i','pipe:0','-c:a','libmp3lame','-b:a',bitrate,path.join(audioDir,file)],Buffer.from(samples.buffer,samples.byteOffset,samples.byteLength));
}
function peak(w){
  let p=0;
  for(let i=0;i<w.length;i++)p=Math.max(p,Math.abs(w[i]));
  return p;
}
function normal(w,to=.86){
  const p=peak(w);
  if(!p||!Number.isFinite(p))throw Error('波形异常');
  const k=to/p;
  for(let i=0;i<w.length;i++)w[i]*=k;
  return w;
}
function trim(w,start,end){return w.slice(frames(start),end==null?undefined:frames(end))}
function fade(w,attack=.002,release=.014){
  const a=frames(attack)||1,b=frames(release)||1;
  for(let i=0;i<a&&i<w.length;i++)w[i]*=i/a;
  for(let i=0;i<b&&i<w.length;i++)w[w.length-i-1]*=i/b;
  return w;
}
function add(out,w,at=0,amp=1,speed=1){
  const start=frames(at);
  for(let i=Math.max(0,-start),n=Math.min(out.length-start,(w.length-1)/speed);i<n;i++){
    const t=i*speed,j=Math.floor(t);
    out[i+start]+=amp*(w[j]+(w[j+1]-w[j])*(t-j));
  }
  return out;
}
// 二阶低通、高通和钟形均衡。只用于制作时，浏览器直接播放已经混好的采样。
function eq(w,kind,hz,q=.707,db=0){
  const r=tau*hz/R,x=Math.cos(r),a=Math.sin(r)/(2*q),g=10**(db/40);
  let a0=1+a,a1=-2*x,a2=1-a,b0,b1,b2;
  if(kind==='bell'){a0=1+a/g;a2=1-a/g;b0=1+a*g;b2=1-a*g;b1=a1}
  else if(kind==='lp'){b0=b2=(1-x)*.5;b1=2*b0}
  else if(kind==='hp'){b0=b2=(1+x)*.5;b1=-2*b0}
  else throw Error(kind);
  let u=0,v=0;
  for(let i=0;i<w.length;i++){
    const t=w[i],s=(b0*t+u)/a0;
    u=b1*t-a1*s+v;v=b2*t-a2*s;w[i]=s;
  }
  return w;
}
function band(w,low,high){return eq(eq(w,'hp',low),'lp',high)}
function shape(w,drive=1){
  for(let i=0;i<w.length;i++)w[i]=Math.tanh(w[i]*drive);
  return w;
}
function stereo(l,r){
  const w=new Float32Array(l.length*2);
  for(let i=0;i<l.length;i++){w[i*2]=l[i];w[i*2+1]=r[i]}
  return w;
}
module.exports={R,frames,tau,audioDir,wave,rng,synth,ffmpeg,read,encode,peak,normal,trim,fade,add,eq,band,shape,stereo};
