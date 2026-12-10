import * as THREE from 'three';
import { GunmetalMaterials } from './materials';

export function chassisShape() {
  const shape=new THREE.Shape();
  const outline=[[-4.48,-3.75],[4.48,-3.75],[4.88,-3.35],[4.88,-1.44],[5.04,-1.26],[5.04,-.94],[4.88,-.76],[4.88,.76],[5.04,.94],[5.04,1.26],[4.88,1.44],[4.88,3.35],[4.48,3.75],[-4.48,3.75],[-4.88,3.35],[-4.88,1.44],[-5.04,1.26],[-5.04,.94],[-4.88,.76],[-4.88,-.76],[-5.04,-.94],[-5.04,-1.26],[-4.88,-1.44],[-4.88,-3.35]];
  outline.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
  const hole=new THREE.Path(),points=[[-4.37,-3.46],[-4.57,-3.26],[-4.57,3.26],[-4.37,3.46],[4.37,3.46],[4.57,3.26],[4.57,-3.26],[4.37,-3.46]];
  points.forEach(([x,y],i)=>i?hole.lineTo(x,y):hole.moveTo(x,y));hole.closePath();shape.holes.push(hole);return shape;
}

/** 薄装配梁、紧贴舱口的双层边沿、护角和侧挂接线舱；中央保持开口。 */
export class ChassisDetails {
  readonly group=new THREE.Group();
  private geometries:THREE.BufferGeometry[]=[];
  private materials:THREE.Material[]=[];
  constructor(gunmetal:GunmetalMaterials) {
    const geometry=<T extends THREE.BufferGeometry>(g:T)=>{this.geometries.push(g);return g;};
    const material=<T extends THREE.Material>(m:T)=>{this.materials.push(m);return m;};
    const graphite=material(gunmetal.make('#293544',.50,.54)),edge=material(gunmetal.make('#667586',.34,.87));
    const skirt=new THREE.Mesh(geometry(new THREE.ExtrudeGeometry(chassisShape(),{depth:.08,steps:1,bevelEnabled:true,bevelSegments:3,bevelSize:.035,bevelThickness:.035}).rotateX(-Math.PI/2)),edge);
    skirt.scale.set(1.006,1,1.006);skirt.position.y=-.27;skirt.castShadow=skirt.receiveShadow=true;this.group.add(skirt);
    const trim=new THREE.Mesh(geometry(new THREE.ExtrudeGeometry(chassisShape(),{depth:.035,steps:1,bevelEnabled:true,bevelSegments:3,bevelSize:.023,bevelThickness:.015}).rotateX(-Math.PI/2)),graphite);
    trim.position.y=.015;trim.castShadow=trim.receiveShadow=true;this.group.add(trim);
    // 灯槽装在外围装配梁上，避开棋格、接口和阵营指示灯。
    const housing=geometry(new THREE.BoxGeometry(1,.034,.105));
    const lens=geometry(new THREE.BoxGeometry(1,.018,.043));
    for(const [x,z,length,color] of [[-2.8,-3.59,1.9,0xff427c],[3.05,3.59,1.22,0x51e7ff]] as const){
      const socket=new THREE.Mesh(housing,edge);socket.scale.x=length+.12;socket.position.set(x,.079,z);
      const diffuser=new THREE.Mesh(lens,material(new THREE.MeshBasicMaterial({color,toneMapped:false})));
      diffuser.scale.x=length;diffuser.position.set(x,.103,z);
      this.group.add(socket,diffuser);
    }
    const bevelBox=(w:number,h:number,d:number)=>{
      const s=new THREE.Shape(),b=Math.min(w,d)*.22;s.moveTo(-w/2+b,-d/2);s.lineTo(w/2-b,-d/2);s.lineTo(w/2,-d/2+b);s.lineTo(w/2,d/2-b);s.lineTo(w/2-b,d/2);s.lineTo(-w/2+b,d/2);s.lineTo(-w/2,d/2-b);s.lineTo(-w/2,-d/2+b);s.closePath();
      return new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:3,steps:1}).rotateX(-Math.PI/2).translate(0,-h/2,0);
    };
    const guardGeometry=geometry(bevelBox(.68,.16,.2)),podGeometry=geometry(bevelBox(.28,.65,.64)),ventGeometry=geometry(new THREE.BoxGeometry(.012,.025,.36)),vent=material(new THREE.MeshStandardMaterial({color:'#090a0b',roughness:.95}));
    for(const side of [-1,1]){
      for(const end of [-1,1]){
        const guard=new THREE.Mesh(guardGeometry,edge);guard.position.set(side*4.68,-.12,end*3.55);guard.rotation.y=side*end*Math.PI/4;guard.castShadow=guard.receiveShadow=true;this.group.add(guard);
        const pod=new THREE.Mesh(podGeometry,graphite);pod.position.set(side*4.99,-.65,end*1.1);pod.castShadow=pod.receiveShadow=true;this.group.add(pod);
        for(let i=0;i<7;i++){const slot=new THREE.Mesh(ventGeometry,vent);slot.position.set(side*5.158,-.45-i*.055,end*1.1);this.group.add(slot);}
      }
    }
  }
  audit(){return {cornerGuards:4,sidePods:4,openPerimeterLayers:2};}
  dispose(){this.geometries.forEach(g=>g.dispose());this.materials.forEach(m=>m.dispose());}
}
