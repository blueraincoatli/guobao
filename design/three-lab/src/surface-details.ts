import * as THREE from 'three';
import { GunmetalMaterials } from './materials';

/** 印刷落在实体壳上；磨损只沿舱沿、固定孔和检修接缝出现。 */
export class SurfaceDetails {
  readonly group = new THREE.Group();
  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];
  private textures: THREE.Texture[] = [];
  private loaded = 0;
  private decals: Array<{wear:THREE.MeshStandardMaterial;serial:THREE.MeshStandardMaterial;base:number}> = [];

  constructor(gunmetal:GunmetalMaterials, tileShape:THREE.Shape, onLoad:()=>void=()=>{}) {
    const geometry=<T extends THREE.BufferGeometry>(g:T)=>{this.geometries.push(g);return g;};
    const material=<T extends THREE.Material>(m:T)=>{this.materials.push(m);return m;};
    const texture=(name:string)=>{const path=document.documentElement.hasAttribute('data-hosted')?'compact/'+name.replace('.png','.webp'):'three-lab/marks/'+name;const t=new THREE.TextureLoader().load(path,()=>{this.loaded++;onLoad();});t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;this.textures.push(t);return t;};
    const print=material(new THREE.MeshStandardMaterial({map:texture('frame-print.png'),transparent:true,depthWrite:false,roughness:.94,metalness:.08,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
    const small=material(new THREE.MeshStandardMaterial({map:texture('module-print.png'),transparent:true,depthWrite:false,roughness:.83,metalness:.12,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
    const brush=material(new THREE.MeshStandardMaterial({map:texture('calligraphy-print.png'),transparent:true,depthWrite:false,roughness:.98,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
    const worn=material(new THREE.MeshStandardMaterial({map:texture('rim-wear.png'),transparent:true,depthWrite:false,roughness:.86,metalness:.5,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
    const serials=material(new THREE.MeshStandardMaterial({map:texture('port-serials.png'),transparent:true,depthWrite:false,roughness:.95,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
    // 删除三块前立板、整幅BUS/03贴花和固定螺钉。只将技术印刷裁样留在后侧薄梁上。
    const plate=new THREE.Mesh(geometry(new THREE.BoxGeometry(1.02,.018,.17)),material(gunmetal.make('#303234',.82)));plate.position.set(0,.064,-3.64);this.group.add(plate);
    const printGeometry=geometry(new THREE.PlaneGeometry(.96,.14).rotateX(-Math.PI/2)),printUV=printGeometry.getAttribute('uv');
    for(let i=0;i<printUV.count;i++)printUV.setXY(i,.35+printUV.getX(i)*.31,.45+printUV.getY(i)*.36);
    const labelPrint=new THREE.Mesh(printGeometry,print);labelPrint.position.set(0,.075,-3.64);this.group.add(labelPrint);
    const sideBrush=new THREE.Mesh(geometry(new THREE.PlaneGeometry(.40,.4)),brush);sideBrush.rotation.y=Math.PI/2;sideBrush.position.set(5.16,-.68,1.1);this.group.add(sideBrush);
    const wearGeometry=geometry(new THREE.ShapeGeometry(tileShape));
    const vertices=wearGeometry.getAttribute('position'),uv=wearGeometry.getAttribute('uv');for(let i=0;i<vertices.count;i++)uv.setXY(i,(vertices.getX(i)+.83)/1.66,(vertices.getY(i)+1.04)/2.08);wearGeometry.rotateX(-Math.PI/2);
    const plane=geometry(new THREE.PlaneGeometry(.44,.28).rotateX(-Math.PI/2));
    for(let ti=0;ti<15;ti++){
      const x=(ti%5-2)*1.82,z=(Math.floor(ti/5)-1)*2.28;
      const decal={wear:material(worn.clone()),serial:material(serials.clone()),base:[.4,.6,.8][(ti*7)%3]};
      this.decals.push(decal);decal.wear.opacity=decal.base;
      const wear=new THREE.Mesh(wearGeometry,decal.wear);wear.rotation.y=ti%2*Math.PI;wear.position.set(x,.027,z);wear.receiveShadow=true;this.group.add(wear);
      const labelGeometry=geometry(new THREE.PlaneGeometry(.27,.105).rotateX(-Math.PI/2)),labelUV=labelGeometry.getAttribute('uv');
      for(let i=0;i<labelUV.count;i++)labelUV.setXY(i,(labelUV.getX(i)+ti%4)/4,(labelUV.getY(i)+3-Math.floor(ti/4))/4);
      const label=new THREE.Mesh(labelGeometry,decal.serial);label.position.set(x+.28,.028,z+.958);label.receiveShadow=true;this.group.add(label);
      if([1,4,6,9,11,13].includes(ti)){
        const ink=new THREE.Mesh(plane,ti===4||ti===11?brush:small);ink.position.set(x-.31,-.17,z-.63);ink.receiveShadow=true;this.group.add(ink);
      }
    }
  }
  dimNeutral(index:number,dim:boolean){
    const decal=this.decals[index];decal.wear.opacity=decal.base * (dim ? .44 : 1);decal.serial.opacity=dim ? .50 : 1;
  }
  audit(){return {textures:this.textures.length,loaded:this.loaded,frontPanels:0,styles:['technical-microcopy','chinese-brush'],wear:['edge-chips','directional-scratches','fastener-oxidation'],portSerials:15};}
  dispose(){this.geometries.forEach(g=>g.dispose());this.materials.forEach(m=>m.dispose());this.textures.forEach(t=>t.dispose());}
}
