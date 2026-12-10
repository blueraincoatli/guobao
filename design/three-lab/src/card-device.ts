import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GunmetalMaterials } from './materials';
import type { Card, Side } from './types';

export interface DeviceCard {card:Card;image:HTMLImageElement;wire?:string;power?:number;facing?:number;owner?:Side;}
const counts=()=>({cards:0,ordinaryPorts:0,servicePorts:0,ribbonRuns:0,bolts:0,glassPanes:0,inspectionWindows:0,housingLayers:0});
type Joint={glass:THREE.Mesh;housing:THREE.Group;front:THREE.Mesh;back:THREE.Mesh};
type Template={root:THREE.Group;counts:ReturnType<typeof counts>;joint:{clamps:number;maxAngle:number;minEngagement:number;maxClearance:number};sourceParts:number;};
export interface CardDevice {
  root:THREE.Group;key:string;counts:ReturnType<typeof counts>;joint:Template['joint'];
  audit:Record<string,unknown>;dispose():void;setOpacity(value:number):void;
}

/** 手牌与公开场上牌共用100×140的实体总成。静态硬件按材质合批并按接口等级缓存。 */
export class CardDeviceFactory {
  private gunmetal=new GunmetalMaterials();
  private group=new THREE.Group();
  private geometries:THREE.BufferGeometry[]=[];
  private materials:THREE.Material[]=[];
  private temporaryMaterials:THREE.Material[]=[];
  private joints:Joint[]=[];
  private state=counts();
  private buildLow=false;
  private templates=new Map<string,Template>();
  private live=new Set<CardDevice>();
  private clipPlanes:THREE.Plane[]|null=null;
  private brushedFinish=this.brushedMetal();
  private artGeometry=this.geometry(new THREE.PlaneGeometry(94,94));
  private nameGeometry=this.geometry(new THREE.PlaneGeometry(73,17));
  private scoreGeometry=this.geometry(new THREE.PlaneGeometry(16,16));
  constructor(){this.graphite.map=this.steel.map=this.machined.map=this.brushedFinish;}
  private brushedMetal(){
    const canvas=document.createElement('canvas');canvas.width=384;canvas.height=192;
    const ctx=canvas.getContext('2d')!;
    ctx.fillStyle='#dbdcda';ctx.fillRect(0,0,384,192);
    let seed=2978;
    const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
    for(let i=0;i<1800;i++){
      const x=random()*384,y=random()*192;
      ctx.strokeStyle=i%4?'rgba(24,31,38,.12)':'rgba(255,255,249,.5)';
      ctx.lineWidth=i%17?.8:1.8;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+2+random()*45,y+random()*.8);ctx.stroke();
    }
    const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
    return map;
  }
  private shape(w:number,h:number,c=7){
    const s=new THREE.Shape();s.moveTo(-w/2+c,-h/2);s.lineTo(w/2-c,-h/2);s.lineTo(w/2,-h/2+c);s.lineTo(w/2,h/2-c);s.lineTo(w/2-c,h/2);s.lineTo(-w/2+c,h/2);s.lineTo(-w/2,h/2-c);s.lineTo(-w/2,-h/2+c);s.closePath();return s;
  }
  private geometry<T extends THREE.BufferGeometry>(g:T){this.geometries.push(g);return g;}
  private material<T extends THREE.Material>(m:T){this.materials.push(m);return m;}
  private metal=this.material(this.gunmetal.make('#343b3e',.74));
  private edge=this.material(this.gunmetal.make('#596368',.67));
  private black=this.material(new THREE.MeshStandardMaterial({color:'#0d1316',roughness:.9,metalness:.25}));
  private wire=this.material(new THREE.MeshStandardMaterial({color:'#24292d',roughness:.67,metalness:.1}));
  private graphite=this.material(this.gunmetal.make('#252c32',.66,.12));
  private machined=this.material(this.gunmetal.make('#909ba4',.35,.91));
  private steel=this.material(this.gunmetal.make('#53606a',.56,.83));
  private bronze=this.material(new THREE.MeshStandardMaterial({color:'#b57039',metalness:.78,roughness:.32}));
  private contact=this.material(new THREE.MeshStandardMaterial({color:'#ffd18a',metalness:.62,roughness:.28,emissive:'#b97025',emissiveIntensity:.28}));
  private enamel=this.material(new THREE.MeshStandardMaterial({color:'#10181d',metalness:.15,roughness:.38}));
  private pcb=this.material(new THREE.MeshStandardMaterial({color:'#16382c',roughness:.78,metalness:.18}));
  private box(w:number,h:number,d:number,x:number,y:number,z:number,m:THREE.Material,parent:THREE.Group=this.group){
    const node=new THREE.Mesh(this.geometry(new THREE.BoxGeometry(w,h,d)),m);node.position.set(x,y,z);node.castShadow=true;node.receiveShadow=true;parent.add(node);return node;
  }
  private plate(w:number,h:number,d:number,x:number,y:number,z:number,m:THREE.Material,hole?:{w:number;h:number;x?:number;y?:number},parent:THREE.Group=this.group){
    const s=this.shape(w,h,Math.min(9,w*.07,h*.17));
    if(hole){const path=new THREE.Path(this.shape(hole.w,hole.h,5).getPoints().reverse().map(p=>p.add(new THREE.Vector2(hole.x||0,hole.y||0))));s.holes.push(path);}
    const g=this.geometry(new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:1.1,bevelThickness:.7,bevelSegments:2,steps:1}));
    const node=new THREE.Mesh(g,m);node.position.set(x,y,z);node.castShadow=true;node.receiveShadow=true;parent.add(node);return node;
  }
  private bolt(x:number,y:number,z:number,parent=this.group,r=1.5){
    const node=new THREE.Mesh(this.geometry(new THREE.CylinderGeometry(r,r,1.2,8).rotateX(Math.PI/2)),this.edge);node.position.set(x,y,z);parent.add(node);
    this.box(r*1.15,.55,.2,x,y,z+.7,this.black,parent);this.state.bolts++;
  }
  private cable(points:number[][],radius:number,m:THREE.Material,parent=this.group){
    const curve=new THREE.CatmullRomCurve3(points.map(([x,y,z])=>new THREE.Vector3(x,y,z)));
    const node=new THREE.Mesh(this.geometry(new THREE.TubeGeometry(curve,14,radius,5,false)),m);node.castShadow=true;parent.add(node);
  }
  private displayGlass(size:number,y:number,parent:THREE.Group){
    const low=this.buildLow;
    const material=new THREE.MeshPhysicalMaterial({color:'#dfece7',metalness:0,roughness:.035,transmission:low?0:.98,thickness:1.25,ior:1.46,transparent:true,opacity:low?.035:.1,clearcoat:.8,clearcoatRoughness:.045,envMapIntensity:.55,depthWrite:false});
    this.temporaryMaterials.push(material);
    const geometry=this.geometry(new THREE.ExtrudeGeometry(this.shape(size,size,1.2),{depth:1.2,bevelEnabled:true,bevelSize:.7,bevelThickness:.4,bevelSegments:3,steps:1}));
    const glass=new THREE.Mesh(geometry,material);glass.position.set(0,y,2);parent.add(glass);
    // 没有金属包边。边缘光来自玻璃厚度/IOR与倒角，辅以克制的局部色散高光。
    const edgeMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying vec2 vUv;void main(){float d=min(min(vUv.x,1.0-vUv.x),min(vUv.y,1.0-vUv.y));float edge=pow(1.0-smoothstep(0.0,0.025,d),1.7);float glare=0.12+0.7*exp(-pow(vUv.y-0.8,2.0)/0.04)*(1.0-vUv.x)+0.6*exp(-pow(vUv.y-0.14,2.0)/0.025)*vUv.x;vec3 dispersion=mix(vec3(0.68,0.91,0.90),vec3(0.97,0.90,0.70),vUv.x);gl_FragColor=vec4(dispersion,edge*glare*0.58);}'});
    this.temporaryMaterials.push(edgeMaterial);const edge=new THREE.Mesh(this.geometry(new THREE.PlaneGeometry(size+1.2,size+1.2)),edgeMaterial);edge.position.set(0,y,4.2);parent.add(edge);this.state.glassPanes++;
    return glass;
  }
  // 径向截面从外壁折回内壁。孔底、斜壁和车削唇口各自受光。
  private turned(profile:number[][],x:number,y:number,z:number,material:THREE.Material,parent:THREE.Group,segments=32){
    const lathe=new THREE.LatheGeometry(profile.map(([radius,depth])=>new THREE.Vector2(radius,depth)),segments);
    const mesh=new THREE.Mesh(this.geometry(lathe.rotateX(Math.PI/2)),material);
    mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);
  }
  private stamping(points:number[][],z:number,depth:number,material:THREE.Material,parent:THREE.Group,bevel=.7){
    const outline=new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,y)));
    const geometry=new THREE.ExtrudeGeometry(outline,{depth,steps:1,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3});
    const uv=geometry.getAttribute('uv'),position=geometry.getAttribute('position');
    for(let i=0;i<uv.count;i++)uv.setXY(i,(position.getX(i)+55)/108,(position.getY(i)+25)/50);
    const mesh=new THREE.Mesh(this.geometry(geometry),material);
    mesh.position.z=z;mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);
  }
  private rolledLip(length:number,radius:number,x:number,y:number,z:number,material:THREE.Material,parent:THREE.Group){
    const end=length/2;
    const profile=[[0,-end],[radius*.62,-end],[radius,-end+1.6],[radius,end-1.6],[radius*.62,end],[0,end]];
    const geometry=new THREE.LatheGeometry(profile.map(([r,d])=>new THREE.Vector2(r,d)),20);
    const mesh=new THREE.Mesh(this.geometry(geometry.rotateZ(Math.PI/2)),material);
    mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);
  }
  private connectorBank(rank:number,parent:THREE.Group){
    const x=-44;
    this.stamping([[-52,-16],[-49,-21],[-37,-21],[-33,-17],[-33,16],[-38,21],[-50,21],[-53,17]],3.5,3,this.steel,parent,1.6);
    // 暗色法兰背板露出两侧斜肩，单孔座的两端留给固定螺钉。
    this.stamping([[-51,-15],[-46,-19],[-39,-19],[-35,-14],[-35,14],[-40,19],[-47,19],[-51,15]],6,1.5,this.graphite,parent);
    if(rank<2){
      this.bolt(x,15,8.8,parent,1.6);
      this.bolt(x,-15,8.8,parent,1.6);
    }
    if(!rank){
      this.plate(16,12,2,x,0,8,this.machined,undefined,parent);
      this.box(12,7,1,x,0,10.8,this.black,parent);
      for(const offset of [-3.5,0,3.5])this.box(1.4,3,1,x+offset,-1,11.5,this.contact,parent);
      this.state.servicePorts++;return;
    }
    const radius=rank===3?6.7:rank===2?8.6:10.7;
    for(let i=0;i<rank;i++){
      const y=((rank-1)/2-i)*(rank===3?14:18);
      this.turned([[radius+.45,-.4],[radius+.8,2],[radius,4],[radius-1.2,4.8],[radius-2.1,4.4],[radius-2.4,1.2]],x,y,8,this.machined,parent,8);
      this.turned([[radius-1.8,1.3],[radius-1.7,4.1],[radius-2.3,4.5],[radius-3.3,3.4],[radius-3.6,.4]],x,y,8,this.bronze,parent);
      this.turned([[radius-3,.2],[0,.2]],x,y,8,this.black,parent);
      const spread=(radius-3)*.48;
      for(const [dx,dy] of [[0,spread],[-spread,-spread*.7],[spread,-spread*.7]]){
        this.turned([[1.05,0],[1.05,1.7],[.8,2.1],[0,2.1]],x+dx,y+dy,8.4,this.contact,parent,10);
      }
      this.box(1.5,1.7,1.2,x,y+radius-1.2,12.6,this.black,parent);
      this.state.ordinaryPorts++;
    }
  }
  private cartridge(item:DeviceCard,w:number,h:number,root:THREE.Group,glass:THREE.Mesh,glassBottom:number){
    // 以100单位宽制作整个总成，窄屏同步缩放孔距、倒角和文字。
    const unit=w/100,height=46;
    const body=new THREE.Group();body.position.set(0,-h/2+unit*(height/2+3),4);
    body.scale.setScalar(unit);root.add(body);
    // 两片夹爪贴着玻璃的前后表面，底部横梁封住槽底。仓体和玻璃共用同一朝向。
    for(const side of [-1,1]){
      const x=side*29*unit,y=glassBottom+3.5*unit;
      const back=this.box(12*unit,9*unit,1.6,x,y,.8,this.graphite,root);
      const front=this.box(12*unit,9*unit,2.8,x,y,5,this.steel,root);
      this.box(12*unit,2*unit,6.4,x,glassBottom-.7-unit,3.2,this.graphite,root);
      this.joints.push({glass,housing:body,front,back});
    }
    this.stamping([[-48,18],[-42,22],[-24,22],[-20,19],[24,19],[29,22],[42,22],[50,13],[50,-13],[39,-22],[-24,-22],[-31,-18],[-45,-18]],0,5,this.graphite,body,1.25);
    this.stamping([[-36,17],[-31,20],[33,20],[48,12],[48,-12],[40,-19],[-23,-19],[-32,-13]],5,2.3,this.steel,body);
    // 一体压铸眉梁在牌名上方留下阴影，底部短夹爪托住裸玻璃。
    this.stamping([[-34,20],[-28,23],[-17,23],[-14,20],[23,20],[27,23],[40,23],[47,16],[43,15],[-32,16]],7,2.5,this.machined,body);
    this.stamping([[-32,13],[-29,16],[41,16],[46,12],[46,-.5],[41,-4],[-32,-4]],8,1.2,this.enamel,body,.4);
    this.box(65,.8,1,5,-4.4,8.5,this.machined,body);
    this.rolledLip(46,1.55,4,17.3,9.6,this.machined,body);
    this.rolledLip(13,2.2,-24,20,10.2,this.steel,body);
    this.rolledLip(11,2.2,34,20,10.2,this.steel,body);
    this.connectorBank(item.card.rank,body);
    this.stamping([[43,14],[48,10],[48,-9],[44,-13],[43,-10]],7.6,2,this.steel,body,.65);
    // 排线从左侧穿至背部，再在下梁检修口内接入板端夹具。
    for(let i=0;i<3;i++){
      this.cable([[-45,-10+i*2,3],[-51,-17+i,3],[-38,-20+i*1.8,4],[-31,-17+i,6],[-23,-10+i*1.6,8],[-16,-10+i*1.6,8]],.82,i===2?this.bronze:this.wire,body);
      this.state.ribbonRuns++;
    }
    this.box(4,8,3,-18,-9,8,this.graphite,body);
    this.stamping([[-15,-7],[-10,-6],[18,-6],[14,-17],[-17,-17]],7.6,.8,this.black,body,.25);
    this.box(28,6,.6,0,-11,8.8,this.pcb,body);
    this.rolledLip(36,1.7,-.5,-17,8.9,this.steel,body);
    for(let i=0;i<5;i++){
      const rib=this.box(2.4,8,2.6,-10+i*4.6,-11.5,9.8,this.steel,body);rib.rotation.z=-.34;
    }
    this.state.inspectionWindows++;
    const scoreX=34,scoreY=-11;
    this.turned([[11,0],[11.5,2],[10.7,3.5],[9.3,4],[8.7,3.4],[8.7,1.6]],scoreX,scoreY,7.6,this.machined,body);
    this.turned([[9.3,2],[9.2,3.5],[8.6,3.7],[8,3.1],[8,1.8]],scoreX,scoreY,7.6,this.bronze,body);
    this.turned([[8.5,2.4],[6,2.95],[0,3.1]],scoreX,scoreY,7.6,this.enamel,body);
    this.bolt(-28,-13,9.4,body,1.75);
    this.bolt(43,18,10,body,1.25);
    this.state.housingLayers+=4;
  }
  private art(item:DeviceCard){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=400;const c=canvas.getContext('2d')!;
    const enemy = item.owner === 1;
    const background = c.createLinearGradient(0,0,0,400);
    background.addColorStop(0, enemy ? '#24566e' : '#70502d');
    background.addColorStop(.55, enemy ? '#183b50' : '#4a331f');
    background.addColorStop(1, enemy ? '#112633' : '#2b2118');
    c.globalAlpha=item.owner === undefined ? .45 : .40;
    c.fillStyle=background;c.fillRect(0,0,400,400);
    c.globalAlpha=.95;c.drawImage(item.image,20,20,360,360);c.globalAlpha=1;
    const wire=item.wire,Y=wire?[[wire==='up'?-1:1,1]]:item.card.Y,R=item.card.R;
    for(let row=0;row<5;row++)for(let col=0;col<5;col++){
      const x=col*80,y=row*80,dr=row-2,dc=col-2,extend=Y.some(p=>p[0]===dr&&p[1]*(item.facing||1)===dc),effect=R.some(p=>p[0]===dr&&p[1]*(item.facing||1)===dc);
      c.lineWidth=1;c.strokeStyle=enemy?'#b8eaff38':'#ffe2b038';c.setLineDash([5,5]);c.strokeRect(x+1,y+1,78,78);c.setLineDash([]);
      if(extend||effect){c.fillStyle=extend&&effect?'#79c95b66':extend?'#e8ad4055':'#69d7e866';c.fillRect(x+1,y+1,78,78);c.strokeStyle=extend&&effect?'#b8ff92':extend?'#ffce77':'#93edf0';c.lineWidth=3;c.strokeRect(x+2,y+2,76,76);
        c.save();c.beginPath();c.rect(x+2,y+2,76,76);c.clip();c.lineWidth=1.5;c.strokeStyle=extend&&!effect?'#ffe4a36b':'#e5ffef9c';
        if(extend){for(let i=-80;i<160;i+=14){c.beginPath();c.moveTo(x+i,y+80);c.lineTo(x+i+80,y);c.stroke();}}if(effect){for(let a=8;a<80;a+=12)for(let b=8;b<80;b+=12){c.fillStyle='#ddfff6a0';c.fillRect(x+a,y+b,2,2);}}c.restore();
      }
    }
    // 中心定位徽标沿用金属仓的枪灰与暖白读数，保留徽标周围的插画。
    const metal = c.createLinearGradient(0, 174, 0, 226);
    metal.addColorStop(0, '#d9ceb4');
    metal.addColorStop(.55, '#7c878a');
    metal.addColorStop(1, '#40484a');
    c.beginPath();
    c.arc(200, 200, 27, 0, Math.PI * 2);
    c.fillStyle = metal;
    c.fill();
    c.beginPath();
    c.arc(200, 200, 22, 0, Math.PI * 2);
    c.fillStyle = '#1b252a';
    c.fill();
    c.beginPath();
    c.moveTo(200, 185);
    c.lineTo(215, 200);
    c.lineTo(200, 215);
    c.lineTo(185, 200);
    c.closePath();
    c.fillStyle = '#fff2cc';
    c.fill();
    return canvas;
  }
  key(item:DeviceCard,low:boolean){return [item.card.id,item.power??item.card.power-(item.wire?1:0),item.wire||'',item.facing||1,item.owner??0,low,item.image.src].join('|');}
  private jointAudit():Template['joint'] {
    let minEngagement=Infinity,maxClearance=0,maxAngle=0;
    const q=new THREE.Quaternion(),g=new THREE.Box3(),front=new THREE.Box3(),back=new THREE.Box3();
    for(const joint of this.joints){
      maxAngle=Math.max(maxAngle,joint.glass.getWorldQuaternion(q).angleTo(joint.housing.getWorldQuaternion(new THREE.Quaternion())));
      g.setFromObject(joint.glass);front.setFromObject(joint.front);back.setFromObject(joint.back);
      minEngagement=Math.min(minEngagement,front.max.y-g.min.y,back.max.y-g.min.y);
      maxClearance=Math.max(maxClearance,Math.abs(g.min.z-back.max.z),Math.abs(front.min.z-g.max.z));
    }
    return {clamps:this.joints.length,minEngagement:this.joints.length?minEngagement:0,maxClearance,maxAngle};
  }
  private template(item:DeviceCard,low:boolean){
    const key=item.card.rank+':'+low,cached=this.templates.get(key);if(cached)return cached;
    this.buildLow=low;this.state=counts();this.joints=[];
    const start=this.geometries.length,root=new THREE.Group(),glass=this.displayGlass(96,22,root);
    this.cartridge(item,100,140,root,glass,-26);root.updateMatrixWorld(true);
    const joint=this.jointAudit(),groups=new Map<THREE.Material,THREE.BufferGeometry[]>(),transparent:THREE.Mesh[]=[],retained=new Set<THREE.BufferGeometry>();let sourceParts=0;
    root.traverse(node=>{
      if(!(node instanceof THREE.Mesh))return;sourceParts++;
      const material=node.material as THREE.Material;
      if(material.transparent){const mesh=new THREE.Mesh(node.geometry,material);mesh.applyMatrix4(node.matrixWorld);transparent.push(mesh);retained.add(node.geometry);return;}
      const geometry=node.geometry.index?node.geometry.toNonIndexed():node.geometry.clone();geometry.applyMatrix4(node.matrixWorld);
      if(!groups.has(material))groups.set(material,[]);groups.get(material)!.push(geometry);
    });
    root.clear();
    const sourceGeometries=this.geometries.splice(start);
    for(const geometry of sourceGeometries)if(retained.has(geometry))this.geometries.push(geometry);else geometry.dispose();
    for(const [material,parts]of groups){const geometry=mergeGeometries(parts,false);parts.forEach(g=>g.dispose());if(!geometry)throw Error('卡牌硬件合批失败');const mesh=new THREE.Mesh(this.geometry(geometry),material);mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);}
    root.add(...transparent);this.joints=[];
    const template={root,counts:{...this.state,cards:1},joint,sourceParts};this.templates.set(key,template);return template;
  }
  private text(value:string,gauge:boolean){
    const canvas=document.createElement('canvas'),w=gauge?16:73,h=gauge?16:17,scale=5;canvas.width=w*scale;canvas.height=h*scale;
    const ctx=canvas.getContext('2d')!;ctx.scale(scale,scale);ctx.textAlign=gauge?'center':'left';ctx.textBaseline='middle';
    ctx.font=gauge?(value.length>1?'bold 10px Arial':'bold 16px Arial'):'14px Guobao';ctx.fillStyle=gauge?'#ffdc98':'#f3eee2';ctx.fillText(value,gauge?w/2:0,h/2+.4);return canvas;
  }
  private hash(canvas:HTMLCanvasElement){let h=2166136261;for(const value of canvas.getContext('2d')!.getImageData(0,0,canvas.width,canvas.height).data)h=Math.imul(h^value,16777619);return (h>>>0).toString(16);}
  create(item:DeviceCard,low:boolean,meshLabels=true):CardDevice {
    const template=this.template(item,low),root=template.root.clone(true),textures:THREE.Texture[]=[],owned:THREE.Material[]=[],power=item.power??item.card.power-(item.wire?1:0);
    if(this.clipPlanes)this.setClipping(this.clipPlanes);
    const art=this.art(item),name=this.text(item.card.name,false),score=this.text(item.card.type==='spell'?'I/O':String(power),true);
    const image=(canvas:HTMLCanvasElement,geometry:THREE.BufferGeometry,x:number,y:number,z:number)=>{
      const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;textures.push(map);
      const material=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false,clippingPlanes:this.clipPlanes});owned.push(material);
      const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);root.add(mesh);
    };
    image(art,this.artGeometry,0,22,1.5);
    if(meshLabels){
      image(name,this.nameGeometry,6.5,-37.8,14.3);
      image(score,this.scoreGeometry,34,-55,15.7);
    }
    const audit={model:'gb-card-device-v1',size:[100,140],cardId:item.card.id,owner:item.owner??0,power,wire:item.wire||'',facing:item.facing||1,rank:item.card.rank,artHash:this.hash(art),nameHash:this.hash(name),scoreHash:this.hash(score),sourceParts:template.sourceParts,batches:root.children.length,counts:template.counts};
    const opacity=new Map<THREE.Material,number>();let faded=false,disposed=false;
    const device:CardDevice={root,key:this.key(item,low),counts:template.counts,joint:template.joint,audit,
      setOpacity:value=>{if(!faded){root.traverse(node=>{if(!(node instanceof THREE.Mesh))return;const m=(node.material as THREE.Material).clone();owned.push(m);opacity.set(m,m.opacity);m.transparent=true;m.depthWrite=false;node.material=m;});faded=true;}for(const [material,base]of opacity)material.opacity=base*value;},
      dispose:()=>{if(disposed)return;disposed=true;root.removeFromParent();root.clear();textures.forEach(t=>t.dispose());owned.forEach(m=>m.dispose());this.live.delete(device);}};
    this.live.add(device);return device;
  }
  setClipping(planes:THREE.Plane[]){this.clipPlanes=planes;for(const material of [...this.materials,...this.temporaryMaterials]){material.clippingPlanes=planes;material.clipShadows=false;}}
  audit(){return {templates:this.templates.size,live:this.live.size,templateBatches:[...this.templates.values()].map(t=>t.root.children.length)};}
  dispose(){for(const device of [...this.live])device.dispose();this.geometries.forEach(g=>g.dispose());this.materials.forEach(m=>m.dispose());this.temporaryMaterials.forEach(m=>m.dispose());this.brushedFinish.dispose();this.gunmetal.dispose();this.templates.clear();}
}
