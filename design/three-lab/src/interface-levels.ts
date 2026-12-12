import * as THREE from 'three';
import { GunmetalMaterials } from './materials';
import type { Tile } from './types';

const MAX_PORTS=15*3;
// 阵地识别使用饱和的自发色，避免金属上的环境侧光把双方染成同一种蓝色。
const warm=new THREE.Color('#ff962e'),cool=new THREE.Color('#32cfff'),neutral=new THREE.Color('#64686d');
const up=new THREE.Vector3(0,1,0);

function flangeGeometry(){
  const face=new THREE.Shape(),hole=new THREE.Path();
  for(let n=0;n<8;n++){
    const a=(n+.5)*Math.PI/4,x=.29*Math.cos(a),y=.29*Math.sin(a);
    if(n)face.lineTo(x,y);else face.moveTo(x,y);
  }
  face.closePath();hole.absarc(0,0,.192,0,2*Math.PI,true);face.holes.push(hole);
  return new THREE.ExtrudeGeometry(face,{depth:.065,bevelEnabled:true,bevelSegments:2,bevelSize:.014,bevelThickness:.008}).rotateX(-Math.PI/2);
}

/** 每个启用的接口都是一只完整插座；预演、降级和回放使用同一组公开等级。 */
export class InterfaceLevels {
  readonly group=new THREE.Group();
  private levels=new Uint8Array(15);
  private progress=new Float32Array(MAX_PORTS);
  private initialized=false;
  private board:Tile[]=[];
  private batches:THREE.InstancedMesh[]=[];
  private flange:THREE.InstancedMesh;
  private bore:THREE.InstancedMesh;
  private face:THREE.InstancedMesh;
  private lip:THREE.InstancedMesh;
  private lipGasket:THREE.InstancedMesh;
  private ownershipRail:THREE.InstancedMesh;
  private ownershipBezel:THREE.InstancedMesh;
  private pins:THREE.InstancedMesh;
  private arms:THREE.InstancedMesh;
  private crown:THREE.InstancedMesh;
  private pose=new THREE.Object3D();

