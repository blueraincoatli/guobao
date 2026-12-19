'use strict';
// 《义体过保》原创场边曲「过载」 144 BPM · Drop C
// 一个十六分音符正好 5000 个采样点，回环处保留上一小节的鼓尾和琴箱余响。
const {R,tau,wave,rng,synth,encode,normal,fade,add,eq,band,shape,stereo}=require('./dsp.cjs');
const rand=rng(520042),root=65.40639,unit=5000/R,bar=unit*16,bars=32;
const pitch=n=>root*2**(n/12),L=wave(bar*(bars+2)),Rgt=wave(bar*(bars+2));
const pan=(w,t,x,amp=1,speed=1)=>{
  add(L,w,t,amp*Math.sqrt(1-x),speed);
  add(Rgt,w,t,amp*Math.sqrt(1+x),speed);
};
// FreePats FSBS 琴桥拾音的起音和延音。导入时按 MIDI 音高截取每个音的前 1.5 秒。
const path=require('node:path'),fs=require('node:fs');
const {ffmpeg,read,frames}=require('./dsp.cjs');
const notes=[0,5,9,12,16,19,23,28,31,35,38];
const takes=path.join(__dirname,'bridge.flac');
if(process.argv[2]){
  const dir=path.join(process.argv[2],'samples/bridge/small');
  const files=fs.readdirSync(dir);
  const blocks=['C2','F2','A2','C3','E3','G3','B3','E4','G4','B4','D5'].map(n=>{
    const w=read(path.join(dir,files.find(f=>f.startsWith(n+'_'))));
    const start=Math.max(0,w.findIndex(x=>Math.abs(x)>.017)-44);
    return Buffer.from(normal(w.slice(start,start+frames(1.5)),.8).buffer);
  });
  ffmpeg(['-f','f32le','-ar',R,'-ac',1,'-i','pipe:0','-sample_fmt','s16','-compression_level',10,takes],Buffer.concat(blocks));
}
const strings=read(takes);
function guitar(hz,seconds,mute,solo){
  const n=Math.log2(hz/root)*12;
  const note=notes.reduce((nearest,key)=>Math.abs(n-key)<Math.abs(n-nearest)?key:nearest,0);
  const pos=notes.indexOf(note)*frames(1.5);
  let index=pos;
  const speed=hz/pitch(note);
  const pick=.005*rand();
  const out=synth(seconds,(t,u)=>{
    const j=Math.floor(index),z=index-j;
    const vib=solo&&t>.125?.0109*Math.sin(t*35.6):0;
    // 按弦后音高短暂回落，掌根的制音只压短低弦的余振。
    index+=speed*(1+vib+(.014+pick)*Math.exp(-t*20));
    const signal=strings[j]*(1-z)+strings[j+1]*z;
    return signal*(mute?Math.exp(-t*15):1);
  });
  if(mute)eq(out,'lp',1720,.75);
  add(out,band(synth(.032,t=>rand()*Math.exp(-t*111)),1800,7800),0,mute?.18:.13);
  return fade(out,.00046,Math.min(.048,seconds*.21));
}
function amplifier(w,muted,side){
  eq(w,'hp',100);eq(w,'bell',917,.76,5.9);eq(w,'lp',6320);
  shape(w,3.2);
  eq(w,'hp',85);eq(w,'bell',147,.9,muted?2.1:1.1);
  shape(w,2.89);
  // 两台音箱模拟不同麦克风摆位，压住尖利的高频毛刺。
  eq(w,'hp',70);eq(w,'bell',440,.95,-6);
  eq(w,'bell',side<0?1380:2070,1.48,3.6);
  eq(w,'bell',3370,1.22,2.7);
  eq(w,'bell',4650,1.82,-4.8);
  eq(w,'lp',5500,.66);eq(w,'lp',5420,.65);
  return normal(fade(w,.0008,.012),.85);
}
function power(n,steps,muted,side){
  const key=[n,steps,muted,side,Math.round(rand()+1)].join('/');
  if(bank.has(key))return bank.get(key);
  const span=steps*unit-(muted?.014:.008);
  const w=wave(span),detune=side*.035;
  for(const [offset,time,level] of [[0,0,1],[7,.0025,.83],[12,.0056,muted?.26:.65]]){
    const f=pitch(n+offset+detune+rand()*.028);
    add(w,guitar(f,span-time,muted,false),time,level);
  }
  const out=amplifier(w,muted,side);
  bank.set(key,out);
  return out;
}
function bass(hz,seconds,mute){
  let phase=0;
  const w=synth(seconds,(t,u)=>{
    phase+=tau*hz/R*(1+.025*Math.exp(-51*t));
    const s=Math.sin(phase)*.82+.44*Math.sin(2*phase)+.29*Math.sin(3*phase)+.09*Math.sin(5*phase);
    return Math.tanh((s+.25*rand()*Math.exp(-91*t))*1.69)*Math.exp(-t*(mute?7.3:2.26));
  });
  return fade(band(w,30,1950),.001,.024);
}
const bank=new Map();
function chord(t,n,steps=1,mute=true,level=1,bassOnly=false){
  for(const side of [-1,1]){
    if(bassOnly)break;
    const w=power(n,steps,mute,side);
    pan(w,t+side*.0024+rand()*.003,side*.81,level*(mute?.365:.307)*(1+.042*rand()));
    pan(w,t+.011+rand()*.001,-side*.62,-level*.027);
  }
  pan(bass(pitch(n)*.5,steps*unit,mute),t,0,.191*level);
}
function lead(time,n,steps,level=.12){
  const w=amplifier(guitar(pitch(n+24),steps*unit,false,true),false,1);
  pan(w,time,.13,level);
  pan(w,time+unit*3,-.72,level*.31);
  pan(w,time+unit*6,.56,level*.14);
}
function drum(freq,drop,decay,life,rate){
  let phase=0;
  return synth(life,t=>{
    phase+=tau*(freq+drop*Math.exp(-rate*t))/R;
    return Math.sin(phase)*Math.min(1,t*2200)*Math.exp(-t*decay);
  });
}
const kick=drum(52,121,13,.38,82);
add(kick,drum(104,96,33,.17,96),.001,.41);
add(kick,band(synth(.055,t=>rand()*Math.exp(-t*124)),1700,5210),0,1.55);
eq(kick,'bell',3400,.8,4);normal(shape(kick,1.42),.98);
function snare(){
  const w=wave(.55);
  add(w,drum(193,102,17,.33,135),0,.57);
  add(w,drum(338,32,26,.29,75),.0006,.31);
  add(w,drum(518,39,14,.31,121),.002,.165);
  add(w,band(synth(.48,t=>rand()*(Math.exp(-t*16)+.5*Math.exp(-t*41))),590,9300),.002,.77);
  add(w,band(synth(.36,t=>rand()*Math.exp(-t*23)),1910,5500),.009,.44);
  eq(w,'bell',974,1.28,-4);
  return normal(shape(w,1.57));
}
const sn=snare(),tom=drum(132,38,11,.61,61);
add(tom,band(synth(.13,t=>rand()*Math.exp(-t*49)),1050,6400),0,.39);
function brass(length,cut){
  const w=wave(length);
  for(let i=0;i<22;i++){
    const freq=2060+Math.abs(rand())*9990;
    const vol=.064+.034*rand();
    const decay=Math.exp(-(1.57+Math.abs(rand())*6)/length/R);
    let strength=vol;
    for(let j=0;j<w.length;j++){
      w[j]+=strength*Math.sin(tau*freq*j/R);
      strength*=decay;
    }
  }
  add(w,synth(length,(t,u)=>rand()*Math.exp(-u*5.3)),0,.91);
  eq(w,'hp',cut);eq(w,'hp',Math.min(5100,cut));
  return normal(fade(w,.0008,.015));
}
const hat=brass(.119,7250),open=brass(.43,5800),crash=brass(1.91,2650);
function kit(t,kicks,snares,half,accent,fill){
  if(accent)pan(crash,t,-.43,.215,.965+rand()*.05);
  for(let step=0;step<16;step+=2){
    const strong=step%4===0;
    const loose=step===14||(!half&&strong);
    if(half&&!strong&&step!==14)continue;
    pan(loose?open:hat,t+step*unit+.003*rand(),.29,(strong?.144:.09)*(1+.1*rand()),1+.032*rand());
  }
  for(const k of kicks)pan(kick,t+k*unit+.001*rand(),0,.51*(k%4===0?1:.90));
  for(const k of snares){
    const at=t+k*unit+.004+.002*rand();
    pan(sn,at,-.06,.493,1+.023*rand());
    pan(sn,at+.043,.57,.045,.96);
    pan(sn,at+.068,-.54,.031,.938);
  }
  if(fill){
    for(const [i,n] of [1.13,.938,.883,.73].entries())pan(tom,t+(12+i)*unit,.73-i*.46,.275,n);
    pan(sn,t+15*unit,-.22,.269,.95);
  }
}
// 每项为小节内十六分位置、品位、长度，末位 1 表示开放和弦。
const groove=[
  [[0,0,2],[3,0,1],[4,0,2],[6,3,2,1],[9,0,1],[10,0,1],[12,1,3,1],[15,0,1]],
  [[0,0,1],[2,0,1],[3,0,1],[5,0,2],[7,6,2,1],[10,5,2,1],[12,3,3,1]],
  [[0,0,1],[1,0,1],[3,0,2],[6,3,2,1],[8,0,1],[10,0,1],[11,0,1],[12,1,2,1],[14,0,1]],
  [[0,5,3,1],[4,3,2,1],[7,1,3,1],[11,0,1],[12,0,2]]
];
const lift=[
  [[0,8,6,1],[6,8,2],[8,8,2,1],[11,8,1],[12,10,4,1]],
  [[0,3,4,1],[4,3,2],[6,3,4,1],[10,5,2,1],[12,6,3,1]],
  [[0,0,3,1],[4,0,1],[5,0,1],[7,0,4,1],[12,3,2,1],[14,5,2,1]],
  [[0,1,6,1],[7,1,1],[8,1,1],[10,1,2],[12,3,2,1],[14,1,2,1]]
];
const hook=[[[0,7,6],[6,8,2],[8,7,4],[12,3,4]],[[0,5,8],[9,3,3],[12,1,4]],[[0,0,6],[7,0,4],[12,3,2],[14,5,2]],[[0,6,6],[6,5,2],[8,3,3],[12,1,3]]];
const breakdown=[
  [[0,0,3,1],[6,0,1],[7,0,1],[10,0,2],[14,3,2]],
  [[0,0,2],[3,0,1],[6,1,4,1],[12,0,1],[13,0,1],[15,0,1]],
  [[0,0,3,1],[6,0,1],[7,0,1],[11,6,3,1]],
  [[0,5,3,1],[4,3,2,1],[7,1,5,1]]
];
function playBar(i){
  const b=(i+bars)%bars,t=(i+1)*bar,k=b%4;
  const chorus=b>=12&&b<20;
  const rest=b>=20&&b<24;
  const build=b>=8&&b<12;
  const half=rest||build||b<4;
  const pattern=chorus?lift:rest||build?breakdown:groove;
  for(const [beat,n,len,open] of pattern[k]){
    const thin=(rest||b<2)&&beat!==0&&beat!==6;
    chord(t+beat*unit,n,len,!open,beat%4===0?1:.91,thin);
  }
  if(chorus||b>=28){
    for(const [beat,n,len] of hook[k])lead(t+beat*unit,n,len,chorus?.141:.089);
  }
  if((build||rest)&&k%2===0)lead(t+unit*6,12,6,.077);
  const kicks=pattern[k].map(x=>x[0]).filter(j=>j!==4&&j!==12);
  kit(t,kicks,half?[8]:[4,12],half,k===0||chorus&&k===2,k===3&&!rest);
}
for(let i=-1;i<bars;i++)playBar(i);
function master(w){
  eq(w,'hp',36);eq(w,'bell',247,.8,-1.8);
  eq(w,'bell',1410,1,-1);
  return shape(w,1.51).slice(Math.round(bar*R),Math.round(bar*(bars+1)*R));
}
encode('overload.mp3',normal(stereo(master(L),master(Rgt)),.80),2,'144k');
