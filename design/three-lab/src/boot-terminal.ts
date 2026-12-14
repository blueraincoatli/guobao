import * as T from 'three';
export { WebGLRenderer } from 'three';
export { loadBootLook } from './boot-look';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { gunmetal, type BootLook } from './boot-look';
import { serviceLights } from './boot-lighting';
import { bootLens } from './boot-lens';
import { workshopEnvironment } from './workshop-environment';
import { bootWorkshop } from './boot-modules';

// The panel is machined in XY. Positive Z faces the camera.
type Outline = [number, number][];
const housing: Outline = [
  [-3.8,-1.32],[-3.22,-1.9],[1.78,-1.9],[2.02,-1.66],[3.14,-1.66],
  [3.8,-1],[3.8,1.26],[3.31,1.75],[-1.75,1.75],[-2,1.53],[-3.36,1.53],[-3.8,1.09]
];
const glass: Outline = [
  [-3.12,-.81],[-2.86,-1.07],[2.29,-1.07],[2.79,-.57],[2.79,.87],
  [2.56,1.1],[-1.89,1.1],[-2.06,.94],[-2.92,.94],[-3.12,.74]
];
const lockTimes = [1.94,2.84,3.85,4.92];
const faultWeights = [.77,.32,.94,.46];
const smooth = T.MathUtils.smoothstep;
const vec = (x:number,y:number,z:number) => new T.Vector3(x,y,z);
function opticalFault(elapsed:number) {
  return smooth(elapsed,0,.042)*(1-smooth(elapsed,.069,.34));
}