  constructor(gunmetal:GunmetalMaterials){
    const batch=(geometry:THREE.BufferGeometry,material:THREE.Material,capacity=MAX_PORTS)=>{
      const mesh=new THREE.InstancedMesh(geometry,material,capacity);
      mesh.count=0;mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);this.batches.push(mesh);this.group.add(mesh);
      return mesh;
    };
    this.flange=batch(flangeGeometry(),gunmetal.make('#838a8c',.46));
    this.bore=batch(new THREE.CylinderGeometry(.194,.17,.25,20,1,true),new THREE.MeshStandardMaterial({color:'#292d31',roughness:.58,side:THREE.DoubleSide}));
    this.face=batch(new THREE.CylinderGeometry(.172,.172,.025,20),gunmetal.make('#17191c',.88,.18));
    this.lipGasket=batch(new THREE.TorusGeometry(.225,.045,8,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#111519'}));
    this.lip=batch(new THREE.TorusGeometry(.225,.028,8,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#ffffff',toneMapped:false}));
    this.ownershipBezel=batch(new THREE.BoxGeometry(.66,.035,.11),new THREE.MeshBasicMaterial({color:'#111519'}),15);
    this.ownershipRail=batch(new THREE.BoxGeometry(.55,.018,.055),new THREE.MeshBasicMaterial({color:'#ffffff',toneMapped:false}),15);
    this.pins=batch(new THREE.CylinderGeometry(.028,.032,.085,10),new THREE.MeshStandardMaterial({color:'#ead2a0',metalness:.64,roughness:.33}),MAX_PORTS*3);
    this.arms=batch(new THREE.BoxGeometry(.072,.042,.10),gunmetal.make('#646c70',.52),MAX_PORTS*2);
    this.crown=batch(new THREE.TorusGeometry(.268,.018,6,10,Math.PI*.4).rotateX(-Math.PI/2),gunmetal.make('#90969a',.43),MAX_PORTS*4);
    this.lip.castShadow=false;
    this.lipGasket.castShadow=this.ownershipRail.castShadow=this.ownershipBezel.castShadow=false;
  }
  sync(board:Tile[],reduced:boolean){
    this.board=board;
    board.forEach((tile,ti)=>{
      this.levels[ti]=THREE.MathUtils.clamp(tile.pawns,0,3);
      if(!this.initialized||reduced)
        for(let port=0;port<3;port++)this.progress[ti*3+port]=port<this.levels[ti]?1:0;
    });
    this.initialized=true;this.writeMatrices();
  }
  isAnimating(){return this.progress.some((value,i)=>value!==(this.levels[Math.floor(i/3)]>i%3?1:0));}
  update(dt:number,reduced:boolean){
    let changed=false;
    for(let ti=0;ti<15;ti++)for(let tier=0;tier<3;tier++){
      const i=ti*3+tier,current=this.progress[i],wanted=this.levels[ti]>tier?1:0;
      if(current===wanted)continue;
      if(!reduced&&(wanted&&tier>0&&this.progress[i-1]<.65||!wanted&&tier<2&&this.progress[i+1]>.35))continue;
      const next=reduced?wanted:THREE.MathUtils.damp(current,wanted,13,dt);
      this.progress[i]=Math.abs(next-wanted)<.001?wanted:next;changed=true;
    }
    if(changed)this.writeMatrices();
  }
  private add(mesh:THREE.InstancedMesh,x:number,y:number,z:number,angle=0){
    this.pose.position.set(x,y,z);this.pose.quaternion.setFromAxisAngle(up,angle);this.pose.updateMatrix();
    mesh.setMatrixAt(mesh.count++,this.pose.matrix);
  }
  private writeMatrices(){
    for(const mesh of this.batches)mesh.count=0;
    this.board.forEach((tile,ti)=>{
      if(tile.card)return;
      const base=ti*3,pair=this.progress[base+1],triple=this.progress[base+2];
      const cx=(ti%5-2)*1.82,cz=(Math.floor(ti/5)-1)*2.28;
      const color=tile.owner===0?warm:tile.owner===1?cool:neutral;
      if(tile.owner===0||tile.owner===1){
        // 格口前沿的阵营灯条与侧边方向标记配合，一级插座也能清楚识别归属。
        const x=cx+(tile.owner===0?-.39:.39);
        this.add(this.ownershipBezel,x,.06,cz+.97);
        this.ownershipRail.setColorAt(this.ownershipRail.count,color);
        this.add(this.ownershipRail,x,.087,cz+.97);
      }
      for(let port=0;port<3;port++){
        const progress=this.progress[base+port];if(progress<.025)continue;
        const x=cx+(port===0?-.34*pair:port===1?.34:0);
        const z=cz+(port===2?.37:-.25*triple);
        const y=-.56+.46*progress;
        this.add(this.flange,x,y,z);this.add(this.bore,x,y-.055,z);this.add(this.face,x,y-.157,z);
        this.add(this.lipGasket,x,y+.072,z);
        this.lip.setColorAt(this.lip.count,color);this.add(this.lip,x,y+.090,z);
        for(let n=0;n<3;n++){
          const a=(n*2/3-.5)*Math.PI;
          this.add(this.pins,x+.084*Math.cos(a),y-.081,z+.084*Math.sin(a));
        }
        if(pair>.025)for(const side of [-1,1])this.add(this.arms,x+side*.25,y-.065+.14*pair,z);
        if(triple>.025)for(let n=0;n<4;n++)this.add(this.crown,x,y-.095+.18*triple,z,n*Math.PI/2+.2*triple);
      }
    });
    for(const mesh of this.batches)mesh.instanceMatrix.needsUpdate=true;
    if(this.lip.instanceColor)this.lip.instanceColor.needsUpdate=true;
    if(this.ownershipRail.instanceColor)this.ownershipRail.instanceColor.needsUpdate=true;
  }
  reset(){this.initialized=false;this.board=[];this.levels.fill(0);this.progress.fill(0);this.writeMatrices();}
  audit(){
    // 回读法兰实例位置，测试可直接检查实际绘制的数量与孔距。
    const sockets=Array.from({length:15},()=>[] as number[][]),matrix=new THREE.Matrix4();
    for(let i=0;i<this.flange.count;i++){
      this.flange.getMatrixAt(i,matrix);
      const x=matrix.elements[12],z=matrix.elements[14];
      sockets[(Math.round(z/2.28)+1)*5+Math.round(x/1.82)+2].push([x,z]);
    }
    const color=new THREE.Color();
    const colors=(mesh:THREE.InstancedMesh)=>Array.from({length:mesh.count},(_,i)=>{mesh.getColorAt(i,color);return color.getHexString();});
    return {levels:Array.from(this.levels),progress:Array.from(this.progress),sockets,stages:['inner-sleeve','contact-arms','outer-crown'],
      ownership:{rings:colors(this.lip),rails:colors(this.ownershipRail),unlit:this.lip.material instanceof THREE.MeshBasicMaterial,
        railTiles:this.board.flatMap((tile,ti)=>!tile.card&&(tile.owner===0||tile.owner===1)?[ti]:[])}};
  }
  dispose(){
    for(const mesh of this.batches){mesh.geometry.dispose();(mesh.material as THREE.Material).dispose();mesh.dispose();}
  }
}
