'use strict';
const fs=require('node:fs'),path=require('node:path');
const previous=path.resolve(__dirname,'../art/cards-v2'),directory=path.resolve(__dirname,'../art/cards-v3');fs.mkdirSync(path.join(directory,'masters'),{recursive:true});
const designs=JSON.parse(fs.readFileSync(path.join(previous,'designs.json'),'utf8'));
const electronics={
 c01:'A recessed rectangular multi-pin service port, two short red/black power leads seated in real ferrules, and a neatly clipped blue flat sensor ribbon along the carriage.',
 c02:'An exposed crescent PCB at the elbow, one circular keyed data port and a pale-blue ribbon following the joint under two metal clips.',
 c03:'Two square mini data sockets beside the cam, orange and teal signal wires routed along the Z-links with joint service loops and clear strain reliefs.',
 c04:'A three-phase cable bundle in three insulated colors connected to a side terminal block, a separate small multi-pin encoder socket and an exposed dark PCB under a frosted cap.',
 c05:'Two different keyed power/data ports with visible gold contacts, a transparent-insulated cyan service cable and a tightly clipped red/black feed pair.',
 c06:'A tiny populated PCB at the probe foot, a small locking round data plug, and three fine blue/white/magenta wires seated in a visible terminal strip.',
 c07:'A recessed six-pin strain-sensor socket, a small dark sensor board under the guard and two thin orange/black wires clipped along the bracket.',
 c08:'A rear locking 12-pin socket, two clearly ELECTRICAL braided power cables instead of only hydraulic hoses, and a flat blue encoder ribbon loop at one pivot.',
 c09:'Dense exposed gold pin arrays in both sockets, a small dark distribution PCB between them and three separately clipped orange/teal/black jumper wires.',
 c10:'A small pressure-sensor circuit board, two keyed miniature electronic sockets and a slim red/blue sensor wire harness attached to the valve with visible terminal pins.',
 c11:'Two round locking sensor connectors, an exposed transverse populated control PCB and an orange/black cable harness with service loops behind the piston heads.',
 c12:'A clearly visible three-position terminal block, two different shielded data sockets, and red/black heavy power wires alongside a thin cyan ribbon.',
 c13:'A small tuning PCB bridging the coils, two tiny microcoax sockets and thin violet/white signal cables connecting the coil ends through real solder lugs.',
 c14:'Each of the TWO arms ends in a clearly different dense multi-pin electrical socket; exposed blue/orange ribbon harness follows the joints into a central dark controller PCB.',
 c15:'THREE distinct electrical connector standards with clearly visible contacts, several colored wires visibly terminating in a central terminal strip behind the frosted cover, one external clipped flat ribbon.',
 c16:'A large rear power connector, a separate encoder multi-pin port, and two thick red/black electrical harnesses with strain reliefs along the armored cradle.',
 c17:'A small shielded control socket, a visible dark control PCB behind the cold cutter, and short yellow/black heat-sensor electrical leads attached with ceramic terminals.',
 c18:'THREE distinct keyed electronic plug heads with exposed gold contacts, blue/white/orange cable bundles running into each arm, and an open central PCB crescent.',
 c19:'Separate red/black electrical leads, two different keyed power/data sockets, a clearly visible BMS circuit board and small balancing wires between the two battery cells.',
 c20:'Three small microcoax sockets with metallic collars, thin teal/violet antenna wires leading into a visible dark RF board under the lower clear cover.',
 c21:'One rectangular multi-pin control port, a compact position-sensor circuit board and two flat orange/blue ribbon cables routed along the triangle with clips.',
 c22:'Three separate colored encoder cable branches running to one large locking multipin service port, a compact side PCB and tidy red/black power leads.',
 c23:'A prominent array of DIFFERENT keyed round, rectangular and miniature sockets, a clearly populated dark circuit board and TWO separate curling ribbon cables with visible pin terminations.',
 c24:'A ceramic two-pole electrical terminal block, a separate small round data connector and a short clipped turquoise/black wiring pair beside a visible sensor PCB.',
 c25:'Several tiny exposed board-to-board sockets around the opening, a short orange flex ribbon linking two sliding petals and a visible populated controller PCB around the removable chip.',
 c26:'A shielded electronic grounding connector, two small diagnostic sockets on the underside, and a braided teal/black wiring harness clipped behind the plate.',
 c27:'Visible exposed circuit boards at two joints, distinct locking multi-pin control sockets, and a colorful orange/blue electrical cable harness looping correctly around moving joints.',
 c28:'Four separately terminated orange/black capacitor leads, a small interlock circuit board and two multi-pin diagnostic ports around the SHUT cold drum.',
 c29:'Twin round sensor plugs, a miniature exposed measurement PCB and two violet/cyan shielded cables routed with clips between the unequal sensor discs.',
 c30:'A small ceramic oscillator PCB between the fork bases, two different microcoax sockets and thin blue/black tuning wires with visible contacts.',
 c31:'A clearly exposed row of gold memory edge contacts, two small keyed service sockets and a short orange flat ribbon emerging from the cartridge.',
 c32:'Two armored multi-pin electronic sockets along the underside, a wide clipped braided grounding cable and a small blue/white signal harness between armor layers.',
 c33:'Two keyed salvage input sockets, a dark visible controller PCB behind the amber cover, and orange/teal sensor cables fixed to the collection chute with metal clips.',
 s01:'Three blunt gold electrical contacts, a small two-pin charging socket, and a short translucent blue electrical cable terminated in a rectangular plug.',
 s02:'A clearly forked multi-pin signal plug, a tiny visible tuning PCB and two fine violet/white wires in a short clipped service loop.',
 s03:'Two broad electronic disconnect terminals, a small interlock microswitch with red/black leads and a separate short keyed diagnostic plug.',
 s04:'Exposed gold memory plate contacts, two mini data ports and an orange flex ribbon attached to a visible dark controller PCB.',
 r01:'A dense exposed docking pin rail, a small side multi-pin diagnostic socket, red/black power leads and a cyan flexible ribbon joining sled and removable module.',
 r02:'Different LARGE and SMALL keyed power sockets at the two ends, an external multi-color jumper harness, a small shielded data port and visible copper PCB tracks under a frosted cover.',
 r03:'Two small thermal sensor PCBs, two keyed diagnostic sockets and orange/blue signal wire loops clipped along the cooling manifold with visible terminations.',
 u01:'Several oversized electrical power plugs, red/black braided high-current harnesses, a separate shielded multi-pin interlock socket and a dense dark controller PCB visible through the red cover.',
 u02:'A clearly terminated fine blue/violet ribbon harness running along the segmented spine, a small populated PCB at each ring, and three different keyed synchronization sockets.'
};
const extra='USER REVISION: Make these read as ADVANCED ELECTRONIC CYBERWARE, not purely mechanical machinery. Add physically connected electrical wiring harnesses, flat flex/ribbon cables, populated dark green/black PCBs, and DISTINCT ELECTRONIC CONNECTORS with visible small gold contacts, keyed shells, locking collars and strain reliefs. Do not substitute thick hydraulic hoses for all wiring. Cables must visibly terminate in sockets or terminal blocks, be routed with clips and modest service loops, not loose spaghetti. Preserve each object\'s structural silhouette, clean futuristic materials, frosted translucent covers, sparse physical geometric printing and tiny model codes, thin LEDs. A few cables may contour around each object but must remain INSIDE its own cell. Reduce object scale slightly if needed to guarantee a generous transparent margin and no crossover. No inter-cell connection. No large bright emission, no bloom, no background matte, no white/color fringing outside silhouettes. Genuine transparent alpha, crisp antialiased isolated edges.';
designs.version='cards-v3';designs.cards=designs.cards.map(c=>({...c,electronics:electronics[c.id]}));designs.electronicsRevision=extra;
const batches=JSON.parse(fs.readFileSync(path.join(previous,'batches.json'),'utf8')).batches.map((b,i)=>({...b,mode:i<3?'edit':'generate',prompt:b.prompt+'\n\n'+extra+'\n\n'+b.cells.filter(c=>c.id).map(c=>'Electronics for row '+(c.row+1)+', column '+(c.col+1)+': '+electronics[c.id]).join('\n'),editPrompt:'Edit the reference 3x3 cyberware sheet. Keep EXACTLY the same nine objects, the same row/column order, distinctive mechanical forms, orientations and material colors. Enhance only their electronic detailing as specified below. '+extra+'\n'+b.cells.filter(c=>c.id).map(c=>'CELL row '+(c.row+1)+', column '+(c.col+1)+': '+electronics[c.id]).join('\n') }));
const expansion = [
  {
    "id": "c34",
    "name": "下沉接头",
    "subjectPrompt": "Downward-facing hinged elbow plug"
  },
  {
    "id": "c35",
    "name": "上托支架",
    "subjectPrompt": "Upward-arching bronze load-bearing fork bracket"
  },
  {
    "id": "c36",
    "name": "下挂屏蔽甲",
    "subjectPrompt": "Downward overlapping slate armor with shield emitter"
  },
  {
    "id": "c37",
    "name": "下行高功供能",
    "subjectPrompt": "Copper coil distributor with lower output cable"
  },
  {
    "id": "c38",
    "name": "交叉分线器",
    "subjectPrompt": "Signal junction with four diagonal plug arms in an X"
  },
  {
    "id": "c39",
    "name": "跨路中继",
    "subjectPrompt": "Long vertical relay prongs on an offset terminal"
  }
];
designs.cards.push(...expansion);
batches.push({
  id:'sheet-06',grid:3,mode:'generate',
  cells:Array.from({length:9},(_,i)=>({row:Math.floor(i/3),col:i%3,id:expansion[i]?.id||null,name:expansion[i]?.name||null})),
  prompt:"Transparent 3 by 3 atlas of machined cyberware parts. Top two rows only, last row empty. Downward-facing hinged elbow plug. Upward-arching bronze load-bearing fork bracket. Downward overlapping slate armor with shield emitter. Copper coil distributor with lower output cable. Signal junction with four diagonal plug arms in an X. Long vertical relay prongs on an offset terminal"
});
fs.writeFileSync(path.join(directory,'designs.json'),JSON.stringify(designs,null,2)+'\n');fs.writeFileSync(path.join(directory,'batches.json'),JSON.stringify({batches},null,2)+'\n');console.log(JSON.stringify({cards:designs.cards.length,batches:batches.length}));
