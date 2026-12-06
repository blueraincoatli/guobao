import * as THREE from 'three';
import type { Card, Motion, Tile } from './types';
import { CARD_FACE } from './board-layout';
type Ring = { mesh: THREE.Mesh<THREE.RingGeometry,THREE.MeshBasicMaterial>; start:number;large:boolean };
type Plate = { mesh:THREE.Mesh<THREE.PlaneGeometry,THREE.MeshBasicMaterial>;canvas:HTMLCanvasElement;texture:THREE.CanvasTexture;start:number;side:number;origin:THREE.Vector3 };
type Beam = { line:THREE.Line<THREE.BufferGeometry,THREE.LineBasicMaterial>;positions:Float32Array;start:number };
const at=(ti:number,y=.15)=>new THREE.Vector3((ti%5-2)*1.82,y,(Math.floor(ti/5)-1)*2.28);

/** 公开事件的有限对象池：动作结束后回收，不积累旧模型。 */
export class PublicEffects {
  readonly group=new THREE.Group();
  private rings:Ring[]=[];
  private plates:Plate[]=[];
  private beams:Beam[]=[];
  private ringGeometry=new THREE.RingGeometry(.22,.247,40).rotateX(-Math.PI/2);
  private plateGeometry=new THREE.PlaneGeometry(CARD_FACE.width,CARD_FACE.height).rotateX(-Math.PI/2);
  private ringCursor=0;private plateCursor=0;private beamCursor=0;
  constructor(private cards:Record<string,Card>,private paint:(canvas:HTMLCanvasElement,texture:THREE.CanvasTexture,tile:Tile)=>void){
    for(let i=0;i<12;i++){
      const mesh=new THREE.Mesh(this.ringGeometry,new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));mesh.visible=false;this.group.add(mesh);this.rings.push({mesh,start:0,large:false});
      const positions=new Float32Array(32*3),geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
      const line=new THREE.Line(geometry,new THREE.LineBasicMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));line.visible=false;this.group.add(line);this.beams.push({line,positions,start:0});
    }
    for(let i=0;i<8;i++){
      const canvas=document.createElement('canvas');canvas.width=384;canvas.height=538;const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
      const mesh=new THREE.Mesh(this.plateGeometry,new THREE.MeshBasicMaterial({map:texture,transparent:true,side:THREE.DoubleSide,depthWrite:false}));mesh.visible=false;this.group.add(mesh);this.plates.push({mesh,canvas,texture,start:0,side:0,origin:new THREE.Vector3()});
    }
  }
  private pulse(ti:number,color:string,large=false){const r=this.rings[this.ringCursor++%12];r.mesh.position.copy(at(ti,.16));r.mesh.material.color.set(color);r.mesh.visible=true;r.start=performance.now();r.large=large;}
  private beam(from:number,to:number,color:string){if(from===to)return;const b=this.beams[this.beamCursor++%12],start=at(from,.2),end=at(to,.2),middle=start.clone().lerp(end,.5);middle.y=.9;const curve=new THREE.QuadraticBezierCurve3(start,middle,end);curve.getPoints(31).forEach((p,i)=>b.positions.set([p.x,p.y,p.z],i*3));b.line.geometry.attributes.position.needsUpdate=true;b.line.geometry.computeBoundingSphere();b.line.material.color.set(color);b.line.visible=true;b.start=performance.now();}
  emit(motion:Motion,low:boolean){
    motion.before.board.forEach((tile,ti)=>{
      const old=tile.card,next=motion.after.board[ti].card,same=old&&next&&old.instance===next.instance;
      if(old&&!same){
        const plate=this.plates[this.plateCursor++%(low?2:8)];this.paint(plate.canvas,plate.texture,tile);plate.origin.copy(at(ti,.14));plate.mesh.position.copy(plate.origin);plate.mesh.rotation.set(0,0,0);plate.mesh.scale.setScalar(1);plate.mesh.visible=true;plate.start=performance.now();plate.side=old.owner===0?-1:1;
        const core=['grow','deathGrow'].includes(this.cards[old.cid].eff?.type||'');this.pulse(ti,core?'#ff7548':'#ed8254',core);
      }
      if(same&&old.power!==next.power){const color=next.power>old.power?'#9aefab':'#c391ff';this.pulse(ti,color);this.beam(motion.placement.ti,ti,color);}
    });
    this.pulse(motion.placement.ti,motion.preview.placement===null?'#83d8ed':'#f2c57e');
  }
  update(now:number,reduced:boolean,enabled:boolean,strength:number){
    let active=0;
    for(const ring of this.rings){if(!ring.mesh.visible)continue;const p=(now-ring.start)/700;if(p>=1||reduced||!enabled){ring.mesh.visible=false;continue;}ring.mesh.scale.setScalar(.5+(ring.large?4:2.4)*p);ring.mesh.material.opacity=(1-p)*strength*.8;active++;}
    for(const plate of this.plates){if(!plate.mesh.visible)continue;const p=(now-plate.start)/560;if(p>=1||reduced){plate.mesh.visible=false;continue;}plate.mesh.position.y=.14+Math.sin(p*Math.PI/2)*.75;plate.mesh.position.x=plate.origin.x+plate.side*p*.08;plate.mesh.rotation.x=-p*.5;plate.mesh.rotation.z=plate.side*p*.1;plate.mesh.material.opacity=(1-p)*.8;plate.mesh.scale.setScalar(1-p*.18);active++;}
    for(const beam of this.beams){if(!beam.line.visible)continue;const p=(now-beam.start)/650;if(p>=1||reduced||!enabled){beam.line.visible=false;continue;}beam.line.geometry.setDrawRange(0,Math.max(2,Math.ceil(Math.min(1,p*4)*32)));beam.line.material.opacity=(1-p)*strength*.7;active++;}
    return active;
  }
  reset(){for(const r of this.rings)r.mesh.visible=false;for(const p of this.plates)p.mesh.visible=false;for(const b of this.beams)b.line.visible=false;}
  dispose(){this.ringGeometry.dispose();this.plateGeometry.dispose();this.rings.forEach(r=>r.mesh.material.dispose());this.plates.forEach(p=>{p.mesh.material.dispose();p.texture.dispose();});this.beams.forEach(b=>{b.line.geometry.dispose();b.line.material.dispose();});}
}
