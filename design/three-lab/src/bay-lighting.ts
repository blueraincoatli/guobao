import * as THREE from 'three';
import type { Tile } from './types';

const warm=new THREE.Color('#ffa353'),cool=new THREE.Color('#57cdec');
const spacingX=1.82,spacingZ=2.28;
const sourceDepth=-2.65,shaftDepth=8;
const fadeEnd=-.14;

// 只让阵营光落在内向的立面和侧肋上。光源位于机械层以下，没有可见的发光表面。
const illuminateBay=`
  vec2 baySpacing=vec2(${spacingX},${spacingZ});
  vec2 cell=floor(bayWorld.xz/baySpacing+0.5);
  vec2 localXZ=bayWorld.xz-cell*baySpacing;
  int bayIndex=int(clamp(cell.y+1.0,0.0,2.0))*5+int(clamp(cell.x+2.0,0.0,4.0));
  vec3 ink=bayColors[bayIndex]*(1.22*bayStrength);
  if(any(greaterThan(ink,vec3(0.0))) && abs(cell.x)<=2.0 && abs(cell.y)<=1.0 && bayWorld.y<${fadeEnd} && abs(localXZ.x)<.83 && abs(localXZ.y)<1.04){
    vec3 local=vec3(localXZ.x,bayWorld.y,localXZ.y);
    vec3 wallNormal=inverseTransformDirection(geometryNormal,viewMatrix);
    float vertical=1.0-smoothstep(.35,.92,abs(wallNormal.y));
    float inward=smoothstep(-.15,.65,dot(wallNormal.xz,-normalize(local.xz+vec2(.001))));
    float side=ink.r>ink.b?-1.0:1.0;
    vec3 ray=vec3(.18*side,${sourceDepth},-.20)-local;
    float d2=max(dot(ray,ray),.00001);
    float rise=exp(-1.6*max(0.0,local.y+1.24))*(1.0-smoothstep(-.46,${fadeEnd},local.y));
    float along=mix(.44,1.0,exp(-1.6*dot(ray.xz,ray.xz)));
    float energy=vertical*inward*along*rise*smoothstep(-2.50,-1.17,local.y);
    IncidentLight bayLight;
    bayLight.direction=normalize(mat3(viewMatrix)*ray);
    bayLight.color=ink*energy*6.0/(1.0+.35*d2);
    bayLight.visible=true;
    RE_Direct(bayLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
    reflectedLight.indirectDiffuse+=ink*energy*(.13+.35*roughnessFactor);
  }
`;

export class BayLighting {
  private colors={value:Array.from({length:15},()=>new THREE.Color(0))};
  private matte={value:new Float32Array(15)};
  private strength={value:.7};
  private active=0;
  private shaftMaterial=new THREE.MeshStandardMaterial({color:'#17191b',metalness:.55,roughness:.82});
  private shafts?:THREE.InstancedMesh;

