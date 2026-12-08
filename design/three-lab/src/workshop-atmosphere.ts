import * as THREE from 'three';

/** 工灯附近的稀疏微尘；没有雾面、光锥或全屏叠层。 */
export class WorkshopAtmosphere {
  readonly group=new THREE.Group();
  private dustGeometry=new THREE.BufferGeometry();
  private dustMaterial=new THREE.PointsMaterial({color:'#ffd7a0',size:.013,transparent:true,opacity:.11,depthWrite:false,blending:THREE.AdditiveBlending});
  private dust:THREE.Points;
  constructor(){
    const points:number[]=[];let seed=771;
    const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    for(let i=0;i<38;i++){const t=.18+rand()*.68,r=rand()*.6,a=rand()*Math.PI*2;points.push(-4+2*t+Math.cos(a)*r,6-6.2*t,1-1.4*t+Math.sin(a)*r);}
    this.dustGeometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));this.dust=new THREE.Points(this.dustGeometry,this.dustMaterial);this.group.add(this.dust);
  }
  options(low:boolean,reduced:boolean,enabled:boolean){this.group.visible=enabled&&!low;this.dust.visible=enabled&&!reduced;}
  update(time:number,reduced:boolean){if(!reduced)this.dust.position.y=Math.sin(time*.00012)*.035;}
  dispose(){this.dustGeometry.dispose();this.dustMaterial.dispose();}
}
