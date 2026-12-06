import * as THREE from 'three';

/** 少量实体彩色绝缘线与微型LED；不借它们显示私有或规则状态。 */
export class CircuitAccents {
  readonly group=new THREE.Group();
  private geometries:THREE.BufferGeometry[]=[];
  private materials:THREE.Material[]=[];
  private leds:THREE.MeshStandardMaterial[]=[];
  private wiredTiles=[0,2,4,5,7,9,10,12,14];
  constructor(){
    const geometry=<T extends THREE.BufferGeometry>(g:T)=>{this.geometries.push(g);return g;};
    const material=<T extends THREE.Material>(m:T)=>{this.materials.push(m);return m;};
    const wireGeometry=geometry(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(.42,-.18,-.5),new THREE.Vector3(.55,-.24,-.30),new THREE.Vector3(.52,-.56,.10),new THREE.Vector3(.44,-.62,.44),new THREE.Vector3(.48,-.43,.52)]),24,.014,7,false));
    const wires=new THREE.InstancedMesh(wireGeometry,material(new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.73,metalness:.03})),this.wiredTiles.length*2);
    const palette=['#8b3933','#326063','#9a713e'];
    this.wiredTiles.forEach((ti,i)=>{for(let strand=0;strand<2;strand++){const index=i*2+strand;wires.setMatrixAt(index,new THREE.Matrix4().makeTranslation((ti%5-2)*1.82+strand*.04,-strand*.025,(Math.floor(ti/5)-1)*2.28));wires.setColorAt(index,new THREE.Color(palette[(i+strand)%3]));}});
    wires.castShadow=wires.receiveShadow=true;this.group.add(wires);
    const housing=new THREE.InstancedMesh(geometry(new THREE.BoxGeometry(.12,.025,.065)),material(new THREE.MeshStandardMaterial({color:'#111315',roughness:.8,metalness:.7})),15);
    for(let ti=0;ti<15;ti++)housing.setMatrixAt(ti,new THREE.Matrix4().makeTranslation((ti%5-2)*1.82+.4,-.14,(Math.floor(ti/5)-1)*2.28-.5));this.group.add(housing);
    const lensGeometry=geometry(new THREE.BoxGeometry(.024,.01,.028));
    for(const [color,indices] of [['#b99a53',[0,3,6,9,12]],['#56a6a3',[1,4,7,10,13]],['#73ad6c',[2,5,8,11,14]]] as Array<[string,number[]]>){
      const lens=material(new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:2,roughness:.3,metalness:.1}));this.leds.push(lens);
      const lights=new THREE.InstancedMesh(lensGeometry,lens,indices.length*2);
      indices.forEach((ti,i)=>{for(let n=0;n<2;n++)lights.setMatrixAt(i*2+n,new THREE.Matrix4().makeTranslation((ti%5-2)*1.82+.37+n*.05,-.122,(Math.floor(ti/5)-1)*2.28-.5));});this.group.add(lights);
    }
  }
  lighting(enabled:boolean,strength:number){this.leds.forEach(m=>m.emissiveIntensity=enabled?1.2+strength*1.2:.05);}
  audit(){return {coloredWireRuns:this.wiredTiles.length*2,ledLenses:30,animated:false};}
  dispose(){this.geometries.forEach(g=>g.dispose());this.materials.forEach(m=>m.dispose());}
}
