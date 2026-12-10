import * as THREE from 'three';
import { mobileGraphics } from './render-policy';

/** 工坊反射源采用线性HDR；每个WebGL上下文独立烘焙。世界上方为Y，镜头前方为+Z。 */
export function workshopEnvironment(renderer:THREE.WebGLRenderer, consoleView=false){
  const room=new THREE.Scene();room.background=new THREE.Color(.065,.07,.075);
  const geometry=new THREE.PlaneGeometry(1,1),materials:THREE.Material[]=[];
  const panel=(x:number,y:number,z:number,w:number,h:number,color:THREE.Color)=>{
    const material=new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide});materials.push(material);
    const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.scale.set(w,h,1);mesh.lookAt(0,0,0);room.add(mesh);
  };
  panel(-4,6,2,5,2,new THREE.Color(4.7,3.9,2.8));
  panel(-1,5,4,7,.6,new THREE.Color(4.5,4.7,5.0));
  panel(5,3,-4,1.3,4,new THREE.Color(.6,1.15,1.55));
  panel(0,-3,1,8,5,new THREE.Color(.23,.2,.17));
  panel(3,1,5,2,3,new THREE.Color(.36,.4,.43));
  // 控制台采用屏幕坐标Y向上、Z朝观者，对应棋盘世界的仰视投影。
  if(consoleView)room.rotation.x=.72;
  const pmrem=new THREE.PMREMGenerator(renderer),target=pmrem.fromScene(room,.055,.1,40,{size:mobileGraphics()?128:256});
  pmrem.dispose();geometry.dispose();materials.forEach(m=>m.dispose());return target;
}
export function fighterColor(id:string){
  return new THREE.Color(({linjin:'#f4aa58',baici:'#89c9e4',youzhun:'#a1d1aa',lishan:'#b1a2de'} as Record<string,string>)[id]??'#c2b8a5');
}
