import * as THREE from 'three';
import { GunmetalMaterials } from './materials';

/** 印刷落在实体壳上；磨损只沿舱沿、固定孔和检修接缝出现。 */
export class SurfaceDetails {
  readonly group = new THREE.Group();
  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];
  private textures: THREE.Texture[] = [];
  private loaded = 0;

  constructor(gunmetal:GunmetalMaterials, tileShape:THREE.Shape) {
    const geometry=<T extends THREE.BufferGeometry>(g:T)=>{this.geometries.push(g);return g;};
    const material=<T extends THREE.Material>(m:T)=>{this.materials.push(m);return m;};
    const texture=(name:string)=>{const t=new THREE.TextureLoader().load('three-lab/marks/'+name,()=>this.loaded++);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;this.textures.push(t);return t;};
    const print=material(new THREE.MeshStandardMaterial({map:texture('frame-print.png'),transparent:true,depthWrite:false,roughness:.94,metalness:.08,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
    const small=material(new THREE.MeshStandardMaterial({map:texture('module-print.png'),transparent:true,depthWrite:false,roughness:.83,metalness:.12,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
    const brush=material(new THREE.MeshStandardMaterial({map:texture('calligraphy-print.png'),transparent:true,depthWrite:false,roughness:.98,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
    const worn=material(new THREE.MeshStandardMaterial({map:texture('rim-wear.png'),transparent:true,depthWrite:false,roughness:.86,metalness:.5,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
    const serials=material(new THREE.MeshStandardMaterial({map:texture('port-serials.png'),transparent:true,depthWrite:false,roughness:.95,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
    const wearVariants=[.4,.6,.8].map(opacity=>{const m=material(worn.clone());m.opacity=opacity;return m;});
    const panelShape=new THREE.Shape();panelShape.moveTo(-1.48,-.53);panelShape.lineTo(1.48,-.53);panelShape.lineTo(1.53,-.48);panelShape.lineTo(1.53,.48);panelShape.lineTo(1.48,.53);panelShape.lineTo(-1.48,.53);panelShape.lineTo(-1.53,.48);panelShape.lineTo(-1.53,-.48);panelShape.closePath();
    const panelGeometry=geometry(new THREE.ExtrudeGeometry(panelShape,{depth:.022,bevelEnabled:true,bevelSegments:2,bevelSize:.012,bevelThickness:.01}));
    const coating=material(gunmetal.make('#3a3c3e',.82));
    const boltGeometry=geometry(new THREE.CylinderGeometry(.036,.04,.022,12).rotateX(Math.PI/2)),boltMaterial=material(gunmetal.make('#585a5c',.68));
    for(const x of [-3.1,0,3.1]){
      const panel=new THREE.Mesh(panelGeometry,coating);panel.position.set(x,-.78,3.87);panel.castShadow=panel.receiveShadow=true;this.group.add(panel);
      for(const dx of [-1.38,1.38])for(const dy of [-.4,.4]){const bolt=new THREE.Mesh(boltGeometry,boltMaterial);bolt.position.set(x+dx,-.78+dy,3.914);bolt.castShadow=bolt.receiveShadow=true;this.group.add(bolt);}
    }
    const front=new THREE.Mesh(geometry(new THREE.PlaneGeometry(8.94,.98)),print);front.position.set(0,-.78,3.91);front.receiveShadow=true;this.group.add(front);
    const sideBrush=new THREE.Mesh(geometry(new THREE.PlaneGeometry(.95,.95)),brush);sideBrush.rotation.y=Math.PI/2;sideBrush.position.set(4.96,-.8,2.34);this.group.add(sideBrush);
    const wearGeometry=geometry(new THREE.ShapeGeometry(tileShape));
    const vertices=wearGeometry.getAttribute('position'),uv=wearGeometry.getAttribute('uv');for(let i=0;i<vertices.count;i++)uv.setXY(i,(vertices.getX(i)+.83)/1.66,(vertices.getY(i)+1.04)/2.08);wearGeometry.rotateX(-Math.PI/2);
    const plane=geometry(new THREE.PlaneGeometry(.44,.28).rotateX(-Math.PI/2));
    for(let ti=0;ti<15;ti++){
      const x=(ti%5-2)*1.82,z=(Math.floor(ti/5)-1)*2.28;
      const wear=new THREE.Mesh(wearGeometry,wearVariants[(ti*7)%3]);wear.rotation.y=ti%2*Math.PI;wear.position.set(x,.027,z);wear.receiveShadow=true;this.group.add(wear);
      const labelGeometry=geometry(new THREE.PlaneGeometry(.27,.105).rotateX(-Math.PI/2)),labelUV=labelGeometry.getAttribute('uv');
      for(let i=0;i<labelUV.count;i++)labelUV.setXY(i,(labelUV.getX(i)+ti%4)/4,(labelUV.getY(i)+3-Math.floor(ti/4))/4);
      const label=new THREE.Mesh(labelGeometry,serials);label.position.set(x+.28,.028,z+.958);label.receiveShadow=true;this.group.add(label);
      if([1,4,6,9,11,13].includes(ti)){
        const ink=new THREE.Mesh(plane,ti===4||ti===11?brush:small);ink.position.set(x-.31,-.17,z-.63);ink.receiveShadow=true;this.group.add(ink);
      }
    }
  }
  audit(){return {textures:this.textures.length,loaded:this.loaded,styles:['bold-sans','technical-microcopy','chinese-brush'],wear:['edge-chips','directional-scratches','fastener-oxidation'],portSerials:15};}
  dispose(){this.geometries.forEach(g=>g.dispose());this.materials.forEach(m=>m.dispose());this.textures.forEach(t=>t.dispose());}
}
