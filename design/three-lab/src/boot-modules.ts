import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { gunmetal,type BootLook } from './boot-look';

type Point = [number,number,number];
type Pair = [number,number];
const v = (p:Point) => new T.Vector3(...p);
const moduleCodes = ['C-37','C-19','C-16','C-09','C-06','C-08','C-31','C-03'];
const letters = ['FEED COIL','DUAL CELL','GEAR DRIVE','BUS SPLIT','PROBE','SERVO','CACHE','STEP DRIVE'];

export function bootWorkshop(look:BootLook) {
  function alloy(color:number, metalness:number, roughness:number) {
    return new T.MeshStandardMaterial({color,metalness,roughness});
  }
  const shell=gunmetal(look,0x333535,.64,.0025),bright=gunmetal(look,0x44484a,.52,.001,'turned');
  const black=gunmetal(look,0x181a1b,.81,.002),copper=alloy(0xd49a77,.96,.49);
  const cap=gunmetal(look,0x262829,.55,.0016),red=alloy(0x512a2c,.34,.68);
  const wire=alloy(0x1c2227,.12,.57), pcb=alloy(0x29423e,.32,.47);
  const amber=new T.MeshBasicMaterial({color:0xf5a557});
  look.finish(red,'case',.003);look.finish(copper,'turned',.0008);
  const atlas=document.createElement('canvas');atlas.width=256;atlas.height=512;
  const ink=atlas.getContext('2d')!;
  moduleCodes.forEach((code,i)=>{
    const y=i*64;
    ink.fillStyle='#30383c';ink.fillRect(0,y,256,64);
    ink.fillStyle='#c1c7c2';ink.font='bold 32px monospace';ink.fillText(code,10,y+34);
    ink.fillStyle='#b2aba0';ink.font='15px monospace';ink.fillText(letters[i],11,y+55);
    for(let j=0;j<13;j++) ink.fillRect(165+j*6,y+10,1+j%3,39);
  });
  const texture=new T.CanvasTexture(atlas);texture.colorSpace=T.SRGBColorSpace;
  const nameplate=new T.MeshStandardMaterial({map:texture,metalness:.35,roughness:.5});

  // Each cartridge is rigid. Bake its screws, traces, rails and connectors into
  // material batches once, so the exchange moves a handful of draw calls.
  function build(kind:number) {
    const batches=new Map<T.Material,T.BufferGeometry[]>();
    function add(g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number,rx=0,ry=0,rz=0) {
      g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);
      if(g.index) {const plain=g.toNonIndexed();g.dispose();g=plain;}
      let group=batches.get(m);if(!group){group=[];batches.set(m,group);}group.push(g);
    }
    function block(m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,r=.034,rz=0) {
      add(new RoundedBoxGeometry(w,h,d,1,Math.min(r,w/4,h/4,d/4)),m,x,y,z,0,0,rz);
    }
    function plate(m:T.Material,outline:Pair[],z:number,d:number) {
      const s=new T.Shape(outline.map(p=>new T.Vector2(...p)));
      add(new T.ExtrudeGeometry(s,{depth:d,bevelThickness:.018,bevelSize:.022,bevelSegments:1}),m,0,0,z);
    }
    function drum(m:T.Material,x:number,y:number,z:number,r:number,len:number,axis:'x'|'y'|'z'='z',sides=24) {
      add(new T.CylinderGeometry(r,r,len,sides),m,x,y,z,axis==='z'?Math.PI/2:0,0,axis==='x'?Math.PI/2:0);
    }
    function ring(m:T.Material,x:number,y:number,z:number,r:number,tube:number,axis:'y'|'z'='z') {
      add(new T.TorusGeometry(r,tube,6,32),m,x,y,z,axis==='y'?Math.PI/2:0);
    }
    function loom(points:Point[],r:number,m=wire) {
      add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v)),18,r,6,false),m,0,0,0);
    }
    function bolt(x:number,y:number,z:number) {
      drum(black,x,y,z,.069,.03);drum(bright,x,y,z+.023,.044,.028,'z',6);
      drum(black,x,y,z+.04,.018,.008,'z',6);
    }
    function board(x:number,y:number,z:number) {
      block(pcb,x,y,z,.43,.28,.042);
      block(black,x-.03,y,z+.036,.13,.12,.04);
      for(let j=0;j<4;j++) for(const side of [-1,1])
        block(bright,x-.081+j*.032,y+side*.082,z+.032,.016,.04,.018);
      for(let j=0;j<3;j++) block(copper,x+.12,y-.09+j*.066,z+.031,.059,.025,.024);
      for(let j=0;j<3;j++){
        block(bright,x-.18,y-.07+j*.06,z+.028,.054,.018,.013);
        block(copper,x-.124,y-.07+j*.06,z+.023,.055,.009,.008);
      }
      block(amber,x+.16,y+.092,z+.034,.03,.019,.019);
    }
    // A common keyed foot makes the mechanical exchange readable across eight bodies.
    for(const x of [-.23,0,.23]) {
      const profile=[[0,-.326],[.037,-.326],[.064,-.289],[.064,-.083],[.054,-.07],
        [.054,-.046],[.066,-.033],[.066,.061],[0,.061]];
      add(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),32),copper,x,0,0);
      drum(black,x,.035,0,.104,.07,'y');ring(bright,x,.008,0,.089,.014,'y');
    }
    block(bright,0,.11,0,.77,.18,.44);
    block(black,0,.28,0,.88,.18,.52);
    const tag=new T.PlaneGeometry(.45,.13);
    const uv=tag.getAttribute('uv');
    for(let j=0;j<uv.count;j++)uv.setY(j,(7-kind+uv.getY(j))/8);
    add(tag,nameplate,0,.28,.268);

    switch(kind) {
      case 0: { // C37: a continuous winding and two laminated cheeks.
        drum(black,0,.97,0,.36,1.14,'x');
        const winding:Point[]=[];
        for(let j=0;j<=180;j++) {
          const a=j/180*11*2*Math.PI;
          winding.push([-.48+j/180*.96,.97+Math.cos(a)*.337,Math.sin(a)*.337]);
        }
        add(new T.TubeGeometry(new T.CatmullRomCurve3(winding.map(v)),220,.044,7,false),copper,0,0,0);
        for(const x of [-.61,.61]) {
          block(shell,x,.91,0,.22,.99,.8,.075);
          block(bright,x,1.38,0,.26,.095,.63);
          for(const y of [.57,1.24])bolt(x,y,.407);
        }
        block(black,0,.45,0,1.43,.19,.63);
        // Open upper tie bar and angled cap plates hold the bobbin at both ends.
        block(shell,0,1.41,-.16,1.38,.085,.13);
        for(const x of [-.61,.61]) {
          block(bright,x,.92,.411,.155,.293,.027);
          for(const y of [.85,.91,.97])block(black,x,y,.43,.11,.016,.011);
        }
        block(red,-.1,.45,.325,.45,.057,.024);
        loom([[.48,1.21,.19],[.78,1.25,.13],[.83,.58,.16],[.48,.43,.24]],.047);
        break;
      }
      case 1: { // C19: twin power cells, strapped barrels and an external bus.
        for(const y of [.7,1.38]) {
          drum(shell,0,y,0,.308,1.06,'x');
          for(const x of [-.54,-.37,.42,.55])drum(x<-.45||x>.5?bright:black,x,y,0,.326,.088,'x');
          block(red,.09,y,.3,.31,.065,.018);
        }
        loom([[-.58,.67,.05],[-.82,.7,.07],[-.82,1.39,.07],[-.58,1.4,.06]],.066,copper);
        block(black,.65,.93,.03,.21,1.04,.37);
        for(const y of [.7,1.38]){
          block(black,.075,y-.12,.276,.49,.058,.031);
          for(let j=0;j<5;j++)block(bright,-.14+j*.068,y-.118,.298,.031,.022,.018);
        }
        loom([[.57,1.35,.16],[.72,1.26,.2],[.74,.64,.21],[.42,.47,.22]],.029,red);
        board(.22,.42,.21);
        break;
      }
      case 2: { // C16: open reduction gearbox, two unequal toothed wheels and belt.
        plate(shell,[[-.77,.4],[-.77,1.33],[-.48,1.65],[.56,1.65],[.78,1.37],[.71,.44]],-.23,.27);
        for(const [x,y,r] of [[-.32,1.02,.4],[.42,1.16,.31]]) {
          drum(black,x,y,.11,r+.042,.16);
          drum(bright,x,y,.2,r-.04,.08);
          for(let j=0;j<16;j++) {
            const a=j*Math.PI/8;
            block(bright,x+Math.sin(a)*r,y+Math.cos(a)*r,.21,.082,.1,.09,.01,-a);
          }
          drum(shell,x,y,.27,r*.63,.085);bolt(x,y,.33);
          for(let j=0;j<5;j++){
            const a=j*Math.PI*.4;
            drum(black,x+Math.sin(a)*r*.39,y+Math.cos(a)*r*.39,.318,.043,.016);
          }
        }
        loom([[-.69,.61,.15],[-.67,.45,.21],[.21,.52,.21],[.71,.87,.16]],.053);
        board(.22,1.48,.09);break;
      }
      case 3: { // C09: split sockets with two dense gold contact arrays.
        block(shell,.38,.98,0,.31,1.32,.35);
        block(copper,-.23,.97,-.02,.12,1.18,.19);
        for(const y of [.55,1.47]){
          block(bright,0,y,.05,1.19,.42,.48,.09);
          block(black,0,y,.302,.89,.27,.075,.05);
          for(let j=0;j<10;j++)for(const dy of [-.048,.048])drum(copper,-.34+j*.075,y+dy,.35,.023,.028);
          for(const x of [-.51,.51])bolt(x,y,.307);
        }
        board(.08,1.03,.14);
        loom([[.49,.58,.19],[.73,.68,.19],[.73,1.34,.16],[.49,1.44,.17]],.037,copper);
        break;
      }
      case 4: { // C06: offset tuning fork and three ceramic insulating discs.
        plate(shell,[[-.59,.38],[-.57,.78],[-.26,.98],[.39,.97],[.53,.74],[.41,.37]],-.21,.38);
        board(-.14,.66,.2);
        drum(bright,.23,1.4,0,.11,.97,'y');
        for(const y of [1.03,1.19,1.35])drum(red,.23,y,0,.245,.115,'y');
        for(const x of [.12,.34]) {
          block(bright,x,1.9,0,.07,.52,.12);
          block(shell,x,1.67,0,.1,.12,.16);
        }
        for(const [x,y] of [[-.43,.5],[-.4,.76],[.34,.52]])bolt(x,y,.194);
        block(black,.27,.66,.2,.19,.18,.044);
        for(const x of [.21,.27,.33])drum(copper,x,.66,.232,.016,.028);
        loom([[-.37,.8,.17],[-.48,1.04,.06],[-.14,1.43,-.06],[.13,1.57,0]],.038);
        break;
      }
      case 5: { // C08: four separate knuckle blocks and a forked hydraulic yoke.
        block(shell,0,.78,0,1.46,.69,.66,.1);
        for(let j=0;j<4;j++){
          const x=-.54+j*.36;
          drum(bright,x,1.11,0,.11,.47,'y');block(cap,x,1.39,0,.315,.39,.5,.069);
          block(red,x,1.47,.254,.16,.043,.019);
        }
        for(const x of [-.55,.55])bolt(x,.78,.34);
        plate(shell,[[-.51,.88],[-.36,1.05],[.52,1.05],[.46,.92],[-.19,.86]],.336,.046);
        for(let j=0;j<6;j++)block(black,-.29+j*.095,.69,.34,.049,.14,.029,.008,-.3);
        loom([[-.62,.51,-.12],[-.83,.68,.02],[-.83,1.12,.02],[-.56,1.24,.08]],.062);
        break;
      }
      case 6: { // C31: staggered memory cards in a sloping, open-sided cage.
        for(const x of [-.58,.58])block(shell,x,.99,-.04,.17,1.24,.71);
        for(let j=0;j<3;j++){
          const y=.58+j*.34;
          block(black,0,y,-.02,1.15,.12,.63);block(pcb,0,y+.05,.16,1.01,.064,.75);
          for(let k=0;k<12;k++)block(copper,-.44+k*.08,y+.052,.542,.043,.05,.025);
        }
        block(cap,0,1.54,0,1.35,.17,.82,.057);
        for(let j=0;j<5;j++) block(black,-.25+j*.125,1.54,.414,.06,.061,.02);
        for(const x of [-.57,.57])bolt(x,1.35,.34);
        break;
      }
      case 7: { // C03: offset pivots and diagonal links of a step drive.
        for(const y of [.57,1.48])block(shell,0,y,0,1.51,.23,.49);
        block(bright,0,1.02,0,.2,1.48,.23,.044,-.83);
        block(black,-.01,1.02,.16,.1,1.27,.115,.026,-.83);
        for(const [x,y] of [[-.58,.58],[.57,1.46]]){
          drum(black,x,y,.19,.225,.17);drum(bright,x,y,.294,.17,.075);bolt(x,y,.347);
        }
        for(const x of [-.28,0,.28])block(cap,x,1.47,.253,.14,.037,.018);
        loom([[-.68,1.47,0],[-.82,1.25,.07],[-.58,.91,.12],[.56,.62,.1]],.042,copper);
        break;
      }
    }
    const body=new T.Group();
    batches.forEach((geometries,material)=>{
      const merged=mergeGeometries(geometries)!;
      body.add(new T.Mesh(merged,material));geometries.forEach(g=>g.dispose());
    });
    return body;
  }
  return {build,texture};
}
