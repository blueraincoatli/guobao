'use strict';
// 将原拳架的双段关节、重心、脚跟及布条运动烘成骨骼矩阵。纹理直接取游戏里的全尺寸立绘。
// 每人只加载一套权重和 64 帧矩阵，无需在运行时解码 64 张 1536 高的透明图。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {rig,person}=require('../street-story/guard-rig.cjs');
const cast={...require('./boxers.cjs'),...person};
const actors={...require('../../three-lab/src/fighter-rig.json').actors,...require('../../three-lab/src/machine-rig.json').actors};
const out=path.resolve(__dirname,'../../flow-v1/three-lab/assets/fighters-v2/skin');
fs.mkdirSync(out,{recursive:true});
// 在 448 坐标系中配准立绘的脚底、脸和躯干，保留原画的纵横比。
const placement={
  linjin:  [59.16,44.86,255.93,383.89],
  baici:   [168.85,29.77,262.74,394.11],
  youzhun: [46.87,14.98,282.35,423.53],
  lishan:  [146.15,33.44,262.27,393.4],
  hongling:[90.79,17.53,278.1,406.82],
  linghao: [71.85,40.88,306.92,383.74],
};
function pack(id){
  const actor=actors[id],guard=actor.guard;
  const {width,height,left,points,poses,stats}=rig(id,actor,cast[id],guard.width);
  const stride=points[11]-points[0],cols=1+Math.ceil(width/stride),rows=1+Math.ceil(height/stride);
  const n=cols*rows,joints=poses[0].length/16;
  assert.equal(n*11,points.length);assert(n<65536);
  assert.equal(left,guard.left);assert.equal(poses.length,guard.outlines.length);
  assert.equal(joints,18);assert(stats.over<.01);
  const matrices=new Float32Array(poses.flat());
  const bytes=Buffer.alloc(40+matrices.byteLength+10*n);
  // 12 个 uint16 头字段、4 个 float32 纹理范围、逐帧 mat4 数组，最后是顶点数据。
  [0x4647,1,width,height,left,stride,cols,rows,poses.length,joints,0,0].forEach((x,i)=>bytes.writeUInt16LE(x,i*2));
  placement[id].forEach((x,i)=>bytes.writeFloatLE(x,24+i*4));
  assert(matrices.every(Number.isFinite));Buffer.from(matrices.buffer).copy(bytes,40);
  for(let i=0;i<n;i++){
    const at=40+matrices.byteLength+10*i,base=i*11;
    bytes.writeInt16LE(Math.round(points[base+2]*64),at);
    let sum=0;
    for(let j=0;j<4;j++){
      bytes[at+2+j]=points[base+3+j];
      // 最重的一个骨骼承担量化尾差，保证每个顶点总权重为 1。
      const w=Math.round(points[base+7+j]*255);
      sum+=w;bytes[at+6+j]=w;
    }
    bytes[at+6]+=255-sum;
    assert.equal(bytes[at+6]+bytes[at+7]+bytes[at+8]+bytes[at+9],255);
  }
  fs.writeFileSync(path.join(out,id+'.bin'),bytes);
  console.log(id,poses.length+' 帧',n+' 顶点',bytes.length+' 字节');
}
for(const id of Object.keys(cast))pack(id);