  extendWalls(mouth:THREE.Path,depth:number){
    this.shaftMaterial.customProgramCacheKey=()=>'bay-open-shaft';
    const corners=mouth.getPoints();
    const vertices:number[]=[],indices:number[]=[];
    // 延续现有内壁的削角轮廓。网格只有侧壁，上下两端均开口。
    for(let i=0;i<corners.length-1;i++){
      const a=corners[i],b=corners[i+1],n=vertices.length/3;
      vertices.push(a.x,-depth+.02,-a.y,b.x,-depth+.02,-b.y,b.x,-shaftDepth,-b.y,a.x,-shaftDepth,-a.y);
      indices.push(n,n+2,n+1,n,n+3,n+2);
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geometry.setIndex(indices);geometry.computeVertexNormals();
    const shafts=new THREE.InstancedMesh(geometry,this.shaftMaterial,15),matrix=new THREE.Matrix4();
    for(let i=0;i<15;i++)shafts.setMatrixAt(i,matrix.makeTranslation((i%5-2)*spacingX,0,(Math.floor(i/5)-1)*spacingZ));
    this.shafts=shafts;this.attach([shafts]);return shafts;
  }
  attach(objects:THREE.Object3D[]){
    const metals=new Set<THREE.MeshStandardMaterial>();
    for(const root of objects)root.traverse(node=>{
      if(node instanceof THREE.Mesh&&node.material instanceof THREE.MeshStandardMaterial&&!node.material.transparent)
        metals.add(node.material);
    });
    for(const metal of metals)metal.onBeforeCompile=shader=>{
      shader.uniforms.bayColors=this.colors;shader.uniforms.bayStrength=this.strength;shader.uniforms.bayMatte=this.matte;
      shader.vertexShader='varying vec3 bayWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec4 bayPosition=vec4(transformed,1.0);
        #ifdef USE_INSTANCING
          bayPosition=instanceMatrix*bayPosition;
        #endif
        bayWorld=(modelMatrix*bayPosition).xyz;
      `);
      shader.fragmentShader='uniform vec3 bayColors[15];\nuniform float bayMatte[15];\nuniform float bayStrength;\nvarying vec3 bayWorld;\n'+shader.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n'+illuminateBay+`
        if(abs(cell.x)<=2.0 && abs(cell.y)<=1.0 && abs(localXZ.x)<.84 && abs(localXZ.y)<1.05){
          float gloss=mix(1.0,.45,bayMatte[bayIndex]);
          reflectedLight.directSpecular*=gloss;
          reflectedLight.indirectSpecular*=gloss;
          // 格口以下能看到的环境逐渐收窄，直接照进舱内的检修光仍然可见。
          float skyAccess=mix(.43,1.0,smoothstep(-1.45,-.10,bayWorld.y));
          reflectedLight.indirectDiffuse*=skyAccess;
          reflectedLight.indirectSpecular*=skyAccess;
        }
      `);
      if(metal===this.shaftMaterial){
        // 从格口观察延伸段，棋盘外部看不到悬在框架下方的井壁。
        shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
          #include <clipping_planes_fragment>
          vec2 center=floor(bayWorld.xz/vec2(${spacingX},${spacingZ})+.5)*vec2(${spacingX},${spacingZ});
          vec3 eye=cameraPosition-bayWorld;
          vec2 aperture=abs(bayWorld.xz+eye.xz*(-bayWorld.y/eye.y)-center);
          if(aperture.x>.755||aperture.y>.96||aperture.x+aperture.y>1.668)discard;
        `).replace('#include <opaque_fragment>',`
          outgoingLight*=smoothstep(-2.95,-1.54,bayWorld.y);
          #include <opaque_fragment>
        `);
      }
    };
  }
  sync(board:Tile[]){
    this.active=0;
    board.forEach((tile,i)=>{
      const color=this.colors.value[i];
      if(tile.card||(tile.owner!==0&&tile.owner!==1))color.set(0);
      else{color.copy(tile.owner===0?warm:cool);this.active++;}
    });
  }
  dimNeutral(index:number,dim:boolean){this.matte.value[index]=dim?1:0;}
  lighting(enabled:boolean,strength:number){
    this.strength.value=enabled?strength:0;
  }
  audit(){
    const geometry=this.shafts?.geometry;
    const normals=geometry?.getAttribute('normal');
    let hasCap=false;
    if(normals)for(let i=0;i<normals.count;i++)if(Math.abs(normals.getY(i))>.01){hasCap=true;break;}
    return {colors:this.colors.value.map(color=>color.getHex()),strength:this.strength.value,matteTiles:Array.from(this.matte.value).flatMap((v,i)=>v?[i]:[]),
      visibleLamps:this.strength.value>0?this.active:0,shaftDepth,sourceDepth,fadeEnd,
      shaftFaces:(geometry?.index?.count??0)/6,hasCap};
  }
  dispose(){this.shafts?.dispose();this.shafts?.geometry.dispose();this.shaftMaterial.dispose();}
}
