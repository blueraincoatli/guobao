import * as THREE from 'three';
import { CARD_FACE } from './board-layout';
import type { Motion } from './types';

// Only the glass above the artwork is covered. Labels and the power gauge stay clear.
const vertexShader = `
  varying vec2 field;
  void main(){
    field = uv * 2.0 - 1.0;
    vec3 p = position;
    p.z += .095 * (1.0-field.x*field.x) * (1.0-field.y*field.y);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0);
  }
`;
const fragmentShader = `
  varying vec2 field;
  uniform float focus;
  uniform float progress;
  void main(){
    vec2 corner = abs(field) - vec2(.79);
    float d = length(max(corner,0.0)) + min(max(corner.x,corner.y),0.0) - .17;
    float aa = max(.004,fwidth(d)*.62);
    float rim = 1.0-smoothstep(.008,.014+aa,abs(d));
    float fade = 1.0-smoothstep(-aa,aa,d);
    float edge = exp(-max(-d,0.0)*5.5);
    vec2 cell = vec2(1.0,1.73205);
    vec2 p = field * 3.15;
    vec2 a = mod(p+.5*cell,cell)-.5*cell;
    vec2 b = mod(p,cell)-.5*cell;
    vec2 q = abs(dot(a,a)<dot(b,b)?a:b);
    float h = max(q.x,dot(q,vec2(.5,.866025)));
    float grid = smoothstep(.464-max(.015,fwidth(h)*.7),.495,h);
    float distanceToHit = length(field-vec2(0.0,-.26));
    float wave = exp(-120.0*pow(abs(distanceToHit-progress*1.84),2.0))*(1.0-progress);
    float strength = focus*.38 + wave;
    float hexAlpha = grid*(.09+.31*edge+.32*strength);
    float opacity = rim*(.69+.3*strength) + fade*(.023+.16*edge+hexAlpha+.32*strength);
    vec3 rgb = mix(vec3(.02,.84,.68),vec3(.76,1.0,.98),clamp(rim*.68+wave,0.0,1.0));
    gl_FragColor = vec4(rgb,clamp(opacity,0.0,1.0));
    #include <colorspace_fragment>
  }
`;

// A static field uses no continuous frames. Only a confirmed block starts a pulse.
export class ShieldFields {
  private geometry = new THREE.PlaneGeometry(CARD_FACE.width,1.32,12,12);
  private nodes = new Map<number,THREE.Mesh<THREE.PlaneGeometry,THREE.ShaderMaterial>>();
  private hits = new Map<number,number>();
  sync(ti:number, parent:THREE.Group, shield:boolean, blocking:boolean){
    let mesh=this.nodes.get(ti);
    if(!shield){
      if(mesh){mesh.visible=false;mesh.material.uniforms.progress.value=1;}
      this.hits.delete(ti);
      return;
    }
    if(!mesh){
      const mat=new THREE.ShaderMaterial({
        uniforms:{focus:{value:0},progress:{value:1}},
        vertexShader,fragmentShader,transparent:true,depthWrite:false,toneMapped:false
      });
      mesh=new THREE.Mesh(this.geometry,mat);
      mesh.rotation.x=-Math.PI/2;
      mesh.position.set(0,.17,-.26);
      mesh.renderOrder=8;
      parent.add(mesh);
      this.nodes.set(ti,mesh);
    }
    mesh.visible=true;
    mesh.material.uniforms.focus.value=blocking?1:0;
  }
  motion(motion:Motion){
    const start=performance.now();
    for(const hit of motion.preview.blocked||[])this.hits.set(hit.ti,start);
  }
  update(now:number,reduced:boolean){
    for(const [ti,start] of this.hits){
      const p=reduced?1:THREE.MathUtils.clamp((now-start)/760,0,1);
      const mesh=this.nodes.get(ti);
      if(mesh)mesh.material.uniforms.progress.value=p;
      if(p===1)this.hits.delete(ti);
    }
    return this.hits.size>0;
  }
  reset(){
    this.hits.clear();
    for(const mesh of this.nodes.values())mesh.material.uniforms.progress.value=1;
  }
  dispose(){
    for(const mesh of this.nodes.values()){mesh.removeFromParent();mesh.material.dispose();}
    this.geometry.dispose();
  }
}
