// 64 帧骨骼矩阵驱动单张高清拳架。两席共用一个透明渲染缓存，棋盘不用跟随拳架重绘。
const jointCount = 18;
const vert = `#version 300 es
precision highp float;
layout(location=0) in float depth;
layout(location=1) in uvec4 bone;
layout(location=2) in vec4 weight;
uniform mat4 pose[18];
uniform vec4 placement;
uniform vec4 bounds;
uniform int columns;
out vec2 uv;
void main(){
  vec2 xy=vec2(float(gl_VertexID % columns),float(gl_VertexID / columns))*bounds.w;
  xy.y=min(xy.y,bounds.y);
  xy.x+=bounds.z;
  vec4 v=vec4(xy,depth/64.0,1.0);
  vec3 skinned=(pose[bone.x]*v*weight.x+pose[bone.y]*v*weight.y+
                pose[bone.z]*v*weight.z+pose[bone.w]*v*weight.w).xyz;
  gl_Position=vec4((skinned.x-bounds.z)*2.0/bounds.x-1.0,1.0-2.0*skinned.y/bounds.y,-skinned.z/512.0,1.0);
  uv=(xy-placement.xy)/placement.zw;
}`;
const frag = `#version 300 es
precision highp float;
uniform sampler2D portrait;
in vec2 uv;
out vec4 color;
void main(){
  color=texture(portrait,uv);
  if(any(lessThan(uv,vec2(0.0)))||any(greaterThan(uv,vec2(1.0)))||color.a<0.002)discard;
}`;
type Skin = {
  texture:WebGLTexture; vao:WebGLVertexArrayObject; buffers:WebGLBuffer[];
  width:number; height:number; left:number; stride:number; cols:number; count:number;
  frames:Float32Array; rect:Float32Array;
};

function pipeline(gl:WebGL2RenderingContext) {
  const program=gl.createProgram()!;
  for (const [kind,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]] as const) {
    const shader=gl.createShader(kind)!;
    gl.shaderSource(shader,src);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('拳架着色器不可用');
  return program;
}

class GuardLayer {
  private skins=new Map<string,Skin>();
  private program:WebGLProgram;
  private uniforms:Record<string,WebGLUniformLocation|null>={};
  private canvas:HTMLCanvasElement;
  constructor(private gl: WebGL2RenderingContext){
    this.canvas=gl.canvas as HTMLCanvasElement;
    this.program=pipeline(gl);
    gl.useProgram(this.program);
    for (const name of ['placement','bounds','columns','pose[0]'])this.uniforms[name]=gl.getUniformLocation(this.program,name);
    gl.enable(gl.DEPTH_TEST);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  }
  has(id:string){return this.skins.has(id)&&!this.gl.isContextLost()}
  retain(ids:string[]){
    const gl=this.gl;
    for(const [id,skin] of this.skins)if(!ids.includes(id)){
      gl.deleteTexture(skin.texture);
      gl.deleteVertexArray(skin.vao);
      for(const buffer of skin.buffers)gl.deleteBuffer(buffer);
      this.skins.delete(id);
    }
  }
  install(id:string,data:ArrayBuffer,art:HTMLImageElement){
    if(this.has(id))return;
    const gl=this.gl;
    const [magic,version,width,height,left,stride,cols,rows,n,joints]=new Uint16Array(data,0,12);
    const start=40+n*joints*64;
    if(magic!==0x4647||version!==1||height!==448||!stride||n!==64||joints!==jointCount||
      cols*rows>=65536||data.byteLength!==start+10*cols*rows||gl.isContextLost())throw Error('拳架数据不可用');
    const frames=new Float32Array(data,40,n*joints*16);
    const rect=new Float32Array(data,24,4);
    const indices=new Uint16Array((cols-1)*(rows-1)*6);
    for(let y=1,k=0;y<rows;y++)for(let x=1;x<cols;x++){
      const i=y*cols+x;
      indices[k++]=i-cols-1;indices[k++]=i-cols;indices[k++]=i;
      indices[k++]=i-cols-1;indices[k++]=i;indices[k++]=i-1;
    }
    const vao=gl.createVertexArray()!,buffers=[gl.createBuffer()!,gl.createBuffer()!];
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffers[0]);
    gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(data,start),gl.STATIC_DRAW);
    for(let i=0;i<3;i++)gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(0,1,gl.SHORT,false,10,0);
    gl.vertexAttribIPointer(1,4,gl.UNSIGNED_BYTE,10,2);
    gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,true,10,6);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffers[1]);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
    const texture=gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,art);
    gl.generateMipmap(gl.TEXTURE_2D);
    if(gl.getError()!==gl.NO_ERROR){
      gl.deleteTexture(texture);gl.deleteVertexArray(vao);buffers.forEach(b=>gl.deleteBuffer(b));
      throw Error('高清拳架载入失败');
    }
    this.skins.set(id,{vao,buffers,texture,width,height,cols,left,stride,count:indices.length,frames,rect});
  }
  paint(g:CanvasRenderingContext2D,id:string,index:number,cx:number,cy:number){
    const s=this.skins.get(id),gl=this.gl;
    if(!s||gl.isContextLost())return false;
    const {width,height,cols,left,stride,rect,frames}=s;
    const tr=g.getTransform();
    const scale=Math.min(3.5,Math.abs(tr.d));
    const w=Math.ceil(width*scale),h=Math.ceil(height*scale);
    // 只在视口增大时扩容。按显示所需的物理像素渲染，避免先缩小再放大。
    if(this.canvas.width<w)this.canvas.width=Math.ceil(w/128)*128;
    if(this.canvas.height<h)this.canvas.height=Math.ceil(h/128)*128;
    gl.viewport(0,this.canvas.height-h,w,h);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.bindVertexArray(s.vao);gl.bindTexture(gl.TEXTURE_2D,s.texture);
    gl.uniform4fv(this.uniforms.placement,rect);
    gl.uniform4f(this.uniforms.bounds,width,height,left,stride);
    gl.uniform1i(this.uniforms.columns,cols);
    gl.uniformMatrix4fv(this.uniforms['pose[0]'],false,frames,index*jointCount*16,jointCount*16);
    gl.drawElements(gl.TRIANGLES,s.count,gl.UNSIGNED_SHORT,0);
    // 直接拷贝到像素网格。朝向与位置已由调用方计算，亚像素重采样会把脸部细节再次抹掉。
    if(Math.abs(tr.d)<=3.5){
      const sign=Math.sign(tr.a);
      g.save();
      g.setTransform(sign,0,0,1,Math.round(tr.e+(left-cx)*tr.a),Math.round(tr.f-cy*tr.d));
      g.drawImage(this.canvas,0,0,w,h,0,0,w,h);
      g.restore();
    }else g.drawImage(this.canvas,0,0,w,h,left-cx,-cy,width,height);
    return true;
  }
}

let layer:GuardLayer|null|undefined;
export function guardLayer(onLost:()=>void){
  if(layer===undefined){
    try{
      const canvas=document.createElement('canvas');
      const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:true,powerPreference:'low-power'});
      layer=gl?new GuardLayer(gl):null;
      canvas.addEventListener('webglcontextlost',()=>{layer=null;onLost()},{once:true});
    }catch{layer=null}
  }
  return layer;
}
export function drawGuard(g:CanvasRenderingContext2D,id:string,index:number,cx:number,cy:number){
  return layer?.paint(g,id,index,cx,cy)??false;
}
