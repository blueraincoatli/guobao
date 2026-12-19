// 使用和动画相同的节拍，变速只调整合成时间，保持打击音高。
import type { Plan } from './fighter-duel';
import type { Side } from './types';
const rate=48000,pi2=2*Math.PI;
class Mix{
 n:number;
 left:Float32Array;
 right:Float32Array;
 seed:number;
 constructor(duration:number,seed=576){
   this.n=Math.round(duration*rate);this.left=new Float32Array(this.n);this.right=new Float32Array(this.n);this.seed=seed;
 }
 rand(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/2147483648-1}
 event(at:number,duration:number,pan:number,fn:(t:number,u:number)=>number){
   const i0=Math.round(at*rate),len=Math.round(duration*rate),l=Math.sqrt((1-pan)*.5),r=Math.sqrt((1+pan)*.5);
   for(let j=0;j<len&&i0+j<this.n;j++){
     const s=fn(j/rate,j/len);
     if(i0+j<0)continue;
     this.left[i0+j]+=s*l;this.right[i0+j]+=s*r;
   }
 }
 tone(at:number,dur:number,pan:number,vol:number,from:number,to=from,fall=4,attack=.002){
   let phase=0;
   this.event(at,dur,pan,(t,u)=>{
     phase+=pi2/rate*(to+(from-to)*(from>to?Math.exp(-8*u):1-u));
     return vol*Math.sin(phase)*Math.exp(-fall*u)*Math.min(t/attack,1)*(1-u*u);
   })
 }
 grit(at:number,dur:number,pan:number,vol:number,bottom:number,top:number,peak=.01,sweep=0){
   let hi=0,lo=0;
   this.event(at,dur,pan,(t,u)=>{
     const z=this.rand(),r=pi2/rate*(1+u*sweep);
     hi+=(z-hi)*Math.min(1,r*top);lo+=(z-lo)*Math.min(1,r*bottom);
     const k=u<peak?Math.sin(u/peak*Math.PI*.5)**2:Math.exp(-4*(u-peak)/(1-peak))*(1-u*u);
     return vol*(hi-lo)*k;
   })
 }
 click(t:number,p:number,v:number,hz:number){
   this.grit(t,.032,p,.46*v,1400,7900);
   for(const [k,d,a] of [[1,.18,.31],[1.44,.15,.19],[2.74,.11,.12],[4.27,.08,.055]])this.tone(t,d,p,v*a,hz*k,hz*k*.95);
 }
 rush(t:number,p:number,amp=1,length=.195){
   this.grit(t-length,length+.068,p,.49*amp,90,1650,.66,1.18);
   this.grit(t-length*.58,length*.66,-p,.24*amp,2200,7200,.64);
   this.tone(t-length*.75,length*.9,p,.047*amp,120,525,1.12,length*.47);
 }
 thump(t:number,p:number,amp=1,bass=54){
   this.tone(t,.38,p,.65*amp,bass*3.2,bass,5.2,.0014);
   this.tone(t+.009,.37,-.22*p,.29*amp,bass*1.74,bass*.85,5.1);
   this.grit(t,.163,p,.79*amp,300,5800,.013,-.84);
   this.grit(t+.009,.32,p,1.37*amp,67,1360,.035,-.83);
   this.grit(t+.067,.41,-p,.27*amp,120,3800,.02,-.48)
 }
 combat(plan:Plan,side:Side,speed=1,offset=0){
   const p=side===0?-.61:.61,tag={linjin:1255,baici:2080,youzhun:1650,lishan:725,hongling:2120,linghao:486}[plan.id]??1100;
   for(const e of plan.events){
     const t=offset+e.when/(60*speed),at=offset+e.receive/(60*speed),v=e.power;
     const leg=e.target==='leg'||plan.id==='baici'&&e.key!=='cross';
     const wind=leg||e.key==='spin'?.225:e.target==='smash'?.30:.157;
     this.grit(offset+e.start/(60*speed),.122,p,.20,180,1500,.11);
     this.rush(t,p,.97*v,wind/speed);
     this.click(t,p,v*.57,tag);
     this.thump(at,-p*.72,v,plan.id==='lishan'?44:e.target==='body'?56:65);
     this.click(at+.007,-p,v*.42,tag*.66);
     if(leg)this.grit(t-.015,.32,p,.36,1540,5300,.045,-.88);
     if(e.target==='lift')this.tone(t-.085,.27,p,.094,240,1285,2.3,.065);
     if(e.target==='smash'){
       this.thump(t+.115/speed,p,1.05,40);
       for(let j=0;j<12;j++)this.click(t+.126+.11*Math.abs(this.rand()),p*.82,.085,740+410*this.rand());
     }
     if(e.last){
       this.grit(at+.18/speed,.31,-p,.29,95,1850,.075);
       this.tone(at+.225/speed,.22,p,.214,127,57);
       this.click(t+.32/speed,p,.16,tag*.77)
     }
   }
 }
 finish(gain=1.75){
   const out=[new Float32Array(this.n),new Float32Array(this.n)];
   for(let i=0;i<this.n;i++){
     const taper=Math.min(1,i/360,(this.n-i)/3400);
     for(let ch=0;ch<2;ch++){
       const s=ch?this.right:this.left,op=ch?this.left:this.right;
       const v=s[i]+.162*(op[i-3187]||0)+.124*(s[i-5659]||0)+.066*(op[i-8977]||0)+.031*(s[i-13891]||0);
       out[ch][i]=.58*Math.tanh(v*gain)*taper;
     }
   }
   return out;
 }
}

const buffers = new Map<string, AudioBuffer>();
let context: AudioContext | undefined;
let source: AudioBufferSourceNode | undefined;
let volume: GainNode | undefined;

export function unlock() {
  if (!window.GuobaoSound.volume) return;
  try {
    if (!context) {
      context = new AudioContext();
      volume = context.createGain();
      volume.connect(context.destination);
    }
    if (context.state === 'suspended') void context.resume().catch(() => {});
  } catch { /* AudioContext 不可用时仍然正常播放动作。 */ }
}
export function stop() {
  if (!source) return;
  source.stop();
  source.disconnect();
  source = undefined;
}
export function play(plan: Plan, side: Side, speed: number, tick: number) {
  stop();
  if (!context || !volume || !window.GuobaoSound.volume || !plan.events.length || document.hidden) return;
  const key = [plan.id, plan.kind, side, speed].join('|');
  let buffer = buffers.get(key);
  if (!buffer) {
    const mix = new Mix(plan.seconds / speed + .1);
    mix.combat(plan, side, speed);
    const [left, right] = mix.finish();
    buffer = context.createBuffer(2, left.length, rate);
    buffer.getChannelData(0).set(left);
    buffer.getChannelData(1).set(right);
    buffers.set(key, buffer);
    if (buffers.size > 10) buffers.delete(buffers.keys().next().value!);
  }
  const voice = source = context.createBufferSource();
  voice.buffer = buffer;
  voice.connect(volume);
  volume.gain.value = window.GuobaoSound.volume / 100;
  voice.onended = () => {
    if (source === voice) source = undefined;
    voice.disconnect();
  };
  voice.start(0, Math.max(0, tick / 60 / speed));
}
