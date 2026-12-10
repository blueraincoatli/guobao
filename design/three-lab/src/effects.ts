import * as THREE from 'three';
import type { Card, Motion, Tile } from './types';
import type { CardDevice } from './card-device';
type PulseKind = 'install' | 'power' | 'remove' | 'core';
type Pulse = { mesh: THREE.Mesh<THREE.PlaneGeometry,THREE.ShaderMaterial>; start:number; duration:number };
type Plate = {mesh:THREE.Group;device:CardDevice|null;start:number;side:number;origin:THREE.Vector3};
const at=(ti:number,y=.15)=>new THREE.Vector3((ti%5-2)*1.82,y,(Math.floor(ti/5)-1)*2.28);

// 在格子平面上画切角光框与波前；同一着色器供对象池的所有格子复用。
const pulseVertex = `
  varying vec2 panel;
  void main() {
    panel = uv * 2.0 - 1.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const pulseFragment = `
  uniform vec3 tint;
  uniform float progress, strength, impact, inward;
  varying vec2 panel;
  float stroke(float distanceToLine, float width) {
    return 1.0 - smoothstep(width, width + fwidth(distanceToLine), abs(distanceToLine));
  }
  void main() {
    vec2 q = abs(panel);
    float rim = max(max(q.x, q.y), (q.x + q.y) / 1.78);
    float travel = 1.0 - pow(1.0 - progress, 2.0);
    float radius = mix(0.18, 0.94, mix(travel, 1.0 - travel, inward));
    float delta = rim - radius;
    float wave = stroke(delta, 0.016);
    float halo = exp(-14.0 * abs(delta));

    // 光沿四角点亮，在波前消失后短暂留在卡槽边缘。
    float corner = smoothstep(0.34, 0.72, min(q.x, q.y));
    float latch = stroke(rim - 0.93, 0.022) * corner * smoothstep(0.10, 0.36, progress);
    // 拆除时从中心向外撕开径向光痕，核心破坏多一圈余波。
    float angle = atan(panel.y, panel.x + 0.00001);
    float ray = pow(max(0.0, cos(7.0 * angle + sin(rim * 12.0) * 0.45)), 12.0);
    float fracture = ray * smoothstep(0.13, 0.32, rim) * (1.0 - smoothstep(radius - 0.16, radius, rim));
    float echo = stroke(rim - radius + 0.16, 0.012) * step(1.5, impact);
    float energy = wave + halo * 0.45 + latch + impact * fracture * 0.65 + echo;
    float envelope = smoothstep(0.0, 0.08, progress) * (1.0 - smoothstep(0.36, 1.0, progress));
    float alpha = clamp(energy * envelope * strength, 0.0, 1.0);
    vec3 hot = mix(tint, vec3(1.0), 0.40 * clamp(wave + echo, 0.0, 1.0));
    gl_FragColor = vec4(hot * 1.6, alpha);
  }
