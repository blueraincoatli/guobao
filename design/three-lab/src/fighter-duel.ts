// 棋盘两侧共享 60 Hz 动作时钟。每一招用独立原画，待机用 64 帧骨骼矩阵驱动高清拳架。
import rig from './fighter-rig.json';
import machines from './machine-rig.json';
import {fighterInfo, fighterMedia, fightPortrait} from './street';
import {guardLayer, drawGuard} from './fighter-guard';
import type { Side } from './types';

type Point = [number,number];
type Context = CanvasRenderingContext2D;
type Pose = {key:string;n:number;guard?:number};
type Track = (Pose & {t:number})[];
type Attack = {pose:number;target:string;angle:number;at:Point};
type Actor = {
 name:string;h:number;dir:number;tint:string;order:string[];names:string[];
 attacks:Record<string,Attack>;keys:Record<string,{row:number;poses:number[][]}>;
 guard: {width:number;left:number;columns:number;period:number;min:number;max:number;outlines:number[][]};
};
export type Strike = Attack & {
 id:string;key:string;name:string;index:number;i:number;last:boolean;when:number;receive:number;
 power:number;stride:number;start:number;finish:number;hold:number;
};
export type Move = 'first'|'second'|'third'|'double'|'triple'|'idle'|'taunt';
export type Plan = {id:string;kind:Move;events:Strike[];moves:Track;react:Track;end:number;seconds:number;both?:boolean};
type Viewport = ReturnType<typeof layout>;
const roster={...rig.actors,...machines.actors} as unknown as Record<string,Actor>,cell=rig.size;
const limit=(v:number,a=0,b=1)=>Math.max(a,Math.min(b,v));
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
function smooth(a:number,b:number,t:number){const f=limit((t-a)/(b-a));return f*f*(3-2*f)}
const pulse=(a:number,b:number,c:number,d:number,t:number)=>smooth(a,b,t)*(1-smooth(c,d,t));
const random=(n:number)=>{const q=Math.sin(n*754.31+17.52)*43291.78;return q-Math.floor(q)};
const choices:Record<Move,number[]>={first:[0],second:[1],third:[2],double:[0,1],triple:[0,1,2],idle:[],taunt:[]};
const pacing:Record<string,{contacts:number[];single:number[];tail:number;stride:number[]}>= {
 linjin: {contacts:[16,40,72],single:[22,25,30],tail:39,stride:[.036,.064,.031]},
 baici:  {contacts:[18,48,84],single:[24,29,34],tail:40,stride:[.052,.060,.076]},
 youzhun:{contacts:[14,38,66],single:[20,24,25],tail:35,stride:[.057,.066,.082]},
 hongling:{contacts:[14,41,72],single:[20,26,30],tail:35,stride:[.052,.069,.074]},
 linghao:{contacts:[21,55,99],single:[25,33,39],tail:47,stride:[.042,.056,.049]},
 lishan: {contacts:[20,53,93],single:[30,29,40],tail:43,stride:[.084,.064,.076]}
};
const memo=new Map<string,Plan>();
// 连接点直接从收势进入下一次蓄力，中间不插站姿。最重一击略停留。
export function pattern(id:string,kind:Move='triple'):Plan{
 const k=id+'-'+kind;
 const cached=memo.get(k);if(cached)return cached;
 const spec=roster[id],p=pacing[id],order=choices[kind];
 if(!spec||!order)throw Error('未知拳手或动作 '+k);
 const events=order.map((i,index)=>{
    const key=spec.order[i],tag=spec.attacks[key],last=index===order.length-1;
    const when=order.length>1?p.contacts[index]:p.single[i];
    const power=last?(i===2?1.14:i===1?1:.86):.63+index*.15;
    return {id,i,index,key,last,name:spec.names[i],when,receive:when+2,start:0,finish:0,hold:0,
      power:power*(id==='lishan'?1.08:id==='youzhun'?.94:1),stride:p.stride[i],...tag};
 });
 const end=events.length?events[events.length-1].when+p.tail+(kind==='double'?0:kind==='triple'?4:7):kind==='idle'?spec.guard.period-1:183;
 const moves:Track=[],react:Track=[];
 function put(track:Track,t:number,key:string,n:number){track.push({t,key,n})}
 const windups:Record<string,number[][]>={
   'linjin-rise':[[0,1],[.31,2],[.72,3]],
   'linjin-cross':[[0,1],[.57,2]],
   'baici-cross':[[0,1],[.44,2],[.86,3]],
   'baici-spin':[[0,1],[.27,2],[.64,3]],
   'youzhun-low':[[0,1],[.37,2],[.78,3]],
   'youzhun-spin':[[0,1],[.31,2],[.70,3]],
   // 第四张抬膝过渡的机械臂方向与邻帧冲突，直接从最高点落锤。
   'lishan-slam':[[0,1],[.34,2]],
   'hongling-base':[[0,1]],'hongling-second':[[0,1],[.40,2]],'hongling-third':[[0,1],[.48,2]],
   'linghao-base':[[0,1]],'linghao-second':[[0,1],[.44,2]],'linghao-third':[[0,1],[.38,2]],
   'lishan-body':[[0,1],[.38,2],[.75,3]]
 };
 for(const [ix,e] of events.entries()){
   const prev=events[ix-1],next=events[ix+1];
   const start=prev?prev.when+Math.round((e.when-prev.when)*.43):4;
   const t=e.when,hold=e.last?(e.i===2?7:5):3;
   const recover=next?t+Math.round((next.when-t)*.43):end-5;
   e.start=start;e.finish=recover;e.hold=hold;
   const pre=windups[id+'-'+e.key]||[[0,1],[.43,2],[.79,3]];
   for(const [u,n] of pre)put(moves,Math.round(lerp(start,t,u)),e.key,n);
   put(moves,t,e.key,e.pose);
   const back=e.pose===3?[4,5,6]:[5,6];
   if(!e.last&&id==='linjin'&&e.key==='cross')back.pop();
   const from=t+hold;
   back.forEach((n,i)=>put(moves,Math.round(lerp(from,recover,i/(back.length+(e.last?.55:0)))),e.key,n));
   if(e.last){
     put(moves,Math.floor(lerp(from,recover,.79)),e.key,7);
     put(moves,recover,'idle',0);
   }
   // 同一击的发力与受力共享一只时钟。高位、下段、躯干和破防各有自己的受力方向。
   const until=next?next.when-5:end-4;
   const hurt=e.receive;
   put(react,t-5,'react',e.target==='leg'?0:5);
   const responses:Record<string,[number,string,number][] >={
    leg:  [[0,'react',1],[.33,'react',2],[.72,'hit',1]],
    body: [[0,'react',3],[.21,'react',4],[.54,'react',3],[.78,'react',5]],
    head: id==='baici'&&e.key==='cross'?[[0,'react',5],[.19,'hit',2],[.49,'hit',3],[.77,'react',2]]:[[0,'hit',2],[.22,'hit',3],[.43,'hit',4],[.62,'hit',5],[.83,'react',5]],
    lift: [[0,'hit',2],[.20,'react',6],[.40,'hit',4],[.65,'hit',5],[.83,'react',5]],
    side: [[0,'hit',2],[.14,'react',6],[.44,'hit',4],[.66,'hit',5],[.84,'react',2]],
    smash:[[0,'react',5],[.11,'react',3],[.24,'react',4],[.48,'hit',5],[.77,'react',3],[.90,'react',2]]
   };
   for(const [u,key,n] of responses[e.target])put(react,Math.round(lerp(hurt,until,u)),key,n);
   if(e.last)put(react,until,'idle',0);
 }
 const result={id,kind,events,moves,react,end,seconds:end/60};
 memo.set(k,result);return result;
}
function at(track:Track,t:number){for(let i=track.length-1;i>=0;i--)if(track[i].t<=t)return track[i];return null}
export function stance(id:string,t:number):Pose{
 const {period,outlines}=roster[id].guard;
 const index=Math.floor(((t%period+period)%period)/period*outlines.length);
 return {key:'idle',n:0,guard:index};
}
function sample(plan:Plan,defender:string,t:number){
 let a:Pose|null=at(plan.moves,t),b:Pose|null=at(plan.react,t);
 let drive=0,recoil=0;let phase=null;
 for(const e of plan.events){
   const time=t-e.when;
   if(t>=e.start)phase=e;
   drive+=e.stride*pulse(e.start-1,e.when,e.when+e.hold,e.finish+2,t);
   drive-=.009*pulse(e.start-2,e.start+1,e.start+2,e.when,t);
   const force=e.power*(e.target==='body'?.031:e.target==='leg'?.026:.061);
   recoil+=force*pulse(e.receive-.5,e.receive+4,e.receive+6,e.receive+(e.last?29:16),t);
 }
 if(t<0||t>=plan.end){a=null;b=null;phase=null;drive=0;recoil=0}
 if(plan.kind==='taunt'){
   const seq=[0,1,2,3,4,5,6,7,7,7,7,7,7,6,5,4,2,1,0];
   a={key:'win',n:seq[Math.floor(limit(t/plan.end,0,.999)*seq.length)]};
 }
 return {attacker:a||stance(plan.id,0),defender:b||stance(defender,0),drive,recoil,phase};
}
type Atlas={image:HTMLImageElement; frames?:number[][]};
const art=new Map<string,Atlas>(),rests=new Map<string,HTMLImageElement>();
let rosterVersion=0;
export const spriteURL=(id:string,idle=false)=>fighterMedia(id,'three-lab/assets/fighters-v2/'+(idle?'guard/':'')+id+'.webp');

