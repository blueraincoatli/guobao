import type { Plan } from './fighter-duel';
import type { Side } from './types';
import cues from './fighter-cues.json';

type Cue = keyof typeof cues;
type Pack = 'ring'|'crowd'|'overload';
type Film = 'scores'|'victory'|'defeat'|'outro'|null;
const buffers = new Map<Pack,AudioBuffer>();
const pending = new Set<Pack>();
const retry = new Map<Pack,number>();
const punches = new Set<AudioScheduledSourceNode>();
const settings = window.GuobaoSound;
let match=false,film:Film=null,sequence=0;
let music:AudioBufferSourceNode|undefined,room:AudioBufferSourceNode|undefined;
let reaction:AudioBufferSourceNode|undefined;
let buses:ReturnType<typeof route>|undefined;

function route(master:GainNode){
  const audio=master.context;
  const channel=(to:GainNode)=>{
    const node=audio.createGain();
    node.connect(to);
    return node;
  };
  const score=channel(master),crowd=channel(master),cheers=channel(master);
  const duck=channel(score);
  score.gain.value=crowd.gain.value=0;
  return {audio,score,crowd,cheers,duck,master};
}
function ready(){
  if(!buses&&settings.master)buses=route(settings.master);
  return buses;
}

// 音频只在进入对局后按需加载，资源不可用不会阻塞开局或出拳。
function load(pack:Pack){
  const mix=ready();
  if(!mix||pending.has(pack)||buffers.has(pack)||performance.now()<(retry.get(pack)??0))return;
  pending.add(pack);
  void fetch('three-lab/assets/audio/'+pack+'.mp3?v=1',{signal:AbortSignal.timeout(16000)})
    .then(r=>{if(!r.ok)throw Error(pack);return r.arrayBuffer()})
    .then(bytes=>mix.audio.decodeAudioData(bytes))
    .then(buffer=>{buffers.set(pack,buffer);sync()})
    .catch(()=>retry.set(pack,performance.now()+20000))
    .finally(()=>pending.delete(pack));
}
function cut(source?:AudioScheduledSourceNode){
  if(!source)return;
  source.stop();
  source.disconnect();
}
function loop(pack:Pack,bus:GainNode,span?:number[]){
  const buffer=buffers.get(pack);
  if(!buffer)return;
  const source=bus.context.createBufferSource();
  source.buffer=buffer;
  source.loop=true;
  source.loopStart=span?.[0]??0;
  source.loopEnd=span?span[0]+span[1]:buffer.duration;
  source.connect(bus);
  source.start(0,source.loopStart);
  return source;
}
function level(node:GainNode,target:number){
  node.gain.setTargetAtTime(target,node.context.currentTime,.075);
}
function mixLevels(){
  if(!buses)return;
  level(buses.cheers,film==='outro'?0:1);
  if(film==='outro'){
    // 最后 400ms 与画面一起淡出。练习预览结束后则继续原来的比赛音乐。
    level(buses.score,match?.145:0);
    level(buses.crowd,match?.070:0);
    return;
  }
  level(buses.score,film==='scores'?.074:film==='defeat'?.046:film==='victory'?.105:.145);
  level(buses.crowd,film?.049:.070);
}
function sync(){
  if(document.hidden||!settings.volume||(!match&&!film)){
    cut(music);cut(room);cut(reaction);
    music=room=reaction=undefined;
    stop();
    return;
  }
  const mix=ready();
  if(!mix)return;
  load('ring');
  if(settings.enabled.music){
    load('overload');
    music??=loop('overload',mix.duck);
  }else{cut(music);music=undefined}
  if(settings.enabled.crowd){
    load('crowd');
    room??=loop('crowd',mix.crowd,cues.arena);
  }else{cut(room);cut(reaction);room=reaction=undefined}
  mixLevels();
}
export function inRing(active:boolean){
  if(match===active)return;
  match=active;
  sync();
}
export function cinema(role:Film){
  if(film===role)return;
  film=role;
  if(role!=='outro'){cut(reaction);reaction=undefined}
  stop();
  sync();
}
export function stop(){
  for(const source of punches)cut(source);
  punches.clear();
  if(!buses)return;
  const t=buses.audio.currentTime;
  buses.duck.gain.cancelScheduledValues(t);
  buses.duck.gain.setTargetAtTime(1,t,.065);
}
// 低时延预排出拳、发力和受击。续播只读剩余部分，不把已经打过的拳重复播放。
function sample(bus:GainNode,pack:Pack,key:Cue,at:number,level:number,pan=0,rate=1){
  const buffer=buffers.get(pack);
  if(!buffer)return;
  const [start,length,contact]=cues[key];
  const ctx=bus.context,begin=at-contact/rate,when=Math.max(ctx.currentTime,begin);
  const missed=(when-begin)*rate;
  if(missed>=length-.003)return;
  const source=ctx.createBufferSource(),gain=ctx.createGain();
  source.buffer=buffer;
  source.playbackRate.value=rate;
  gain.gain.value=level;
  source.connect(gain);
  if(pan&&ctx.createStereoPanner){
    const panner=ctx.createStereoPanner();
    panner.pan.value=pan;
    gain.connect(panner).connect(bus);
  }else gain.connect(bus);
  source.onended=()=>{
    punches.delete(source);
    if(source===reaction)reaction=undefined;
    source.disconnect();gain.disconnect();
  };
  source.start(when,start+missed,length-missed);
  if(pack==='ring')punches.add(source);
  return source;
}
function cheer(key:'rally'|'cheer'|'roar',time:number,gain:number){
  const mix=buses;
  if(!mix||!settings.volume||!settings.enabled.crowd||document.hidden)return;
  cut(reaction);
  reaction=sample(mix.cheers,'crowd',key,time,gain);
}
function duck(t:number){
  const mix=buses;
  if(!mix||!music||t<mix.audio.currentTime)return;
  const a=mix.duck.gain;
  a.setTargetAtTime(.26,Math.max(mix.audio.currentTime,t-.064),.017);
  a.setTargetAtTime(1,t+.105,.16);
}
export function filmCue(scene:'impact'|'reveal'){
  const mix=buses;
  if(!mix||!film||!settings.volume||document.hidden)return;
  const now=mix.audio.currentTime;
  if(scene==='impact'){
    duck(now+.006);
    if(film==='defeat')cheer('rally',now+.082,.136);
    else if(film==='victory')cheer('cheer',now+.068,.206);
  }else if(film==='victory'&&settings.enabled.music){
    level(mix.score,.22);
  }
}
function fallback(at:number,power:number){
  const mix=buses!;
  if(at<mix.audio.currentTime)return;
  const tone=mix.audio.createOscillator(),gain=mix.audio.createGain();
  tone.frequency.setValueAtTime(263,at);
  tone.frequency.exponentialRampToValueAtTime(72,at+.095);
  tone.type='triangle';
  gain.gain.setValueAtTime(0,at);
  gain.gain.linearRampToValueAtTime(.41*power,at+.002);
  gain.gain.exponentialRampToValueAtTime(.001,at+.19);
  tone.connect(gain).connect(mix.master);
  punches.add(tone);
  tone.onended=()=>{punches.delete(tone);tone.disconnect();gain.disconnect()};
  tone.start(at);tone.stop(at+.195);
}
const machine=(id:string)=>id==='hongling'||id==='linghao';
const pitches:Record<string,number>={linjin:1.02,baici:1.06,youzhun:1.1,lishan:.89,hongling:1.08,linghao:.84};
export function play(plan:Plan,side:Side,speed:number,tick:number,defender:string){
  stop();
  const mix=ready();
  if(!mix||!settings.volume||!plan.events.length||document.hidden||film)return;
  load('ring');
  const id=plan.id,pan=side===0?-.42:.42,rate=pitches[id]??1;
  const clock=mix.audio.currentTime-tick/60/speed;
  if(!tick)sequence++;
  const foley=(key:Cue,time:number,gain:number,x:number,rate=1)=>sample(mix.master,'ring',key,time,gain,x,rate);
  for(const e of plan.events){
    const contact=clock+e.receive/60/speed;
    const swing=clock+e.when/60/speed;
    const heavy=e.i===2;
    const alt=(sequence+e.index)%2===1;
    const force=e.power;
    duck(contact);
    if(!buffers.has('ring')){
      fallback(contact,force);
      continue;
    }
    foley(heavy?'swingC':alt?'swingB':'swingA',swing+.012,.225*force,pan,rate);
    if(machine(id)){
      foley(id,swing-.063,heavy?.43:.32,pan,1);
    }else if(e.last){
      // 发力只在收招时出现一次，短拳用轻吐气。机械拳手只用伺服机构。
      const variants=id==='linjin'||id==='baici'?3:2;
      const voice=e.i===0?0:1+(sequence+e.i)%variants;
      const amount=e.i===0?.17:id==='lishan'?.284:.342;
      foley((id+voice) as Cue,contact-(e.i===0?.157:.22),amount,pan,alt?1.021:.982);
    }
    const strike=heavy?(e.target==='smash'?'drop':alt?'crushA':'crushB'):
      e.target==='leg'?'kick':e.i===1?(alt?'hookA':'hookB'):(alt?'jabA':'jabB');
    foley(strike,contact,Math.min(.85,.76*force),-pan*.62,rate*(alt?.994:1.012));
    if(machine(defender)||heavy&&machine(id))
      foley('armor',contact+.013,machine(defender)?.294:.185,-pan,pitches[defender]??1);
    if(e.last&&(heavy||plan.events.length>1)&&contact>=mix.audio.currentTime){
      cheer(heavy?'roar':'rally',contact+.092,heavy?.165:.10);
    }
  }
}
for(const event of ['guobao-mix','guobao-volume','guobao-audio-ready'])window.addEventListener(event,sync);
document.addEventListener('visibilitychange',sync);
window.addEventListener('pagehide',()=>{match=false;film=null;sync()});
