import { WorkshopAtmosphere } from './workshop-atmosphere';
import { workshopEnvironment, fighterColor } from './workshop-environment';
import * as THREE from 'three';
import { ParticlePool } from './particles';
import { PublicEffects } from './effects';
import { GunmetalMaterials } from './materials';
import { ServiceModules } from './service-modules';
import { SurfaceDetails } from './surface-details';
import { CARD_FACE } from './board-layout';
import { CardDeviceFactory, type CardDevice } from './card-device';
import { ChassisDetails, chassisShape } from './chassis';
import { CircuitAccents } from './circuit-accents';
import { InterfaceLevels } from './interface-levels';
import { BayLighting } from './bay-lighting';
import { ShieldFields } from './shield-fields';
import { LocalFeedback } from './local-feedback';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import type { Card, Motion, Preview, Tile, View } from './types';
import { DemandFrames, lowGraphics, mobileGraphics, pixelRatio, renderRate } from './render-policy';
import { SceneAntialias } from './antialias';

const warm = new THREE.Color('#efad59'), cool = new THREE.Color('#79d9f0'), neutral = new THREE.Color('#434548');
const ownershipWarm = new THREE.Color('#ff962e'), ownershipCool = new THREE.Color('#32cfff');
const BAY_DEPTH = 1.56;
const position = (ti: number) => new THREE.Vector3((ti % 5 - 2) * 1.82, .12, (Math.floor(ti / 5) - 1) * 2.28);
type TileNode = { plate: THREE.Mesh; rim: THREE.LineSegments; glow: THREE.Sprite; card: THREE.Group; cover:THREE.Mesh; device:CardDevice|null; key: string };

