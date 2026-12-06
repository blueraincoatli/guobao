import * as THREE from 'three';
import type { Tile } from './types';

const warm=new THREE.Color('#ffa353'),cool=new THREE.Color('#57cdec');
const spacingX=1.82,spacingZ=2.28;
const lampX=.34,lampY=-1.08,lampZ=-.20;

// 舱底偏置小灯斜向上照射，色光集中在一侧的机件和肋板。
const illuminateBay=`
  vec2 baySpacing=vec2(${spacingX},${spacingZ});
  vec2 cell=floor(bayWorld.xz/baySpacing+0.5);
  vec2 localXZ=bayWorld.xz-cell*baySpacing;
  int bayIndex=int(clamp(cell.y+1.0,0.0,2.0))*5+int(clamp(cell.x+2.0,0.0,4.0));
  vec3 ink=bayColors[bayIndex]*bayStrength;
  if(any(greaterThan(ink,vec3(0.0))) && abs(cell.x)<=2.0 && abs(cell.y)<=1.0 && abs(localXZ.x)<.84 && abs(localXZ.y)<1.04){
    vec3 local=vec3(localXZ.x,bayWorld.y,localXZ.y);
    float side=ink.r>ink.b?-1.0:1.0;
    vec3 emitter=vec3(side*${lampX},${lampY},${lampZ});
    vec3 ray=emitter-local;
    float d2=dot(ray,ray);
    vec3 toLight=ray*inversesqrt(max(d2,.00001));
    vec3 aim=normalize(vec3(side*.27,.77,-.58));
    float cone=smoothstep(.50,.91,dot(-toLight,aim));
    float reach=(1.0-smoothstep(.70,1.75,d2))/(1.0+3.3*d2);
    float hood=1.0-smoothstep(-.36,-.065,local.y);
    float energy=cone*reach*hood;
    IncidentLight bayLight;
    bayLight.direction=mat3(viewMatrix)*toLight;
    bayLight.color=ink*energy*5.5;
    bayLight.visible=true;
    RE_Direct(bayLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
    // 舱壁间的柔和反射留在机件表面，越过舱口自然衰减。
    reflectedLight.indirectDiffuse+=ink*energy*(.042+.14*roughnessFactor);
  }
`;

export class BayLighting {
  private colors={value:Array.from({length:15},()=>new THREE.Color(0))};
  private strength={value:.7};
  private lens=new THREE.MeshBasicMaterial({color:'#ffffff'});
  readonly lamps=new THREE.InstancedMesh(new THREE.CylinderGeometry(.045,.052,.021,10),this.lens,15);

  constructor(){
    this.lamps.count=0;this.lamps.frustumCulled=false;
    this.lamps.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  }
  attach(objects:THREE.Object3D[]){
    const metals=new Set<THREE.MeshStandardMaterial>();
    for(const root of objects)root.traverse(node=>{
      if(node instanceof THREE.Mesh&&node.material instanceof THREE.MeshStandardMaterial&&!node.material.transparent)
        metals.add(node.material);
    });
    for(const metal of metals)metal.onBeforeCompile=shader=>{
      shader.uniforms.bayColors=this.colors;shader.uniforms.bayStrength=this.strength;
      shader.vertexShader='varying vec3 bayWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec4 bayPosition=vec4(transformed,1.0);
        #ifdef USE_INSTANCING
          bayPosition=instanceMatrix*bayPosition;
        #endif
        bayWorld=(modelMatrix*bayPosition).xyz;
      `);
      shader.fragmentShader='uniform vec3 bayColors[15];\nuniform float bayStrength;\nvarying vec3 bayWorld;\n'+shader.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n'+illuminateBay);
    };
  }
  sync(board:Tile[]){
    this.lamps.count=0;
    const matrix=new THREE.Matrix4();
    board.forEach((tile,i)=>{
      const color=this.colors.value[i];
      if(tile.card||(tile.owner!==0&&tile.owner!==1)){color.set(0);return;}
      color.copy(tile.owner===0?warm:cool);
      const side=tile.owner===0?-1:1;
      matrix.makeTranslation((i%5-2)*spacingX+side*lampX,lampY,(Math.floor(i/5)-1)*spacingZ+lampZ);
      this.lamps.setColorAt(this.lamps.count,color);this.lamps.setMatrixAt(this.lamps.count++,matrix);
    });
    this.lamps.instanceMatrix.needsUpdate=true;
    if(this.lamps.instanceColor)this.lamps.instanceColor.needsUpdate=true;
  }
  lighting(enabled:boolean,strength:number){
    this.strength.value=enabled?strength:0;
    this.lamps.visible=this.strength.value>0;
    this.lens.color.setScalar(this.strength.value*.45);
  }
  audit(){return {colors:this.colors.value.map(color=>color.getHex()),strength:this.strength.value,visibleLamps:this.lamps.visible?this.lamps.count:0};}
  dispose(){this.lamps.dispose();this.lamps.geometry.dispose();this.lens.dispose();}
}
