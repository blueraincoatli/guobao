import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GunmetalMaterials } from './materials';
import type { Card } from './types';

export interface ConsoleCard { card:Card; image:HTMLImageElement; selected:boolean; wire:string }
type Box={x:number;y:number;width:number;height:number};
type ConsoleOptions={tone:string;opacity:number;quality:string;reduced:boolean};

/** 本席手牌专用视图。不接收对手私牌、牌库、规则对象或档案；像素锚点与DOM输入层共用。 */
export class ConsoleRenderer {
  private renderer:THREE.WebGLRenderer;
  private contextExtension:WEBGL_lose_context|null;
  private scene=new THREE.Scene();
  private camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,2000);
  private group=new THREE.Group();
  private gunmetal=new GunmetalMaterials();
  private geometries:THREE.BufferGeometry[]=[];
  private textures:THREE.Texture[]=[];
  private temporaryMaterials:THREE.Material[]=[];
  private materials:THREE.Material[]=[];
  private environment:THREE.WebGLRenderTarget;
  private brushedFinish=this.brushedMetal();
  private handStudio:THREE.WebGLRenderTarget;
  private faceMap:THREE.Texture;
  private faceMaterial:THREE.MeshStandardMaterial;
  private shadowLight:THREE.DirectionalLight;
  private clipPlanes:THREE.Plane[]=[];
  private clippedMaterials=new Map<THREE.Material,THREE.Material>();
  private observer:ResizeObserver;
  private cards:ConsoleCard[]=[];
  private options:ConsoleOptions={tone:'green',opacity:.86,quality:'auto',reduced:false};
  private signature='';
  private frame=0;
  private lightFrame=0;
  private pointer:{x:number;y:number}|null=null;
  private joints:{glass:THREE.Mesh;housing:THREE.Group;front:THREE.Mesh;back:THREE.Mesh}[]=[];
  private inspectionLight=new THREE.PointLight('#ffe5bc',0,126,2);
  private disposed=false;
  private selectionStrip=this.material(new THREE.MeshBasicMaterial({color:'#ffd28a',toneMapped:false}));
  private selectedLight=new THREE.PointLight('#91dcac',0,170,1.8);
  private state={cards:0,ordinaryPorts:0,servicePorts:0,ribbonRuns:0,bolts:0,glassPanes:0,inspectionWindows:0,housingLayers:0};
  private cardRects:Box[]=[];
  private displayRect:Box={x:0,y:0,width:0,height:0};
  onFailure:()=>void=()=>{};
  onRestored:()=>void=()=>{};

  constructor(private host:HTMLElement){
    this.renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
    this.contextExtension=this.renderer.getContext().getExtension('WEBGL_lose_context');
    this.renderer.setClearColor(0,0);this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.15;
    this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    this.renderer.localClippingEnabled=true;
    const canvas=this.renderer.domElement;canvas.className='console-canvas';canvas.setAttribute('aria-hidden','true');host.prepend(canvas);
    this.scene.add(this.group,this.selectedLight,this.inspectionLight,new THREE.HemisphereLight('#dce9f1','#19161a',.46));
    const light=this.shadowLight=new THREE.DirectionalLight('#ffefdc',2.5);light.position.set(-460,540,640);light.castShadow=true;
    light.shadow.mapSize.set(1024,512);light.shadow.camera.left=-900;light.shadow.camera.right=900;light.shadow.camera.top=350;light.shadow.camera.bottom=-350;light.shadow.camera.far=1600;light.shadow.normalBias=.25;
    this.scene.add(light);
    const fill=new THREE.DirectionalLight('#c9e0e5',.6);fill.position.set(400,-80,450);this.scene.add(fill);
    this.environment=this.makeEnvironment();this.scene.environment=this.environment.texture;this.scene.environmentIntensity=.7;
    this.graphite.map=this.steel.map=this.machined.map=this.brushedFinish;
    this.handStudio=this.lightHandMetals();
    this.faceMap=new THREE.TextureLoader().load('three-lab/assets/console-fascia.png',()=>{this.signature='';this.invalidate();});
    this.faceMap.colorSpace=THREE.SRGBColorSpace;this.faceMap.anisotropy=4;
    this.faceMaterial=this.material(new THREE.MeshStandardMaterial({map:this.faceMap,color:'#bfc3c1',metalness:.18,roughness:.83,emissiveMap:this.faceMap,emissive:'#ffffff',emissiveIntensity:.12}));
    this.observer=new ResizeObserver(this.invalidate);this.observer.observe(host);
    const hand=host.querySelector<HTMLElement>('#hand')!;
    hand.addEventListener('scroll',this.invalidate,{passive:true});
    hand.addEventListener('pointermove',this.point,{passive:true});hand.addEventListener('pointerleave',this.unpoint);
    canvas.addEventListener('webglcontextlost',this.lost);canvas.addEventListener('webglcontextrestored',this.restored);
  }
  sync(cards:ConsoleCard[],options:ConsoleOptions){this.cards=cards;this.options=options;this.invalidate();}
  private makeEnvironment(){const room=new RoomEnvironment(),pmrem=new THREE.PMREMGenerator(this.renderer),environment=pmrem.fromScene(room,.06);room.dispose();pmrem.dispose();return environment;}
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
  private lightHandMetals(){
    // 枪灰表面映出摄影棚的长条柔光箱。深色环境在车削圆角上保留反光与暗带。
    const studio=new THREE.Scene();studio.background=new THREE.Color(.055,.062,.07);
    const panel=new THREE.PlaneGeometry(1,1);
    const softbox=(x:number,y:number,z:number,w:number,h:number,r:number,g:number,b:number)=>{
      const emitter=new THREE.MeshBasicMaterial({color:new THREE.Color(r,g,b),side:THREE.DoubleSide});
      const mesh=new THREE.Mesh(panel,emitter);mesh.position.set(x,y,z);mesh.scale.set(w,h,1);mesh.lookAt(0,0,0);studio.add(mesh);
    };
    softbox(-4,5,4,8,2.4,10,10.8,11.8);
    softbox(5,1,3,1.6,8,5.5,6.3,7);
    softbox(-3,-3,2,5,.85,4,2.5,1.45);
    softbox(-.5,1,6,1.6,5,1.1,1.15,1.18);
    const generator=new THREE.PMREMGenerator(this.renderer),target=generator.fromScene(studio,.035);
    generator.dispose();panel.dispose();for(const child of studio.children)(child as THREE.Mesh<THREE.PlaneGeometry,THREE.MeshBasicMaterial>).material.dispose();
    for(const material of [this.graphite,this.machined,this.bronze,this.contact,this.enamel,this.steel]){
      material.envMap=target.texture;material.envMapIntensity=1;material.needsUpdate=true;
    }
    return target;
  }
  private invalidate=()=>{if(!this.disposed&&!this.frame)this.frame=requestAnimationFrame(()=>{this.frame=0;this.draw();});};
  private point=(event:PointerEvent)=>{
    if(event.pointerType!=='mouse'||this.options.reduced||!this.renderer.shadowMap.enabled)return;
    this.pointer={x:event.clientX,y:event.clientY};this.requestLight();
  };
  private unpoint=()=>{this.pointer=null;this.requestLight();};
  private requestLight(){
    if(this.disposed||this.lightFrame||this.frame||this.renderer.getContext().isContextLost())return;
    this.lightFrame=requestAnimationFrame(()=>{
      this.lightFrame=0;
      if(this.updateLight())this.renderer.render(this.scene,this.camera);
    });
  }
  private updateLight(){
    const light=this.inspectionLight;let intensity=0,x=0,y=0;
    if(this.pointer&&!this.options.reduced&&this.renderer.shadowMap.enabled){
      const host=this.host.getBoundingClientRect();
      x=this.pointer.x-host.left;y=host.top-this.pointer.y;
      if(this.cardRects.some(r=>x>=r.x&&x<=r.x+r.width&&-y>=r.y&&-y<=r.y+r.height))intensity=2400;
    }
    if(light.intensity===intensity&&(!intensity||(light.position.x===x-12&&light.position.y===y+10)))return false;
    light.intensity=intensity;light.position.set(x-12,y+10,53);return true;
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
  private graphite=this.material(this.gunmetal.make('#252c32',.66,.72));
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
  private screen(w:number,h:number,x:number,y:number,z:number,parent=this.group,tone=this.options.tone){
    const green=tone!=='amber',color=new THREE.Color(green?'#153b2c':'#49321c');
    const scan=new THREE.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,uniforms:{ink:{value:color},alpha:{value:this.options.opacity},height:{value:h}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying vec2 vUv;uniform vec3 ink;uniform float alpha;uniform float height;void main(){float line=step(0.9,mod(vUv.y*height,3.0));float edge=smoothstep(0.0,0.05,min(min(vUv.x,1.0-vUv.x),min(vUv.y,1.0-vUv.y)));gl_FragColor=vec4(ink*(0.83+0.17*line),alpha*(0.97+0.03*edge));}'});
    this.temporaryMaterials.push(scan);
    const pane=new THREE.Mesh(this.geometry(new THREE.PlaneGeometry(w,h)),scan);pane.position.set(x,y,z);parent.add(pane);
    const glass=new THREE.MeshPhysicalMaterial({color:'#bed8cf',transparent:true,opacity:.12,roughness:.14,metalness:.03,clearcoat:1,clearcoatRoughness:.1,depthWrite:false});
    this.temporaryMaterials.push(glass);const cover=new THREE.Mesh(this.geometry(new THREE.BoxGeometry(w,h,.8)),glass);cover.position.set(x,y,z+.5);parent.add(cover);this.state.glassPanes++;
  }
  private displayGlass(size:number,y:number,parent:THREE.Group){
    const low=this.options.quality==='low'||this.options.quality==='auto'&&this.host.clientWidth<760;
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
  private cartridge(item:ConsoleCard,w:number,h:number,root:THREE.Group,glass:THREE.Mesh,glassBottom:number){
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
    this.readout(item.card.name,73,17,6.5,6.2,10.3,body,false);
    const score=item.card.type==='spell'?'I/O':String(item.card.power-(item.wire?1:0));
    this.readout(score,16,16,scoreX,scoreY,11.7,body,true);
  }
  private readout(value:string,w:number,h:number,x:number,y:number,z:number,parent:THREE.Group,gauge:boolean){
    const canvas=document.createElement('canvas'),scale=5;
    canvas.width=w*scale;canvas.height=h*scale;
    const ctx=canvas.getContext('2d')!;
    ctx.scale(scale,scale);ctx.textAlign=gauge?'center':'left';ctx.textBaseline='middle';
    ctx.font=gauge?(value.length>1?'bold 10px Arial':'bold 16px Arial'):'14px Guobao';
    ctx.fillStyle=gauge?'#ffdc98':'#f3eee2';ctx.fillText(value,gauge?w/2:0,h/2+.4);
    this.imagePlane(canvas,w,h,x,y,z,parent);
  }
  private texture(canvas:HTMLCanvasElement){const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;this.textures.push(t);return t;}
  private imagePlane(canvas:HTMLCanvasElement,w:number,h:number,x:number,y:number,z:number,parent:THREE.Group){
    const m=new THREE.MeshBasicMaterial({map:this.texture(canvas),transparent:true,depthWrite:false,toneMapped:false});this.temporaryMaterials.push(m);
    const p=new THREE.Mesh(this.geometry(new THREE.PlaneGeometry(w,h)),m);p.position.set(x,y,z);parent.add(p);
  }
  private art(item:ConsoleCard){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=400;const c=canvas.getContext('2d')!;
    c.globalAlpha=.95;c.drawImage(item.image,20,20,360,360);c.globalAlpha=1;
    const wire=item.wire,Y=wire?[[wire==='up'?-1:1,1]]:item.card.Y,R=item.card.R;
    for(let row=0;row<5;row++)for(let col=0;col<5;col++){
      const x=col*80,y=row*80,dr=row-2,dc=col-2,extend=Y.some(p=>p[0]===dr&&p[1]===dc),effect=R.some(p=>p[0]===dr&&p[1]===dc);
      c.lineWidth=1;c.strokeStyle='#e3eadb70';c.setLineDash([5,5]);c.strokeRect(x+1,y+1,78,78);c.setLineDash([]);
      if(extend||effect){c.fillStyle=extend&&effect?'#79c95b66':extend?'#e8ad4055':'#69d7e866';c.fillRect(x+1,y+1,78,78);c.strokeStyle=extend&&effect?'#b8ff92':extend?'#ffce77':'#93edf0';c.lineWidth=3;c.strokeRect(x+2,y+2,76,76);
        c.save();c.beginPath();c.rect(x+2,y+2,76,76);c.clip();c.lineWidth=1.5;c.strokeStyle=extend&&!effect?'#ffe4a36b':'#e5ffef9c';
        if(extend&&!effect){for(let i=-80;i<160;i+=14){c.beginPath();c.moveTo(x+i,y+80);c.lineTo(x+i+80,y);c.stroke();}}else{for(let a=8;a<80;a+=12)for(let b=8;b<80;b+=12){c.fillStyle='#ddfff6a0';c.fillRect(x+a,y+b,2,2);}}c.restore();
      }
      if(row===2&&col===2){c.strokeStyle='#fff2cc';c.lineWidth=3;for(const [a,b,s,t]of[[0,0,1,1],[80,0,-1,1],[80,80,-1,-1],[0,80,1,-1]]){c.beginPath();c.moveTo(x+a+s*26,y+b+t*3);c.lineTo(x+a+s*3,y+b+t*3);c.lineTo(x+a+s*3,y+b+t*26);c.stroke();}}
    }return canvas;
  }
  private handCard(item:ConsoleCard,rect:Box){
    const {width:w,height:h}=rect,root=new THREE.Group();root.position.set(rect.x+w/2,-rect.y-h/2,12+(item.selected?5:0));this.group.add(root);
    const glass=w-4,glassY=h/2-glass/2;
    this.imagePlane(this.art(item),glass-2,glass-2,0,glassY,1.5,root);
    const pane=this.displayGlass(glass,glassY,root);
    this.cartridge(item,w,h,root,pane,glassY-glass/2);
    if(item.selected){this.box(w*.42,2,1,0,-h/2-2,0,this.selectionStrip,root);this.selectedLight.position.set(root.position.x,root.position.y,65);this.selectedLight.intensity=1800;}
    root.traverse(node=>{if(!(node instanceof THREE.Mesh))return;const original=node.material as THREE.Material;let material=this.clippedMaterials.get(original);if(!material){material=original.clone();material.clippingPlanes=this.clipPlanes;material.clipShadows=false;this.clippedMaterials.set(original,material);this.temporaryMaterials.push(material);}node.material=material;});
    this.state.cards++;
  }
  private fascia(rect:Box,windows:Box[],uvRange:[number,number]){
    const w=rect.width,h=rect.height,s=new THREE.Shape();
    const points=[[0,25],[18,25],[38,5],[w*.2,5],[w*.2+19,17],[w*.38,17],[w*.38+18,0],[w*.55,0],[w*.55+22,14],[w*.76,14],[w*.76+18,4],[w-24,4],[w,28],[w,h-24],[w-24,h],[w*.83,h],[w*.83-18,h-8],[w*.59,h-8],[w*.59-18,h],[22,h],[0,h-22]];
    points.forEach(([x,y],i)=>i?s.lineTo(rect.x+x,-rect.y-y):s.moveTo(rect.x+x,-rect.y-y));s.closePath();
    for(const window of windows){const cx=window.x+window.width/2,cy=-window.y-window.height/2;s.holes.push(new THREE.Path(this.shape(window.width,window.height,6).getPoints().reverse().map(p=>p.add(new THREE.Vector2(cx,cy)))));}
    const geometry=this.geometry(new THREE.ExtrudeGeometry(s,{depth:6,steps:1,bevelEnabled:true,bevelSize:1.2,bevelThickness:.8,bevelSegments:3}));
    const position=geometry.getAttribute('position'),uv=geometry.getAttribute('uv');
    for(let i=0;i<position.count;i++)uv.setXY(i,uvRange[0]+(position.getX(i)-rect.x)/w*(uvRange[1]-uvRange[0]),1-(-position.getY(i)-rect.y)/h);
    const shell=new THREE.Mesh(geometry,this.faceMaterial);shell.position.z=-3;shell.castShadow=shell.receiveShadow=true;this.group.add(shell);
    // 薄实体边沿承接侧向光；表面仍使用用户指定的装甲材质，不再重绘为银色矩形。
    for(const window of windows)this.plate(window.width+3,window.height+3,2,window.x+window.width/2,-window.y-window.height/2,-5,this.black,{w:window.width-2,h:window.height-2});
  }
  private rect(node:Element,host:DOMRect):Box{const r=node.getBoundingClientRect();return{x:r.x-host.x,y:r.y-host.y,width:r.width,height:r.height};}
  private clear(){
    this.joints=[];
    this.group.clear();this.geometries.forEach(g=>g.dispose());this.geometries=[];
    this.textures.forEach(t=>t.dispose());this.textures=[];this.temporaryMaterials.forEach(m=>m.dispose());this.temporaryMaterials=[];
    this.clippedMaterials.clear();
    this.state={cards:0,ordinaryPorts:0,servicePorts:0,ribbonRuns:0,bolts:0,glassPanes:0,inspectionWindows:0,housingLayers:0};this.selectedLight.intensity=0;
  }
  private draw(){
    if(this.disposed||this.renderer.getContext().isContextLost())return;
    const r=this.host.getBoundingClientRect(),w=Math.max(1,r.width),h=Math.max(1,r.height),hand=this.host.querySelector('#hand')!;
    const rects=[...hand.querySelectorAll('.lab-hand-card')].map(e=>this.rect(e,r)),left=this.rect(this.host.querySelector('.hand-bay')!,r),right=this.rect(this.host.querySelector('.command-bay')!,r),display=this.rect(this.host.querySelector('.command-screen')!,r);
    const controlsState=[...this.host.querySelectorAll<HTMLButtonElement>('.lab-controls button,.lab-controls select')].map(node=>[node.id,node.hidden,node.disabled,this.rect(node,r)]);
    const signature=JSON.stringify({w,h,rects,left,right,display,controlsState,cards:this.cards.map(c=>[c.card.id,c.selected,c.wire]),options:this.options});
    if(signature===this.signature)return;this.signature=signature;
    const low=this.options.quality==='low'||this.options.quality==='auto'&&w<760;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,low?1:1.5));this.renderer.setSize(w,h,false);this.renderer.shadowMap.enabled=!low;
    this.camera.left=0;this.camera.right=w;this.camera.top=0;this.camera.bottom=-h;this.camera.position.set(0,0,1000);this.camera.lookAt(0,0,0);this.camera.updateProjectionMatrix();
    this.clear();this.cardRects=rects;this.displayRect=display;
    const stack=right.y>left.y+left.height*.5,controls=this.rect(this.host.querySelector('.lab-controls')!,r);
    const handArea=this.rect(hand,r);
    const trayTop=Math.min(left.y+37,handArea.y-3);
    const trayBottom=Math.min(left.y+left.height-8,Math.max(left.y+left.height-28,handArea.y+handArea.height+4));
    const tray={x:left.x+17,y:trayTop,width:(stack?left.width-35:Math.min(left.width-35,w*.565-17)),height:trayBottom-trayTop};
    const monitor={x:display.x-4,y:display.y-4,width:display.width+8,height:Math.max(display.y+display.height,controls.y+controls.height)-display.y+8};
    if(stack){this.fascia(left,[tray],[0,.58]);this.fascia(right,[monitor],[.62,1]);}
    else this.fascia({x:0,y:0,width:w,height:h},[tray,monitor],[0,1]);
    this.plate(tray.width,tray.height,2,tray.x+tray.width/2,-tray.y-tray.height/2,-5,this.black);
    this.screen(monitor.width,monitor.height,monitor.x+monitor.width/2,-monitor.y-monitor.height/2,4);
    this.host.querySelectorAll<HTMLButtonElement>('.lab-controls button,.lab-controls select').forEach(node=>{if(node.hidden)return;const b=this.rect(node,r);this.plate(b.width-2,b.height-2,3,b.x+b.width/2,-b.y-b.height/2,7,node.disabled?this.black:this.metal);});
    // 局部裁切平面与滚动托盘共用边界，窄屏第五张牌由原生横向滚动访问。
    const handBox=hand.getBoundingClientRect();this.clipPlanes=[new THREE.Plane(new THREE.Vector3(1,0,0),-(handBox.left-r.left-12)),new THREE.Plane(new THREE.Vector3(-1,0,0),handBox.right-r.left+1)];
    this.cards.forEach((card,i)=>{const rect=rects[i];if(rect&&rect.x+rect.width>hand.getBoundingClientRect().left-r.left&&rect.x<hand.getBoundingClientRect().right-r.left)this.handCard(card,rect);});
    this.updateLight();this.renderer.render(this.scene,this.camera);
  }
  private jointAudit(){
    let maxAngle=0,minEngagement=Infinity,maxClearance=0;
    const q=new THREE.Quaternion(),g=new THREE.Box3(),front=new THREE.Box3(),back=new THREE.Box3();
    for(const joint of this.joints){
      maxAngle=Math.max(maxAngle,joint.glass.getWorldQuaternion(q).angleTo(joint.housing.getWorldQuaternion(new THREE.Quaternion())));
      g.setFromObject(joint.glass);front.setFromObject(joint.front);back.setFromObject(joint.back);
      minEngagement=Math.min(minEngagement,front.max.y-g.min.y,back.max.y-g.min.y);
      maxClearance=Math.max(maxClearance,Math.abs(g.min.z-back.max.z),Math.abs(front.min.z-g.max.z));
    }
    return {clamps:this.joints.length,maxAngle,minEngagement:this.joints.length?minEngagement:0,maxClearance};
  }
  audit(){return {backend:'three-mesh',joint:this.jointAudit(),inspectionLight:this.inspectionLight.intensity,...this.state,totalHandCards:this.cards.length,finalFasciaPreserved:true,faceTextureLoaded:!!(this.faceMap.image as HTMLImageElement)?.width,transparentScreens:true,handGlassMetalFrames:0,handGlassIOR:1.46,phosphor:this.options.tone,screenOpacity:this.options.opacity,lowQuality:!this.renderer.shadowMap.enabled,cardRects:this.cardRects,displayRect:this.displayRect,geometries:this.renderer.info.memory.geometries,textures:this.renderer.info.memory.textures,drawCalls:this.renderer.info.render.calls,contextLost:this.renderer.getContext().isContextLost()};}
  context(){return this.contextExtension;}
  private lost=(event:Event)=>{event.preventDefault();this.onFailure();};
  private restored=()=>{this.environment.dispose();this.handStudio.dispose();this.handStudio=this.lightHandMetals();this.environment=this.makeEnvironment();this.scene.environment=this.environment.texture;this.signature='';this.invalidate();this.onRestored();};
  dispose(){this.disposed=true;cancelAnimationFrame(this.frame);cancelAnimationFrame(this.lightFrame);this.observer.disconnect();const hand=this.host.querySelector<HTMLElement>('#hand')!;hand.removeEventListener('scroll',this.invalidate);hand.removeEventListener('pointermove',this.point);hand.removeEventListener('pointerleave',this.unpoint);const canvas=this.renderer.domElement;canvas.removeEventListener('webglcontextlost',this.lost);canvas.removeEventListener('webglcontextrestored',this.restored);this.clear();this.materials.forEach(m=>m.dispose());this.gunmetal.dispose();this.faceMap.dispose();this.shadowLight.shadow.dispose();this.brushedFinish.dispose();this.handStudio.dispose();this.environment.dispose();this.renderer.dispose();canvas.remove();}
}