`;

/** 公开事件的有限对象池：动作结束后回收，不积累旧模型。 */
export class PublicEffects {
  readonly group=new THREE.Group();
  private smoke: Array<{sprite:THREE.Sprite;start:number;tile:number}>=[];
  private smokeCursor=0;
  private vapor:THREE.CanvasTexture;
  private pulses:Pulse[]=[];
  private plates:Plate[]=[];
  private pulseGeometry=new THREE.PlaneGeometry(1.82,2.28).rotateX(-Math.PI/2);
  private pulseCursor=0;private plateCursor=0;
  constructor(private cards:Record<string,Card>,private createDevice:(tile:Tile)=>CardDevice){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
    const ctx=canvas.getContext('2d')!;
    for(const [x,y,r] of [[24,37,22],[40,34,21],[31,21,17],[36,46,15]]){
      const fog=ctx.createRadialGradient(x,y,0,x,y,r);
      fog.addColorStop(0,'rgba(219,212,199,.80)');fog.addColorStop(.5,'rgba(180,180,174,.55)');fog.addColorStop(1,'rgba(156,160,159,0)');
      ctx.fillStyle=fog;ctx.fillRect(0,0,64,64);
    }
    this.vapor=new THREE.CanvasTexture(canvas);this.vapor.colorSpace=THREE.SRGBColorSpace;
    for(let i=0;i<6;i++){
      const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:this.vapor,transparent:true,depthWrite:false}));
      sprite.visible=false;sprite.renderOrder=6;this.group.add(sprite);this.smoke.push({sprite,start:0,tile:0});
    }
    for(let i=0;i<12;i++){
      const material=new THREE.ShaderMaterial({
        uniforms:{tint:{value:new THREE.Color()},progress:{value:0},strength:{value:0},impact:{value:0},inward:{value:0}},
        vertexShader:pulseVertex,fragmentShader:pulseFragment,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending
      });
      const mesh=new THREE.Mesh(this.pulseGeometry,material);
      mesh.visible=false;mesh.renderOrder=5;this.group.add(mesh);
      this.pulses.push({mesh,start:0,duration:0});
    }
    for(let i=0;i<8;i++){
      const mesh=new THREE.Group();mesh.visible=false;this.group.add(mesh);this.plates.push({mesh,device:null,start:0,side:0,origin:new THREE.Vector3()});
    }
  }
  private pulse(ti:number,color:string,kind:PulseKind){
    const pulse=this.pulses[this.pulseCursor++%this.pulses.length];
    const uniforms=pulse.mesh.material.uniforms;
    uniforms.tint.value.set(color);
    uniforms.impact.value=kind==='core'?2:kind==='remove'?1:0;
    uniforms.inward.value=kind==='power'?1:0;
    pulse.duration=kind==='core'?880:kind==='remove'?680:560;
    pulse.start=performance.now();
    pulse.mesh.position.copy(at(ti,.32));
    pulse.mesh.visible=true;
  }
  emit(motion:Motion,low:boolean,particles:boolean){
    motion.before.board.forEach((tile,ti)=>{
      const old=tile.card,next=motion.after.board[ti].card,same=old&&next&&old.instance===next.instance;
      if(old&&!same){
        const plate=this.plates[this.plateCursor++%(low?2:8)];plate.device?.dispose();plate.device=this.createDevice(tile);plate.mesh.add(plate.device.root);plate.origin.copy(at(ti,.14));plate.mesh.position.copy(plate.origin);plate.mesh.rotation.set(0,0,0);plate.mesh.scale.setScalar(1);plate.mesh.visible=true;plate.start=performance.now();plate.side=old.owner===0?-1:1;
        const core=['grow','deathGrow'].includes(this.cards[old.cid].eff?.type||'');this.pulse(ti,core?'#ff633c':'#ed8254',core?'core':'remove');
        if(core && particles){
          const puff=this.smoke[this.smokeCursor++%this.smoke.length];
          puff.tile=ti;puff.start=performance.now();puff.sprite.position.copy(at(ti,.18));
          puff.sprite.material.opacity=0;puff.sprite.visible=true;
        }
      }
      if(same&&old.power!==next.power){const color=next.power>old.power?'#9aefab':'#c391ff';this.pulse(ti,color,'power');}
    });
    this.pulse(motion.placement.ti,motion.preview.placement===null||motion.placement.p===1?'#83d8ed':'#ffb356','install');
  }
  update(now:number,reduced:boolean,enabled:boolean,strength:number,particles:boolean){
    let active=0;
    for(const puff of this.smoke){
      if(!puff.sprite.visible)continue;
      const t=Math.max(0,(now-puff.start)/620),sprite=puff.sprite;
      if(t>=1||reduced||!particles||strength<=0){sprite.visible=false;continue;}
      const drift=puff.tile%2===0?1:-1;
      sprite.position.set((puff.tile%5-2)*1.82+drift*.13*t,.18+.62*t,(Math.floor(puff.tile/5)-1)*2.28);
      sprite.scale.set(.27+.47*t,.32+.60*t,1);
      sprite.material.rotation=drift*(.28*t-.1);
      sprite.material.opacity=Math.min(t/.12,1)*(1-t)**1.4*.82*strength;
      active++;
    }
    for(const pulse of this.pulses){
      if(!pulse.mesh.visible)continue;
      const progress=Math.max(0,(now-pulse.start)/pulse.duration);
      if(progress>=1||reduced||!enabled||strength<=0){pulse.mesh.visible=false;continue;}
      pulse.mesh.material.uniforms.progress.value=progress;
      pulse.mesh.material.uniforms.strength.value=strength;
      active++;
    }
    for(const plate of this.plates){if(!plate.mesh.visible)continue;const p=(now-plate.start)/560;if(p>=1||reduced){plate.mesh.visible=false;plate.device?.dispose();plate.device=null;continue;}plate.mesh.position.y=.14+Math.sin(p*Math.PI/2)*.75;plate.mesh.position.x=plate.origin.x+plate.side*p*.08;plate.mesh.rotation.x=-p*.5;plate.mesh.rotation.z=plate.side*p*.1;plate.device?.setOpacity((1-p)*.8);plate.mesh.scale.setScalar(1-p*.18);active++;}
    return active;
  }
  smokeTiles(){return this.smoke.filter(puff=>puff.sprite.visible).map(puff=>puff.tile);}
  reset(){for(const puff of this.smoke)puff.sprite.visible=false;for(const pulse of this.pulses)pulse.mesh.visible=false;for(const p of this.plates){p.mesh.visible=false;p.device?.dispose();p.device=null;}}
  dispose(){this.reset();this.vapor.dispose();this.smoke.forEach(puff=>puff.sprite.material.dispose());this.pulseGeometry.dispose();this.pulses.forEach(pulse=>pulse.mesh.material.dispose());}
}
