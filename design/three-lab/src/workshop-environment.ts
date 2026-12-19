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
  panel(-4,5,2,4.5,1.8,new THREE.Color(6.4,2.45,.68));
  panel(-1,5,4,6,.5,new THREE.Color(3.4,4.2,4.8));
  panel(4,3,-3,2.3,5,new THREE.Color(.12,4.2,5.8));
  panel(0,-3,1,8,5,new THREE.Color(.23,.2,.17));
  panel(3,1,5,2,3,new THREE.Color(.36,.4,.43));
  // 控制台采用屏幕坐标Y向上、Z朝观者，对应棋盘世界的仰视投影。
  if(consoleView)room.rotation.x=.72;
  const pmrem=new THREE.PMREMGenerator(renderer),target=pmrem.fromScene(room,.055,.1,40,{size:mobileGraphics()?128:256});
  pmrem.dispose();geometry.dispose();materials.forEach(m=>m.dispose());return target;
}
export function fighterColor(id:string){
  return new THREE.Color(({linjin:'#f4aa58',baici:'#89c9e4',youzhun:'#a1d1aa',lishan:'#b1a2de',hongling:'#e6938b',linghao:'#8cd6ef'} as Record<string,string>)[id]??'#c2b8a5');
}

// 实时手牌和牌库卡图使用相同的基础布光；互动光源由对局单独控制。
export function lightHandCards(scene:THREE.Scene){
  const key=new THREE.DirectionalLight('#ffb383',2.45);
  key.position.set(-560,420,520);
  const fill=new THREE.DirectionalLight('#33dbff',1.8);
  fill.position.set(580,80,260);
  scene.add(key,fill,new THREE.HemisphereLight('#afc4ec','#352036',.38));
  return key;
}