async function load(url:string){
 const image=new Image();
 image.src=url;
 await image.decode();
 return image;
}
async function actionSheet(id:string):Promise<Atlas>{
 const url='three-lab/assets/fighters-v2/motion2x/'+id;
 try{
   const [image,meta]=await Promise.all([load(url+'.webp?v=1'),
     fetch(url+'.json?v=1',{signal:AbortSignal.timeout(8000)}).then(r=>r.json())]);
   const {width,height,frames}=meta;
   if(width===image.naturalWidth&&height===image.naturalHeight&&Array.isArray(frames)&&frames.length===56&&
      frames.every((f:number[])=>f.length===8&&f.every(n=>Number.isInteger(n)&&n>=0)&&
        f.slice(4).every(n=>n>0)&&f[0]+f[6]<=width&&f[1]+f[7]<=height&&f[2]+f[4]<=cell&&f[3]+f[5]<=cell))
     return {image,frames};
 }catch{ /* 网络或解码异常时才下载标准图集。 */ }
 const image=await load(spriteURL(id));
 if(image.naturalWidth!==cell*8||image.naturalHeight!==cell*7)throw Error('拳手图集损坏 '+id);
 return {image};
}
async function fallbackGuard(id:string,version:number){
 const spec=roster[id].guard;
 const sheet=await load(spriteURL(id,true)).catch(()=>null);
 if(version===rosterVersion&&sheet&&sheet.naturalWidth===spec.width*spec.columns&&sheet.naturalHeight===cell*spec.outlines.length/spec.columns)
   rests.set(id,sheet);
}
export async function preload(ids:string[]){
 const version=++rosterVersion;
 for(const map of [art,rests])for(const id of map.keys())if(!ids.includes(id))map.delete(id);
 const layer=guardLayer(()=>{
   for(const id of art.keys())if(!rests.has(id))void fallbackGuard(id,rosterVersion);
 });
 layer?.retain(ids);
 async function standing(id:string){
   if(layer?.has(id)||rests.has(id))return;
   if(layer){
     try{
       const [data,texture]=await Promise.all([
         fetch('three-lab/assets/fighters-v2/skin/'+id+'.bin?v=1',{signal:AbortSignal.timeout(8000)}).then(r=>{
           if(!r.ok)throw Error('拳架载入失败');
           return r.arrayBuffer();
         }),
         load(fightPortrait(fighterInfo(id)!.art))
       ]);
       if(version===rosterVersion)layer.install(id,data,texture);
       return;
     }catch{ /* 在不支持独立骨架渲染或资源丢失时，使用旧版 64 帧拳架。 */ }
   }
   await fallbackGuard(id,version);
 }
 await Promise.all([...new Set(ids)].map(async id=>{
   const guard=roster[id]?.guard;
   if(!guard)throw Error('未找到拳手 '+id);
   const [action]=await Promise.all([art.get(id)??actionSheet(id),standing(id)]);
   if(version===rosterVersion)art.set(id,action);
 }));
}
export function layout(w:number,h:number,portrait=false,top=0){
 if(portrait){
   const size=Math.min((h-top)*.90,w*.377);
   return {w,h,portrait,size,base:w*.34,floor:h-3,edge:.76};
 }
 // 横屏的两席共用固定的场边范围。中央四成留给棋盘，位移只作小幅重心转移。
 return {w,h,portrait,size:Math.min(w*.301,(h-top)*.883,h*.71),base:w*.104,floor:h-Math.max(7,h*.036),edge:.306};
}
function place(view:Viewport,id:string,side:number,pose:Pose,shift=0){
 const spec=roster[id],mirror=side===0?1:-1,flip=spec.dir*mirror;
 const track=spec.keys[pose.key],p=track.poses[pose.n],h=view.size*spec.h;
 const [cx,cy,ref,foot1,foot2]=p;
 const guard=pose.guard===undefined?null:spec.guard;
 const [left,right,up]=guard?guard.outlines[pose.guard!]:[p[5],p[6],p[7]];
 // 用整个循环的包围范围约束位置，避免换重心时鞋底跟随轮廓左右滑。
 const min=spec.dir>0?(guard?.min??left):-(guard?.max??right);
 const max=spec.dir>0?(guard?.max??right):-(guard?.min??left);
 const edge=guard?view.edge:view.portrait?.76:.306;
 const anchor=limit(view.base+shift*h,.006*view.w-min*h,edge*view.w-max*h);
 const x=side?view.w-anchor:anchor, y=view.floor;
 const px=(u:number,v:number):Point=>[x+u*h*flip,y+v*h];
 return {id,pose,x,y,h,px,flip,side,mirror,anchor,
  left:Math.min(px(left,0)[0],px(right,0)[0]),right:Math.max(px(left,0)[0],px(right,0)[0]),top:y-up*h,
  shadow(g:Context){
   const x1=px(foot1,0)[0],x2=px(foot2,0)[0],span=Math.abs(x1-x2);
   const shade=(ax:number,r:number,b:number,alpha:number)=>{
     g.save();g.translate(ax,y+1);g.scale(r,b);
     const q=g.createRadialGradient(0,0,0,0,0,1);
     q.addColorStop(0,'rgba(2,4,5,'+alpha+')');q.addColorStop(1,'rgba(2,4,5,0)');
     g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore()
   };
   shade((x1+x2)/2,span*.63+h*.085,h*.046,.64);
   if(span<h*.22)shade((x1+x2)/2,h*.135,h*.022,.93);
   else for(const pos of [lerp(x1,x2,.1),lerp(x2,x1,.1)])shade(pos,h*.145,h*.019,.92);
  },
  paint(g:Context){
   const sheet=art.get(id);
   if(!sheet)throw Error('缺失图集 '+id);
   const scale=h/ref;
   g.save();g.translate(x,y);g.scale(flip*scale,scale);
   if(pose.guard!==undefined&&drawGuard(g,id,pose.guard,cx,cy)){g.restore();return}
   const rest=guard&&rests.get(id);
   if(rest&&guard&&pose.guard!==undefined){
     const {columns,width,left}=guard;
     g.drawImage(rest,pose.guard%columns*width,Math.floor(pose.guard/columns)*cell,width,cell,left-cx,-cy,width,cell);
   }else if(sheet.frames){
     const [sx,sy,x,y,w,h,dw,dh]=sheet.frames[track.row*8+pose.n];
     g.drawImage(sheet.image,sx,sy,dw,dh,x-cx,y-cy,w,h);
   }else g.drawImage(sheet.image,pose.n*cell,track.row*cell,cell,cell,-cx,-cy,cell,cell);
   g.restore()
  }
 };
}
function resolve(view:Viewport,ids:string[],side:Side,plan:Plan|null,t:number,clock=t){
 const poses=ids.map((id,i)=>stance(id,clock+i*20));
 const delta=[0,0];
 if(plan&&t>=0&&t<plan.end){
   const other=1-side,s=sample(plan,ids[other],t);
   if(s.attacker.key!=='idle')poses[side]=s.attacker;
   if(plan.kind==='taunt'){
     if(plan.both)poses[other]=s.attacker;
   }else if(s.defender.key!=='idle')poses[other]=s.defender;
   delta[side]=s.drive;delta[other]=-s.recoil;
   if(view.portrait){
     const h=view.size*roster[ids[side]].h;
     for(const event of plan.events){
       const factor=pulse(event.start-1,event.when,event.when+event.hold,event.finish,t);
       const point=Math.abs(event.at[0]);
       const reach=(view.w-2*view.base)/h-point;
       const close=limit(reach-event.stride-.046,-.05,.42);
       delta[side]+=factor*close;
       delta[other]+=factor*limit(reach-.50,0,.115);
     }
   }
 }
 return ids.map((id,i)=>place(view,id,i,poses[i],delta[i]));
}
function glow(g:Context,x:number,y:number,r:number,color:string,a:number){
 if(a<=0)return;
 g.save();g.globalCompositeOperation='lighter';g.globalAlpha=limit(a);
 const fill=g.createRadialGradient(x,y,0,x,y,r);
 fill.addColorStop(0,color);fill.addColorStop(.32,color+'6a');fill.addColorStop(1,color+'00');
 g.fillStyle=fill;g.fillRect(x-r,y-r,r*2,r*2);g.restore();
}
function poly(g:Context,coords:number[],c:string){
 g.beginPath();g.moveTo(coords[0],coords[1]);
 for(let i=2;i<coords.length;i+=2)g.lineTo(coords[i],coords[i+1]);
 g.closePath();g.fillStyle=c;g.fill();
}
function arc(g:Context,r:number,from:number,to:number,weight:number,c:string){
 const q=[];for(let i=0;i<26;i++){
   const k=i/25,theta=lerp(from,to,k);q.push(Math.cos(theta)*r,Math.sin(theta)*r);
 }
 for(let i=25;i>=0;i--){
   const k=i/25,theta=lerp(from,to,k),s=r-weight*Math.pow(Math.sin(k*Math.PI),1.3);
   q.push(Math.cos(theta)*s,Math.sin(theta)*s);
 }
 poly(g,q,c);
}
function flare(g:Context,x:number,y:number,c:string,face:number,angle:number,t:number,h:number,strength:number,received:boolean,style:string){
 if(t< -4||t>21)return;
 const u=limit(t/21),speed=1-(1-u)**3,fade=(1-u)**2;
 const size=h/460*strength,seed=Math.abs(angle)*17;
 g.save();g.translate(x,y);g.scale(face*size,size);
 g.rotate(angle*Math.PI/180);
 const curved=['side','lift','smash','leg'].includes(style);
 if(!received){
   const v=limit((t+4)/7),f=pulse(-4,0,1,10,t);
   if(curved&&t<12){
     g.save();g.translate(-115,36);g.scale(1,.53);
     g.globalAlpha=f*.88;
     arc(g,158,-2.83+v*1.1,.03+v*.42,21,c);arc(g,147,-2.4+v,.26+v*.18,6,'#fffcda');
     arc(g,175,-1.7+v*.6,-.14+v*.60,4,c);g.restore();
   }
   for(let i=0;i<10;i++){
     const ry=(random(i+31)-.5)*79;
     const start=-6+(v-.84)*76-random(i+2)*46,len=(42+random(i+311)*99)*f;
     g.globalAlpha=f*(.43+random(i+134)*.52);
     poly(g,[start,ry,start-len,ry*1.17,start-len*.34,ry+1+random(i+17)*5],i%3?c:'#fff0cd');
   }
   g.globalAlpha=1;
   glow(g,0,0,83,c,f*.76);
   if(t<0){g.restore();return}
 }
 if(t<0){g.restore();return}
 const k=received?1:.7;
 g.scale(k,k);glow(g,0,0,132+speed*70,c,.66*fade);
 if(t<9){
   g.globalAlpha=limit((9-t)/7);
   g.save();g.rotate(-.21);g.scale(.57,1);
   arc(g,29+83*speed,-2.7,.8,11*fade,c);
   arc(g,35+83*speed,.8,3,4*fade,'#ffeed9');
   arc(g,46+84*speed,-1.3,1,3*fade,c);
   g.restore();
 }
 for(let i=0;i<(received?29:16);i++){
   const s=random(i+23),a=i%4?(random(i+seed+18)-.5)*4.6:Math.PI*2*random(i+1);
   const dx=Math.cos(a),dy=Math.sin(a);
   const r=17+speed*(43+s*158);
   const bx=dx*r+t,by=dy*r*.81+u*u*85,th=(.7+3.2*random(i+70))*fade;
   const trail=(9+59*random(i+4))*fade;
   g.globalAlpha=limit(1.7*(1-u-s*.32));
   poly(g,[bx,by,bx-dx*trail-dy*th,by-dy*trail+dx*th,bx-dx*trail*1.8,by-dy*trail*1.8,
     bx-dx*trail+dy*th,by-dy*trail-dx*th],i%4?c:'#fff8dc');
 }
 if(t<6){
   const s=1-t/6;g.globalAlpha=s;
   for(const [radius,color] of [[100,c],[68,'#fff5d4']] as const){
     const points=[];
     for(let j=0;j<28;j++){
       const a=j/14*Math.PI+.08,r=(j%2?.13:random(j+32)*.9+.24)*radius;
       points.push(Math.cos(a)*r,Math.sin(a)*r);
     }
     poly(g,points,color);
   }
   poly(g,[-81,-1,0,-5,122,1,0,5],'#fff9e6');
 }
 g.restore();
}
const reception:Record<string,Point>={head:[.01,-.819],body:[.032,-.581],lift:[.035,-.804],side:[.018,-.836],leg:[.07,-.49],smash:[.039,-.692]};
export function draw(g:Context,view:Viewport,ids:string[],side:Side,plan:Plan|null,t:number,
 {fx=1,clock=t,acting}:{fx?:number;clock?:number;acting?:Side}={}){
 const current=resolve(view,ids,side,plan,t,clock);
 const a=current[side],b=current[1-side];
 const active=plan&&plan.events.length&&t>=0&&t<plan.end;
 const color=roster[a.id].tint;
 g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 // 回合灯跟随拳手的站位，不影响出拳、击中和终局的演出光。
 if(acting!==undefined){
   const {x,y,h}=current[acting],light=acting===0?'#ffad46':'#52ddff';
   g.save();g.translate(x,y-.56*h);g.scale(.68,1);
   glow(g,0,0,.64*h,light,.55);
   g.restore();
   g.save();g.translate(x,y);g.scale(1,.11);
   glow(g,0,0,.43*h,light,.86);
   g.restore();
 }
 for(const fighter of current)fighter.shadow(g);
 const contacts:{e:Strike;origin:Point;dest:Point}[]=[];
 if(active&&fx){
   for(const e of plan.events){
     if(t<e.when-5||t>e.receive+21)continue;
     const pair=resolve(view,ids,side,plan,e.when),mark=resolve(view,ids,side,plan,e.receive);
     const origin=pair[side].px(...e.at);
     const receiver=mark[1-side];
     const target:Record<string,number>={linjin:.09,baici:.17,youzhun:.108,lishan:.044,hongling:.132,linghao:.104};
     const point=e.target==='leg'?[target[receiver.id],-.49]:reception[e.target];
     const dest:Point=[receiver.x+receiver.mirror*receiver.h*point[0],receiver.y+receiver.h*point[1]];
     contacts.push({e,origin,dest});
     glow(g,...origin,.29*a.h,color,.39*pulse(-5,-1,1,13,t-e.when)*fx);
     glow(g,...dest,.32*b.h,color,.38*pulse(-1,1,3,15,t-e.receive)*fx);
   }
 }
 for(const fighter of [b,a]){
   g.save();
   if(acting!==undefined){
     if(typeof g.filter==='string')g.filter=fighter.side===acting?'brightness(1.12)':'brightness(.67) saturate(.64)';
     else if(fighter.side!==acting)g.globalAlpha=.66;
   }
   fighter.paint(g);
   g.restore();
 }
 if(active&&fx){
   for(const {e,origin,dest} of contacts){
     const time=t-e.when,hit=t-e.receive,profile=e.target;
     g.save();
     if(!view.portrait){
       g.beginPath();g.rect(side?view.w*.654:0,0,view.w*.346,view.h);g.clip();
     }
     const kick=view.portrait&&profile==='smash';
     const pivot:Point=kick?[origin[0],origin[1]-a.h*.1]:origin;
     flare(g,...pivot,color,a.mirror,e.angle,time,a.h,e.power*fx*(view.portrait?.82:1),false,profile);
     if(profile==='smash'&&time>2){
       const end=resolve(view,ids,side,plan,e.when+e.hold)[side];
       flare(g,end.x+end.mirror*end.h*.42,end.y-end.h*.018,color,a.mirror,0,time-7,end.h,e.power*.68*fx,true,'body');
     }
     g.restore();
     if(!view.portrait){
       g.save();
       g.beginPath();g.rect(side?0:view.w*.654,0,view.w*.346,view.h);g.clip();
       flare(g,...dest,color,a.mirror,e.angle,hit,b.h,e.power*fx,true,profile);
       g.restore();
     }
   }
 }
 g.restore();
 return current;
}

// 视频不可用时仍使用本局拳手的受击或挑衅图，避免切回旧角色。
export function standin(g:Context,id:string,defeat:boolean,progress:number){
 if(!art.has(id))return false;
 const {width:w,height:h}=g.canvas;
 const view={w,h,base:w*.50,portrait:true,floor:h*.965,size:Math.min(w*.72,h*.89),edge:.96};
 const frame=Math.min(7,Math.floor(progress*11));
 const actor=place(view,id,0,{key:defeat?'hit':'win',n:frame});
 g.clearRect(0,0,w,h);actor.shadow(g);actor.paint(g);return true;
}
