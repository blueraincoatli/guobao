import * as THREE from 'three';
import type { Motion, Preview, View } from './types';

// 与手牌范围图一致。扩展格的上下横条和效果格的四角可以同时显示。
function rangeMarker(kind:'expand'|'effect') {
  const shapes:THREE.Shape[]=[];
  const shape=(points:number[][])=>shapes.push(new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,y))));
  for(const y of [-1,1]){
    if(kind==='expand'){
      shape([[-.49,y*1.035],[.49,y*1.035],[.40,y*.94],[-.40,y*.94]]);
    }else for(const x of [-1,1]){
      shape([[.82,1.02],[.82,.52],[.74,.52],[.74,.89],[.68,.95],[.51,.95],[.51,1.035],[.75,1.035]]
        .map(([u,v])=>[u*x,v*y]));
    }
  }
  const geometry=new THREE.ShapeGeometry(shapes).rotateX(-Math.PI/2);
  const material=new THREE.MeshBasicMaterial({color:kind==='expand'?'#ffd16f':'#7beeff',side:THREE.DoubleSide,toneMapped:false});
  const mesh=new THREE.InstancedMesh(geometry,material,15);
  mesh.count=0;mesh.frustumCulled=false;
  return mesh;
}

/** 反馈限制在受影响格的舱壁；两个有限范围灯光复用，不产生跨格连接线。 */
export class LocalFeedback {
  readonly group=new THREE.Group();
  private strips:THREE.InstancedMesh;
  private geometry=new THREE.BoxGeometry(.012,.035,1.2);
  private material=new THREE.MeshBasicMaterial({color:'#ffffff'});
  private lights=[new THREE.PointLight('#ffffff',0,1.2,2),new THREE.PointLight('#ffffff',0,1.2,2)];
  private preview=new Map<number,string>();
  private marks=new Map<number,string>();
  private pulse=new Map<number,{color:string;until:number}>();
  private active:number[]=[];
  private expansion=rangeMarker('expand');
  private effect=rangeMarker('effect');
  private rangeFill=new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1.48,1.91).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({transparent:true,opacity:.24,depthWrite:false,toneMapped:false}),15);
  constructor(){this.strips=new THREE.InstancedMesh(this.geometry,this.material,30);this.strips.instanceMatrix.setUsage(THREE.DynamicDrawUsage);this.rangeFill.count=0;this.rangeFill.frustumCulled=false;this.group.add(this.strips,this.expansion,this.effect,this.rangeFill,...this.lights);this.update(0,false,true,.7);}
  private placeMarkers(mesh:THREE.InstancedMesh,tiles:Iterable<number>){
    const pose=new THREE.Matrix4();
    mesh.count=0;
    for(const ti of new Set(tiles)){
      mesh.setMatrixAt(mesh.count++,pose.makeTranslation((ti%5-2)*1.82,.20,(Math.floor(ti/5)-1)*2.28));
    }
    mesh.instanceMatrix.needsUpdate=true;
  }
  private changes(before:View,after:View['board'],placement:number|null){
    const colors=new Map<number,string>();
    after.forEach((tile,ti)=>{const old=before.board[ti];if(old.card&&!tile.card)colors.set(ti,'#b66b51');else if(old.card&&tile.card&&old.card.power!==tile.card.power)colors.set(ti,tile.card.power>old.card.power?'#6da181':'#9575b1');else if(old.pawns!==tile.pawns||old.owner!==tile.owner)colors.set(ti,'#719ea8');});
    if(placement!==null)colors.set(placement,'#c69e61');return colors;
  }
  sync(view:View,preview:Preview|null){
    const expanded=preview?.expanded??[];
    const affected=new Set(preview?[...preview.affected,...Object.keys(preview.changed).map(Number),...preview.removed]:[]);
    this.placeMarkers(this.expansion,expanded);
    this.placeMarkers(this.effect,affected);
    const highlighted=[...new Set([...expanded,...affected])];
    this.placeMarkers(this.rangeFill,highlighted);
    highlighted.forEach((ti,i)=>this.rangeFill.setColorAt(i,affected.has(ti)?this.effect.material.color:this.expansion.material.color));
    if(this.rangeFill.instanceColor)this.rangeFill.instanceColor.needsUpdate=true;
    this.preview=preview?this.changes(view,preview.board,preview.placement):new Map();this.marks.clear();
    (preview?.windup||view.windup||[]).forEach((mark,side)=>{if(mark?.active){const color=side===0?'#b08a53':'#6194a1';this.marks.set(mark.ti,color);this.marks.set(mark.target,color);}});
  }
  motion(motion:Motion){const until=performance.now()+700;for(const [ti,color]of this.changes(motion.before,motion.after.board,motion.preview.placement))this.pulse.set(ti,{color,until});}
  update(now:number,reduced:boolean,enabled:boolean,strength:number){
    const matrix=new THREE.Matrix4(),color=new THREE.Color();this.active=[];let lightIndex=0;
    for(let ti=0;ti<15;ti++){
      const pulse=this.pulse.get(ti);if(pulse&&pulse.until<=now)this.pulse.delete(ti);
      const flashing=this.pulse.get(ti),hex=this.preview.get(ti)||flashing?.color||this.marks.get(ti);
      const intensity=enabled&&hex?(this.preview.has(ti)?1:flashing?(reduced?.65:Math.sin(Math.min(1,(flashing.until-now)/700)*Math.PI)):.28)*strength:0;
      const x=(ti%5-2)*1.82,z=(Math.floor(ti/5)-1)*2.28;
      if(intensity>.01){this.active.push(ti);color.set(hex!).multiplyScalar(.2+intensity*.55);if(lightIndex<2){const light=this.lights[lightIndex++];light.position.set(x,-.18,z+.08);light.color.set(hex!);light.intensity=.24*intensity;}}
      for(const side of [-1,1]){matrix.makeScale(1,intensity>.01?1:0,1);matrix.setPosition(x+side*.735,-.23,z);const index=ti*2+(side===1?1:0);this.strips.setMatrixAt(index,matrix);this.strips.setColorAt(index,intensity>.01?color:new THREE.Color('#000000'));}
    }
    for(;lightIndex<2;lightIndex++)this.lights[lightIndex].intensity=0;
    this.strips.instanceMatrix.needsUpdate=true;if(this.strips.instanceColor)this.strips.instanceColor.needsUpdate=true;this.strips.computeBoundingSphere();
  }
  isAnimating(){return this.pulse.size>0;}
  reset(){this.rangeFill.count=this.expansion.count=this.effect.count=0;this.preview.clear();this.marks.clear();this.pulse.clear();this.update(0,false,false,0);}
  audit(){return {crossTileLinks:0,travelingDots:0,activeTiles:[...this.active],previewTiles:[...this.preview.keys()],markedTiles:[...this.marks.keys()],lightPool:2,activeLights:this.lights.filter(light=>light.intensity>0).length};}
  dispose(){for(const mesh of [this.expansion,this.effect,this.rangeFill]){mesh.dispose();mesh.geometry.dispose();mesh.material.dispose();}this.geometry.dispose();this.material.dispose();this.lights.forEach(light=>light.dispose());}
}
