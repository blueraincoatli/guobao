import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import type { Motion } from './types';

export interface FighterLayout { left: [number, number, number]; right: [number, number, number]; height: number; }
export interface FightersOptions { assetBase?: string; onChange?: () => void; onError?: (message: string) => void; }
type ModelName = 'Cyborg' | 'CyborgFemale';
type Slot = { root:THREE.Group; id:string; state?:'ready'|'loading'|'failed'; actor?:THREE.Group };
const modelFor=(id:string):ModelName=>id==='baici'||id==='youzhun'?'CyborgFemale':'Cyborg';
/** Scene-only actors. Coordinates are world-space feet anchors; +Y is up. */
export class Fighters {
  readonly group = new THREE.Group();
  private slots:Slot[] = [0,1].map(()=>({root:new THREE.Group(),id:''}));
  private templates=new Map<ModelName,GLTF>();
  private failures = new Set<ModelName>();
  private disposed = false;
  private reduced = false;
  private gesture = [0,0];
  private layout:FighterLayout = {left:[-6,0,0],right:[6,0,0],height:4};
  private ids:readonly string[] = ['linjin','baici'];
  private ownedGeometries = new Set<THREE.BufferGeometry>();
  private ownedMaterials = new Set<THREE.Material>();
  private contactTexture?:THREE.CanvasTexture;

  constructor(private options:FightersOptions = {}) {
    this.group.name='Fighters';
    this.slots.forEach(s=>this.group.add(s.root));
    this.setFighters(this.ids);
    const base=options.assetBase ?? 'three-lab/assets/fighters/';
    (['Cyborg','CyborgFemale'] as ModelName[]).forEach(name=>new GLTFLoader().load(`${base.replace(/\/$/,'')}/${name}.glb`, gltf=>{
      if(this.disposed){this.disposeTemplate(gltf);return;}
      this.templates.set(name,gltf);this.setFighters(this.ids);
    }, undefined, ()=>{
      if(this.disposed)return;
      this.failures.add(name);this.setFighters(this.ids);options.onError?.(`${name} 模型加载失败，对应席位保留二维角色立绘。`);
    }));
  }

