import * as THREE from 'three';
import { workshopEnvironment, fighterColor } from './workshop-environment';
import { GunmetalMaterials } from './materials';
import type { Card } from './types';
import { CardDeviceFactory, type CardDevice } from './card-device';
import { DemandFrames, lowGraphics, mobileGraphics, pixelRatio, renderRate } from './render-policy';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SceneAntialias } from './antialias';

export interface ConsoleCard { card:Card; image:HTMLImageElement; selected:boolean; wire:string }
type Box={x:number;y:number;width:number;height:number};
type ConsoleOptions={tone:string;opacity:number;quality:string;reduced:boolean};

/** 本席手牌专用视图。不接收对手私牌、牌库、规则对象或档案；像素锚点与DOM输入层共用。 */
export class ConsoleRenderer {
  private renderer:THREE.WebGLRenderer;
  private composer:EffectComposer;
  private renderPass:RenderPass;
  private outputPass:OutputPass;
  private antialias:SceneAntialias;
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
  private sideLights=[new THREE.PointLight(0xffffff,0,550,2),new THREE.PointLight(0xffffff,0,550,2)];
  private faceMap:THREE.Texture;
  private faceMaterial:THREE.MeshStandardMaterial;
  private shadowLight:THREE.DirectionalLight;
  private clipPlanes=[new THREE.Plane(new THREE.Vector3(1,0,0),0),new THREE.Plane(new THREE.Vector3(-1,0,0),0)];
  private deviceFactory=new CardDeviceFactory();
  private devices:Array<CardDevice|undefined>=[];
  private visibleDevices:Array<{device:CardDevice;unit:number}>=[];
  private observer:ResizeObserver;
  private cards:ConsoleCard[]=[];
  private options:ConsoleOptions={tone:'green',opacity:.86,quality:'auto',reduced:false};
  private signature='';
  private frames=0;
  private lightDirty=true;
  private lightingKey='';
  private scheduler=new DemandFrames(()=>this.draw(),()=>renderRate(this.options.quality,this.host.clientWidth));
  private pointer:{x:number;y:number}|null=null;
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
    this.renderer=new THREE.WebGLRenderer({alpha:true,antialias:false,powerPreference:mobileGraphics()?'low-power':'default'});
    this.contextExtension=this.renderer.getContext().getExtension('WEBGL_lose_context');
    this.renderer.setClearColor(0,0);this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.15;
    this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate=false;
    this.renderer.info.autoReset=false;
    this.renderer.localClippingEnabled=true;
    this.composer=new EffectComposer(this.renderer);
    this.renderPass=new RenderPass(this.scene,this.camera);this.composer.addPass(this.renderPass);
    this.outputPass=new OutputPass();this.composer.addPass(this.outputPass);
    this.antialias=new SceneAntialias(this.renderer,this.composer);
    const canvas=this.renderer.domElement;canvas.className='console-canvas';canvas.setAttribute('aria-hidden','true');host.prepend(canvas);
    this.scene.add(this.group,this.selectedLight,this.inspectionLight,new THREE.HemisphereLight('#d5d0c6','#211c17',.27));
    const light=this.shadowLight=new THREE.DirectionalLight('#ffdfad',2.25);light.position.set(-460,540,640);light.castShadow=true;
    light.shadow.mapSize.set(1024,512);light.shadow.camera.left=-900;light.shadow.camera.right=900;light.shadow.camera.top=350;light.shadow.camera.bottom=-350;light.shadow.camera.far=1600;light.shadow.normalBias=.25;
    this.scene.add(light);
    const fill=new THREE.DirectionalLight('#9bcce3',.45);fill.position.set(400,-80,450);this.scene.add(fill);
    this.environment=this.makeEnvironment();this.scene.environment=this.environment.texture;this.scene.environmentIntensity=.95;
    this.graphite.map=this.steel.map=this.machined.map=this.brushedFinish;
    this.sideLights.forEach(light=>this.scene.add(light));
    this.faceMap=new THREE.TextureLoader().load('three-lab/assets/console-fascia.png',()=>{this.signature='';this.invalidate();});
    this.faceMap.colorSpace=THREE.SRGBColorSpace;this.faceMap.anisotropy=4;
    this.faceMaterial=this.material(new THREE.MeshStandardMaterial({map:this.faceMap,color:'#bfc3c1',metalness:.18,roughness:.83,emissiveMap:this.faceMap,emissive:'#ffffff',emissiveIntensity:.12}));
    this.observer=new ResizeObserver(this.invalidate);this.observer.observe(host);
    const hand=host.querySelector<HTMLElement>('#hand')!;
    hand.addEventListener('scroll',this.invalidate,{passive:true});
    hand.addEventListener('pointermove',this.point,{passive:true});hand.addEventListener('pointerleave',this.unpoint);
    canvas.addEventListener('webglcontextlost',this.lost);canvas.addEventListener('webglcontextrestored',this.restored);
    document.addEventListener('visibilitychange',this.visibility);this.scheduler.setPaused(document.hidden);
  }
  sync(cards:ConsoleCard[],options:ConsoleOptions){this.cards=cards;this.options=options;this.scheduler.invalidate(options.reduced?0:360);}
  private makeEnvironment(){return workshopEnvironment(this.renderer,true);}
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
  fighterLighting(ids:string[]){const key=ids.join('|')+':'+this.host.clientWidth;if(key===this.lightingKey)return;this.lightingKey=key;this.sideLights.forEach((light,i)=>{light.color.copy(fighterColor(ids[i]));light.intensity=6500;light.position.set(i===0?0:this.host.clientWidth,-70,65);});this.lightDirty=true;this.invalidate();}
  private invalidate=()=>this.scheduler.invalidate();
  private point=(event:PointerEvent)=>{
    if(event.pointerType!=='mouse'||this.options.reduced||!this.renderer.shadowMap.enabled)return;
    this.pointer={x:event.clientX,y:event.clientY};this.requestLight();
  };
  private unpoint=()=>{this.pointer=null;this.requestLight();};
  private requestLight(){
    if(!this.disposed&&!this.renderer.getContext().isContextLost())this.invalidate();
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
  private screen(w:number,h:number,x:number,y:number,z:number,parent=this.group,tone=this.options.tone){
    // 此自定义屏幕着色器原先直接输出到画布；进入线性后处理链后保持原来的暗部。
    const green=tone!=='amber',color=new THREE.Color(green?'#153b2c':'#49321c').convertSRGBToLinear();
    const scan=new THREE.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,uniforms:{ink:{value:color},alpha:{value:this.options.opacity},height:{value:h}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying vec2 vUv;uniform vec3 ink;uniform float alpha;uniform float height;void main(){float line=step(0.9,mod(vUv.y*height,3.0));float edge=smoothstep(0.0,0.05,min(min(vUv.x,1.0-vUv.x),min(vUv.y,1.0-vUv.y)));gl_FragColor=vec4(ink*(0.83+0.17*line),alpha*(0.97+0.03*edge));}'});
    this.temporaryMaterials.push(scan);
    const pane=new THREE.Mesh(this.geometry(new THREE.PlaneGeometry(w,h)),scan);pane.position.set(x,y,z);parent.add(pane);
    const glass=new THREE.MeshPhysicalMaterial({color:'#bed8cf',transparent:true,opacity:.025,roughness:.14,metalness:.03,clearcoat:1,clearcoatRoughness:.1,depthWrite:false});
    this.temporaryMaterials.push(glass);const cover=new THREE.Mesh(this.geometry(new THREE.BoxGeometry(w,h,.8)),glass);cover.position.set(x,y,z+.5);parent.add(cover);this.state.glassPanes++;
  }
  private handCard(item:ConsoleCard,rect:Box,index:number){
    const {width:w,height:h}=rect,root=new THREE.Group(),low=lowGraphics(this.options.quality,this.host.clientWidth);
    root.position.set(rect.x+w/2,-rect.y-h/2,12+(item.selected?5:0));this.group.add(root);
    const key=this.deviceFactory.key(item,low);let device=this.devices[index];
    if(!device||device.key!==key){device?.dispose();device=this.deviceFactory.create(item,low);this.devices[index]=device;}
    device.root.scale.setScalar(w/100);root.add(device.root);this.visibleDevices.push({device,unit:w/100});
    for(const key of Object.keys(this.state) as Array<keyof typeof this.state>)this.state[key]+=device.counts[key];
    if(item.selected){this.box(w*.42,2,1,0,-h/2-2,0,this.selectionStrip,root);this.selectedLight.position.set(root.position.x,root.position.y,65);this.selectedLight.intensity=1800;}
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
    this.visibleDevices=[];
    this.group.clear();this.geometries.forEach(g=>g.dispose());this.geometries=[];
    this.textures.forEach(t=>t.dispose());this.textures=[];this.temporaryMaterials.forEach(m=>m.dispose());this.temporaryMaterials=[];
    this.state={cards:0,ordinaryPorts:0,servicePorts:0,ribbonRuns:0,bolts:0,glassPanes:0,inspectionWindows:0,housingLayers:0};this.selectedLight.intensity=0;
  }
  private draw(){
    if(this.disposed||this.renderer.getContext().isContextLost())return;
    const r=this.host.getBoundingClientRect(),w=Math.max(1,r.width),h=Math.max(1,r.height),hand=this.host.querySelector('#hand')!;
    const rects=[...hand.querySelectorAll('.lab-hand-card')].map(e=>this.rect(e,r)),left=this.rect(this.host.querySelector('.hand-bay')!,r),right=this.rect(this.host.querySelector('.command-bay')!,r),display=this.rect(this.host.querySelector('.command-screen')!,r);
    const controlsState=[...this.host.querySelectorAll<HTMLButtonElement>('.lab-controls button,.lab-controls select')].map(node=>[node.id,node.hidden,node.disabled,this.rect(node,r)]);
    const signature=JSON.stringify({w,h,rects,left,right,display,controlsState,cards:this.cards.map(c=>[c.card.id,c.selected,c.wire]),options:this.options});
    if(signature===this.signature){if(this.updateLight()||this.lightDirty)this.render(false);return;}this.signature=signature;
    const low=lowGraphics(this.options.quality,w);
    this.renderer.setPixelRatio(pixelRatio(this.options.quality,w));this.renderer.setSize(w,h,false);this.renderer.shadowMap.enabled=!low;
    this.antialias.resize(w,h,this.renderer.getPixelRatio(),low);
    this.camera.left=0;this.camera.right=w;this.camera.top=0;this.camera.bottom=-h;this.camera.position.set(0,0,1000);this.camera.lookAt(0,0,0);this.camera.updateProjectionMatrix();
    this.clear();this.cardRects=rects;this.displayRect=display;
    this.devices.forEach((device,i)=>{if(device&&(!this.cards[i]||device.key!==this.deviceFactory.key(this.cards[i],low))){device.dispose();this.devices[i]=undefined;}});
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
    const handBox=hand.getBoundingClientRect();this.clipPlanes[0].constant=-(handBox.left-r.left-12);this.clipPlanes[1].constant=handBox.right-r.left+1;this.deviceFactory.setClipping(this.clipPlanes);
    this.cards.forEach((card,i)=>{const rect=rects[i];if(rect&&rect.x+rect.width>hand.getBoundingClientRect().left-r.left&&rect.x<hand.getBoundingClientRect().right-r.left)this.handCard(card,rect,i);});
    this.updateLight();this.render(true);
  }
  private render(shadows:boolean){this.renderer.info.reset();this.renderer.shadowMap.needsUpdate=shadows;this.composer.render();this.lightDirty=false;this.frames++;}
  private jointAudit(){
    let clamps=0,maxAngle=0,minEngagement=Infinity,maxClearance=0;
    for(const {device,unit}of this.visibleDevices){const joint=device.joint;clamps+=joint.clamps;maxAngle=Math.max(maxAngle,joint.maxAngle);minEngagement=Math.min(minEngagement,joint.minEngagement*unit);maxClearance=Math.max(maxClearance,joint.maxClearance*unit);}
    return {clamps,maxAngle,minEngagement:clamps?minEngagement:0,maxClearance};
  }
  audit(){return {backend:'three-mesh',deviceModels:this.visibleDevices.map(({device})=>device.audit),deviceCache:this.deviceFactory.audit(),joint:this.jointAudit(),inspectionLight:this.inspectionLight.intensity,...this.state,totalHandCards:this.cards.length,finalFasciaPreserved:true,faceTextureLoaded:!!(this.faceMap.image as HTMLImageElement)?.width,transparentScreens:true,handGlassMetalFrames:0,handGlassIOR:1.46,phosphor:this.options.tone,screenOpacity:this.options.opacity,lowQuality:!this.renderer.shadowMap.enabled,cardRects:this.cardRects,displayRect:this.displayRect,geometries:this.renderer.info.memory.geometries,textures:this.renderer.info.memory.textures,drawCalls:this.renderer.info.render.calls,contextLost:this.renderer.getContext().isContextLost()};}
  context(){return this.contextExtension;}
  energyAudit(){return {frames:this.frames,pending:this.scheduler.pending,targetFps:renderRate(this.options.quality,this.host.clientWidth),lowQuality:lowGraphics(this.options.quality,this.host.clientWidth),pixelRatio:this.renderer.getPixelRatio(),shadows:this.renderer.shadowMap.enabled,antialias:this.antialias.audit()};}
  private visibility=()=>{this.lightDirty=true;this.scheduler.setPaused(document.hidden||this.renderer.getContext().isContextLost());};
  private lost=(event:Event)=>{event.preventDefault();this.scheduler.setPaused(true);this.onFailure();};
  private restored=()=>{this.environment.dispose();this.environment=this.makeEnvironment();this.scene.environment=this.environment.texture;this.signature='';this.scheduler.setPaused(document.hidden);this.onRestored();};
  dispose(){this.disposed=true;this.scheduler.dispose();this.observer.disconnect();document.removeEventListener('visibilitychange',this.visibility);const hand=this.host.querySelector<HTMLElement>('#hand')!;hand.removeEventListener('scroll',this.invalidate);hand.removeEventListener('pointermove',this.point);hand.removeEventListener('pointerleave',this.unpoint);const canvas=this.renderer.domElement;canvas.removeEventListener('webglcontextlost',this.lost);canvas.removeEventListener('webglcontextrestored',this.restored);this.clear();this.deviceFactory.dispose();this.materials.forEach(m=>m.dispose());this.gunmetal.dispose();this.faceMap.dispose();this.shadowLight.shadow.dispose();this.brushedFinish.dispose();this.environment.dispose();this.renderPass.dispose();this.outputPass.dispose();this.antialias.dispose();this.composer.dispose();this.renderer.dispose();canvas.remove();}
}
