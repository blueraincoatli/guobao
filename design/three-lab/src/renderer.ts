import * as THREE from 'three';
import { ParticlePool } from './particles';
import { PublicEffects } from './effects';
import { GunmetalMaterials } from './materials';
import { ServiceModules } from './service-modules';
import { SurfaceDetails } from './surface-details';
import { CARD_FACE, CARD_BODY } from './board-layout';
import { ChassisDetails, chassisShape } from './chassis';
import { CircuitAccents } from './circuit-accents';
import { InterfaceLevels } from './interface-levels';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import type { Card, Motion, Preview, Tile, View } from './types';

const warm = new THREE.Color('#efad59'), cool = new THREE.Color('#79d9f0'), neutral = new THREE.Color('#434548');
const BAY_DEPTH = 1.56;
const position = (ti: number) => new THREE.Vector3((ti % 5 - 2) * 1.82, .12, (Math.floor(ti / 5) - 1) * 2.28);
type TileNode = { plate: THREE.Mesh; rim: THREE.LineSegments; ring: THREE.Mesh; glow: THREE.Sprite; pips: THREE.Mesh[]; card: THREE.Group; face: THREE.Mesh; canvas: HTMLCanvasElement; texture: THREE.CanvasTexture; key: string };

export class BoardRenderer {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(36, 1, .1, 80);
  private tiles: TileNode[] = [];
  private roots: THREE.Object3D[] = [];
  private raycaster = new THREE.Raycaster();
  private pickables: THREE.Object3D[] = [];
  private flow = new THREE.Group();
  private particles = new ParticlePool(640);
  private energy: Array<{ curve: THREE.QuadraticBezierCurve3; dot: THREE.Mesh }> = [];
  private directional: THREE.DirectionalLight;
  private glowTexture: THREE.CanvasTexture;
  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];
  private mechanicalDraws = 0;
  private observer: ResizeObserver;
  private previousTime = 0;
  private frame = 0;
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
  private boardFingerprint = '';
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
  private windup = new THREE.Group();
  private windupKey = '';
  private impacts:PublicEffects;
  private activeEffects=0;
  private hemisphere:THREE.HemisphereLight;
  private environment:THREE.CubeTexture;
  private gunmetal = new GunmetalMaterials();
  private composer: EffectComposer;
  private ao: GTAOPass;
  private renderPass: RenderPass;
  private outputPass: OutputPass;
  private serviceModules: ServiceModules;
  private surfaceDetails!: SurfaceDetails;
  private chassis: ChassisDetails;
  private circuitAccents: CircuitAccents;
  private interfaceLevels: InterfaceLevels;
  private taskLight:THREE.SpotLight;
  onPick: (ti: number) => void = () => {};
  onFailure: (message: string) => void = () => {};
  onLayout: () => void = () => {};

  constructor(private host: HTMLElement, private cards: Record<string, Card>, private art: Record<string, HTMLImageElement>) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.contextExtension = this.renderer.getContext().getExtension('WEBGL_lose_context');
    this.renderer.setClearColor(0x000000, 0); this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.2;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap; this.renderer.shadowMap.autoUpdate = false; this.host.appendChild(this.renderer.domElement);
    this.impacts=new PublicEffects(cards,(canvas,texture,tile)=>this.drawCard({canvas,texture},tile));this.scene.add(this.impacts.group);
    this.hemisphere=new THREE.HemisphereLight('#e3e5e7', '#101112', .3);this.scene.add(this.hemisphere);
    this.environment=this.makeEnvironment();this.scene.environment=this.environment;this.scene.environmentIntensity=1.45;
    this.directional = new THREE.DirectionalLight('#fff5e8', 2.6); this.directional.position.set(-6, 7, -3.5);
    this.directional.castShadow = true; this.directional.shadow.mapSize.set(2048, 2048); this.directional.shadow.camera.left = -6; this.directional.shadow.camera.right = 6;
    this.directional.shadow.camera.top = 6; this.directional.shadow.camera.bottom = -6; this.directional.shadow.bias = -.00015; this.directional.shadow.normalBias = .018;
    this.scene.add(this.directional, this.flash, this.flow, this.particles.points,this.windup);
    const rimLight = new THREE.DirectionalLight('#e5ebf2', .7); rimLight.position.set(5, 3, -4); this.scene.add(rimLight);
    const taskLight=this.taskLight=new THREE.SpotLight('#fff0dd',75,20,.58,.85,2);taskLight.position.set(-4,6,1);taskLight.target.position.set(-2,-.3,-.4);taskLight.castShadow=true;taskLight.shadow.mapSize.set(1024,1024);taskLight.shadow.camera.near=.5;taskLight.shadow.camera.far=20;taskLight.shadow.bias=-.0003;taskLight.shadow.normalBias=.015;this.scene.add(taskLight,taskLight.target);
    this.glowTexture = this.makeGlow(); this.makeBoard();
    this.chassis=new ChassisDetails(this.gunmetal);this.scene.add(this.chassis.group);
    this.serviceModules = new ServiceModules(this.gunmetal); this.scene.add(this.serviceModules.group);
    this.circuitAccents=new CircuitAccents();this.scene.add(this.circuitAccents.group);
    this.interfaceLevels=new InterfaceLevels(this.gunmetal);this.scene.add(this.interfaceLevels.group);
    this.renderer.transmissionResolutionScale = .5;
    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera); this.composer.addPass(this.renderPass);
    this.ao = new GTAOPass(this.scene, this.camera, 512, 512);
    this.ao.updateGtaoMaterial({ radius: .38, thickness: .8, distanceFallOff: 1, samples: 8 });
    this.ao.updatePdMaterial({ radius: 5, samples: 8 }); this.ao.blendIntensity = .85; this.composer.addPass(this.ao);
    this.outputPass = new OutputPass(); this.composer.addPass(this.outputPass);
    this.renderer.info.autoReset = false;
    this.renderer.domElement.addEventListener('pointerup', this.pointer);
    this.renderer.domElement.addEventListener('webglcontextlost', this.lost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.restored);
    document.addEventListener('visibilitychange', this.visibility);
    this.observer = new ResizeObserver(() => this.resize()); this.observer.observe(host); this.resize();
    this.renderer.setAnimationLoop(this.tick);
  }
  private material<T extends THREE.Material>(m: T): T { this.materials.push(m); return m; }
  private geometry<T extends THREE.BufferGeometry>(g: T): T { this.geometries.push(g); return g; }
  private makeGlow() {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 64; const ctx = canvas.getContext('2d')!;
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#ffffff99'); g.addColorStop(.25, '#ffffff44'); g.addColorStop(1, '#ffffff00'); ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(canvas);
  }
  private makeEnvironment(){
    const faces=Array.from({length:6},(_,i)=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d')!,g=ctx.createLinearGradient(0,0,0,256);g.addColorStop(0,i===3?'#080808':'#5b5b5c');g.addColorStop(1,'#101011');ctx.fillStyle=g;ctx.fillRect(0,0,256,256);
      if(i!==3){ctx.save();ctx.filter='blur(12px)';ctx.fillStyle=i===0?'#f0e9df':i===1?'#a8adb3':'#dedede';ctx.fillRect(i===2?20:i===0?20:132,14,i===2?216:52,180);ctx.fillStyle='#797b7d';ctx.fillRect(24,208,208,20);ctx.restore();}return canvas;});
    const texture=new THREE.CubeTexture(faces);texture.colorSpace=THREE.SRGBColorSpace;texture.needsUpdate=true;return texture;
  }
  private makeBoard() {
    const shell = chassisShape();
    const body = this.geometry(new THREE.ExtrudeGeometry(shell, { depth: 1.46, bevelEnabled: true, bevelSegments: 4, steps: 1, bevelSize: .075, bevelThickness: .06 })); body.rotateX(-Math.PI / 2);
    const platform = new THREE.Mesh(body, this.material(this.gunmetal.make('#242628', .77)));
    platform.position.y = -1.50; platform.castShadow = platform.receiveShadow = true; this.scene.add(platform); this.roots.push(platform);
    const shape = new THREE.Shape(), w = .83, h = 1.04, bevel = .12;
    shape.moveTo(-w + bevel, -h); shape.lineTo(w - bevel, -h); shape.lineTo(w, -h + bevel); shape.lineTo(w, h - bevel); shape.lineTo(w - bevel, h); shape.lineTo(-w + bevel, h); shape.lineTo(-w, h - bevel); shape.lineTo(-w, -h + bevel); shape.closePath();
    const bay = new THREE.Path(); bay.moveTo(-.71, -.96); bay.lineTo(-.755, -.90); bay.lineTo(-.755, .90); bay.lineTo(-.71, .96); bay.lineTo(.71, .96); bay.lineTo(.755, .90); bay.lineTo(.755, -.90); bay.lineTo(.71, -.96); bay.closePath(); shape.holes.push(bay);
    this.surfaceDetails=new SurfaceDetails(this.gunmetal,shape);this.scene.add(this.surfaceDetails.group);
    const tileGeometry = this.geometry(new THREE.ExtrudeGeometry(shape, { depth: BAY_DEPTH, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: .025, bevelThickness: .025 })); tileGeometry.rotateX(-Math.PI / 2);
    const rimGeometry = this.geometry(new THREE.EdgesGeometry(tileGeometry));
    const ringGeometry = this.geometry(new THREE.TorusGeometry(.18, .026, 7, 24)); ringGeometry.rotateX(-Math.PI / 2);
    const pipGeometry = this.geometry(new THREE.CylinderGeometry(.035, .04, .035, 7));
    const faceGeometry = this.geometry(new THREE.PlaneGeometry(CARD_FACE.width, CARD_FACE.height)); faceGeometry.rotateX(-Math.PI / 2);
    const backGeometry = this.geometry(new THREE.BoxGeometry(CARD_BODY.width, .055, CARD_BODY.height));
    const rearMaterial = this.material(new THREE.MeshStandardMaterial({ color: '#17191b', metalness: .8, roughness: .35 }));
    const pickGeometry = this.geometry(new THREE.PlaneGeometry(1.68, 2.1)); pickGeometry.rotateX(-Math.PI / 2);
    const pickMaterial = this.material(new THREE.MeshBasicMaterial({ visible: false }));
    for (let ti = 0; ti < 15; ti++) {
      const p = position(ti), plate = new THREE.Mesh(tileGeometry, this.material(this.gunmetal.make('#2e3032', .77)));
      plate.position.copy(p); plate.position.y = -BAY_DEPTH; plate.castShadow = plate.receiveShadow = true; plate.userData.ti = ti; this.scene.add(plate);
      const pick = new THREE.Mesh(pickGeometry, pickMaterial); pick.position.copy(p); pick.position.y = .07; pick.userData.ti = ti; this.scene.add(pick); this.pickables.push(pick);
      const rim = new THREE.LineSegments(rimGeometry, this.material(new THREE.LineBasicMaterial({ color: neutral, transparent: true, opacity: .55 }))); rim.position.copy(plate.position); this.scene.add(rim);
      const ring = new THREE.Mesh(ringGeometry, this.material(new THREE.MeshStandardMaterial({ color: '#538080', emissive: '#284340', emissiveIntensity: 1.7, metalness: .6, roughness: .25 }))); ring.position.copy(p); ring.position.y = -.14; ring.position.z += .55; this.scene.add(ring);
      const glow = new THREE.Sprite(this.material(new THREE.SpriteMaterial({ map: this.glowTexture, color: warm, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false }))); glow.position.copy(ring.position); glow.position.y += .025; glow.scale.set(.9, .9, 1); this.scene.add(glow);
      const pips = Array.from({ length: 3 }, (_, i) => { const mesh = new THREE.Mesh(pipGeometry, this.material(new THREE.MeshBasicMaterial({ color: neutral }))); mesh.position.copy(ring.position); mesh.position.x += (i - 1) * .075; mesh.position.z -= .04; this.scene.add(mesh); return mesh; });
      const canvas = document.createElement('canvas'); canvas.width = 384; canvas.height = 538;
      const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
      const card = new THREE.Group(), back = new THREE.Mesh(backGeometry, rearMaterial); back.castShadow = true; back.receiveShadow = true;
      const face = new THREE.Mesh(faceGeometry, this.material(new THREE.MeshBasicMaterial({ map: texture, transparent: true }))); face.position.y = .035; card.add(back, face); card.position.copy(p); card.position.y = .09; card.visible = false; this.scene.add(card);
      this.tiles.push({ plate, rim, ring, glow, pips, card, face, canvas, texture, key: '' });
    }
    for (let r = 0; r < 3; r++) {
      const tube = new THREE.Mesh(this.geometry(new THREE.CylinderGeometry(.025, .025, 9.3, 12)), this.material(this.gunmetal.make('#404244', .7)));
      tube.rotation.z = Math.PI / 2; tube.position.set(0, .03, (r - 1) * 2.28 + 1.14); this.scene.add(tube); this.roots.push(tube);
    }
    this.makeMechanics();
    const lockShape=new THREE.Shape();lockShape.moveTo(-.065,-.14);lockShape.lineTo(.065,-.14);lockShape.lineTo(.09,-.115);lockShape.lineTo(.09,.115);lockShape.lineTo(.065,.14);lockShape.lineTo(-.065,.14);lockShape.lineTo(-.09,.115);lockShape.lineTo(-.09,-.115);lockShape.closePath();
    const lockGeometry=this.geometry(new THREE.ExtrudeGeometry(lockShape,{depth:.045,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.008,bevelThickness:.005}));lockGeometry.rotateX(-Math.PI/2);lockGeometry.scale(.78,1,.86);
    const lockMaterial = this.material(this.gunmetal.make('#424446', .76));
    this.locks = new THREE.InstancedMesh(lockGeometry, lockMaterial, 60); this.locks.castShadow = true;
    this.lockEtch=new THREE.InstancedMesh(this.geometry(new THREE.BoxGeometry(.086,.003,.014)),this.material(new THREE.MeshBasicMaterial({color:'#090909'})),60);
    this.lockBolts=new THREE.InstancedMesh(this.geometry(new THREE.CylinderGeometry(.017,.018,.008,6)),this.material(this.gunmetal.make('#555759', .69)),120);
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
      const p = position(ti), x = p.x, z = p.z, portX = x - .1, portZ = z - .18;
      add('well', portX, -1.07, portZ); add('flange', portX, -.58, portZ); add('gasket', portX, -.53, portZ); add('socketLip', portX, -.48, portZ);
      add('portMount',x-.47,-.62,portZ);add('portMount',x+.44,-.62,portZ);
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; add('latch', portX + Math.cos(a) * .27, -.485, portZ + Math.sin(a) * .27, -a); }
      // 同轴接口贯穿三层支架，中心保持空心，不添加底盖。
      for (let layer = 0; layer < 3; layer++) {
        const y = -.7 - layer * .35;
        add('socketCollar', portX, y, portZ);
        for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; add('socketTooth', portX + Math.cos(a) * .215, y + .03, portZ + Math.sin(a) * .215, -a); }
        for (const side of [-1, 1]) { add('underRail', x + side * .57, y -.1, z); add('crossMember', x, y -.11, z + (layer % 2 ? -.65 : .68)); }
      }
      for (const [dx, dz] of [[-.792, -.86], [.792, -.86], [-.792, .86], [.792, .86]]) { add('bolt', x + dx, .065, z + dz); add('screwSlot', x + dx, .087, z + dz, Math.PI / 4); }
      for (let i = 0; i < 3; i++) { const dx = (i - 1) * .09; add('contact', portX + dx, -.83, portZ); add('connectorPin', x + dx, -.17, z + .55); }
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
    const ring = (outer: number, inner: number, depth: number) => {
      const shape = new THREE.Shape(), hole = new THREE.Path();
      for (let i = 0; i <= 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8, x = Math.cos(a) * outer, y = Math.sin(a) * outer; if (!i) shape.moveTo(x, y); else shape.lineTo(x, y); }
      hole.absarc(0, 0, inner, 0, Math.PI * 2, true); shape.holes.push(hole);
      const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSegments: 1, steps: 1, bevelSize: .008, bevelThickness: .007 }); geometry.rotateX(-Math.PI / 2); return geometry;
    };
    const specs: Array<[string, THREE.BufferGeometry, THREE.Material]> = [
      ['well', new THREE.CylinderGeometry(.235, .235, 1.1, 32, 1, true), this.material(new THREE.MeshStandardMaterial({ color: '#121314', metalness: .8, side: THREE.DoubleSide, roughness: .8 }))], ['flange', ring(.39, .24, .035), steel],
      ['gasket', ring(.31, .225, .018), black], ['socketLip', ring(.28, .2, .025), machined],
      ['latch', new THREE.BoxGeometry(.10, .04, .045), steel], ['bolt', new THREE.CylinderGeometry(.03, .032, .04, 6), steel],
      ['screwSlot', new THREE.BoxGeometry(.04, .004, .008), black], ['contact', new THREE.CylinderGeometry(.018, .023, .035, 8), contact],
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
      ['socketCollar', ring(.29, .195, .03), machined], ['socketTooth', new THREE.BoxGeometry(.025, .07, .025), darkSteel],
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
  private drawCard(node: Pick<TileNode,'canvas'|'texture'>, tile: Tile) {
    const card = tile.card!, data = this.cards[card.cid], ctx = node.canvas.getContext('2d')!;
    const color = card.owner === 0 ? '#eab775' : '#8bd9ed'; ctx.clearRect(0, 0, 384, 538);
    ctx.fillStyle = '#11232d'; ctx.fillRect(0, 0, 384, 538); ctx.strokeStyle = color; ctx.lineWidth = 8; ctx.strokeRect(5, 5, 374, 528);
    ctx.fillStyle = '#2c3f45'; ctx.fillRect(18, 18, 348, 348); const art = this.art[data.id] || this.art[data.type] || this.art.unit;
    if (art) ctx.drawImage(art, 18, 18, 348, 348);
    ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.strokeRect(18, 18, 348, 348);
    ctx.fillStyle = '#efe5ce'; ctx.font = '30px Guobao, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(data.name, 192, 410, 344);
    ctx.font = 'bold 68px Doto, monospace'; ctx.fillStyle = color; ctx.fillText(String(card.power), 192, 490);
    ctx.fillStyle = '#a9c8c8'; ctx.font = '18px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('I/O ' + data.rank, 24, 510);
    if (data.eff?.type === 'deathGrow' || data.eff?.type === 'grow') { ctx.textAlign = 'right'; ctx.fillStyle = '#ffd389'; ctx.fillText('CORE', 360, 510); }
    node.texture.needsUpdate = true;
  }
  sync(view: View, preview: Preview | null = null, legal: number[] = []) {
    this.latest = { view, preview, legal }; const board = preview?.board || view.board;
    this.interfaceLevels.sync(board,this.reduced);
    board.forEach((tile, ti) => {
      const node = this.tiles[ti], color = tile.owner === 0 ? warm : tile.owner === 1 ? cool : neutral, isLegal = legal.includes(ti), target = preview?.placement === ti;
      this.lockTargets[ti] = view.board[ti].card ? 1 : 0;
      (node.rim.material as THREE.LineBasicMaterial).color.copy(isLegal || target ? warm : neutral); (node.rim.material as THREE.LineBasicMaterial).opacity = target ? .65 : isLegal ? .4 : .035;
      const ring = node.ring.material as THREE.MeshStandardMaterial; ring.color.copy(color); ring.emissive.copy(color); ring.emissiveIntensity = tile.pawns > 0 ? 1.1 : .05; node.ring.userData.baseEmission = ring.emissiveIntensity;
      node.glow.visible = this.glow && tile.pawns > 0; (node.glow.material as THREE.SpriteMaterial).color.copy(color); (node.glow.material as THREE.SpriteMaterial).opacity = isLegal || target ? .7 : .32;
      node.pips.forEach((pip, index) => (pip.material as THREE.MeshBasicMaterial).color.copy(index < tile.pawns ? color : neutral.clone().multiplyScalar(.35)));
      node.card.visible = !!tile.card;
      if (tile.card) { const key = tile.card.cid + ':' + tile.card.owner + ':' + tile.card.power; if (node.key !== key) { this.drawCard(node, tile); node.key = key; } (node.face.material as THREE.MeshBasicMaterial).opacity = target ? .74 : 1; }
    });
    const fingerprint = JSON.stringify(board.map(t => [t.card?.cid, t.card?.owner, t.card?.wire, t.owner]));
    if (fingerprint !== this.boardFingerprint) { this.boardFingerprint = fingerprint; this.rebuildFlow(board); }
    const marks=preview?.windup||view.windup||[],key=JSON.stringify(marks);
    if(key!==this.windupKey){this.windupKey=key;this.rebuildWindup(marks);}
  }
  private rebuildWindup(marks: View['windup']) {
    while(this.windup.children.length){const object=this.windup.children[0] as THREE.Mesh;this.windup.remove(object);object.geometry.dispose();(object.material as THREE.Material).dispose();}
    marks?.forEach((mark,side)=>{if(!mark?.active)return;const start=position(mark.ti),end=position(mark.target),color=side===0?warm:cool;start.y=.23;end.y=.25;const middle=start.clone().lerp(end,.5);middle.y=.75;
      const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(new THREE.QuadraticBezierCurve3(start,middle,end).getPoints(24)),new THREE.LineDashedMaterial({color,dashSize:.1,gapSize:.07,transparent:true,opacity:.85,depthWrite:false}));line.computeLineDistances();this.windup.add(line);
      for(const [point,radius]of [[start,.32],[end,.52]] as const){const geometry=new THREE.TorusGeometry(radius,.023,5,4);geometry.rotateX(-Math.PI/2);geometry.rotateY(Math.PI/4);const ring=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color,transparent:true,opacity:.85,depthWrite:false}));ring.position.copy(point);this.windup.add(ring);}
    });
  }
  private rebuildFlow(board: Tile[]) {
    while (this.flow.children.length) { const child = this.flow.children[0] as THREE.Mesh; this.flow.remove(child); child.geometry.dispose(); (child.material as THREE.Material).dispose(); }
    this.energy = [];
    board.forEach((tile, ti) => {
      if (!tile.card) return;
      const card = tile.card, color = card.owner === 0 ? warm : cool;
      const offsets = card.wire && ['c04', 'c08'].includes(card.cid) ? [[card.wire === 'up' ? -1 : 1, 1]] : this.cards[card.cid].Y;
      offsets.forEach(([dr, dc]) => {
        const row = tile.r + dr, col = tile.c + dc * (card.owner === 0 ? 1 : -1), target = row * 5 + col;
        if (row < 0 || row > 2 || col < 0 || col > 4 || board[target].owner !== card.owner) return;
        const a = position(ti), b = position(target); a.y = b.y = .3; const middle = a.clone().lerp(b, .5); middle.y = .44;
        const curve = new THREE.QuadraticBezierCurve3(a, middle, b), geometry = new THREE.BufferGeometry().setFromPoints(curve.getPoints(12));
        this.flow.add(new THREE.Line(geometry, new THREE.LineBasicMaterial({ color, transparent: true, opacity: .45 })));
        const dot = new THREE.Mesh(new THREE.SphereGeometry(.045, 5, 4), new THREE.MeshBasicMaterial({ color })); this.flow.add(dot); this.energy.push({ curve, dot });
      });
    });
  }
  motion(motion: Motion) {
    if(!this.reduced)this.impacts.emit(motion,this.isLow());
    const seed = ((motion.after.presentationSeed || 0) ^ Math.imul(motion.after.revision + 1, 1664525)) >>> 0;
    const low = this.isLow(), base = this.reduced || !this.particlesEnabled ? 0 : Math.round((low ? 10 : 28) * this.fxStrength);
    motion.before.board.forEach((tile, ti) => {
      const before = tile.card, after = motion.after.board[ti].card;
      const same = before && after && before.instance === after.instance;
      if (before && !same) this.particles.emit(position(ti), new THREE.Color(this.cards[before.cid].eff?.type === 'deathGrow' ? '#ff965b' : '#fc6c4a'), base * 2, seed + ti);
      if (same && after.power !== before.power) this.particles.emit(position(ti), new THREE.Color(after.power > before.power ? '#9ff0b3' : '#c790f4'), base, seed + ti * 31, after.power > before.power);
      if (tile.owner !== motion.after.board[ti].owner || tile.pawns !== motion.after.board[ti].pawns) this.pulsing.set(ti, performance.now());
    });
    if (motion.preview.placement !== null) {
      this.spawn.set(motion.placement.ti, performance.now()); this.particles.emit(position(motion.placement.ti), warm, base, seed + 333);
    }
    if (!this.reduced) { this.flash.position.copy(position(motion.placement.ti)); this.flash.position.y = 1.4; this.flashUntil = performance.now() + 360; }
  }
  options(quality: string, reduced: boolean, glow: boolean) {
    this.quality = quality; this.reduced = reduced; this.glow = glow; if (reduced) { this.particles.clear(); this.spawn.clear(); this.tiles.forEach(t => t.card.position.y = .09); }
    this.circuitAccents.lighting(glow,this.fxStrength);
    this.resize(); if (this.latest) this.sync(this.latest.view, this.latest.preview, this.latest.legal);
  }
  lighting(exposure: number, strength: number, particles: boolean) { this.renderer.toneMappingExposure = exposure; this.fxStrength = strength; this.particlesEnabled = particles; this.circuitAccents.lighting(this.glow,strength); if (!particles) this.particles.clear(); }
  lightPreset(preset:string){const cool=preset==='industrial';this.directional.color.set(cool?'#edf1f6':'#fff5e8');this.hemisphere.color.set('#e3e5e7');this.hemisphere.groundColor.set('#101112');this.scene.environmentIntensity=cool?1.3:1.45;}
  reset() { this.interfaceLevels.reset(); this.particles.clear();this.impacts.reset(); this.spawn.clear(); this.pulsing.clear(); this.flashUntil = 0; this.frames = []; this.lockProgress.fill(0); this.tiles.forEach(t => t.card.position.y = .09); }
  inspect(ti: number | null) { this.inspection = ti; this.resize(); }
  private isLow() { return this.quality === 'low' || this.quality === 'auto' && this.host.clientWidth < 760; }
  private resize() {
    const w = Math.max(1, this.host.clientWidth), h = Math.max(1, this.host.clientHeight), aspect = w / h;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isLow() ? 1 : this.quality === 'high' ? 2 : 1.5)); this.renderer.setSize(w, h, false);
    this.renderer.shadowMap.enabled = !this.isLow();
    this.serviceModules.setLow(this.isLow());
    this.composer.setPixelRatio(this.renderer.getPixelRatio()); this.composer.setSize(w, h);
    this.ao.setSize(Math.max(1, Math.round(w * this.renderer.getPixelRatio() * .65)), Math.max(1, Math.round(h * this.renderer.getPixelRatio() * .65)));
    this.camera.aspect = aspect;
    if (this.inspection !== null) { const p = position(this.inspection); this.camera.position.copy(p).add(new THREE.Vector3(1.2, 2.15, 3.35)); p.y = -.45; this.camera.lookAt(p); }
    else {
      const narrow=w<850||h>w*.9;let distance=Math.max(13.5,10.7/(.65*aspect));
      for(let step=0;step<40;step++){
        this.camera.position.set(0,distance*(narrow?.94:.76),distance*(narrow?.35:.65));this.camera.lookAt(0,0,0);this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld();
        let fits=true;for(const x of [-5.48,5.48])for(const y of [-1.70,1.05])for(const z of [-4.0,4.0]){const p=new THREE.Vector3(x,y,z).project(this.camera);if(Math.abs(p.x)>.94||p.y>(narrow?.74:.81)||p.y<-.91)fits=false;}
        if(fits)break;distance*=1.025;
      }
    }
    this.camera.updateProjectionMatrix();
    this.onLayout();
  }
  private tick = (now: number) => {
    if (this.paused || this.disposed) return;
    const elapsed = this.previousTime ? now - this.previousTime : 0, dt = Math.min(.04, elapsed / 1000); this.previousTime = now;
    if (elapsed > 0) this.frames.push(elapsed); if (this.frames.length > 90) this.frames.shift();
    this.energy.forEach((item, i) => { item.dot.visible = !this.reduced && this.glow; item.dot.position.copy(item.curve.getPoint((now / 1500 + i * .13) % 1)); });
    this.spawn.forEach((start, ti) => { const p = Math.min(1, (now - start) / 480); this.tiles[ti].card.position.y = this.reduced ? .09 : .09 + (1 - p) ** 3 * .75; if (p === 1) this.spawn.delete(ti); });
    this.pulsing.forEach((start, ti) => { const p = Math.min(1, (now - start) / 800), material = this.tiles[ti].ring.material as THREE.MeshStandardMaterial; material.emissiveIntensity = this.tiles[ti].ring.userData.baseEmission + (this.reduced ? 0 : Math.sin(p * Math.PI) * 2 * this.fxStrength); if (p === 1) this.pulsing.delete(ti); });
    this.updateLocks(dt);
    this.interfaceLevels.update(dt,this.reduced);
    this.flash.intensity = this.glow && !this.reduced ? Math.max(0, (this.flashUntil - now) / 360) * 12 * this.fxStrength : 0;
    this.active = this.particles.update(this.reduced ? 10 : dt);this.activeEffects=this.impacts.update(now,this.reduced,this.glow,this.fxStrength);
    this.renderer.info.reset();
    // 一帧只更新一次实体阴影，法线/AO与透射副通道复用同一张阴影图。
    this.renderer.shadowMap.needsUpdate = true;
    if (this.isLow()) this.renderer.render(this.scene, this.camera); else this.composer.render(dt);
    this.frame++;
  };
  private updateLocks(dt: number) {
    const matrix = new THREE.Matrix4();
    for (let ti = 0; ti < 15; ti++) {
      const waiting = this.spawn.has(ti) && performance.now() - this.spawn.get(ti)! < 340;
      const target = waiting ? 0 : this.lockTargets[ti];
      this.lockProgress[ti] = this.reduced ? target : THREE.MathUtils.damp(this.lockProgress[ti], target, 14, dt);
      const p = position(ti);
      for (let n = 0; n < 4; n++) { const side = n < 2 ? -1 : 1, z = n % 2 ? .66 : -.66,x=p.x+side*(.81-this.lockProgress[ti]*.07);matrix.makeTranslation(x,.085,p.z+z);this.locks.setMatrixAt(ti*4+n,matrix);matrix.makeTranslation(x,.138,p.z+z);this.lockEtch.setMatrixAt(ti*4+n,matrix);for(let b=0;b<2;b++){matrix.makeTranslation(x,.139,p.z+z+(b===0?-.075:.075));this.lockBolts.setMatrixAt((ti*4+n)*2+b,matrix);} }
    }
    this.locks.instanceMatrix.needsUpdate = true;this.lockEtch.instanceMatrix.needsUpdate=true;this.lockBolts.instanceMatrix.needsUpdate=true;
  }
  private pointer = (event: PointerEvent) => {
    if (event.button !== 0 || this.paused) return; const rect = this.renderer.domElement.getBoundingClientRect();
    this.raycaster.setFromCamera(new THREE.Vector2((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1), this.camera);
    const hit = this.raycaster.intersectObjects(this.pickables, false)[0]; if (hit) this.onPick(hit.object.userData.ti);
  };
  private lost = (event: Event) => { event.preventDefault(); this.paused = true; this.onFailure('图形上下文已中断，规则状态保留。可恢复图形或返回正式试玩。'); };
  private restored = () => { if (this.disposed) return; this.paused = document.hidden; this.previousTime = 0; this.resize(); this.host.dispatchEvent(new Event('lab-restored')); };
  private visibility = () => { this.paused = document.hidden || this.renderer.getContext().isContextLost(); this.previousTime = 0; };
  tileScreen(ti: number) { const p = position(ti); p.y = .07; p.project(this.camera); const rect = this.host.getBoundingClientRect(); return { x: rect.left + (p.x + 1) * rect.width / 2, y: rect.top + (1 - p.y) * rect.height / 2 }; }
  laneScreen(row: number, side: number) { const p = position(row * 5 + 2); p.x = side === 0 ? -5.42 : 5.42; p.y = .07; p.project(this.camera); const rect = this.host.getBoundingClientRect(); return { x: Math.max(22, Math.min(innerWidth - 22, rect.left + (p.x + 1) * rect.width / 2)), y: rect.top + (1 - p.y) * rect.height / 2 }; }
  geometryAudit() {
    const face=(this.tiles[0].face.geometry as THREE.PlaneGeometry).parameters;
    return { chassis:{...this.chassis.audit(),outlineSegments:((this.roots[0] as THREE.Mesh<THREE.ExtrudeGeometry>).geometry.parameters.shapes as THREE.Shape).curves.length,bevelSize:(this.roots[0] as THREE.Mesh<THREE.ExtrudeGeometry>).geometry.parameters.options.bevelSize}, cardFace:{width:face.width,height:face.height,cellWidthRatio:face.width/1.82}, tiles: this.tiles.length, tileOpenings: this.tiles.map(t => (t.plate.geometry as THREE.ExtrudeGeometry).parameters.shapes as THREE.Shape).map(s => s.holes.length), shellOpenings: (this.roots[0] as THREE.Mesh<THREE.ExtrudeGeometry>).geometry.parameters.shapes instanceof THREE.Shape ? ((this.roots[0] as THREE.Mesh<THREE.ExtrudeGeometry>).geometry.parameters.shapes as THREE.Shape).holes.length : 0, depth: (this.tiles[0].plate.geometry as THREE.ExtrudeGeometry).parameters.options.depth, fixedParts: this.roots.filter(x => x instanceof THREE.InstancedMesh).reduce((sum, x) => sum + (x as THREE.InstancedMesh).count, 0) };
  }
  surfaceAudit() { return { finish:'neutral-gunmetal', depth:BAY_DEPTH, metalColors: this.materials.filter(m=>m instanceof THREE.MeshStandardMaterial && m.normalMap).map(m=>(m as THREE.MeshStandardMaterial).color.getHexString()), microTextures:this.gunmetal.textures.length, serviceModules:this.serviceModules.audit(), markings:this.surfaceDetails.audit(), circuitAccents:this.circuitAccents.audit() }; }
  interfaceAudit() { return this.interfaceLevels.audit(); }
  diagnostics() { return { frame: this.frame, averageMs: this.frames.reduce((a, b) => a + b, 0) / Math.max(1, this.frames.length), calls: this.renderer.info.render.calls, triangles: this.renderer.info.render.triangles, geometries: this.renderer.info.memory.geometries, textures: this.renderer.info.memory.textures, activeParticles: this.active,activeEffects:this.activeEffects, particleCapacity: 640, mechanicalInstances: 15, mechanicalDraws: this.mechanicalDraws,windupObjects:this.windup.children.length, lowQuality: this.isLow(), ambientOcclusion: !this.isLow(), pixelRatio: this.renderer.getPixelRatio() }; }
  context() { return this.contextExtension; }
  dispose() {
    this.disposed = true; this.renderer.setAnimationLoop(null); this.observer.disconnect();
    this.renderer.domElement.removeEventListener('pointerup', this.pointer); this.renderer.domElement.removeEventListener('webglcontextlost', this.lost); this.renderer.domElement.removeEventListener('webglcontextrestored', this.restored); document.removeEventListener('visibilitychange', this.visibility);
    this.rebuildFlow([]);this.rebuildWindup([]);this.impacts.dispose();this.environment.dispose(); this.directional.shadow.dispose(); this.taskLight.shadow.dispose(); this.interfaceLevels.dispose(); this.circuitAccents.dispose(); this.chassis.dispose(); this.surfaceDetails.dispose(); this.serviceModules.dispose(); this.gunmetal.dispose(); this.ao.dispose(); this.ao.gtaoMaterial.dispose(); this.ao.blendMaterial.dispose(); this.renderPass.dispose(); this.outputPass.dispose(); this.composer.dispose(); this.tiles.forEach(t => t.texture.dispose()); this.geometries.forEach(g => g.dispose()); this.materials.forEach(m => m.dispose()); this.glowTexture.dispose(); this.particles.dispose(); this.renderer.dispose(); this.renderer.domElement.remove();
  }
}