  setFighters(ids:readonly string[]):void {
    this.ids=[ids[0]||'linjin',ids[1]||'baici'];
    let changed=false;
    this.slots.forEach((slot,i)=>{
      const name=modelFor(this.ids[i]),template=this.templates.get(name);
      const state=template?'ready':this.failures.has(name)?'failed':'loading';
      if(slot.id===this.ids[i]&&slot.state===state)return;
      changed=true;this.clearSlot(slot);slot.id=this.ids[i];slot.state=state;
      slot.root.visible=Boolean(template);
      if(!template)return;
      const actor=slot.actor=new THREE.Group();actor.name=`fighter-${slot.id}`;
      if(template){
        const model=template.scene.clone(true);
        model.traverse(node=>{
          if(!(node instanceof THREE.Mesh))return;
          node.castShadow=true;node.receiveShadow=true;
          // Each actor owns its material; switching sides never recolors another actor.
          const change=(source:THREE.Material)=>{
            const original=source as THREE.MeshStandardMaterial;
            const material=original.isMeshStandardMaterial?original.clone():new THREE.MeshStandardMaterial({map:(source as THREE.MeshBasicMaterial).map,color:(source as THREE.MeshBasicMaterial).color});
            // Keep the authored face, skin and clothing textures. A gentle neutral tint
            // distinguishes same-base identities without painting over the face.
            material.color.multiply(new THREE.Color(slot.id==='lishan'?'#c5bdaf':slot.id==='youzhun'?'#b7c9cd':'#ffffff'));
            // Preserve the source metal/roughness map and factors, including chrome limbs.
            this.ownedMaterials.add(material);return material;
          };
          node.material=Array.isArray(node.material)?node.material.map(change):change(node.material);
        });
        const normalized=new THREE.Group();normalized.add(model);actor.add(normalized);
        actor.updateMatrixWorld(true);
        const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3());
        const scale=1/Math.max(size.y,.001);normalized.scale.setScalar(scale);
        normalized.position.set(-(box.min.x+box.max.x)*.5*scale,-box.min.y*scale,-(box.min.z+box.max.z)*.5*scale);
      }
      actor.scale.x=slot.id==='lishan'?1.06:slot.id==='youzhun'?.96:1;
      slot.root.add(actor);
      const geometry=new THREE.PlaneGeometry(.62,.42),material=new THREE.MeshBasicMaterial({map:this.softContactTexture(),color:'#030708',transparent:true,opacity:.52,depthWrite:false,toneMapped:false});
      this.ownedGeometries.add(geometry);this.ownedMaterials.add(material);
      const contact=new THREE.Mesh(geometry,material);contact.userData.contactShadow=true;contact.rotation.x=-Math.PI/2;contact.position.set(.015,.006,.025);slot.root.add(contact);
    });
    if(changed){this.setLayout(this.layout);this.options.onChange?.();}
  }

  setLayout(layout:FighterLayout):void {
    this.layout={left:[...layout.left],right:[...layout.right],height:layout.height};
    this.slots.forEach((s,i)=>{
      s.root.position.fromArray(i===0?layout.left:layout.right);
      s.root.scale.setScalar(Math.max(.1,layout.height));
      // BoardRenderer owns facing and projection fitting; preserve its rotation.
    });
  }
  setReducedMotion(value:boolean):void {this.reduced=value;}
  motion(motion:Motion):void {if(!this.reduced)this.gesture[motion.placement.p]=.6;}
  isAnimating():boolean {return this.gesture.some(value=>value>0);}
  update(deltaSeconds:number):void {
    if(this.disposed)return;
    const dt=Math.min(Math.max(deltaSeconds,0),.05);
    this.slots.forEach((s,i)=>{
      this.gesture[i]=this.reduced?0:Math.max(0,this.gesture[i]-dt);
      const lean=Math.sin(this.gesture[i]/.6*Math.PI)*.025;
      s.root.rotation.z=(i===0?-1:1)*lean;
    });
  }
  getStatus():{loaded:number;pending:number;failed:number} {
    const states=this.getStatuses();
    return {loaded:states.filter(s=>s.status==='ready').length,pending:states.filter(s=>s.status==='loading').length,failed:states.filter(s=>s.status==='failed').length};
  }
  getStatuses():Array<{id:string;status:'ready'|'loading'|'failed'}> {
    return this.slots.map(slot=>({id:slot.id,status:this.templates.has(modelFor(slot.id))?'ready':this.failures.has(modelFor(slot.id))?'failed':'loading'}));
  }
  audit(){
    this.group.updateMatrixWorld(true);
    return this.slots.map(slot=>{
      const box=new THREE.Box3().setFromObject(slot.root);
      return {id:slot.id,visible:slot.root.visible,height:box.max.y-box.min.y,feet:box.min.y,width:box.max.x-box.min.x,anchor:slot.root.position.toArray(),configuredHeight:this.layout.height};
    });
  }
  /** World-space physical actor bounds, deliberately excluding contact shading. */
  getBodyBounds(side:number):THREE.Box3 {
    this.group.updateMatrixWorld(true);
    const actor=this.slots[side]?.actor;
    return actor?new THREE.Box3().setFromObject(actor):new THREE.Box3();
  }

  private softContactTexture():THREE.CanvasTexture {
    if(this.contactTexture)return this.contactTexture;
    const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
    const context=canvas.getContext('2d')!;
    // Broad feather follows the key light's ground direction; two small lobes
    // concentrate contact beneath the shoes instead of drawing a solid disk.
    const feather=context.createRadialGradient(65,60,2,67,64,59);
    feather.addColorStop(0,'rgba(0,0,0,.28)');feather.addColorStop(.35,'rgba(0,0,0,.18)');feather.addColorStop(1,'rgba(0,0,0,0)');
    context.fillStyle=feather;context.fillRect(0,0,128,128);
    [44,84].forEach(x=>{
      const sole=context.createRadialGradient(x,61,1,x,64,25);
      sole.addColorStop(0,'rgba(0,0,0,.19)');sole.addColorStop(.4,'rgba(0,0,0,.10)');sole.addColorStop(1,'rgba(0,0,0,0)');
      context.fillStyle=sole;context.fillRect(0,0,128,128);
    });
    this.contactTexture=new THREE.CanvasTexture(canvas);this.contactTexture.colorSpace=THREE.SRGBColorSpace;
    return this.contactTexture;
  }

  private clearSlot(slot:Slot):void {
    slot.root.traverse(node=>{
      if(!(node instanceof THREE.Mesh))return;
      if(this.ownedGeometries.delete(node.geometry))node.geometry.dispose();
      const materials=Array.isArray(node.material)?node.material:[node.material];
      materials.forEach(m=>{if(this.ownedMaterials.delete(m))m.dispose();});
    });
    slot.root.clear();slot.actor=undefined;
  }
  private disposeTemplate(gltf:GLTF):void {
    const textures=new Set<THREE.Texture>();
    gltf.scene.traverse(node=>{
      if(!(node instanceof THREE.Mesh))return;
      node.geometry.dispose();
      (Array.isArray(node.material)?node.material:[node.material]).forEach(m=>{
        Object.values(m).forEach(value=>{if(value instanceof THREE.Texture)textures.add(value);});m.dispose();
      });
    });
    textures.forEach(texture=>texture.dispose());
  }
  dispose():void {
    this.disposed=true;this.slots.forEach(s=>this.clearSlot(s));
    this.templates.forEach(gltf=>this.disposeTemplate(gltf));this.templates.clear();
    this.contactTexture?.dispose();this.contactTexture=undefined;
    this.group.removeFromParent();this.group.clear();
  }
}
