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
  private disposed=false;
  private selectedLight=new THREE.PointLight('#91dcac',0,170,1.8);
  private state={cards:0,ordinaryPorts:0,servicePorts:0,ribbonRuns:0,bolts:0,glassPanes:0};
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
    this.scene.add(this.group,this.selectedLight,new THREE.HemisphereLight('#e5eee9','#16191c',.7));
    const light=this.shadowLight=new THREE.DirectionalLight('#ffefdc',2.5);light.position.set(-240,310,650);light.castShadow=true;
    light.shadow.mapSize.set(1024,512);light.shadow.camera.left=-900;light.shadow.camera.right=900;light.shadow.camera.top=350;light.shadow.camera.bottom=-350;light.shadow.camera.far=1600;light.shadow.normalBias=.25;
    this.scene.add(light);
    const fill=new THREE.DirectionalLight('#c9e0e5',.6);fill.position.set(400,-80,450);this.scene.add(fill);
    this.environment=this.makeEnvironment();this.scene.environment=this.environment.texture;this.scene.environmentIntensity=.7;
    this.faceMap=new THREE.TextureLoader().load('three-lab/assets/console-fascia.png',()=>{this.signature='';this.invalidate();});
    this.faceMap.colorSpace=THREE.SRGBColorSpace;this.faceMap.anisotropy=4;
    this.faceMaterial=this.material(new THREE.MeshStandardMaterial({map:this.faceMap,color:'#bfc3c1',metalness:.18,roughness:.83,emissiveMap:this.faceMap,emissive:'#ffffff',emissiveIntensity:.12}));
    this.observer=new ResizeObserver(this.invalidate);this.observer.observe(host);
    host.querySelector('#hand')!.addEventListener('scroll',this.invalidate,{passive:true});
    canvas.addEventListener('webglcontextlost',this.lost);canvas.addEventListener('webglcontextrestored',this.restored);
  }
  sync(cards:ConsoleCard[],options:ConsoleOptions){this.cards=cards;this.options=options;this.invalidate();}
  private makeEnvironment(){const room=new RoomEnvironment(),pmrem=new THREE.PMREMGenerator(this.renderer),environment=pmrem.fromScene(room,.06);room.dispose();pmrem.dispose();return environment;}
  private invalidate=()=>{if(!this.disposed&&!this.frame)this.frame=requestAnimationFrame(()=>{this.frame=0;this.draw();});};
  private shape(w:number,h:number,c=7){
    const s=new THREE.Shape();s.moveTo(-w/2+c,-h/2);s.lineTo(w/2-c,-h/2);s.lineTo(w/2,-h/2+c);s.lineTo(w/2,h/2-c);s.lineTo(w/2-c,h/2);s.lineTo(-w/2+c,h/2);s.lineTo(-w/2,h/2-c);s.lineTo(-w/2,-h/2+c);s.closePath();return s;
  }
  private geometry<T extends THREE.BufferGeometry>(g:T){this.geometries.push(g);return g;}
  private material<T extends THREE.Material>(m:T){this.materials.push(m);return m;}
  private metal=this.material(this.gunmetal.make('#343b3e',.74));
  private edge=this.material(this.gunmetal.make('#596368',.67));
  private black=this.material(new THREE.MeshStandardMaterial({color:'#0d1316',roughness:.9,metalness:.25}));
  private red=this.material(this.gunmetal.make('#522c2a',.84));
  private contact=this.material(new THREE.MeshStandardMaterial({color:'#baa47c',metalness:.75,roughness:.48}));
  private wire=this.material(new THREE.MeshStandardMaterial({color:'#414b4c',roughness:.75,metalness:.12}));
  private led=this.material(new THREE.MeshBasicMaterial({color:'#8fe0be',toneMapped:false}));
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
    const {width:w,height:h}=rect,root=new THREE.Group();root.position.set(rect.x+w/2,-rect.y-h/2+(item.selected?4:0),24+(item.selected?5:0));this.group.add(root);
    const glass=w-4,glassY=h/2-glass/2;
    this.plate(w+1,glass+3,1.8,0,glassY,0,this.edge,{w:w-4,h:glass-2},root);
    this.screen(glass-2,glass-2,0,glassY,3,root,'amber');
    this.imagePlane(this.art(item),glass-2,glass-2,0,glassY,5,root);
    const caseH=h-glass+5,caseY=-h/2+caseH/2;
    this.plate(w+3,caseH+3,7,0,caseY,-1,this.black,undefined,root);
    this.plate(w,caseH,4,0,caseY,5,this.metal,undefined,root);
    this.plate(w*.86,caseH*.58,1.3,0,caseY+1,10,this.edge,{w:w*.79,h:caseH*.46},root);
    this.screen(w*.79,caseH*.46,0,caseY+1,11.5,root,'amber');
    const label=document.createElement('canvas');label.width=560;label.height=160;const c=label.getContext('2d')!;c.fillStyle='#eee4c7';c.textBaseline='middle';
    c.font='88px Guobao';c.textAlign='left';c.fillText(item.card.name,8,80);
    c.textAlign='right';c.font=item.card.type==='spell'?'bold 72px Doto':'bold 126px Doto';c.fillText(item.card.type==='spell'?'I/O':String(item.card.power-(item.wire?1:0)),552,84);
    this.imagePlane(label,w*.77,caseH*.40,0,caseY+1,13,root);
    for(const side of[-1,1]){this.box(1.7,glass+1,2,side*(w/2-1.4),glassY,2,this.metal,root);for(const dy of[-1,1])this.bolt(side*(w/2-5),caseY+dy*(caseH/2-5),11,root,1.1);}
    for(let i=0;i<7;i++)this.box(2.2,3.2,.9,w*.15+i*3.8,caseY-caseH/2+3.5,10,this.black,root);
    this.box(w*.26,1.3,1,-w*.22,caseY-caseH/2+4,10,this.contact,root);
    // 按当前2D的侧边安装轨竖排；0级为独立服务口，不冒充一级接口。
    this.box(4,caseH-5,4,-w/2-1,caseY,5,this.edge,root);
    const rank=item.card.rank,count=rank||1;
    for(let i=0;i<count;i++){
      const y=caseY+(i-(count-1)/2)*Math.min(9,(caseH-12)/Math.max(1,count-1));
      this.plate(10,8,3,-w/2-5,y,7,this.edge,undefined,root);
      if(rank){const ring=new THREE.Mesh(this.geometry(new THREE.TorusGeometry(2.5,.65,5,8)),this.led);ring.position.set(-w/2-5,y,11);root.add(ring);this.box(1.2,1.2,1,-w/2-5,y+3,11,this.edge,root);
        for(const [dx,dy]of[[0,1],[-1,-1],[1,-1]])this.box(.7,.7,.5,-w/2-5+dx,y+dy,11.3,this.contact,root);this.state.ordinaryPorts++;
      }else{this.box(5,3,1,-w/2-5,y,11,this.black,root);for(let n=0;n<3;n++)this.box(.7,1.8,.6,-w/2-6.5+n*1.5,y,11.7,this.contact,root);this.state.servicePorts++;}
    }
    for(let n=0;n<3;n++){const x=-w/2-2-n*1.6;this.cable([[x,caseY+caseH*.35,3],[x-6,caseY+caseH*.35,0],[x-7,caseY,0],[x-4,caseY-caseH*.35,2],[x,caseY-caseH*.35,4]],.65,n===2?this.contact:this.wire,root);this.state.ribbonRuns++;}
    if(item.selected){this.selectedLight.position.set(root.position.x,root.position.y,65);this.selectedLight.intensity=1800;}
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
    this.group.clear();this.geometries.forEach(g=>g.dispose());this.geometries=[];
    this.textures.forEach(t=>t.dispose());this.textures=[];this.temporaryMaterials.forEach(m=>m.dispose());this.temporaryMaterials=[];
    this.clippedMaterials.clear();
    this.state={cards:0,ordinaryPorts:0,servicePorts:0,ribbonRuns:0,bolts:0,glassPanes:0};this.selectedLight.intensity=0;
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
    const tray={x:left.x+17,y:left.y+37,width:(stack?left.width-35:Math.min(left.width-35,w*.565-17)),height:left.height-65};
    const monitor={x:display.x-4,y:display.y-4,width:display.width+8,height:Math.max(display.y+display.height,controls.y+controls.height)-display.y+8};
    if(stack){this.fascia(left,[tray],[0,.58]);this.fascia(right,[monitor],[.62,1]);}
    else this.fascia({x:0,y:0,width:w,height:h},[tray,monitor],[0,1]);
    this.plate(tray.width,tray.height,2,tray.x+tray.width/2,-tray.y-tray.height/2,-5,this.black);
    this.screen(monitor.width,monitor.height,monitor.x+monitor.width/2,-monitor.y-monitor.height/2,4);
    this.host.querySelectorAll<HTMLButtonElement>('.lab-controls button,.lab-controls select').forEach(node=>{if(node.hidden)return;const b=this.rect(node,r);this.plate(b.width-2,b.height-2,3,b.x+b.width/2,-b.y-b.height/2,7,node.disabled?this.black:this.metal);});
    // 局部裁切平面与滚动托盘共用边界，窄屏第五张牌由原生横向滚动访问。
    const handBox=hand.getBoundingClientRect();this.clipPlanes=[new THREE.Plane(new THREE.Vector3(1,0,0),-(handBox.left-r.left-12)),new THREE.Plane(new THREE.Vector3(-1,0,0),handBox.right-r.left+1)];
    this.cards.forEach((card,i)=>{const rect=rects[i];if(rect&&rect.x+rect.width>hand.getBoundingClientRect().left-r.left&&rect.x<hand.getBoundingClientRect().right-r.left)this.handCard(card,rect);});
    this.renderer.render(this.scene,this.camera);
  }
  audit(){return {backend:'three-mesh',...this.state,totalHandCards:this.cards.length,finalFasciaPreserved:true,faceTextureLoaded:!!(this.faceMap.image as HTMLImageElement)?.width,transparentScreens:true,phosphor:this.options.tone,screenOpacity:this.options.opacity,lowQuality:!this.renderer.shadowMap.enabled,cardRects:this.cardRects,displayRect:this.displayRect,geometries:this.renderer.info.memory.geometries,textures:this.renderer.info.memory.textures,drawCalls:this.renderer.info.render.calls,contextLost:this.renderer.getContext().isContextLost()};}
  context(){return this.contextExtension;}
  private lost=(event:Event)=>{event.preventDefault();this.onFailure();};
  private restored=()=>{this.environment.dispose();this.environment=this.makeEnvironment();this.scene.environment=this.environment.texture;this.signature='';this.invalidate();this.onRestored();};
  dispose(){this.disposed=true;cancelAnimationFrame(this.frame);this.observer.disconnect();this.host.querySelector('#hand')!.removeEventListener('scroll',this.invalidate);const canvas=this.renderer.domElement;canvas.removeEventListener('webglcontextlost',this.lost);canvas.removeEventListener('webglcontextrestored',this.restored);this.clear();this.materials.forEach(m=>m.dispose());this.gunmetal.dispose();this.faceMap.dispose();this.shadowLight.shadow.dispose();this.environment.dispose();this.renderer.dispose();canvas.remove();}
}