export function bootTerminal(renderer:T.WebGLRenderer,lookdev:BootLook) {
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const scene = new T.Scene();
  scene.background = new T.Color(0x090d12);
  scene.fog = new T.FogExp2(0x0c141c,.024);
  const fallback=lookdev.sky?null:workshopEnvironment(renderer);
  scene.environment=lookdev.sky??fallback!.texture;
  scene.environmentIntensity=.35;
  if(lookdev.sky){
    scene.background=lookdev.sky;scene.backgroundRotation.copy(scene.environmentRotation);
    scene.backgroundIntensity=.044;scene.backgroundBlurriness=.075;
  }
  const lens=bootLens(renderer);
  const camera = new T.PerspectiveCamera(37,1,.1,70);
  const rig = new T.Group();
  scene.add(rig);
  const metal = (color:number, metalness=.48, roughness=.36) =>
    new T.MeshStandardMaterial({color, metalness, roughness});
  const enamel=gunmetal(lookdev,0x333535,.65,.0021),brass=metal(0xc58b66,.97,.6);
  const steel=gunmetal(lookdev,0x414447,.48,.001,'turned');
  const frame=gunmetal(lookdev,0x242627,.57,.0024),rubber=metal(0x101317,.04,.72);
  const dark=gunmetal(lookdev,0x181a1c,.78,.0018);
  const cover=gunmetal(lookdev,0x28292a,.49,.0019);
  let seed=39;
  lookdev.finish(brass,'turned',.0011);
  const mint = new T.MeshBasicMaterial({color:0x97f8d8});
  const amber = new T.MeshBasicMaterial({color:0xf8be4b});
  mint.color.multiplyScalar(2.8);amber.color.multiplyScalar(3.2);
  const cube = new RoundedBoxGeometry(1,1,1,1,.045);
  const barrel = new T.CylinderGeometry(1,1,1,32);
  barrel.rotateX(Math.PI/2);
  function piece(parent:T.Object3D, geometry:T.BufferGeometry, material:T.Material,
    x:number,y:number,z:number,w=1,h=1,d=1) {
    const mesh = new T.Mesh(geometry,material);
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    parent.add(mesh);
    return mesh;
  }
  const box = (parent:T.Object3D, mat:T.Material,x:number,y:number,z:number,w:number,h:number,d:number) =>
    piece(parent,cube,mat,x,y,z,w,h,d);
  const disk = (parent:T.Object3D, mat:T.Material,x:number,y:number,z:number,r:number,depth:number) =>
    piece(parent,barrel,mat,x,y,z,r,r,depth);
  function shape(points:Outline) {
    return new T.Shape(points.map(([x,y]) => new T.Vector2(x,y)));
  }
  function plate(points:Outline, mat:T.Material,z:number,depth:number,scale=1) {
    const g = new T.ExtrudeGeometry(shape(points),{depth,bevelThickness:.038,bevelSize:.04,bevelSegments:3});
    return piece(rig,g,mat,0,0,z,scale,scale,1);
  }
  function cable(points:T.Vector3[],radius:number,mat:T.Material) {
    const curve = new T.CatmullRomCurve3(points);
    piece(rig,new T.TubeGeometry(curve,28,radius,7,false),mat,0,0,0);
  }
  plate(housing,dark,-.69,.5,1.04);
  plate(housing,steel,-.21,.11,1.018);
  plate(housing,enamel,-.09,.26);
  plate(glass,rubber,.18,.1,1.11);
  plate(glass,steel,.26,.035,1.055);
  plate(glass,dark,.31,.04,1.025);
  // Independent stepped armour panels. Narrow gaps expose the darker chassis.
  plate([[-3.66,.93],[-3.28,1.38],[-2.12,1.38],[-2.38,1.16],[-3.12,1.15],[-3.48,.8]],cover,.19,.063);
  plate([[1.29,1.32],[1.58,1.62],[3.19,1.62],[3.54,1.25],[3.06,1.25],[2.92,1.34]],frame,.19,.06);
  plate([[-3.51,-1.11],[-3.14,-1.61],[-1.34,-1.61],[-1.58,-1.38],[-2.95,-1.38],[-3.2,-1.1]],frame,.19,.056);
  plate([[1.97,-1.29],[2.19,-1.51],[3.04,-1.51],[3.55,-.99],[3.28,-.99],[2.95,-1.29]],cover,.19,.049);

  // Stencilled service markings and stripes printed directly onto the faceplate.
  const print = document.createElement('canvas');
  print.width=1024; print.height=488;
  const ink=print.getContext('2d')!;
  ink.fillStyle='#aab4b5'; ink.font='bold 20px monospace';
  ink.fillText('K-04   /   NEURAL SERVICE',310,55);
  ink.font='bold 28px monospace'; ink.fillText('04',932,133);
  for(let i=0;i<7;i++) ink.fillRect(655+i*8,54,3+(i%3),22);
  for(let i=0;i<8;i++){
    ink.beginPath();ink.moveTo(112+i*11,402);ink.lineTo(117+i*11,402);
    ink.lineTo(106+i*11,422);ink.lineTo(101+i*11,422);ink.fill();
  }
  ink.font='bold 13px monospace'; ink.fillText('FIELD REPAIR   //   BUS 04',213,420);
  ink.fillText('12V',933,330);
  // Exposed primer along edges, with a few long scratches following the tool direction.
  const stencil=facePrintPath();
  for(let i=0;i<1350;i++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const x=seed%990,y=(seed>>>12)%484;
    const edge=y<58 || y>394 || x<76 || x>901;
    if(!edge && i%5)continue;
    if(!ink.isPointInPath(stencil,x,y))continue;
    ink.fillStyle=i%4?'#15191b44':'#a7aaab45';
    ink.fillRect(x,y,i%23===0?9:1+i%3,1);
  }
  function facePrintPath() {
    const outline=new Path2D();
    housing.forEach(([x,y],i)=>{
      const u=(x/7.6+.5)*1024,v=(.5-(y+.07)/3.65)*488;
      if(i===0)outline.moveTo(u,v);else outline.lineTo(u,v);
    });
    outline.closePath();return outline;
  }
  const decal=new T.CanvasTexture(print);
  decal.colorSpace=T.SRGBColorSpace;
  piece(rig,new T.PlaneGeometry(7.6,3.65),new T.MeshBasicMaterial({map:decal,transparent:true,depthWrite:false}),0,-.07,.216);
  for(const [x,y] of [[-3.43,1.09],[-3.42,-1.11],[3.38,1.26],[3.37,-.95],[-2.68,-1.58],[1.65,-1.56]]) {
    disk(rig,dark,x,y,.217,.096,.05);
    disk(rig,steel,x,y,.249,.068,.036);
    box(rig,rubber,x,y,.27,.089,.017,.012).rotation.z=.55;
  }
  for(let i=0;i<7;i++) box(rig,rubber,3.24,.48-i*.122,.218,.43,.048,.047);
  for(let i=0;i<4;i++) box(rig,i===3?amber:mint,2.1+i*.18,-1.33,.227,.11,.055,.04);
  const workshop=bootWorkshop(lookdev);
  const hex=new T.CylinderGeometry(1,1,1,8);hex.rotateX(Math.PI/2);
  const bore=new T.CylinderGeometry(.74,.5,.19,32,1,true);bore.rotateX(Math.PI/2);
  const boreWall=brass.clone();boreWall.side=T.DoubleSide;
  const bezel=new T.TorusGeometry(.77,.06,6,32);
  for(const side of [-1,1]){
    const port=new T.Group();rig.add(port);port.position.set(side*4.08,-.14,-.17);
    piece(port,hex,dark,0,0,-.19,.99,1.07,.41);
    piece(port,hex,frame,0,0,.03,.92,.98,.24);
    disk(port,rubber,0,0,.155,.77,.06);
    piece(port,bore,boreWall,0,0,.22);
    piece(port,bezel,steel,0,0,.32);
    const groove=new T.TorusGeometry(.6,.019,5,48);
    piece(port,groove,dark,0,0,.201);piece(port,groove,brass,0,0,.194,.87,.87,1);
    const ticks=new T.InstancedMesh(cube,brass,40);
    const mark=new T.Object3D();
    for(let j=0;j<ticks.count;j++){
      const a=j*Math.PI*2/ticks.count;
      mark.position.set(.714*Math.sin(a),.714*Math.cos(a),.304);
      mark.scale.set(.016,j%5===0?.087:.039,.016);
      mark.rotation.z=-a;mark.updateMatrix();ticks.setMatrixAt(j,mark.matrix);
    }
    port.add(ticks);
    for(let j=0;j<8;j++) {
      const a=(j+.5)*Math.PI/4;
      disk(port,steel,Math.sin(a)*.83,Math.cos(a)*.85,.185,.058,.055);
      disk(port,rubber,Math.sin(a)*.83,Math.cos(a)*.85,.218,.026,.019);
    }
    for(let j=0;j<3;j++) {
      const a=j*2*Math.PI/3;
      disk(port,frame,.28*Math.sin(a),.28*Math.cos(a),.18,.122,.09);
      disk(port,brass,.28*Math.sin(a),.28*Math.cos(a),.231,.088,.031);
      disk(port,dark,.28*Math.sin(a),.28*Math.cos(a),.25,.047,.015);
    }
    for(let j=0;j<4;j++) cable([vec(side*(3.77+j*.075),-.91,-.32),vec(side*(3.93+j*.13),-1.45,-.49),
      vec(side*(4.85+j*.12),-1.65,-.64),vec(side*(5.24+j*.13),-2.44,-.68),vec(side*(5.58+j*.15),-4.1,-1.34)],.045,j===2?brass:rubber);
  }
  const jackRim=new T.TorusGeometry(.078,.027,6,16);
  jackRim.rotateX(-Math.PI/2);
  const docks=lockTimes.map((at,i)=>{
    const side=i%2?1:-1, upper=i<2;
    const dock=new T.Group();rig.add(dock);
    dock.position.set(side*1.93,upper?1.64:-1.77,-.13);
    dock.rotation.z=upper?0:Math.PI;
    const outboard=upper?side:-side;
    for(const x of [-.56,.56]){
      box(dock,steel,x,.21,-.12,.12,.76,.42);
      box(dock,dark,x,.62,-.2,.095,.32,.2);
      disk(dock,steel,x,.19,.109,.063,.055);
    }
    box(dock,frame,0,-.03,.04,1.32,.36,.56);
    box(dock,rubber,0,.15,.01,.89,.065,.45);
    for(const x of [-.23,0,.23]){
      piece(dock,jackRim,brass,x,.19,0);
      box(dock,dark,x,.176,0,.115,.018,.122);
    }
    const led=box(dock,amber,0,-.026,.33,.46,.037,.02);
    const parkedX=outboard*2.11;
    box(dock,dark,parkedX,-.01,-.62,1.15,.38,.57);
    box(dock,frame,parkedX,-.065,-.325,.87,.17,.071);
    for(const x of [-.46,.46])box(dock,steel,parkedX+x,.24,-.67,.09,.47,.34);
    box(dock,frame,parkedX*.5,.08,-.86,2.7,.19,.22);
    const rejected=workshop.build(4+i), accepted=workshop.build(i);
    dock.add(rejected,accepted);
    return {at,parkedX,rejected,accepted,led};
  });
  // Rear mounting rails, wire looms and distant banks give the fly-by parallax.
  for(const y of [-1.02,1.09]) {
    box(rig,frame,0,y,-1.27,16,.19,.24);
    for(let x=-7;x<=7;x+=2) box(rig,steel,x,y,-1.15,.11,.27,.17);
  }
  for(let i=0;i<6;i++) cable([vec(-16,3.9+i*.11,-2.6),vec(-6.5,2.6+i*.11,-2),vec(-3,2.3+i*.1,-1.8),
    vec(.7,2.56+i*.1,-1.9),vec(3.8,2.4+i*.1,-2.3),vec(8.5,3.35+i*.13,-2.5),vec(16,3.6+i*.13,-2.5)],.04,i===2?brass:dark);
  // Service gantry in front of the foundry panorama. Fixtures have real housings and light falloff.
  const backdrop=lookdev.backplate
    ? piece(scene,new T.PlaneGeometry(42,23.625),new T.MeshBasicMaterial({
      map:lookdev.backplate,color:0x768394,fog:false
    }),0,-.3,-12)
    : null;
  for(const x of [-6,6]){
    box(scene,dark,x,0,-3.7,.32,52,.55);
    box(scene,frame,x,2.8,-3.5,1.12,.18,.42);
    box(scene,x<0?amber:mint,x,2.72,-3.32,.88,.043,.045);
  }
  for(const side of [-1,1]){
    box(rig,dark,side*5.96,-17,-1.56,.85,38,.73);
    box(rig,frame,side*5.96,-4.12,-1.42,1.14,.55,.54);
    for(const y of [-1.02,1.09,-4.12])
      for(const x of [-.32,.32])disk(rig,steel,side*5.96+x,y,-1.11,.07,.1);
  }
  const lightChase=serviceLights(scene);
  scene.add(new T.HemisphereLight(0xa3bacc,0x3b2b24,.065));
  function lamp(x:number,y:number,z:number,color:number,intensity:number) {
    const light=new T.DirectionalLight(color,intensity);
    light.position.set(x,y,z);scene.add(light);return light;
  }
  const key=lamp(-6,5,1.6,0xffe8d1,3.75);
  key.castShadow=true;key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.25,far:23});
  key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.018;key.shadow.bias=-.00025;
  lamp(4,2,-2,0x89cde5,3.4);
  const taskLight=new T.PointLight(0xff9b54,7,6,2);
  taskLight.position.set(-3.65,3.3,1.18);scene.add(taskLight);
  // Fixed rails, socket contacts and fasteners share primitives. Keep one draw
  // per finish/geometry, including in the shadow pass. Cartridge geometry is unique.
  const hardware=new Map<string,T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>[]>();
  scene.updateMatrixWorld(true);
  scene.traverse(node=>{
    if(!(node instanceof T.Mesh) || node instanceof T.InstancedMesh ||
      !(node.material instanceof T.MeshStandardMaterial) || ![cube,barrel,hex].includes(node.geometry))return;
    const id=node.geometry.uuid+node.material.uuid;
    const group=hardware.get(id);
    if(group)group.push(node);else hardware.set(id,[node]);
  });
  for(const group of hardware.values()){
    if(group.length<3)continue;
    const batch=new T.InstancedMesh(group[0].geometry,group[0].material,group.length);
    group.forEach((mesh,i)=>{batch.setMatrixAt(i,mesh.matrixWorld);mesh.removeFromParent();});
    rig.add(batch);
  }
  // Each lift rides a cross-slide behind its socket. The piston and the wrist
  // span the actual gap to the module throughout withdrawal and alignment.
  function lift(module:T.Group) {
    const carriage=new T.Group();module.parent!.add(carriage);
    carriage.position.z=-1.08;
    box(carriage,frame,0,.07,0,.43,.41,.33);
    const ram=disk(carriage,steel,0,0,0,.067,1);ram.rotation.x=Math.PI/2;
    const wrist=box(carriage,dark,0,0,0,.3,.14,1);
    return ()=>{
      carriage.position.x=module.position.x;
      const height=module.position.y+.53;
      ram.position.y=(height+.2)/2;ram.scale.z=height-.2;
      wrist.position.y=height;wrist.scale.z=module.position.z-.17-carriage.position.z;
      wrist.position.z=wrist.scale.z/2;
    };
  }
  const lifts=docks.flatMap(dock=>[lift(dock.accepted),lift(dock.rejected)]);
  rig.traverse(node=>{
    if(node instanceof T.Mesh && node.material instanceof T.MeshStandardMaterial){
      node.castShadow=true;node.receiveShadow=true;
    }
  });
  const display = document.createElement('canvas');
  display.width=384;display.height=144;
  const ctx=display.getContext('2d')!;
  const map=new T.CanvasTexture(display);
  map.colorSpace=T.SRGBColorSpace;
  map.minFilter=T.NearestFilter;map.magFilter=T.NearestFilter;map.generateMipmaps=false;
  const screen=new T.ShaderMaterial({
    uniforms:{panel:{value:map}, time:{value:0},fault:{value:0}},
    vertexShader:`varying vec2 st;
      void main(){st=(position.xy-vec2(-3.12,-1.07))/vec2(5.91,2.17);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D panel; uniform float time,fault; varying vec2 st;
      void main(){vec2 uv=st;
        float band=step(.68,fract(sin(floor(uv.y*19.)*4.3+floor(time*16.))*437.5));
        uv.x+=fault*band*.026;
        vec3 c=texture2D(panel,uv).rgb;
        c.r=texture2D(panel,uv+vec2(fault*.011,0.)).r;
        vec3 phosphor=(texture2D(panel,uv+vec2(.004,0.)).rgb+
          texture2D(panel,uv-vec2(.004,0.)).rgb+
          texture2D(panel,uv+vec2(0.,.012)).rgb+texture2D(panel,uv-vec2(0.,.012)).rgb)*.052;
        float scan=.95+.05*cos(uv.y*144.*3.14159);
        float sheen=.065*exp(-abs(uv.x-.32*uv.y-.73)*11.);
        gl_FragColor=vec4((c*scan+phosphor)*1.85+vec3(.55,.87,.8)*sheen*.32,1.);
      }`
  });
  const displayFace=new T.ShapeGeometry(shape(glass));
  piece(rig,displayFace,screen,0,0,.396);
  piece(rig,displayFace,new T.MeshPhysicalMaterial({color:0x141c1b,roughness:.18,metalness:.1,
    clearcoat:1,clearcoatRoughness:.13,transparent:true,opacity:.12,depthWrite:false}),0,0,.406);
  function drawPanel(t:number,locked:number) {
    ctx.fillStyle='#0c191d';ctx.fillRect(0,0,384,144);
    ctx.fillStyle='#20403d';
    for(let y=8;y<144;y+=8) for(let x=4;x<384;x+=8)ctx.fillRect(x,y,1,1);
    ctx.fillStyle='#91c8bb'; ctx.font='bold 8px monospace';
    ctx.fillText('NEURAL  /  ROM',27,27);ctx.fillText('BUS   0'+locked+' / 04',276,27);
    ctx.fillStyle='#51776a';ctx.fillRect(25,33,332,1);
    const alphabet='析断接校核码失格';
    for(let i=0;i<4;i++) {
      const fixed=i<locked;
      ctx.save();ctx.translate(35+i*79,101);ctx.transform(1,0,-.09,1,0,0);
      ctx.font='60px Guobao, "Microsoft YaHei", sans-serif';
      ctx.fillStyle=fixed?'#edff9a':'#65bcae';
      const ch=fixed?'义体过保'[i]:alphabet[(Math.floor(t*4)+3*i)%alphabet.length];
      ctx.fillText(ch,0,0);ctx.restore();
      ctx.fillStyle=fixed?'#d8ed89':'#446963';ctx.fillRect(30+i*78,111,68,2);
    }
    ctx.fillStyle='#b2dbbf';ctx.font='8px monospace';
    const code=['C-37','C-19','C-16','C-09'][locked];
    ctx.fillText(locked===4?'SERVICE LOG  /  WARRANTY EXPIRED':'SERVICE LOG  /  TEST '+code,28,128);
    map.needsUpdate=true;
  }
  const path=new T.CatmullRomCurve3([vec(-4.47,4.28,3.69),vec(-3.1,3.2,4.85),
    vec(.74,2.64,6.13),vec(2.4,1.2,8.65),vec(1.73,.7,11.38)]);
  const target=new T.CatmullRomCurve3([vec(-1.99,2.95,-.02),vec(-1.71,2.3,0),
    vec(.15,1.27,0),vec(.55,-.34,0),vec(0,-.07,0)]);
  const look=new T.Vector3();
  const contactFocus=vec(-1.93,2.5,.19),focusPoint=new T.Vector3(),axis=new T.Vector3();
  let lastPaint=-1, lastLock=-1,lastShadowLock=-1;
  return {
    render(t:number,width:number,height:number) {
      const progress=smooth(t,0,5.35);
      const locked=lockTimes.filter(at=>t>=at).length;
      const tick=Math.floor(t*8);
      if(tick!==lastPaint || locked!==lastLock) {drawPanel(t,locked);lastPaint=tick;lastLock=locked;}
      let fault=0;
      let eyeFault=.35*opticalFault(t-lockTimes[3]-.08);
      docks.forEach(({at,parkedX,rejected,accepted,led},index)=>{
        const phase=t-at;
        const probe=smooth(phase,-1.73,-1.46);
        const withdraw=smooth(phase,-1.22,-.94), park=smooth(phase,-.96,-.49);
        rejected.position.set(parkedX*park,.34*(1-probe)+.77*withdraw-.63*park,-.61*park);
        const align=smooth(phase,-.78,-.4), insert=smooth(phase,-.41,0);
        accepted.position.set(-parkedX*.48*(1-align),1.98-.98*align-insert,-.83*(1-align));
        accepted.rotation.y=.38*Math.sign(parkedX)*(1-align);
        led.material=phase>=0?mint:phase< -1.46?dark:amber;
        fault=Math.max(fault,1-smooth(Math.abs(phase),0,.19),.86*(1-smooth(Math.abs(phase+1.43),0,.21)));
        eyeFault=Math.max(eyeFault,faultWeights[index]*opticalFault(phase+1.46));
      });
      lifts.forEach(update=>update());
      lightChase(t);
      // 最后一枚模块锁定后，让左侧检修灯的暖光停在铜件上。
      taskLight.intensity=7+14*smooth(t,lockTimes[3],5.65);
      screen.uniforms.time.value=t;screen.uniforms.fault.value=fault;
      camera.aspect=width/height;
      path.getPointAt(progress,camera.position);
      target.getPointAt(progress,look);
      // Widen the lens for portrait without increasing the distance through the fog.
      const halfWidth=T.MathUtils.lerp(1.94,4.58,progress);
      camera.zoom=Math.min(1,camera.aspect*camera.position.distanceTo(look)*Math.tan(T.MathUtils.degToRad(18.5))/halfWidth);
      if(backdrop)backdrop.scale.setScalar(Math.max(1,1.1/camera.zoom,camera.aspect/1.85));
      camera.up.set(.11*(1-progress),1,0);
      camera.lookAt(look);camera.updateProjectionMatrix();
      // The key casts the fixed mechanical shadows. The travelling area lights
      // affect direct illumination and specular response independently.
      renderer.shadowMap.autoUpdate=t<lockTimes[3] || locked!==lastShadowLock;
      lastShadowLock=locked;
      focusPoint.copy(contactFocus).lerp(look,smooth(t,1.96,3.45));
      focusPoint.z+=.396*smooth(t,3.45,5.2);
      const focusDistance=focusPoint.sub(camera.position).dot(camera.getWorldDirection(axis));
      lens.draw(scene,camera,focusDistance,progress,t,eyeFault);
    },
    dispose() {
      const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>();
      scene.traverse(node=>{
        if(node instanceof T.InstancedMesh)node.dispose();
        if(node instanceof T.Mesh){geometries.add(node.geometry);materials.add(node.material);}
      });
      geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
      key.shadow.dispose();workshop.texture.dispose();fallback?.dispose();lens.dispose();decal.dispose();map.dispose();
    }
  };
}
