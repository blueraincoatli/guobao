import * as THREE from 'three';
import type { Tile } from './types';

const warm=new THREE.Color('#ffa353'),cool=new THREE.Color('#57cdec');
const spacingX=1.82,spacingZ=2.28;
const lampX=.22,lampY=-.99,lampZ=-.18;
const fadeStart=-.89,fadeEnd=-.43;

// 低处背板的透光区照到附近机件，向上衰减到舱口以下。
const illuminateBay=`
  vec2 baySpacing=vec2(${spacingX},${spacingZ});
  vec2 cell=floor(bayWorld.xz/baySpacing+0.5);
  vec2 localXZ=bayWorld.xz-cell*baySpacing;
  int bayIndex=int(clamp(cell.y+1.0,0.0,2.0))*5+int(clamp(cell.x+2.0,0.0,4.0));
  vec3 ink=bayColors[bayIndex]*bayStrength;
  if(any(greaterThan(ink,vec3(0.0))) && abs(cell.x)<=2.0 && abs(cell.y)<=1.0 && bayWorld.y<${fadeEnd} && abs(localXZ.x)<.84 && abs(localXZ.y)<1.04){
    vec3 local=vec3(localXZ.x,bayWorld.y,localXZ.y);
    float side=ink.r>ink.b?-1.0:1.0;
    vec3 emitter=vec3(side*${lampX},${lampY},${lampZ});
    vec3 ray=emitter-local;
    float d2=dot(ray,ray);
    vec3 toLight=ray*inversesqrt(max(d2,.00001));
    vec3 aim=normalize(vec3(side*.27,.77,-.58));
    float cone=smoothstep(.50,.91,dot(-toLight,aim));
    float reach=exp(-3.2*d2);
    float hood=1.0-smoothstep(${fadeStart},${fadeEnd},local.y);
    float energy=(.2+.8*cone)*reach*hood;
    IncidentLight bayLight;
    bayLight.direction=mat3(viewMatrix)*toLight;
    bayLight.color=ink*energy*7.0;
    bayLight.visible=true;
    RE_Direct(bayLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
    // 只保留下部肋板之间的短距离反射。
    reflectedLight.indirectDiffuse+=ink*energy*(.12+.32*roughnessFactor);
  }
`;

export class BayLighting {
  private colors={value:Array.from({length:15},()=>new THREE.Color(0))};
  private strength={value:.7};
  private backing=new THREE.MeshStandardMaterial({color:'#24282b',metalness:.55,roughness:.76});
  // 局部背板跨在下层两根导轨之间，前后仍留出检修口。
  readonly panels=new THREE.InstancedMesh(new THREE.BoxGeometry(1.16,.045,.84),this.backing,15);
  private inks=new THREE.InstancedBufferAttribute(new Float32Array(15*3),3);
  private active=0;

  constructor(){
    this.panels.receiveShadow=true;
    this.panels.geometry.setAttribute('panelInk',this.inks);
    const matrix=new THREE.Matrix4();
    for(let i=0;i<15;i++){
      matrix.makeRotationX(.14);
      matrix.setPosition((i%5-2)*spacingX,lampY,(Math.floor(i/5)-1)*spacingZ+lampZ);
      this.panels.setMatrixAt(i,matrix);
    }
    this.backing.onBeforeCompile=shader=>{
      shader.uniforms.bayStrength=this.strength;
      shader.vertexShader='attribute vec3 panelInk; varying vec3 panelColor; varying vec3 panelLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        panelColor=panelInk;panelLocal=position;
      `);
      shader.fragmentShader='uniform float bayStrength; varying vec3 panelColor; varying vec3 panelLocal;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        float side=panelColor.r>panelColor.b?-1.0:1.0;
        vec2 fromSource=(panelLocal.xz-vec2(side*${lampX},0.0))*vec2(2.8,3.6);
        vec2 border=vec2(.58,.42)-abs(panelLocal.xz);
        float inset=smoothstep(.01,.10,min(border.x,border.y))*smoothstep(.005,.02,panelLocal.y);
        vec2 grille=fract(panelLocal.xz*vec2(19.,25.))-.5;
        float perforation=1.0-.28*smoothstep(.18,.31,length(grille));
        totalEmissiveRadiance+=panelColor*bayStrength*inset*perforation*(.05+.92*exp(-dot(fromSource,fromSource)));
      `);
    };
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
    this.active=0;
    board.forEach((tile,i)=>{
      const color=this.colors.value[i];
      if(tile.card||(tile.owner!==0&&tile.owner!==1))color.set(0);
      else{color.copy(tile.owner===0?warm:cool);this.active++;}
      this.inks.setXYZ(i,color.r,color.g,color.b);
    });
    this.inks.needsUpdate=true;
  }
  lighting(enabled:boolean,strength:number){
    this.strength.value=enabled?strength:0;
  }
  audit(){return {colors:this.colors.value.map(color=>color.getHex()),strength:this.strength.value,visibleLamps:this.strength.value>0?this.active:0};}
  dispose(){this.panels.dispose();this.panels.geometry.dispose();this.backing.dispose();}
}
