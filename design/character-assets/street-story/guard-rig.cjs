'use strict';
// 画面坐标采用 448 像素标准拳架，Z 正向朝相机。骨点按每位拳手的站姿单独定位。
// 前脚与后脚以出拳方向区分，手臂顺序从画面左到右。
const {Vector3:V,Quaternion:Q,Matrix4:M,Euler}=require('../../three-lab/node_modules/three/build/three.core.js');
const height=448,cols=8,count=64;
const person={
 hongling:{
  waist:[214,220,0],sternum:[196,147,0],neck:[194,107,3],head:[181,78,14],
  arms:[[[178,130,-12],[151,185,-5],[145,153,5],[150,141,10]],[[271,133,21],[267,207,27],[202,182,46],[192,170,54]]],
  legs:[[[197,231,15],[163,287,46],[146,386,25],[101,413,25]],[[238,228,-15],[263,291,-1],[323,385,-20],[277,416,-5]]],
  size:[29,28,17,17,15],sway:5.8,drop:2.1,breath:1.5,heel:3.9,lead:.75,guard:3.4,tilt:.021,
  loose:[[226,76,8],[347,63,6],18,.038]
 },
 linghao:{
  waist:[218,239,0],sternum:[214,157,0],neck:[210,121,0],head:[212,105,8],
  arms:[[[160,111,12],[109,214,28],[114,141,48],[118,123,55]],[[302,122,22],[328,208,32],[270,169,59],[253,145,65]]],
  legs:[[[191,255,8],[144,306,40],[131,372,30],[85,413,18]],[[249,256,-14],[285,316,31],[317,379,0],[262,416,3]]],
  size:[30,60,34,36,32],sway:2.1,drop:1,breath:.82,heel:.94,lead:.21,guard:1.6,tilt:.013,
  loose:[[218,190,33],[210,229,37],9,.04]
 }
};
const unit=(a,b)=>b.clone().sub(a).normalize();
const pose=(p,q,target)=>new M().makeRotationFromQuaternion(q).setPosition(target.clone().sub(p.clone().applyQuaternion(q)));
const rotate=(a,b,c)=>new Q().setFromEuler(new Euler(a,b,c,'YXZ'));
const point=(p,mat)=>p.clone().applyMatrix4(mat);
const transfer=(a,b,p,q)=>pose(a,new Q().setFromUnitVectors(unit(a,b),unit(p,q)),p);
const line=([x,y,z])=>new V(x,y,z);
const limb=v=>v.map(line);
const PI=Math.PI;
function hinge(a,b,c,p,r){
 // 固定两段骨长。膝和肘的弯曲方向由初始姿势在三维空间中的关节平面决定。
 const L=a.distanceTo(b),R=b.distanceTo(c),distance=p.distanceTo(r),d=Math.min(L+R-.001,distance);
 const axis=unit(p,r),bend=b.clone().sub(a);
 bend.addScaledVector(axis,-axis.dot(bend)).normalize();
 const u=(L*L-R*R+d*d)/(2*d),v=Math.sqrt(Math.max(0,L*L-u*u));
 return {mid:p.clone().addScaledVector(axis,u).addScaledVector(bend,v),reach:p.clone().addScaledVector(axis,d),over:distance-d};
}
function rig(id,actor=require('./base.json').actors[id],cfg=person[id],width=384){
 const face=actor.dir;
 const [skull,body,arm,thigh,calf]=cfg.size;
 const waist=line(cfg.waist),sternum=line(cfg.sternum),neck=line(cfg.neck),head=line(cfg.head);
 const arms=cfg.arms.map(limb),legs=cfg.legs.map(limb);
 const [from,to,radius,swing]=cfg.loose,origin=line(from),tip=line(to);
 const bones=[];
 function bone(name,a,b,r,priority=1){
   bones.push({name,a,b,r,priority});
 }
 bone('hip',waist.clone().add(new V(-body*.76,1,0)),waist.clone().add(new V(body*.76,1,0)),body*.83);
 bone('back',waist,sternum,body*.93);
 bone('chest',sternum,neck,body);
 bone('collar',arms[0][0],arms[1][0],arm*1.22);
 bone('head',neck,head,skull,1.27);
 for(const [i,[a,b,c,d]] of arms.entries()){
   bone('arm'+i,a,b,arm);
   bone('fore'+i,b,c,arm,1.16);
   bone('fist'+i,c,d,arm*1.09,1.25);
 }
 for(const [i,[a,b,c,d]] of legs.entries()){
   bone('leg'+i,a,b,thigh);
   bone('shin'+i,b,c,calf);
   bone('boot'+i,c,d,calf*1.2,1.3);
 }
 bone('trim',origin,tip,radius,1.14);
 function attach(x,y){
   // 蒙皮权重从各段骨骼的胶囊体取样。前臂和拳套位于胸口、面部之前。
   const near=bones.map(({a,b,r,priority,name},index)=>{
     const dx=b.x-a.x,dy=b.y-a.y;
     const u=Math.min(1,Math.max(0,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));
     const dist2=(x-a.x-u*dx)**2+(y-a.y-u*dy)**2;
     const dist=Math.sqrt(dist2);
     const z=a.z+(b.z-a.z)*u+Math.sqrt(Math.max(.02,r*r-dist2));
     let weight=priority*Math.exp(-dist2/(r*r)*1.08);
     if(name==='head'&&y>neck.y+5)weight*=.3;
     if(name==='head'&&y<neck.y-9)weight*=2;
     if(name==='trim'&&id==='linjin'&&y>174)weight*=8;
     if(name==='trim'&&id==='lishan'&&x<304)weight*=.04;
     if(name==='trim'&&id==='hongling'&&x>260)weight*=6;
     if(name==='trim'&&id==='linghao')weight*=.35;
     if(name.startsWith('boot')&&y>cuffs[Number(name.at(-1))]-4)weight*=6;
     if(name.startsWith('fist')&&dist<r*.94)weight*=2.2;
     return {index,name,z,weight:weight**3};
   }).sort((a,b)=>b.weight-a.weight).slice(0,4);
   const sum=near.reduce((n,b)=>n+b.weight,0);
   return [...[x,y,near.reduce((n,b)=>n+b.weight*b.z/sum,0)],...near.map(b=>b.index),...near.map(b=>b.weight/sum)];
 }
 const cuffs=legs.map(a=>a[2].y);
 const left=Math.round(actor.keys.idle.poses[0][0]-width/2),points=[],triangles=[];
 const stride=3,columns=width/stride+1;
 for(let j=0;j<=Math.ceil(height/stride);j++)for(let i=0;i<columns;i++){
   points.push(...attach(left+stride*i,Math.min(height,stride*j)));
   if(j&&i){const n=j*columns+i;triangles.push(n-columns-1,n-columns,n,n-columns-1,n,n-1)}
 }
 const samples=[];
 function sample(f){
   const u=f/count*2*PI,two=id==='hongling'||id==='youzhun'||id==='linjin',tempo=two?2:1;
   const wave=(n,p=0)=>Math.sin(n*u+p)-Math.sin(p);
   const raised=(n,offset=0)=>.5-.5*Math.cos(n*u+offset);
   // 一次换重心，一次回收。红绫有第二拍轻试步，零号把力量留在后腿。
   const shift=.77*wave(tempo)+.23*wave(tempo+1,-.31);
   const lateral=cfg.sway*shift,breath=.88*wave(1,-.34)+.12*wave(2,.18);
   const dip=cfg.drop*(.68*raised(2*tempo)+.32*raised(1));
   const mass=waist.clone().add(new V(face*lateral,dip+.3*breath,1.35*shift));
   const pelvic=pose(waist,rotate(.005*breath,-face*.034*shift,face*.012*shift),mass);
   const bodyAxis=rotate(.013*breath,face*.062*shift,face*cfg.tilt*shift);
   const back=pose(waist,bodyAxis,mass);
   const chestTarget=point(sternum,back).add(new V(.53*face*breath,-cfg.breath*breath,.95*breath));
   const chest=pose(sternum,bodyAxis.clone().multiply(rotate(.019*breath,-face*.037*wave(tempo,.52),face*.01*breath)),chestTarget);
   const n=point(neck,chest);
   const gaze=pose(neck,rotate(.003*wave(2),-.02*face*shift,-.016*face*wave(tempo,.55)),n);
   const matrices={hip:pelvic,back,chest,collar:chest,head:gaze};
   const metrics={head:point(head,gaze).toArray(),hips:mass.toArray(),heels:[],reach:0};
   for(const [i,[a,b,c,d]] of legs.entries()){
     // 脚掌在接触点绕横轴滚动，脚尖保持在地上。膝关节吸收骨盆的移动。
     const angle=(i?cfg.lead:cfg.heel)*Math.PI/180;
     const active=Math.max(0,(i?-1:1)*shift);
     const sole=pose(d,rotate(0,0,face*angle*active),d);
     const p=point(a,pelvic),r=point(c,sole);
     const {mid,over}=hinge(a,b,c,p,r);
     matrices['leg'+i]=transfer(a,b,p,mid);matrices['shin'+i]=transfer(b,c,mid,r);
     matrices['boot'+i]=sole;
     metrics.reach=Math.max(metrics.reach,over);
     metrics.heels.push(new V(d.x-40*face,d.y,d.z).applyMatrix4(sole).y-d.y);
   }
   for(const [i,[a,b,c,d]] of arms.entries()){
     const near=face>0?i===1:i===0;
     const p=point(a,chest),q=point(c,chest);
     const flex=cfg.guard*((near?.78:.44)*wave(tempo+1,near?.26:-.13)+.22*wave(1));
     q.add(new V(face*(flex+.37*shift),cfg.guard*.61*wave(2,near?-1:.46),.65*flex));
     const {mid,reach}=hinge(a,b,c,p,q);
     matrices['arm'+i]=transfer(a,b,p,mid);matrices['fore'+i]=transfer(b,c,mid,reach);
     matrices['fist'+i]=pose(c,rotate(.02*shift,.036*breath,face*.034*wave(2,near?.45:-.62)),reach);
   }
   const carrier=id==='linjin'?matrices.fore1:id==='lishan'?pelvic:id==='baici'||id==='hongling'?gaze:id==='linghao'?chest:matrices.arm0;
   matrices.trim=pose(origin,rotate(0,0,swing*(.56*wave(tempo,-.47)+.44*wave(tempo+1,-1.15))),point(origin,carrier));
   samples.push(metrics);
   return bones.flatMap(b=>matrices[b.name].elements);
 }
 const poses=Array.from({length:count},(_,i)=>sample(i));
 const span=f=>+(Math.max(...samples.map(f))-Math.min(...samples.map(f))).toFixed(2);
 const stats={headX:span(s=>s.head[0]),headY:span(s=>s.head[1]),hipX:span(s=>s.hips[0]),rear:span(s=>s.heels[0]),front:span(s=>s.heels[1]),over:Math.max(...samples.map(s=>s.reach))};
 return {points,triangles,poses,stats,cols,width,height,left};
}
module.exports={rig,person};
if(require.main===module)for(const id of Object.keys(person))console.log(id,rig(id).stats);