export class BoardRenderer {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(36, 1, .1, 80);
  private fitZoom = 1;
  private portraitZoom = 1;
  private portraitPan = new THREE.Vector2();
  private viewportSize = new THREE.Vector2();
  private portraitHeader = 78;
  private touches = new Map<number, THREE.Vector2>();
  private touchOrigin = new THREE.Vector2();
  private gestureCenter = new THREE.Vector2();
  private gestureDistance = 0;
  private touchMoved = false;
  private tiles: TileNode[] = [];
  private seatMarks!:THREE.InstancedMesh;
  private markPose=new THREE.Object3D();
  private deviceFactory=new CardDeviceFactory();
  private incoming: CardDevice | null = null;
  private roots: THREE.Object3D[] = [];
  private raycaster = new THREE.Raycaster();
  private pickables: THREE.Object3D[] = [];
  private particles = new ParticlePool(640);
  private directional: THREE.DirectionalLight;
  private glowTexture: THREE.CanvasTexture;
  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];
  private incomingBacking=new THREE.Mesh(this.geometry(new THREE.PlaneGeometry(95,95)),
    this.material(new THREE.MeshBasicMaterial({color:'#132832'})));
  private heldArt?:HTMLImageElement;
  private mechanicalDraws = 0;
  private observer: ResizeObserver;
  private previousTime = 0;
  private frame = 0;
  private shadowDirty=true;
  private shadowUpdates=0;
  private scheduler=new DemandFrames((now,dt)=>this.tick(now,dt),()=>renderRate(this.quality,this.host.clientWidth));
  private reduced = false;
  private glow = true;
  private quality = 'auto';
  private paused = false;
  private disposed = false;
  private spawn = new Map<number, number>();
  private flash = new THREE.PointLight('#ffd8a1', 0, 5, 2);
  private flashUntil = 0;
  private frames: number[] = [];
  private active = 0;
  private latest: { view: View; preview: Preview | null; legal: number[] } | null = null;
  private contextExtension: WEBGL_lose_context | null;
  private inspection: number | null = null;
  private locks!: THREE.InstancedMesh;
  private lockEtch!:THREE.InstancedMesh;
  private lockBolts!:THREE.InstancedMesh;
  private lockProgress = new Float32Array(15);
  private lockTargets = new Uint8Array(15);
  private fxStrength = .7;
  private particlesEnabled = true;
  private pulsing = new Map<number, number>();
  private impacts:PublicEffects;
  private activeEffects=0;
  private hemisphere:THREE.HemisphereLight;
  private environment:THREE.WebGLRenderTarget;
  private edgeLights=[new THREE.PointLight(0xffffff,0,3.5,2),new THREE.PointLight(0xffffff,0,3.5,2)];
  private sideLights=[new THREE.PointLight(0xffffff,0,5,2),new THREE.PointLight(0xffffff,0,5,2)];
  private gunmetal = new GunmetalMaterials();
  private composer: EffectComposer;
  private ao: GTAOPass;
  private renderPass: RenderPass;
  private outputPass: OutputPass;
  private antialias:SceneAntialias;
  private serviceModules: ServiceModules;
  private surfaceDetails!: SurfaceDetails;
  private chassis: ChassisDetails;
  private circuitAccents: CircuitAccents;
  private interfaceLevels: InterfaceLevels;
  private bayLighting=new BayLighting();
  private localFeedback=new LocalFeedback();
  private shields=new ShieldFields();
  private taskLight:THREE.SpotLight;
  private atmosphere=new WorkshopAtmosphere();
  onPick: (ti: number) => void = () => {};
  onFailure: (message: string) => void = () => {};
  onLayout: () => void = () => {};

  constructor(private host: HTMLElement, private cards: Record<string, Card>, private art: Record<string, HTMLImageElement>) {
    this.renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: mobileGraphics()?'low-power':'default' });
    this.contextExtension = this.renderer.getContext().getExtension('WEBGL_lose_context');
    this.renderer.setClearColor(0x000000, 0); this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.2;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap; this.renderer.shadowMap.autoUpdate = false; this.host.appendChild(this.renderer.domElement);
    this.impacts=new PublicEffects(cards,tile=>this.createBoardDevice(tile));this.scene.add(this.impacts.group);
    this.hemisphere=new THREE.HemisphereLight('#9bb6eb', '#342039', .38);this.scene.add(this.hemisphere);
    this.edgeLights.forEach((light,i)=>{light.position.set(i===0?-5.15:5.15,.42,.65);this.scene.add(light);});this.environment=workshopEnvironment(this.renderer);this.scene.environment=this.environment.texture;this.scene.environmentIntensity=.95;this.sideLights.forEach((light,i)=>{light.position.set(i===0?-5.3:5.3,1.15,.5);this.scene.add(light);});
    this.directional = new THREE.DirectionalLight('#ffc392', 2.15); this.directional.position.set(-7, 5, -3.5);
    this.directional.castShadow = true; this.directional.shadow.mapSize.set(2048, 2048); this.directional.shadow.camera.left = -8; this.directional.shadow.camera.right = 8;
    this.directional.shadow.camera.top = 6; this.directional.shadow.camera.bottom = -6; this.directional.shadow.bias = -.00015; this.directional.shadow.normalBias = .018;
    this.scene.add(this.directional, this.flash, this.particles.points,this.localFeedback.group);
    const rimLight = new THREE.DirectionalLight('#20d9ff', 2.45); rimLight.position.set(5, 2.4, -3); this.scene.add(rimLight);
    const taskLight=this.taskLight=new THREE.SpotLight('#ffce9b',62,18,.68,.88,2);taskLight.position.set(-4.8,3.1,-3.7);taskLight.target.position.set(-2.3,-.45,-1.1);taskLight.castShadow=true;taskLight.shadow.mapSize.set(1024,1024);taskLight.shadow.camera.near=.5;taskLight.shadow.camera.far=18;taskLight.shadow.bias=-.0003;taskLight.shadow.normalBias=.015;this.scene.add(taskLight,taskLight.target);
    this.scene.add(this.atmosphere.group);
    this.glowTexture = this.makeGlow(); this.makeBoard();
    const floorShadow=new THREE.Mesh(this.geometry(new THREE.PlaneGeometry(18,13)),this.material(new THREE.ShadowMaterial({opacity:.28,depthWrite:false})));floorShadow.rotation.x=-Math.PI/2;floorShadow.position.set(0,-1.64,1.4);floorShadow.receiveShadow=true;this.scene.add(floorShadow);
    this.chassis=new ChassisDetails(this.gunmetal);this.scene.add(this.chassis.group);
    this.serviceModules = new ServiceModules(this.gunmetal); this.scene.add(this.serviceModules.group);
    this.circuitAccents=new CircuitAccents();this.scene.add(this.circuitAccents.group);
    this.interfaceLevels=new InterfaceLevels(this.gunmetal);this.scene.add(this.interfaceLevels.group);
    this.bayLighting.attach([...this.tiles.map(tile=>tile.plate),...this.roots,this.serviceModules.group,this.interfaceLevels.group]);
    this.renderer.transmissionResolutionScale = .5;
    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera); this.composer.addPass(this.renderPass);
    this.ao = new GTAOPass(this.scene, this.camera, 512, 512);
    this.ao.updateGtaoMaterial({ radius: .38, thickness: .8, distanceFallOff: 1, samples: 8 });
    this.ao.updatePdMaterial({ radius: 5, samples: 8 }); this.ao.blendIntensity = .85; this.composer.addPass(this.ao);
    this.outputPass = new OutputPass(); this.composer.addPass(this.outputPass);
    this.antialias=new SceneAntialias(this.renderer,this.composer);
    this.renderer.info.autoReset = false;
    this.renderer.domElement.addEventListener('pointerdown', this.touchDown);
    this.renderer.domElement.addEventListener('pointermove', this.touchMove);
    this.renderer.domElement.addEventListener('pointercancel', this.touchCancel);
    this.renderer.domElement.addEventListener('pointerup', this.pointer);
    this.renderer.domElement.addEventListener('webglcontextlost', this.lost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.restored);
    document.addEventListener('visibilitychange', this.visibility);
    this.observer = new ResizeObserver(() => this.resize()); this.observer.observe(host); this.resize();
    this.scheduler.setPaused(document.hidden);
  }
  private material<T extends THREE.Material>(m: T): T { this.materials.push(m); return m; }
  private geometry<T extends THREE.BufferGeometry>(g: T): T { this.geometries.push(g); return g; }
  private makeGlow() {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 64; const ctx = canvas.getContext('2d')!;
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#ffffff99'); g.addColorStop(.25, '#ffffff44'); g.addColorStop(1, '#ffffff00'); ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(canvas);
  }
  private makeBoard() {
    const shell = chassisShape();
    // 外围只保留薄装配梁；每格的深舱独立承担纵深，不再包成整面箱体。
    const body = this.geometry(new THREE.ExtrudeGeometry(shell, { depth: .12, bevelEnabled: true, bevelSegments: 4, steps: 1, bevelSize: .075, bevelThickness: .035 })); body.rotateX(-Math.PI / 2);
    const platform = new THREE.Mesh(body, [this.material(this.gunmetal.make('#242628', .77)),this.material(this.gunmetal.make('#8b9297',.36,.89))]);
    platform.position.y = -.16; platform.castShadow = platform.receiveShadow = true; this.scene.add(platform); this.roots.push(platform);
    const shape = new THREE.Shape(), w = .83, h = 1.04, bevel = .12;
    shape.moveTo(-w + bevel, -h); shape.lineTo(w - bevel, -h); shape.lineTo(w, -h + bevel); shape.lineTo(w, h - bevel); shape.lineTo(w - bevel, h); shape.lineTo(-w + bevel, h); shape.lineTo(-w, h - bevel); shape.lineTo(-w, -h + bevel); shape.closePath();
    const bay = new THREE.Path(); bay.moveTo(-.71, -.96); bay.lineTo(-.755, -.90); bay.lineTo(-.755, .90); bay.lineTo(-.71, .96); bay.lineTo(.71, .96); bay.lineTo(.755, .90); bay.lineTo(.755, -.90); bay.lineTo(.71, -.96); bay.closePath(); shape.holes.push(bay);
    this.scene.add(this.bayLighting.extendWalls(bay,BAY_DEPTH));
    this.surfaceDetails=new SurfaceDetails(this.gunmetal,shape,()=>this.invalidate(false));this.scene.add(this.surfaceDetails.group);
    const tileGeometry = this.geometry(new THREE.ExtrudeGeometry(shape, { depth: BAY_DEPTH, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: .025, bevelThickness: .025 })); tileGeometry.rotateX(-Math.PI / 2);
    const marker=this.geometry(new THREE.BufferGeometry());
    marker.setAttribute('position',new THREE.Float32BufferAttribute([0,0,-.14,.15,0,0,0,0,.14],3));
    this.seatMarks=new THREE.InstancedMesh(marker,this.material(new THREE.MeshBasicMaterial({color:'#ffffff',side:THREE.DoubleSide,toneMapped:false})),15);
    this.seatMarks.count=0;this.seatMarks.frustumCulled=false;this.scene.add(this.seatMarks);
    const rimGeometry = this.geometry(new THREE.EdgesGeometry(tileGeometry));
    const pickGeometry = this.geometry(new THREE.PlaneGeometry(1.68, 2.1)); pickGeometry.rotateX(-Math.PI / 2);
    const pickMaterial = this.material(new THREE.MeshBasicMaterial({ visible: false }));
    // 有牌时封住深舱，透明卡屏下只保留安静的承托面；空仓仍完整开放。
    const coverShape=new THREE.Shape(),cw=.75,ch=.99,cc=.085;
    coverShape.moveTo(-cw+cc,-ch);coverShape.lineTo(cw-cc,-ch);coverShape.lineTo(cw,-ch+cc);coverShape.lineTo(cw,ch-cc);coverShape.lineTo(cw-cc,ch);coverShape.lineTo(-cw+cc,ch);coverShape.lineTo(-cw,ch-cc);coverShape.lineTo(-cw,-ch+cc);coverShape.closePath();
    const coverGeometry=this.geometry(new THREE.ExtrudeGeometry(coverShape,{depth:.035,bevelEnabled:true,bevelSize:.008,bevelThickness:.006,bevelSegments:2,steps:1}));coverGeometry.rotateX(-Math.PI/2);
    const coverMaterial=this.material(new THREE.MeshStandardMaterial({color:'#171c20',roughness:.94,metalness:.16}));
    for (let ti = 0; ti < 15; ti++) {
      const p = position(ti), plate = new THREE.Mesh(tileGeometry, this.material(this.gunmetal.make('#2e3032', .77)));
      plate.position.copy(p); plate.position.y = -BAY_DEPTH; plate.castShadow = plate.receiveShadow = true; plate.userData.ti = ti; this.scene.add(plate);
      const pick = new THREE.Mesh(pickGeometry, pickMaterial); pick.position.copy(p); pick.position.y = .07; pick.userData.ti = ti; this.scene.add(pick); this.pickables.push(pick);
      const rim = new THREE.LineSegments(rimGeometry, this.material(new THREE.LineDashedMaterial({ color: neutral, transparent: true, opacity: .55, dashSize:.10, gapSize:0 }))); if(ti===0)rim.computeLineDistances(); rim.position.copy(plate.position); this.scene.add(rim);
      const glow = new THREE.Sprite(this.material(new THREE.SpriteMaterial({ map: this.glowTexture, color: warm, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false }))); glow.position.copy(p); glow.position.y = -.12; glow.scale.set(.9, .9, 1); this.scene.add(glow);
      const card=new THREE.Group();card.position.copy(p);card.position.y=.09;card.visible=false;this.scene.add(card);
      const cover=new THREE.Mesh(coverGeometry,this.material(coverMaterial.clone()));cover.position.set(p.x,.045,p.z);cover.visible=false;cover.receiveShadow=true;cover.castShadow=true;this.scene.add(cover);
      this.tiles.push({plate,rim,glow,card,cover,device:null,key:''});
    }
    for (let r = 0; r < 3; r++) {
      const tube = new THREE.Mesh(this.geometry(new THREE.CylinderGeometry(.025, .025, 9.3, 12)), this.material(this.gunmetal.make('#7b8389', .34,.87)));
      tube.rotation.z = Math.PI / 2; tube.position.set(0, .03, (r - 1) * 2.28 + 1.14); this.scene.add(tube); this.roots.push(tube);
    }
    this.makeMechanics();
    const lockShape=new THREE.Shape();lockShape.moveTo(-.065,-.14);lockShape.lineTo(.065,-.14);lockShape.lineTo(.09,-.115);lockShape.lineTo(.09,.115);lockShape.lineTo(.065,.14);lockShape.lineTo(-.065,.14);lockShape.lineTo(-.09,.115);lockShape.lineTo(-.09,-.115);lockShape.closePath();
    const lockGeometry=this.geometry(new THREE.ExtrudeGeometry(lockShape,{depth:.045,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.008,bevelThickness:.005}));lockGeometry.rotateX(-Math.PI/2);lockGeometry.scale(.78,1,.86);
    const lockMaterial = this.material(this.gunmetal.make('#424446', .76));
    this.locks = new THREE.InstancedMesh(lockGeometry, lockMaterial, 60); this.locks.castShadow = true;
    this.lockEtch=new THREE.InstancedMesh(this.geometry(new THREE.BoxGeometry(.086,.003,.014)),this.material(new THREE.MeshBasicMaterial({color:'#090909'})),60);
    this.lockBolts=new THREE.InstancedMesh(this.geometry(new THREE.CylinderGeometry(.017,.018,.008,6)),this.material(this.gunmetal.make('#969b9e', .35,.9)),120);
    this.scene.add(this.locks,this.lockEtch,this.lockBolts); this.updateLocks(0);
  }
  private makeMechanics() {
    /* 同一套实体机械嵌入每块底座；按零件实例化，不按格子增加绘制批次。 */
    const steel = this.material(this.gunmetal.make('#414345', .7));
    const darkSteel = this.material(this.gunmetal.make('#242628', .84));
    const machined = this.material(this.gunmetal.make('#343638', .63));
    const contact = this.material(this.gunmetal.make('#555759', .63));
    const black = this.material(new THREE.MeshStandardMaterial({ color: '#111213', metalness: .05, roughness: .94 }));
    const transforms: Record<string, THREE.Matrix4[]> = {};
    const add = (name: string, x: number, y: number, z: number, angle = 0, sx = 1, sy = 1, sz = 1) => {
      const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), angle), new THREE.Vector3(sx, sy, sz));
      (transforms[name] ||= []).push(m);
    };
    for (let ti = 0; ti < 15; ti++) {
      const p = position(ti), x = p.x, z = p.z, portZ = z - .18;
      add('portMount',x-.47,-.62,portZ);add('portMount',x+.44,-.62,portZ);
      // 三层承重梁留出接口升降空间。
      for (let layer = 0; layer < 3; layer++) {
        const y = -.7 - layer * .35;
        for (const side of [-1, 1]) { add('underRail', x + side * .57, y -.1, z); add('crossMember', x, y -.11, z + (layer % 2 ? -.65 : .68)); }
      }
      for (const [dx, dz] of [[-.792, -.86], [.792, -.86], [-.792, .86], [.792, .86]]) { add('bolt', x + dx, .065, z + dz); add('screwSlot', x + dx, .087, z + dz, Math.PI / 4); }
      for (let i = 0; i < 3; i++) { const dx = (i - 1) * .09; add('connectorPin', x + dx, -.17, z + .55); }
      for (const side of [-1, 1]) {
        add('rail', x + side * .67, .095, z, 0, 1, 1, 1); add('rail', x + side * .56, .073, z - .13, 0, .55, .65, .82);
        for (let i = 0; i < 3; i++) add('clamp', x + side * .67, .105, z - .6 + i * .6);
        add('trace', x + side * .44, -.43, z + .47, side * .44, 1, 1, .6);
        add('trace', x + side * .3, -.58, z + .08, side * -.55, 1, 1, .5);
        for (let i = 0; i < 6; i++) {
          add('wallRib', x + side * .64, -.77, z - .67 + i * .27);
          for (let layer = 0; layer < 2; layer++) { add('wallFastener', x + side * .58, -.4 - layer * .7, z - .67 + i * .27, 0); }
        }
        add('piston', x + side * .48, -.63, z + .52); add('pistonShaft', x + side * .48, -.27, z + .52);
        add('servicePanel', x + side * .585, -.77, z -.05);
        for (let i = 0; i < 8; i++) { add('panelSlot', x + side * .56, -.54 - i * .055, z -.12); }
        // 电缆沿壁面转弯，以卡箍、压接头和护套固定，留出检修口。
        for (let i = 0; i < 3; i++) {
          add('loom', x + side * (.44 + i * .055), -.88 - i * .055, z, side < 0 ? Math.PI : 0);
          for (const end of [-1, 1]) {
            add('hoseCoupling', x + side * (.44 + i * .055), -.88 - i * .055, z + end * .71);
            add('hoseCrimp', x + side * (.44 + i * .055), -.88 - i * .055, z + end * .64);
          }
        }
        for (let i = 0; i < 4; i++) add('loomClip', x + side * .49, -.88, z -.56 + i * .38);
      }
      add('actuator', x + .42, -.29, z - .5); add('actuatorCap', x + .42, -.17, z - .5);
      for (let i = 0; i < 6; i++) add('fin', x + .42, -.39 + i * .04, z - .5);
      add('connector', x, -.25, z + .55); add('label', x -.34, .06, z + .94);
      for (let i = 0; i < 4; i++) add('labelTick', x -.43 + i * .055, .066, z + .94);
      for (let i = 0; i < 8; i++) {
        add('heatBank', x -.39 + i * .055, -.37 + (i % 2) * .025, z + .47);
        add('backFin', x -.38 + i * .1, -.47, z -.69);
      }
      for (let i = 0; i < 3; i++) {
        add('coilCore', x + .43, -.53, z + .18 - i * .31);
        for (let j = 0; j < 5; j++) add('coilRing', x + .43, -.65 + j * .06, z + .18 - i * .31);
      }
      for (let i = 0; i < 4; i++) add('cableBundle', x -.48 + i * .29, -1.18 + (i % 2) * .12, z, 0, 1, 1, 1);
      add('brace', x -.3, -1.43, z, -.45); add('brace', x + .28, -1.48, z, .4);
      add('circuitCarrier', x + .02, -1.11, z + .64);
      // 连接板由芯片、焊脚与离散器件构成，绝不铺成整个舱底。
      for (let i = 0; i < 4; i++) {
        add('chip', x -.24 + i * .15, -1.075, z + .65);
        for (let j = 0; j < 4; j++) for (const side of [-1, 1]) add('chipLeg', x -.28 + i * .15 + j * .024, -1.055, z + .65 + side * .07);
        add('capacitor', x -.22 + i * .15, -.97, z + .78);
        add('terminal', x -.3 + i * .19, -.96, z -.69);
      }
    }
    const specs: Array<[string, THREE.BufferGeometry, THREE.Material]> = [
      ['bolt', new THREE.CylinderGeometry(.03, .032, .04, 6), steel],
      ['screwSlot', new THREE.BoxGeometry(.04, .004, .008), black],
      ['connectorPin', new THREE.BoxGeometry(.035, .03, .06), contact], ['rail', new THREE.BoxGeometry(.034, .025, 1.58), machined],
      ['clamp', new THREE.BoxGeometry(.105, .05, .08), darkSteel], ['trace', new THREE.BoxGeometry(.014, .009, 1), machined],
      ['actuator', new THREE.CylinderGeometry(.095, .11, .105, 10), darkSteel], ['actuatorCap', new THREE.CylinderGeometry(.058, .065, .032, 8), steel],
      ['fin', new THREE.BoxGeometry(.24, .012, .19), steel], ['connector', new THREE.BoxGeometry(.36, .025, .22), darkSteel],
      ['label', new THREE.BoxGeometry(.26, .008, .1), black], ['labelTick', new THREE.BoxGeometry(.012, .003, .048), contact],
      ['wallRib', new THREE.BoxGeometry(.08, 1.46, .055), darkSteel], ['piston', new THREE.CylinderGeometry(.09, .11, .7, 16), darkSteel],
      ['pistonShaft', new THREE.CylinderGeometry(.038, .038, .5, 16), steel], ['heatBank', new THREE.BoxGeometry(.028, .38, .61), darkSteel],
      ['backFin', new THREE.BoxGeometry(.05, .32, .23), steel], ['coilCore', new THREE.CylinderGeometry(.065, .065, .42, 10), black],
      ['coilRing', new THREE.TorusGeometry(.085, .025, 6, 16).rotateX(Math.PI / 2), machined],
      ['cableBundle', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, -.75),new THREE.Vector3(.11, -.13, -.35),new THREE.Vector3(-.09, .08, .1),new THREE.Vector3(.09, -.05, .45),new THREE.Vector3(0, 0, .78)]), 18, .043, 7, false), black],
      ['brace', new THREE.BoxGeometry(.075, .09, 1.75), steel],
      ['underRail', new THREE.BoxGeometry(.05, .05, 1.65), machined], ['crossMember', new THREE.BoxGeometry(1.1, .055, .065), darkSteel],
      ['servicePanel', new THREE.BoxGeometry(.025, .58, .57), machined], ['panelSlot', new THREE.BoxGeometry(.029, .018, .3), black],
      ['wallFastener', new THREE.CylinderGeometry(.025, .029, .03, 6).rotateZ(Math.PI / 2), steel],
      ['loom', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,-.71),new THREE.Vector3(-.05,-.2,-.42),new THREE.Vector3(-.08,-.27,.05),new THREE.Vector3(-.03,-.12,.43),new THREE.Vector3(0,0,.71)]), 22, .022, 7, false), black],
      ['hoseCoupling', new THREE.CylinderGeometry(.043,.043,.09,8).rotateX(Math.PI/2), machined],
      ['hoseCrimp', new THREE.TorusGeometry(.028,.008,5,12), steel], ['loomClip', new THREE.BoxGeometry(.19,.018,.035), steel],
      ['circuitCarrier', new THREE.BoxGeometry(.77,.025,.27), darkSteel], ['chip', new THREE.BoxGeometry(.1,.045,.105), black],
      ['chipLeg', new THREE.BoxGeometry(.012,.01,.04), contact], ['capacitor', new THREE.CylinderGeometry(.028,.028,.12,10), machined],
      ['terminal', new THREE.BoxGeometry(.12,.06,.16), darkSteel], ['portMount', new THREE.BoxGeometry(.32,.06,.1), darkSteel]
    ];
    specs.forEach(([name, geometry, material]) => {
      this.geometry(geometry); const matrices = transforms[name], mesh = new THREE.InstancedMesh(geometry, material, matrices.length);
      matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix)); mesh.instanceMatrix.needsUpdate = true; mesh.receiveShadow = true; mesh.castShadow = true;
      this.scene.add(mesh); this.roots.push(mesh); this.mechanicalDraws++;
    });
  }
  private createBoardDevice(tile:Tile):CardDevice {
    const card=tile.card!,meta=this.cards[card.cid],device=this.deviceFactory.create({card:meta,image:this.art[meta.id]||this.art[meta.type]||this.art.unit,power:card.power,wire:card.wire||'',facing:card.owner===1?-1:1,owner:card.owner},this.isLow());
    device.root.rotation.x=-Math.PI/2;device.root.scale.setScalar(CARD_FACE.width/100);return device;
  }
  sync(view: View, preview: Preview | null = null, legal: number[] = []) {
    this.latest = { view, preview, legal }; const board = preview?.board || view.board;
    this.sideLights.forEach((light,i)=>{light.color.copy(fighterColor(view.fighters[i]));light.intensity=this.glow?2.6*this.fxStrength:0;});this.edgeLights.forEach((light,i)=>{light.color.copy(fighterColor(view.fighters[i]));light.intensity=this.glow?1.8*this.fxStrength:0;});this.interfaceLevels.sync(view.board,this.reduced);this.bayLighting.sync(view.board);
    this.seatMarks.count=0;
    board.forEach((tile, ti) => {
      const actual=view.board[ti],owner=actual.card?.owner??actual.owner;
      if(owner===0 || owner===1){
        const left=owner===0,mark=this.markPose,p=position(ti);
        mark.position.set(p.x+(left?-.80:.80),.085,p.z);
        mark.rotation.y=left?0:Math.PI;mark.updateMatrix();
        this.seatMarks.setColorAt(this.seatMarks.count,left?ownershipWarm:ownershipCool);
        this.seatMarks.setMatrixAt(this.seatMarks.count++,mark.matrix);
      }
      const node = this.tiles[ti], color = tile.owner === 0 ? warm : tile.owner === 1 ? cool : neutral, isLegal = legal.includes(ti), target = preview?.placement === ti;
      const dim = !tile.card && tile.owner < 0 && !isLegal && !target;
      this.bayLighting.dimNeutral(ti,dim);this.surfaceDetails.dimNeutral(ti,dim);
      (node.rim.material as THREE.LineDashedMaterial).gapSize=target ? .06 : 0;
      this.lockTargets[ti] = view.board[ti].card ? 1 : 0;
      (node.rim.material as THREE.LineBasicMaterial).color.copy(isLegal || target ? warm : neutral); (node.rim.material as THREE.LineBasicMaterial).opacity = target ? .65 : isLegal ? .4 : .035;
      if(!tile.card&&!isLegal&&!target&&(actual.owner===0||actual.owner===1)){
        (node.rim.material as THREE.LineBasicMaterial).color.copy(actual.owner===0?ownershipWarm:ownershipCool);
        (node.rim.material as THREE.LineBasicMaterial).opacity=.22;
      }
      node.glow.visible = this.glow && !tile.card && tile.pawns > 0; (node.glow.material as THREE.SpriteMaterial).color.copy(color); node.glow.userData.baseOpacity = isLegal || target ? .40 : .16; (node.glow.material as THREE.SpriteMaterial).opacity = node.glow.userData.baseOpacity;
      node.card.visible = !!tile.card;
      this.shields.sync(ti,node.card,!!tile.card && this.cards[tile.card.cid].eff?.type==='shield',
        !!preview?.blocked?.some(hit=>hit.ti===ti));
      node.cover.visible=!!tile.card && !target;
      if (tile.card) {
        // 阵营光从卡片下方的承托面透出，玻璃后的底色与边沿使用同一色系。
        const backing = node.cover.material as THREE.MeshStandardMaterial;
        const owner = tile.card.owner;
        backing.color.set(owner === 0 ? '#242320' : '#20272c');
        backing.emissive.set(owner === 0 ? '#ff9a35' : '#36baff');
        backing.emissiveIntensity = this.glow ? .055 : 0;
        (node.rim.material as THREE.LineBasicMaterial).color.copy(owner === 0 ? warm : cool);
        (node.rim.material as THREE.LineBasicMaterial).opacity = target ? .65 : .34;
      }
      if(tile.card){
        const key=[tile.card.cid,tile.card.owner,tile.card.power,tile.card.wire||'',this.isLow(),this.art[tile.card.cid]?.src,target?'preview':'solid'].join(':');
        if(node.key!==key){
          node.device?.dispose();node.device=this.createBoardDevice(tile);
          if(target)node.device.setOpacity(.42);
          node.card.add(node.device.root);node.key=key;
        }
      }else if(node.device){node.device.dispose();node.device=null;node.key='';}
    });
    this.seatMarks.instanceMatrix.needsUpdate=true;
    if(this.seatMarks.instanceColor)this.seatMarks.instanceColor.needsUpdate=true;
    this.localFeedback.sync(view,preview);
    this.invalidate();
  }
  // Only the revealed card enters the public scene. Its pose ends at the installed model's pose.
  showIncoming(cid:string, wire:string, ti:number, reveal:number, move:number) {
    const item={card:this.cards[cid],image:this.art[cid],wire,owner:1 as const,facing:-1};
    const holding=reveal===1 && move===0;
    if(holding && this.heldArt===item.image)return;
    this.heldArt=holding ? item.image : undefined;
    const low=this.isLow();
    if(this.incoming?.key!==this.deviceFactory.key(item,low)){
      this.incoming?.dispose();
      this.incoming=this.deviceFactory.create(item,low);
      // Keep the cards underneath from showing through the raised glass display.
      this.incomingBacking.position.set(0,22,0);
      this.incoming.root.add(this.incomingBacking);
      this.scene.add(this.incoming.root);
    }
    const root=this.incoming.root, destination=position(ti);
    const entry=1-reveal, lift=1-move, arc=Math.sin(move*Math.PI);
    // Leave the marked cell visible even when the destination is in the middle of the board.
    const hoverX=ti%5>=3 ? -.72 : 1.92;
    destination.y=item.card.type==='spell' ? .42 : .09;
    root.position.set(hoverX+(4.15-hoverX)*entry,1.46-.32*entry,.26-.92*entry)
      .lerp(destination,move);
    root.position.y+=.26*arc;
    const tilt=this.camera.rotation.x+Math.PI/2;
    root.rotation.set(-Math.PI/2+tilt*.88*lift,.18*entry,-.12*entry-.045*arc);
    root.scale.setScalar(CARD_FACE.width/100*(1+.55*lift-.68*entry));
    this.invalidate();
  }
  clearIncoming() {
    if(!this.incoming)return;
    this.incoming.dispose();
    this.incoming=null;
    this.heldArt=undefined;
    this.invalidate();
  }
  motion(motion: Motion, landed=false) {
    this.localFeedback.motion(motion);
    if(!this.reduced)this.shields.motion(motion);
    if(!this.reduced)this.impacts.emit(motion,this.isLow(),this.particlesEnabled);
    const seed = ((motion.after.presentationSeed || 0) ^ Math.imul(motion.after.revision + 1, 1664525)) >>> 0;
    const low = this.isLow(), base = this.reduced || !this.particlesEnabled ? 0 : Math.round((low ? 10 : 28) * this.fxStrength);
    motion.before.board.forEach((tile, ti) => {
      const before = tile.card, after = motion.after.board[ti].card;
      const same = before && after && before.instance === after.instance;
      if (before && !same) this.particles.emit(position(ti), new THREE.Color(this.cards[before.cid].eff?.type === 'deathGrow' ? '#ff965b' : '#fc6c4a'), base * 2, seed + ti);
      if (same && after.power !== before.power) this.particles.emit(position(ti), new THREE.Color(after.power > before.power ? '#9ff0b3' : '#c790f4'), base, seed + ti * 31, after.power > before.power);
      if (tile.owner !== motion.after.board[ti].owner || tile.pawns !== motion.after.board[ti].pawns) this.pulsing.set(ti, performance.now());
    });
    const placementColor = motion.placement.p === 0 ? warm : cool;
    if (motion.preview.placement !== null) {
      if(!landed)this.spawn.set(motion.placement.ti, performance.now());
      this.particles.emit(position(motion.placement.ti), placementColor, base, seed + 333);
    }
    if (!this.reduced) { this.flash.color.copy(motion.preview.placement === null ? cool : placementColor); this.flash.position.copy(position(motion.placement.ti)); this.flash.position.y = 1.4; this.flashUntil = performance.now() + 360; }
    this.invalidate();
  }
  options(quality: string, reduced: boolean, glow: boolean) {
    this.quality = quality; this.reduced = reduced; this.glow = glow; if (reduced) { this.particles.clear(); this.spawn.clear(); this.tiles.forEach(t => t.card.position.y = .09); }
    this.circuitAccents.lighting(glow,this.fxStrength);this.bayLighting.lighting(glow,this.fxStrength);
    this.resize(); if (this.latest) this.sync(this.latest.view, this.latest.preview, this.latest.legal);
  }
  lighting(exposure: number, strength: number, particles: boolean) { this.renderer.toneMappingExposure = exposure; this.fxStrength = strength; this.particlesEnabled = particles;this.atmosphere.options(this.isLow(),this.reduced,this.glow&&particles); this.circuitAccents.lighting(this.glow,strength);this.bayLighting.lighting(this.glow,strength); if (!particles) this.particles.clear();this.invalidate(false); }
  lightPreset(preset:string){
    const industrial=preset==='industrial';
    this.directional.color.set(industrial?'#d3dcff':'#ffc392');
    this.scene.environmentIntensity=industrial?.9:.95;
    this.invalidate(false);
  }
  reset() { this.shields.reset(); this.localFeedback.reset(); this.interfaceLevels.reset(); this.particles.clear();this.impacts.reset(); this.spawn.clear(); this.pulsing.clear(); this.flashUntil = 0; this.frames = []; this.lockProgress.fill(0); this.tiles.forEach(t => t.card.position.y = .09);this.invalidate(); }
  inspect(ti: number | null) { this.inspection = ti; this.resize(); }
  private invalidate(shadows=true){this.shadowDirty ||= shadows;this.scheduler.invalidate();}
  private isLow() { return lowGraphics(this.quality,this.host.clientWidth); }
  private resize() {
    this.heldArt=undefined;
    const w = Math.max(1, this.host.clientWidth), h = Math.max(1, this.host.clientHeight), aspect = w / h;
    this.renderer.setPixelRatio(pixelRatio(this.quality,w)); this.renderer.setSize(w, h, false);
    this.renderer.shadowMap.enabled = true;this.taskLight.castShadow=!this.isLow();
    const shadowSize=this.isLow()?512:2048;if(this.directional.shadow.mapSize.x!==shadowSize){this.directional.shadow.mapSize.set(shadowSize,shadowSize);this.directional.shadow.map?.dispose();this.directional.shadow.map=null;}
    this.serviceModules.setLow(this.isLow());this.atmosphere.options(this.isLow(),this.reduced,this.glow&&this.particlesEnabled);
    this.ao.enabled=!this.isLow();
    this.antialias.resize(w,h,this.renderer.getPixelRatio(),this.isLow());
    this.ao.setSize(Math.max(1, Math.round(w * this.renderer.getPixelRatio() * .65)), Math.max(1, Math.round(h * this.renderer.getPixelRatio() * .65)));
    if (w !== this.viewportSize.x || h !== this.viewportSize.y) {
      for (const id of this.touches.keys()) {
        if (this.renderer.domElement.hasPointerCapture(id)) this.renderer.domElement.releasePointerCapture(id);
      }
      this.touches.clear();
      this.touchMoved = true;
      this.portraitZoom = 1;
      this.portraitPan.set(0,0);
      this.viewportSize.set(w,h);
    }
    this.camera.aspect = aspect;
    this.camera.zoom=1;
    this.camera.clearViewOffset();
    this.camera.up.set(0,1,0);
    const portrait = matchMedia('(orientation:portrait)').matches;
    if (this.inspection !== null) { const p = position(this.inspection); this.camera.position.copy(p).add(new THREE.Vector3(1.2, 2.15, 3.35)); p.y = -.45; this.camera.lookAt(p); }
    else if (portrait) {
      // 正对棋盘平面，三路等宽。取景为上方全身角色与两侧逐路分数留出空间。
      this.camera.up.set(0,0,-1);
      this.camera.position.set(0,20,0);
      this.camera.lookAt(0,0,0);
      this.camera.updateProjectionMatrix();
      this.camera.updateMatrixWorld();
      const style = getComputedStyle(this.host);
      const characterTop = parseFloat(style.getPropertyValue('--portrait-header'));
      const characterHeight = document.querySelector<HTMLElement>('.lab-fighter')!.getBoundingClientRect().height;
      const header = characterTop + characterHeight + 8;
      this.host.style.setProperty("--board-content-top", header + "px");
      const gaugeWidth = parseFloat(getComputedStyle(document.querySelector('.lab-score')!).getPropertyValue('--gauge-width'));
      const narrowPortrait = matchMedia('(max-width:1024px)').matches;
      const vertical = Math.max(.1, (h - header - 8) / h);
      let zoom = Infinity;
      // 手机按可操作的五列格与两条分数栏取景，外壳允许延伸到屏幕边缘。
      const frameX = narrowPortrait ? 4.47 : 5.2;
      const frameZ = narrowPortrait ? 3.42 : 3.83;
      for (const x of [-frameX,frameX]) for (const z of [-frameZ,frameZ]) {
        const p = new THREE.Vector3(x,.22,z).project(this.camera);
        zoom = Math.min(zoom, (1 - 12 / w) / Math.abs(p.x), vertical / Math.abs(p.y));
      }
      for (const x of [-4.47,4.47]) {
        const p = new THREE.Vector3(x,.07,0).project(this.camera);
        zoom = Math.min(zoom, (1 - 2 * (gaugeWidth + (narrowPortrait ? 3 : 15)) / w) / Math.abs(p.x));
      }
      // 宽度决定棋盘大小后，让棋盘下沿靠近手牌，空余高度留给上方角色。
      const front = new THREE.Vector3(0,.22,frameZ).project(this.camera);
      const boardHalfHeight = Math.abs(front.y) * zoom * h / 2;
      const boardCenter = h - (narrowPortrait ? 3 : 8) - boardHalfHeight;
      this.fitZoom = zoom;
      this.portraitHeader = 2 * boardCenter - h;
      this.applyPortraitView();
    }
    else {
      const narrow=w<850||h>w*.9;
      // 取景使用薄机架、真实舱底和两侧仪表的各自边界，不为已删除的前墙预留空间。
      const bounds:THREE.Vector3[]=[];
      for(const x of [-5.2,5.2])for(const z of [-3.83,3.83])bounds.push(new THREE.Vector3(x,-.25,z));
      for(const x of [-4.48,4.48])for(const z of [-3.32,3.32])for(const y of [-1.56,.22])bounds.push(new THREE.Vector3(x,y,z));
      for(const x of [-5.5,5.5])for(const z of [-2.28,0,2.28])bounds.push(new THREE.Vector3(x,.07,z));
      let distance=10;
      const header=Math.min(84,h*.2),scoreMargin=w<=760?23:48;
      for(let step=0;step<90;step++){
        this.camera.position.set(0,distance*(narrow?.95:.81),distance*(narrow?.31:.59));this.camera.lookAt(0,-.10,0);this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld();
        const fits=bounds.every(point=>{const p=point.clone().project(this.camera);return Math.abs(p.x)<1-scoreMargin*2/w&&p.y<1-header*2/h&&p.y>-.94;});
        if(fits)break;distance*=1.015;
      }
    }
    if (this.inspection === null && !portrait) this.camera.zoom=.9;
    this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld();
    this.host.dataset.zoomed = String(portrait && this.inspection === null && this.portraitZoom > 1.01);
    this.onLayout();
    this.invalidate();
  }
  resetZoom() {
    this.portraitZoom = 1;
    this.portraitPan.set(0,0);
    this.resize();
  }
  private applyPortraitView() {
    const {x:w,y:h} = this.viewportSize;
    const limit = this.portraitZoom - 1;
    this.portraitPan.x = THREE.MathUtils.clamp(this.portraitPan.x, -w*limit/2, w*limit/2);
    this.portraitPan.y = THREE.MathUtils.clamp(this.portraitPan.y, -(h-this.portraitHeader)*limit/2, (h-this.portraitHeader)*limit/2);
    this.camera.zoom = this.fitZoom * this.portraitZoom;
    this.camera.setViewOffset(w,h,-this.portraitPan.x,-this.portraitHeader/2-this.portraitPan.y,w,h);
    this.camera.updateProjectionMatrix();
    this.host.dataset.zoomed = String(this.portraitZoom > 1.01);
  }
  private touchDown = (event: PointerEvent) => {
    if (event.pointerType !== 'touch' || this.inspection !== null || !matchMedia('(orientation:portrait)').matches) return;
    const point = new THREE.Vector2(event.clientX,event.clientY);
    if (!this.touches.size) {
      this.touchMoved = false;
      this.touchOrigin.copy(point);
    }
    this.touches.set(event.pointerId, point);
    this.renderer.domElement.setPointerCapture(event.pointerId);
    this.measureGesture();
    if (this.touches.size > 1) this.touchMoved = true;
  };
  private measureGesture() {
    const points = [...this.touches.values()];
    this.gestureCenter.set(0,0);
    points.forEach(point => this.gestureCenter.add(point));
    if (points.length) this.gestureCenter.divideScalar(points.length);
    this.gestureDistance = points.length > 1 ? points[0].distanceTo(points[1]) : 0;
  }
  private touchMove = (event: PointerEvent) => {
    const point = this.touches.get(event.pointerId);
    if (!point) return;
    const previousCenter = this.gestureCenter.clone(), previousDistance = this.gestureDistance;
    point.set(event.clientX,event.clientY);
    this.measureGesture();
    if (this.touches.size < 2 && this.portraitZoom <= 1.01) {
      if (point.distanceTo(this.touchOrigin) > 6) this.touchMoved = true;
      return;
    }
    if (!this.touchMoved && point.distanceTo(this.touchOrigin) <= 6) return;
    this.touchMoved = true;
    const zoom = previousDistance > 0
      ? THREE.MathUtils.clamp(this.portraitZoom * this.gestureDistance / previousDistance, 1, 2.5)
      : this.portraitZoom;
    const ratio = zoom / this.portraitZoom;
    const rect = this.host.getBoundingClientRect();
    const origin = new THREE.Vector2(rect.left+rect.width/2,rect.top+(rect.height+this.portraitHeader)/2);
    this.portraitPan.add(origin).sub(previousCenter).multiplyScalar(ratio).add(this.gestureCenter).sub(origin);
    this.portraitZoom = zoom;
    this.applyPortraitView();
    this.onLayout();
    this.invalidate(false);
  };
  private touchCancel = (event: PointerEvent) => {
    this.touches.delete(event.pointerId);
    this.touchMoved = true;
    this.measureGesture();
  };
  private tick = (now: number,dt:number) => {
    if (this.paused || this.disposed || !this.latest) return false;
    const geometryMoving=this.spawn.size>0||this.interfaceLevels.isAnimating()||this.lockProgress.some((p,i)=>Math.abs(p-this.lockTargets[i])>.001);
    const elapsed = this.previousTime ? now - this.previousTime : 0; this.previousTime = now;
    if (elapsed > 0) this.frames.push(elapsed); if (this.frames.length > 90) this.frames.shift();
    this.spawn.forEach((start, ti) => { const p = Math.min(1, (now - start) / 480); this.tiles[ti].card.position.y = this.reduced ? .09 : .09 + (1 - p) ** 3 * .75; if (p === 1) this.spawn.delete(ti); });
    this.pulsing.forEach((start, ti) => { const p = Math.min(1, Math.max(0,now - start - 180) / 540), glow = this.tiles[ti].glow; (glow.material as THREE.SpriteMaterial).opacity = glow.userData.baseOpacity + (this.reduced ? 0 : Math.sin(p * Math.PI) * .35 * this.fxStrength); if (p === 1) this.pulsing.delete(ti); });
    this.atmosphere.update(now,this.reduced);this.updateLocks(dt);
    this.interfaceLevels.update(dt,this.reduced);
    const shielding=this.shields.update(now,this.reduced);
    this.localFeedback.update(now,this.reduced,this.glow,this.fxStrength);
    this.flash.intensity = this.glow && !this.reduced ? Math.max(0, (this.flashUntil - now) / 360) * 12 * this.fxStrength : 0;
    this.active = this.particles.update(this.reduced ? 10 : dt);this.activeEffects=this.impacts.update(now,this.reduced,this.glow,this.fxStrength,this.particlesEnabled);
    this.renderer.info.reset();
    // 静态材质/灯光反馈复用阴影图；只在物体、接口或镜头变化时更新。
    this.renderer.shadowMap.needsUpdate = this.shadowDirty||geometryMoving;
    if(this.renderer.shadowMap.needsUpdate)this.shadowUpdates++;
    this.shadowDirty=false;
    this.composer.render(dt);
    if(this.frame===0 && performance.getEntriesByName('guobao-webgl-start','mark').length){
      performance.measure('guobao-webgl-first-frame','guobao-webgl-start');
    }
    this.frame++;
    return shielding||this.spawn.size>0||this.pulsing.size>0||this.active>0||this.activeEffects>0||this.interfaceLevels.isAnimating()||this.localFeedback.isAnimating()||this.lockProgress.some((p,i)=>Math.abs(p-this.lockTargets[i])>.001);
  };
  private updateLocks(dt: number) {
    const matrix = new THREE.Matrix4();
    for (let ti = 0; ti < 15; ti++) {
      const waiting = this.spawn.has(ti) && performance.now() - this.spawn.get(ti)! < 340;
      const target = waiting ? 0 : this.lockTargets[ti];
      this.lockProgress[ti] = this.reduced ? target : THREE.MathUtils.damp(this.lockProgress[ti], target, 14, dt);
      if(Math.abs(this.lockProgress[ti]-target)<.001)this.lockProgress[ti]=target;
      const p = position(ti);
      for (let n = 0; n < 4; n++) { const side = n < 2 ? -1 : 1, z = n % 2 ? .66 : -.66,x=p.x+side*(.81-this.lockProgress[ti]*.07);matrix.makeTranslation(x,.085,p.z+z);this.locks.setMatrixAt(ti*4+n,matrix);matrix.makeTranslation(x,.138,p.z+z);this.lockEtch.setMatrixAt(ti*4+n,matrix);for(let b=0;b<2;b++){matrix.makeTranslation(x,.139,p.z+z+(b===0?-.075:.075));this.lockBolts.setMatrixAt((ti*4+n)*2+b,matrix);} }
    }
    this.locks.instanceMatrix.needsUpdate = true;this.lockEtch.instanceMatrix.needsUpdate=true;this.lockBolts.instanceMatrix.needsUpdate=true;
  }
  private pointer = (event: PointerEvent) => {
    if (this.touches.delete(event.pointerId)) {
      const moved = this.touchMoved;
      this.measureGesture();
      if (moved) return;
    }
    if (event.button !== 0 || this.paused) return; const rect = this.renderer.domElement.getBoundingClientRect();
    this.raycaster.setFromCamera(new THREE.Vector2((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1), this.camera);
    const hit = this.raycaster.intersectObjects(this.pickables, false)[0]; if (hit) this.onPick(hit.object.userData.ti);
  };
  private lost = (event: Event) => { event.preventDefault(); this.paused = true;this.scheduler.setPaused(true); this.onFailure('图形上下文已中断，规则状态保留。可恢复图形或返回正式试玩。'); };
  private restored = () => { if (this.disposed) return; this.paused = document.hidden; this.previousTime = 0;this.environment.dispose();this.environment=workshopEnvironment(this.renderer);this.scene.environment=this.environment.texture; this.resize();this.scheduler.setPaused(this.paused); this.host.dispatchEvent(new Event('lab-restored')); };
  private visibility = () => { this.paused = document.hidden || this.renderer.getContext().isContextLost(); this.previousTime = 0;this.scheduler.setPaused(this.paused); };
  tileScreen(ti: number) { const p = position(ti); p.y = .07; p.project(this.camera); const rect = this.host.getBoundingClientRect(); return { x: rect.left + (p.x + 1) * rect.width / 2, y: rect.top + (1 - p.y) * rect.height / 2 }; }
  laneScreen(row:number,side:number,half:number) {
    const corners=this.tileCorners(row*5+(side===0?0:4));
    // 整个正面仪表位于棋格四角以外，不能只按中心锚点判断遮挡。
    const gap=matchMedia('(max-width:1024px) and (orientation:portrait)').matches ? 2 : 9;
    return {x:side===0?Math.min(...corners.map(p=>p.x))-half-gap:Math.max(...corners.map(p=>p.x))+half+gap,y:this.tileScreen(row*5+2).y};
  }
  tileCorners(ti:number) {
    const center=position(ti),rect=this.host.getBoundingClientRect();
    return [[-.83,-1.04],[.83,-1.04],[.83,1.04],[-.83,1.04]].map(([x,z])=>{const p=new THREE.Vector3(center.x+x,.07,center.z+z).project(this.camera);return {x:rect.left+(p.x+1)*rect.width/2,y:rect.top+(1-p.y)*rect.height/2};});
  }
  geometryAudit() {
    const face=CARD_FACE;
    return { occupiedCovers:{tiles:this.tiles.flatMap((t,i)=>t.cover.visible?[i]:[]),opaque:true,top:.086,finish:'matte-gunmetal'},chassis:{...this.chassis.audit(),shellDepth:(this.roots[0] as THREE.Mesh<THREE.ExtrudeGeometry>).geometry.parameters.options.depth,outlineSegments:((this.roots[0] as THREE.Mesh<THREE.ExtrudeGeometry>).geometry.parameters.shapes as THREE.Shape).curves.length,bevelSize:(this.roots[0] as THREE.Mesh<THREE.ExtrudeGeometry>).geometry.parameters.options.bevelSize}, cardFace:{width:face.width,height:face.height,cellWidthRatio:face.width/1.82}, tiles: this.tiles.length, tileOpenings: this.tiles.map(t => (t.plate.geometry as THREE.ExtrudeGeometry).parameters.shapes as THREE.Shape).map(s => s.holes.length), shellOpenings: (this.roots[0] as THREE.Mesh<THREE.ExtrudeGeometry>).geometry.parameters.shapes instanceof THREE.Shape ? ((this.roots[0] as THREE.Mesh<THREE.ExtrudeGeometry>).geometry.parameters.shapes as THREE.Shape).holes.length : 0, depth: (this.tiles[0].plate.geometry as THREE.ExtrudeGeometry).parameters.options.depth, fixedParts: this.roots.filter(x => x instanceof THREE.InstancedMesh).reduce((sum, x) => sum + (x as THREE.InstancedMesh).count, 0) };
  }
  surfaceAudit() { return { finish:'neutral-gunmetal', depth:BAY_DEPTH, metalColors: this.materials.filter(m=>m instanceof THREE.MeshStandardMaterial && m.normalMap).map(m=>(m as THREE.MeshStandardMaterial).color.getHexString()), microTextures:this.gunmetal.textures.length, serviceModules:this.serviceModules.audit(), markings:this.surfaceDetails.audit(), circuitAccents:this.circuitAccents.audit() }; }
  interfaceAudit() { return this.interfaceLevels.audit(); }
  cardDeviceAudit(){
    const incoming=this.incoming && {...this.incoming.audit,position:this.incoming.root.position.toArray()};
    return {incoming,cache:this.deviceFactory.audit(),cards:this.tiles.flatMap((node,ti)=>{if(!node.device)return [];node.card.updateWorldMatrix(true,true);const bounds=new THREE.Box3().setFromObject(node.card);return [{ti,...node.device.audit,bounds:{min:bounds.min.toArray(),max:bounds.max.toArray()}}];})};
  }
  fighterStatus(){
    const ids=this.latest?.view.fighters||['linjin','baici'];
    return ids.map((id,side)=>{const image=document.querySelector<HTMLImageElement>(side===0?'.lab-left img':'.lab-right img');return {id,mode:'portrait',status:image?.complete&&image.naturalWidth?'ready':'loading'};});
  }
  fighterAudit(){
    const viewport=this.host.getBoundingClientRect();
    return this.fighterStatus().map((state,side)=>{
      const image=document.querySelector<HTMLImageElement>(side===0?'.lab-left img':'.lab-right img')!,rect=image.getBoundingClientRect(),scale=Math.min(rect.width/Math.max(1,image.naturalWidth),rect.height/Math.max(1,image.naturalHeight)),w=image.naturalWidth*scale,h=image.naturalHeight*scale,x=rect.left+(rect.width-w)/2,y=rect.bottom-h;
      return {...state,source:image.getAttribute('src'),pixelBox:{x,y,width:w,height:h},screenBox:{min:[(x-viewport.left)/viewport.width*2-1,1-(y+h-viewport.top)/viewport.height*2],max:[(x+w-viewport.left)/viewport.width*2-1,1-(y-viewport.top)/viewport.height*2]}};
    });
  }
  feedbackAudit() { let renderedCurves=0;this.scene.traverse(object=>{if(object instanceof THREE.Line&&!(object instanceof THREE.LineSegments))renderedCurves++;});return {...this.localFeedback.audit(),smokeTiles:this.impacts.smokeTiles(),bayLighting:this.bayLighting.audit(),renderedCurves}; }
  diagnostics() { return { frame: this.frame, averageMs: this.frames.reduce((a, b) => a + b, 0) / Math.max(1, this.frames.length), calls: this.renderer.info.render.calls, triangles: this.renderer.info.render.triangles, geometries: this.renderer.info.memory.geometries, textures: this.renderer.info.memory.textures, activeParticles: this.active,activeEffects:this.activeEffects, particleCapacity: 640, mechanicalInstances: 15, mechanicalDraws: this.mechanicalDraws, crossTileLinks:0,travelingDots:0, lowQuality: this.isLow(), ambientOcclusion: !this.isLow(), pixelRatio: this.renderer.getPixelRatio() }; }
  context() { return this.contextExtension; }
  warmShaders(){
    const gl=this.renderer.getContext();
    if(!gl.getExtension('KHR_parallel_shader_compile') || gl.isContextLost())return;
    // Never await a driver fence on the path to the menu or first move.
    void this.renderer.compileAsync(this.scene,this.camera)
      .then(()=>{performance.mark('guobao-shaders-prepared');}).catch(()=>{});
  }
  get hasDrawn(){return this.frame>0;}
  energyAudit(){return {frames:this.frame,pending:this.scheduler.pending,targetFps:renderRate(this.quality,this.host.clientWidth),mobile:mobileGraphics(),lowQuality:this.isLow(),pixelRatio:this.renderer.getPixelRatio(),shadowUpdates:this.shadowUpdates,shadowSize:this.directional.shadow.mapSize.x,ambientOcclusion:!this.isLow(),paused:this.paused,antialias:this.antialias.audit()};}
  isContextLost(){return this.renderer.getContext().isContextLost();}
  dispose() {
    this.disposed = true; this.scheduler.dispose(); this.observer.disconnect();
    this.renderer.domElement.removeEventListener('pointerdown', this.touchDown);
    this.renderer.domElement.removeEventListener('pointermove', this.touchMove);
    this.renderer.domElement.removeEventListener('pointercancel', this.touchCancel);
    this.renderer.domElement.removeEventListener('pointerup', this.pointer); this.renderer.domElement.removeEventListener('webglcontextlost', this.lost); this.renderer.domElement.removeEventListener('webglcontextrestored', this.restored); document.removeEventListener('visibilitychange', this.visibility);
    this.atmosphere.dispose();this.bayLighting.dispose();this.seatMarks.dispose();this.shields.dispose();this.localFeedback.dispose();this.impacts.dispose();this.environment.dispose(); this.directional.shadow.dispose(); this.taskLight.shadow.dispose(); this.interfaceLevels.dispose(); this.circuitAccents.dispose(); this.chassis.dispose(); this.surfaceDetails.dispose(); this.serviceModules.dispose(); this.gunmetal.dispose(); this.ao.dispose(); this.ao.gtaoMaterial.dispose(); this.ao.blendMaterial.dispose(); this.renderPass.dispose(); this.outputPass.dispose(); this.antialias.dispose(); this.composer.dispose(); this.deviceFactory.dispose(); this.geometries.forEach(g => g.dispose()); this.materials.forEach(m => m.dispose()); this.glowTexture.dispose(); this.particles.dispose(); this.renderer.dispose(); this.renderer.domElement.remove();
  }
}
