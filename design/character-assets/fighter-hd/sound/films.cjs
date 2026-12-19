'use strict';
// 参数为带旧音轨的原片目录及 master-video.cjs 的无声高清输出目录。
// 同一角色的横竖版本以及低流量回退版本共享完全相同的音轨。观众与音乐在游戏内独立控制。
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {R,frames,wave,ffmpeg,read,normal,fade,add,band,shape,stereo}=require('./dsp.cjs');
const {sounds,body}=require('./ring.cjs');
const base=path.resolve(process.argv[2]),hd=path.resolve(process.argv[3]);
const output=path.resolve(__dirname,'../../../flow-v1/three-lab/assets/knockout');
assert.notEqual(base,output);
const edits={
  // 总帧数、出拳或着地、最后一镜；败者和两台机体的第一处受力在第 19 帧。
  linjin:  {win:[96,38,59],loss:[86,40,57],voice:'linjin2',strike:'crushB',rate:.99},
  baici:   {win:[92,35,56],loss:[84,39,54],voice:'baici2',strike:'kick',rate:1.04},
  youzhun: {win:[84,31,50],loss:[80,36,52],voice:'youzhun2',strike:'hookA',rate:1.08},
  lishan:  {win:[108,43,72],loss:[94,45,65],voice:'lishan2',strike:'crushA',rate:.89},
  hongling:{win:[91,19,44],loss:[83,44,60],voice:'hongling',strike:'crushB',rate:1.07,machine:true},
  linghao: {win:[91,19,44],loss:[83,44,60],voice:'linghao',strike:'drop',rate:.83,machine:true}
};
function film(file,edit,win){
  const [n,impact,freeze]=win?edit.win:edit.loss;
  const span=n/30,hit=(win?impact:19)/30,resolve=freeze/30;
  const left=wave(span),right=wave(span),bed=read(path.join(base,file),2);
  assert(Math.abs(bed.length/2-left.length)<R*.05,file+' 时长不匹配');
  for(let j=0;j<left.length;j++){
    // 留下原片的空间、开头切镜和电子尾音，在新主击附近为拳声让开位置。
    const t=j/R,k=(Math.abs(t-hit)<.20||Math.abs(t-impact/30)<.18)?.17:.37;
    left[j]=k*(bed[j*2]||0);right[j]=k*(bed[j*2+1]||0);
  }
  function place(key,t,gain,rate=1,pan=0){
    const {wave:w,contact}=sounds[key];
    const start=t-contact/rate;
    add(left,w,start,gain*Math.sqrt(1-pan),rate);
    add(right,w,start,gain*Math.sqrt(1+pan),rate);
  }
  function weight(t,level,hz){
    const w=body(.68,hz,98,9,.26);
    add(left,w,t,level);add(right,w,t,level);
  }
  const {rate,machine}=edit;
  if(win){
    if(machine)place('armor',hit-.415,.17,rate*.88,-.29);
    place(edit.voice,hit-(machine?.128:.237),machine?.53:.384,1,-.16);
    place('swingC',hit-.019,.34,rate,-.24);
    place(edit.strike,hit,.94,rate,.075);
    weight(hit+.004,.34,58*rate);
    if(machine||rate<.96)place('armor',hit+.026,.36,rate,.30);
    place('swingA',resolve,.25,rate,.32);
    place('hookB',resolve+.008,.55,.78*rate);
    weight(resolve+.016,.31,47);
    place('armor',resolve+.093,.145,rate*1.09,-.29);
  }else{
    place('swingB',hit,.39,rate,.27);
    place('crushB',hit,.96,rate,-.14);
    place('armor',hit+.022,machine?.54:.22,rate,.26);
    weight(hit+.003,.26,63);
    place('swingC',impact/30-.016,.25,rate,-.28);
    place('drop',impact/30,.80,rate);
    place('armor',impact/30+.046,machine?.46:.175,rate*.91,-.23);
    weight(impact/30+.012,.29,46);
    place('swingA',resolve,.146,1.05,.2);
    weight(resolve+.03,.19,71);
  }
  const finish=w=>fade(shape(band(w,38,15100),1.36),.004,.135);
  const mixed=normal(stereo(finish(left),finish(right)),.808);
  assert.equal(mixed.length,2*frames(span));
  return Buffer.from(mixed.buffer);
}
for(const [id,edit] of Object.entries(edits)){
  if(process.argv.length>4&&!process.argv.slice(4).includes(id))continue;
  for(const win of [false,true]){
    const name=id+(win?'-victory':'-defeat')+'.mp4';
    const input=film(name,edit,win);
    for(const orientation of ['','portrait'])for(const high of [true,false]){
      const target=path.join(output,high?'hd':'',orientation,name);
      fs.mkdirSync(path.dirname(target),{recursive:true});
      ffmpeg(['-i',path.join(high?hd:base,orientation,name),'-f','f32le','-ar',R,'-ac',2,'-i','pipe:0',
        '-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-ar',R,'-movflags','+faststart',target],input);
    }
    console.log('完成',name);
  }
}
