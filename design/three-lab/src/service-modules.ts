import * as THREE from 'three';
import { GunmetalMaterials } from './materials';

/** 检修组件有独立的基板、元件、支柱与局部保护罩；不覆盖舱底。 */
export class ServiceModules {
  readonly group = new THREE.Group();
  readonly coveredTiles = [1, 4, 6, 9, 11, 13];
  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];
  private cover: THREE.InstancedMesh;
  private glass: THREE.MeshPhysicalMaterial;
  private lowGlass: THREE.MeshStandardMaterial;

  constructor(gunmetal: GunmetalMaterials) {
    const keep = <T extends THREE.Material>(m: T) => { this.materials.push(m); return m; };
    const frame = keep(gunmetal.make('#454749', .72));
    const graphite = keep(gunmetal.make('#202224', .88, .65));
    const ceramic = keep(new THREE.MeshStandardMaterial({ color: '#101112', roughness: .86, metalness: .12 }));
    const contact = keep(gunmetal.make('#67696b', .6));
    const paths: Record<string, THREE.Matrix4[]> = {};
    const put = (name: string, x: number, y: number, z: number, angle = 0) => {
      (paths[name] ||= []).push(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),angle),new THREE.Vector3(1,1,1)));
    };
    for (let ti = 0; ti < 15; ti++) {
      const x = (ti % 5 - 2) * 1.82 - .31, z = (Math.floor(ti / 5) - 1) * 2.28 - .63;
      put('substrate',x,-.335,z); put('edge',x,-.36,z);
      for (const dx of [-.25,.25]) for (const dz of [-.16,.16]) { put('stand',x+dx,-.3,z+dz); put('screw',x+dx,-.18,z+dz); }
      for (let chip = 0; chip < 2; chip++) {
        put('processor',x-.12+chip*.22,-.295,z);
        for (let leg=0;leg<6;leg++) for (const side of [-1,1]) put('lead',x-.187+chip*.22+leg*.025,-.3,z+side*.071);
      }
      for (let i=0;i<6;i++) {
        put('resistor',x-.19+i*.075,-.292,z-.11);
        put('trace',x-.19+i*.075,-.315,z+.077);
        put('capacitor',x-.19+i*.075,-.276,z+.12);
      }
      if(this.coveredTiles.includes(ti)) put('cover',x,-.205,z);
      else { put('shieldBar',x-.02,-.24,z-.19); put('shieldBar',x-.02,-.24,z+.19); }
    }
    const bevelBox = (w:number,h:number,d:number,b=.008) => {
      const shape = new THREE.Shape(); const c=Math.min(w,d)*.15;
      shape.moveTo(-w/2+c,-d/2); shape.lineTo(w/2-c,-d/2); shape.lineTo(w/2,-d/2+c); shape.lineTo(w/2,d/2-c); shape.lineTo(w/2-c,d/2); shape.lineTo(-w/2+c,d/2); shape.lineTo(-w/2,d/2-c); shape.lineTo(-w/2,-d/2+c); shape.closePath();
      return new THREE.ExtrudeGeometry(shape,{depth:h,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:b,bevelThickness:b}).rotateX(-Math.PI/2).translate(0,-h/2,0);
    };
    this.glass=keep(new THREE.MeshPhysicalMaterial({ color:'#6b7073', metalness:0, roughness:.24, transmission:.86, thickness:.025, ior:1.46, transparent:true, opacity:.68, clearcoat:.18, clearcoatRoughness:.32, envMapIntensity:.8 }));
    this.lowGlass=keep(new THREE.MeshStandardMaterial({ color:'#777b7e', metalness:.15, roughness:.45, transparent:true, opacity:.28, depthWrite:false }));
    const specs: Array<[string,THREE.BufferGeometry,THREE.Material]> = [
      ['substrate',bevelBox(.5,.018,.32,.004),graphite], ['edge',bevelBox(.56,.024,.38),frame],
      ['stand',new THREE.CylinderGeometry(.018,.018,.18,8),frame], ['screw',new THREE.CylinderGeometry(.029,.029,.012,12),contact],
      ['processor',bevelBox(.16,.045,.12,.004),ceramic], ['lead',new THREE.BoxGeometry(.012,.012,.035),contact],
      ['resistor',new THREE.BoxGeometry(.04,.023,.019),ceramic], ['trace',new THREE.BoxGeometry(.009,.002,.13),contact],
      ['capacitor',new THREE.CylinderGeometry(.014,.014,.07,10),frame], ['shieldBar',bevelBox(.43,.024,.026,.003),frame],
      ['cover',bevelBox(.56,.032,.38,.018),this.glass]
    ];
    for(const [name,geometry,material] of specs) {
      this.geometries.push(geometry); const matrices=paths[name],mesh=new THREE.InstancedMesh(geometry,material,matrices.length);
      matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.instanceMatrix.needsUpdate=true;
      mesh.receiveShadow=true;mesh.castShadow=name!=='cover';this.group.add(mesh);if(name==='cover')this.cover=mesh;
    }
    this.cover = this.group.children[this.group.children.length-1] as THREE.InstancedMesh;
  }
  setLow(low:boolean) { this.cover.material=low?this.lowGlass:this.glass; }
  audit() { return { modules:15, parts:this.group.children.reduce((count,mesh)=>count+(mesh as THREE.InstancedMesh).count,0), coveredTiles:[...this.coveredTiles], bareModules:15-this.coveredTiles.length, transmission:this.glass.transmission, lowOpacity:this.lowGlass.opacity }; }
  dispose() { this.geometries.forEach(g=>g.dispose());this.materials.forEach(m=>m.dispose()); }
}
