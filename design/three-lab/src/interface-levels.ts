import * as THREE from 'three';
import { GunmetalMaterials } from './materials';
import type { Tile } from './types';

/** 三档机械机构只读取公开接口等级；预演、取消、降级和重开共用同一状态路径。 */
export class InterfaceLevels {
  readonly group=new THREE.Group();
  private levels=new Uint8Array(15);
  private progress=new Float32Array(45);
  private initialized=false;
  private geometries:THREE.BufferGeometry[]=[];
  private materials:THREE.Material[]=[];
  private sleeve:THREE.InstancedMesh;
  private arms:THREE.InstancedMesh;
  private crown:THREE.InstancedMesh;
  private lamps:THREE.InstancedMesh;
  private matrix=new THREE.Matrix4();
  private quaternion=new THREE.Quaternion();
  private vector=new THREE.Vector3();
  private scale=new THREE.Vector3(1,1,1);
  constructor(gunmetal:GunmetalMaterials){
    const geometry=<T extends THREE.BufferGeometry>(g:T)=>{this.geometries.push(g);return g;};
    const material=<T extends THREE.Material>(m:T)=>{this.materials.push(m);return m;};
    const steel=material(gunmetal.make('#424446',.68)),dark=material(gunmetal.make('#252729',.79));
    const shape=new THREE.Shape();shape.absarc(0,0,.19,0,Math.PI*2,false);const hole=new THREE.Path();hole.absarc(0,0,.151,0,Math.PI*2,true);shape.holes.push(hole);
    this.sleeve=new THREE.InstancedMesh(geometry(new THREE.ExtrudeGeometry(shape,{depth:.07,bevelEnabled:true,bevelSegments:2,bevelSize:.006,bevelThickness:.005}).rotateX(-Math.PI/2)),steel,15);
    this.arms=new THREE.InstancedMesh(geometry(new THREE.BoxGeometry(.22,.045,.09)),dark,30);
    this.crown=new THREE.InstancedMesh(geometry(new THREE.TorusGeometry(.355,.026,7,20,Math.PI*.4).rotateX(-Math.PI/2)),steel,60);
    this.lamps=new THREE.InstancedMesh(geometry(new THREE.BoxGeometry(.036,.012,.026)),material(new THREE.MeshBasicMaterial({color:'#ffffff'})),45);
    for(const mesh of [this.sleeve,this.arms,this.crown,this.lamps]){mesh.castShadow=mesh!==this.lamps;mesh.receiveShadow=true;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);this.group.add(mesh);}
    this.writeMatrices();
  }
  sync(board:Tile[],reduced:boolean){
    board.forEach((tile,ti)=>{
      this.levels[ti]=THREE.MathUtils.clamp(tile.pawns,0,3);
      for(let tier=0;tier<3;tier++){if(!this.initialized||reduced)this.progress[ti*3+tier]=tile.pawns>tier?1:0;this.lamps.setColorAt(ti*3+tier,new THREE.Color(tile.owner===0?'#dfad67':tile.owner===1?'#81bdca':'#59605f'));}
    });
    this.initialized=true;if(this.lamps.instanceColor)this.lamps.instanceColor.needsUpdate=true;this.writeMatrices();
  }
  update(dt:number,reduced:boolean){
    for(let ti=0;ti<15;ti++)for(let tier=0;tier<3;tier++){
      const index=ti*3+tier,wanted=this.levels[ti]>tier?1:0;
      let target=wanted;
      if(!reduced){if(wanted&&tier>0&&this.progress[index-1]<.65)target=0;else if(!wanted&&tier<2&&this.progress[index+1]>.35)target=this.progress[index];}
      this.progress[index]=reduced?wanted:THREE.MathUtils.damp(this.progress[index],target,13,dt);
    }
    this.writeMatrices();
  }
  private put(mesh:THREE.InstancedMesh,index:number,x:number,y:number,z:number,rotation:number,axis:'y'|'z'='y',scale=1){
    this.vector.set(x,y,z);this.quaternion.setFromAxisAngle(axis==='y'?THREE.Object3D.DEFAULT_UP:new THREE.Vector3(0,0,1),rotation);this.scale.setScalar(scale);this.matrix.compose(this.vector,this.quaternion,this.scale);mesh.setMatrixAt(index,this.matrix);
  }
  private writeMatrices(){
    for(let ti=0;ti<15;ti++){
      const x=(ti%5-2)*1.82-.1,z=(Math.floor(ti/5)-1)*2.28-.18,[p1,p2,p3]=this.progress.subarray(ti*3,ti*3+3);
      this.put(this.sleeve,ti,x,-.95+p1*.49,z,0);
      for(const side of [-1,1])this.put(this.arms,ti*2+(side===1?1:0),x+side*(.20+p2*.12),-.83+p2*.39,z,side*(1-p2)*1.05,'z');
      for(let n=0;n<4;n++)this.put(this.crown,ti*4+n,x,-1.03+p3*.68,z,n*Math.PI/2+p3*.22);
      for(let tier=0;tier<3;tier++)this.put(this.lamps,ti*3+tier,x-.08+tier*.08,-.412,z-.12,0,'y',this.progress[ti*3+tier]>.01?this.progress[ti*3+tier]:0);
    }
    for(const mesh of [this.sleeve,this.arms,this.crown,this.lamps]){mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();}
  }
  reset(){this.initialized=false;this.levels.fill(0);this.progress.fill(0);this.writeMatrices();}
  audit(){return {levels:Array.from(this.levels),progress:Array.from(this.progress),stages:['inner-sleeve','contact-arms','outer-crown']};}
  dispose(){this.geometries.forEach(g=>g.dispose());this.materials.forEach(m=>m.dispose());}
}
