'use strict';
// 将实录、衣料、拳套、空气和义体瞬态分开合成。每段留出接触点前的起音，让画面受击与声峰同拍。
const fs=require('node:fs'),path=require('node:path');
const {R,tau,wave,frames,rng,synth,read,encode,normal,trim,fade,add,eq,band,shape}=require('./dsp.cjs');
const map=require('./takes.json'),takes=read(path.join(__dirname,'takes.flac'));
const rand=rng(7465);
const sounds={};
function take(name,start=0,end){
  const {start:offset,samples}=map[name];
  return normal(fade(trim(takes.subarray(offset,offset+samples),start,end),.001,.021),1);
}
function save(name,w,contact=0,drive=1.25){
  const clean=band(w,37,15400);
  sounds[name]={wave:normal(fade(shape(clean,drive),.001,.018),.855),contact};
}
function room(w,amount=1){
  const wet=band(w.slice(),170,4400);
  for(const [t,a] of [[.023,.15],[.047,-.102],[.071,.089],[.116,.069],[.175,-.041],[.212,.024]])
    add(w,wet,t,a*amount);
  return w;
}
function body(duration,hz,drop,decay,grit){
  let phase=0;
  return synth(duration,t=>{
    phase+=tau/R*(hz+drop*Math.exp(-t*33));
    const flesh=Math.sin(phase)+grit*Math.sin(phase*2.02+.3)+grit*.56*Math.sin(phase*2.97);
    return Math.tanh(1.44*flesh)*Math.min(1,t/.0016)*Math.exp(-decay*t);
  });
}
const fronts={h10:.052,h14:.13,h16:.26,h20:.25,h22:.212,h24:.177,h28:.164,h32:.222};
const combos=[
  ['jabA','h10','p3','t7',1.06,92,.60],
  ['jabB','h14','p2','t3',1.04,87,.56],
  ['hookA','h22','p5','t6',.92,76,.73],
  ['hookB','h28','p4','t10',.96,72,.76],
  ['crushA','h20','p4','t7',.90,57,.91],
  ['crushB','h24','p5','t3',.86,62,.88],
  ['kick','h32','p3','t10',1.02,79,.72],
  ['drop','h16','p4','t6',.76,53,.95],
];
for(const [name,h,p,t,rate,hz,mass] of combos){
  const heavy=mass>.8,mark=.037;
  const w=wave(heavy?.73:.48);
  add(w,take(h,fronts[h]-.024),mark-.024/rate,.90,rate);
  add(w,take(p),mark-.001,.61,.8+rand()*.08);
  add(w,take(t),mark+.002,.42,1.11-mass*.24);
  add(w,body(.43,hz,141,heavy?13:21,.47),mark+.002,mass*.68);
  add(w,body(.18,167,121,35,.26),mark+.004,.29);
  if(heavy){
    add(w,take('p2'),mark+.049,.24,.63);
    add(w,band(synth(.4,t=>rand()*Math.exp(-t*8)),70,330),mark+.026,.65);
  }
  save(name,room(w,heavy?1.12:.62),mark,1.21);
}
// 机械臂的快速锁定声、关节挥动、金属受力。两个机体靠转速与换向节奏区分。
for(const [name,speed,hz] of [['hongling',1.19,325],['linghao',.78,146]]){
  const w=wave(.48),mid=.185;
  add(w,take('m5'),.013,.55,speed);
  add(w,take('m1'),mid-.04,.46,speed*.93);
  add(w,take('m2'),mid+.008,.29,speed*1.05);
  let phase=0;
  const motor=synth(.26,(t,u)=>{
    phase+=tau/R*hz*(1.19-.53*u+.085*Math.sin(u*39));
    return Math.sin(u*Math.PI)**1.3*(.6*Math.sin(phase)+.23*Math.sin(2.07*phase)+.18*Math.sin(4.1*phase));
  });
  add(w,motor,0,.18);
  for(let i=0;i<5;i++)add(w,take('m2',0,.044),.038+i*.026,.11+i*.018,speed*(1.64-.17*i));
  add(w,band(synth(.22,(t,u)=>rand()*Math.sin(Math.PI*u)),460,4700),.008,.22);
  add(w,band(synth(.29,(t,u)=>rand()*(1-u)**3),650,6800),mid,.21);
  save(name,room(w,.5),mid);
}
{
  const w=wave(.62);
  add(w,take('m4'),0,.72,.87);
  add(w,take('m3',.046),.024,.42,.92);
  add(w,take('m2'),.095,.3,.74);
  save('armor',room(w,.6),.034);
}
for(const [name,id,rate] of [['swingA','h33',1.12],['swingB','h34',1],['swingC','h36',.82]]){
  const w=wave(.50),hit=.235;
  const whoosh=fade(take(id,...({h33:[.08,.157],h34:[.019,.082],h36:[.034,.139]})[id]),.026,.018);
  add(w,whoosh,.09,.14,rate*.78);
  add(w,take('m5'),.045,.42,rate);
  add(w,band(synth(.29,(t,u)=>rand()*Math.sin(u*Math.PI)**4),210,3650),.006,.45);
  add(w,band(synth(.23,(t,u)=>rand()*Math.sin(u*Math.PI)**5),950,8000),.086,.19);
  save(name,w,hit);
}
const efforts={
  linjin:[['v3jump1'],['v3attack1'],['v3attack2'],['v3attack3']],
  baici:[['v2jump1'],['v2attack3'],['v2attack1'],['v2attack2']],
  youzhun:[['1yell9',.25,.51],['1yell15',.258,.53],['3yell3',.25,.51,1.12]],
  lishan:[['3grunt4',.258,.5,.86],['3yell3',.247,.592,.89],['3yell4',.215,.594,.88]],
};
for(const [fighter,list] of Object.entries(efforts)){
  list.forEach(([id,from,to,speed],i)=>{
    const w=wave(.58),voice=band(take(id,from,to),98,9650);
    eq(voice,'bell',2200,.87,1.4);
    add(w,voice,.002,.88,speed||.955);
    save(fighter+i,room(w,.74),0,1.6);
  });
}
// 观众底噪为无缝循环，两段欢呼分别对准连击收势与最后一镜。所有观众声都走独立开关。
function audience(){
  const w=wave(22);
  const raw=band(take('c10'),215,2350);
  const blend=frames(2);
  for(let i=0;i<w.length;i++){
    const phase=i/w.length;
    for(const [x,weight] of [[phase,.7],[(phase+.361)%1,.57],[(1.65-phase)%1,.46]]){
      const j=Math.floor(x*w.length),r=Math.min(j/blend,1);
      w[i]+=weight*(r===1?raw[j]:Math.sin(r*Math.PI/2)*raw[j]+Math.cos(r*Math.PI/2)*raw[j+w.length]);
    }
  }
  // 用短延迟将近处的聊天声扩散成远处的观众席，首尾环绕以保留无缝循环。
  const dry=w.slice();
  for(const [shift,level] of [[.114,-.46],[.32,.72],[.175,.68],[.82,-.54],[.064,.65]])
    for(let j=0;j<w.length;j++)w[j]+=level*dry[(j+frames(shift))%w.length];
  normal(w,.80);
  sounds.arena={wave:w,contact:0};
  for(const [name,id,sec] of [['roar','c4',3.75],['rally','c6',2.25],['cheer','c3',4.35]]){
    const w=trim(take(id),0,sec);
    save(name,fade(band(w,160,7700),.16,sec*.43));
  }
}
function pack(file,keys,cues){
  const chunks=[];
  let at=0;
  for(const key of keys){
    const {wave:w,contact}=sounds[key];
    chunks.push(wave(.08),w);
    at+=frames(.08);
    cues[key]=[at/R,w.length/R,contact];
    at+=w.length;
  }
  chunks.push(wave(.08));
  const bank=new Float32Array(at+frames(.08));
  let index=0;
  for(const part of chunks){bank.set(part,index);index+=part.length}
  encode(file,bank,1,file==='crowd.mp3'?'96k':'160k');
}
if(require.main===module){
  const cues={};
  pack('ring.mp3',Object.keys(sounds),cues);
  const first=Object.keys(sounds).length;
  audience();
  pack('crowd.mp3',Object.keys(sounds).slice(first),cues);
  fs.writeFileSync(path.resolve(__dirname,'../../../three-lab/src/fighter-cues.json'),JSON.stringify(cues,null,2)+'\n');
}
module.exports={sounds,body,room};
