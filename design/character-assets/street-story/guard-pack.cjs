'use strict';
// 由绑定好的立体骨架预渲染 64 个姿势。不运行额外的游戏 WebGL 上下文。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('../../../.cache/mobile-qa/node_modules/playwright');
const media=path.resolve(__dirname,'../../flow-v1/three-lab/assets/fighters-v2');
const {person,rig}=require('./guard-rig.cjs');
const group=Object.keys(person);
const out=path.join(media,'guard');
async function draw({poses,points,triangles,width,height,cols,left,id,texture}){
 const sheet=new Image();sheet.src=texture;await sheet.decode();
 const side=document.createElement('canvas');side.width=width*cols;side.height=height*(poses.length/cols);
 const gl=side.getContext('webgl2',{antialias:false,alpha:true,preserveDrawingBuffer:true,premultipliedAlpha:true});
 if(!gl)throw Error('预渲染待机图集需要 WebGL 2');
 function shader(kind,src){
  const sh=gl.createShader(kind);gl.shaderSource(sh,src);gl.compileShader(sh);
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;
 }
 const program=gl.createProgram();
 gl.attachShader(program,shader(gl.VERTEX_SHADER,[
   '#version 300 es','precision highp float;',
   'layout(location=0) in vec3 position;layout(location=1) in vec4 bone;layout(location=2) in vec4 weight;',
   'uniform mat4 joints[18];uniform vec2 cell;uniform float x0;uniform vec2 dims;out vec2 uv;',
   'void main(){',
   '  mat4 skin=joints[int(bone.x)]*weight.x+joints[int(bone.y)]*weight.y+joints[int(bone.z)]*weight.z+joints[int(bone.w)]*weight.w;',
   '  vec3 world=(skin*vec4(position,1.0)).xyz;',
   '  gl_Position=vec4((world.x-x0)/cell.x*2.0-1.0,1.0-world.y/cell.y*2.0,-world.z/512.0,1.0);',
   '  uv=clamp(position.xy,vec2(0.5),vec2(447.5))/dims;',
   '}'].join('\n')));
 gl.attachShader(program,shader(gl.FRAGMENT_SHADER,[
   '#version 300 es','precision highp float;uniform sampler2D art;in vec2 uv;out vec4 frag;',
   'void main(){frag=texture(art,uv);if(frag.a<.002)discard;}'].join('\n')));
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const buffer=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(points),gl.STATIC_DRAW);
 for(const [attr,n,offset] of [[0,3,0],[1,4,12],[2,4,28]]){
   gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,n,gl.FLOAT,false,44,offset);
 }
 const indices=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(triangles),gl.STATIC_DRAW);
 const art=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,art);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sheet);
 const attr=name=>gl.getUniformLocation(program,name);
 gl.uniform1f(attr('x0'),left);gl.uniform2f(attr('cell'),width,height);gl.uniform2f(attr('dims'),sheet.width,sheet.height);
 const joint=attr('joints[0]');
 gl.clearColor(0,0,0,0);gl.enable(gl.DEPTH_TEST);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 for(let i=0;i<poses.length;i++){
  gl.viewport(i%cols*width,side.height-height-Math.floor(i/cols)*height,width,height);
  gl.uniformMatrix4fv(joint,false,new Float32Array(poses[i]));
  gl.drawElements(gl.TRIANGLES,triangles.length,gl.UNSIGNED_SHORT,0);
 }
 if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL 输出失败 '+id);
 const b64=side.toDataURL('image/webp',.955).split(',')[1];
 gl.getExtension('WEBGL_lose_context')?.loseContext();
 return b64;
}
async function analysis({path,width,height,cols,count}){
 const sheet=new Image();sheet.src=path;await sheet.decode();
 const c=document.createElement('canvas');c.width=width;c.height=height;
 const g=c.getContext('2d',{willReadFrequently:true}),frames=[];
 for(let i=0;i<count;i++){
   g.clearRect(0,0,width,height);g.drawImage(sheet,i%cols*width,Math.floor(i/cols)*height,width,height,0,0,width,height);
   const p=g.getImageData(0,0,width,height).data;
   let top=height,base=0,left=width,right=0,footX=0,weight=0;
   for(let y=0;y<height;y++){
    let n=0;for(let x=0;x<width;x++)if(p[(y*width+x)*4+3]>=128){
      n++;left=Math.min(left,x);right=Math.max(right,x);
      if(y>height-42){weight++;footX+=x}
    }
    if(n>4){base=y;top=Math.min(top,y)}
   }
   frames.push({top,base,left,right,footX:footX/weight});
 }
 const span=name=>Math.max(...frames.map(f=>f[name]))-Math.min(...frames.map(f=>f[name]));
 const jump=name=>Math.max(...frames.map((f,i)=>Math.abs(f[name]-frames[(i+1)%count][name])));
 return {count,w:sheet.width,h:sheet.height,bob:span('top'),jump:jump('top'),floor:span('base'),
   padding:Math.min(...frames.map(f=>Math.min(f.left,width-1-f.right))),frames};
}
async function run(filter){
 fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
 const manifest=require('./base.json');
 try{
   const p=await b.newPage();
   await p.route('**/*',r=>{
     const pathname=new URL(r.request().url()).pathname;
     if(pathname==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8">'});
     if(!/^\/(guard\/)?(hongling|linghao)\.webp$/.test(pathname))return r.abort();
     return r.fulfill({path:path.join(media,pathname.slice(1))});
   });
   await p.goto('http://127.0.0.1/');
   for(const id of group){
    if(filter.length&&!filter.includes(id))continue;
    const spec=rig(id);assert(spec.stats.over<.01);
    const data=await p.evaluate(draw,{...spec,id,texture:'/'+id+'.webp'});
    const dest=path.join(out,id+'.webp');fs.writeFileSync(dest,Buffer.from(data,'base64'));
    const {frames,...stats}=await p.evaluate(analysis,{path:'/guard/'+id+'.webp',width:spec.width,height:spec.height,cols:spec.cols,count:spec.poses.length});
    console.log(id,spec.stats,stats,fs.statSync(dest).size);
    assert(stats.padding>=4&&stats.floor<=2&&stats.bob<=9&&stats.jump<=3&&stats.bob>0);

    const actor=manifest.actors[id],[cx,cy,h]=actor.keys.idle.poses[0];
    const round=v=>Math.round(v*10000)/10000;
    const outlines=frames.map(f=>[round((f.left+spec.left-cx)/h),round((f.right+spec.left+1-cx)/h),round((cy-f.top)/h)]);
    actor.guard={width:spec.width,left:spec.left,columns:spec.cols,period:{hongling:162,linghao:228}[id],
      min:Math.min(...outlines.map(a=>a[0])),max:Math.max(...outlines.map(a=>a[1])),outlines};
   }
   fs.writeFileSync(path.resolve(__dirname,'../../three-lab/src/machine-rig.json'),JSON.stringify(manifest)+'\n');
 }finally{await b.close()}
}
if(require.main===module)run(process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1});
