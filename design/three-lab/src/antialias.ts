import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';

/** 最终颜色输出后平滑细边，保留RGBA；不使用需要连续累积帧的时域方案。 */
export class SceneAntialias {
  private pass:ShaderPass;
  private samples=0;
  private availableSamples=0;
  private width=1;
  private height=1;
  constructor(private renderer:THREE.WebGLRenderer,private composer:EffectComposer){
    this.pass=new ShaderPass({...FXAAShader,fragmentShader:FXAAShader.fragmentShader.replace('float _SubpixelBlending = 1.0;','float _SubpixelBlending = 0.45;')});
    this.pass.material.blending=THREE.NoBlending;
    this.composer.addPass(this.pass);
  }
  resize(width:number,height:number,ratio:number,low:boolean){
    const gl=this.renderer.getContext() as WebGL2RenderingContext;
    if(gl.isContextLost())return;
    // 根据实际浮点颜色格式查询支持的采样数，避免只看MAX_SAMPLES导致不完整帧缓冲。
    const supported=(gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES)||[]) as Int32Array;
    this.availableSamples=Math.max(0,...Array.from(supported));
    this.samples=low?0:Math.max(0,...Array.from(supported).filter(n=>n<=4));
    for(const target of [this.composer.renderTarget1,this.composer.renderTarget2]){
      if(target.samples!==this.samples){target.dispose();target.samples=this.samples;}
    }
    this.composer.setPixelRatio(ratio);this.composer.setSize(width,height);
    this.width=Math.max(1,Math.floor(width*ratio));this.height=Math.max(1,Math.floor(height*ratio));
    this.pass.uniforms.resolution.value.set(1/this.width,1/this.height);
  }
  audit(){return {fxaa:this.pass.enabled,samples:this.samples,availableSamples:this.availableSamples,width:this.width,height:this.height};}
  dispose(){this.pass.dispose();}
}
