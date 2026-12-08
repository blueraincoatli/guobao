'use strict';
const fs=require('node:fs'),path=require('node:path');
const source=path.resolve(__dirname,'../art/cards-v1/designs.json'),directory=path.resolve(__dirname,'../art/cards-v2');
fs.mkdirSync(path.join(directory,'masters'),{recursive:true});
const original=JSON.parse(fs.readFileSync(source,'utf8'));
const finishes=[
 ['钛银与碳黑，蓝色细灯带，局部磨砂透明轨道盖','satin titanium and carbon-black; thin ice-blue inset LED rails; a small frosted clear rail cover'],
 ['珍珠白与深灰，磨砂蓝绿色关节护罩','pearl-white ceramic and deep graphite; frosted blue-green polycarbonate joint covers with visible inner mechanics'],
 ['深蓝阳极氧化金属，品红分段LED，银色几何印刷','deep blue anodized metal, short segmented magenta LEDs and fine silver geometric pad-printed markings'],
 ['拉丝钛合金，黑色陶瓷，青色环形细灯','brushed titanium, black ceramic, a thin broken cyan status ring, small clean copper winding details'],
 ['半透明冰蓝外壳，黑色结构，细白色工程印刷','frosted translucent ice-blue outer shell over black structure, fine white printed engineering diagrams and a tiny amber indicator'],
 ['陶瓷白与石墨，品红细刻线，黑色型号字','ceramic white and graphite, one narrow magenta illuminated groove and tiny dark-gray model-code printing'],
 ['黑钛主体，透明烟灰护板，橙色细LED','black titanium, one smoked frosted clear guard, short amber inset LEDs and white triangular calibration marks'],
 ['珍珠白装甲与黑色机架，少量红色丝印','pearl-white armor over black frame, narrow red status LEDs, restrained red geometric screen-printed decals'],
 ['磨砂透明青色绝缘盖，阳极银插座','frosted translucent cyan insulator covers, anodized silver socket frames and a small dim lime status dot'],
 ['深石墨蜗壳，亮银边，蓝色刻度环','deep graphite shell, satin silver bevels, a narrow blue edge-lit dial ring and tiny white model printing'],
 ['黑白双活塞，透明磨砂弹簧罩，青色LED','black-and-white piston guards, frosted clear spring shroud, thin cyan linear LEDs and sparse geometric pad prints'],
 ['银白电容塔，半透明烟灰侧盖，琥珀状态灯','satin silver-white capacitor tower, translucent smoked-gray side cover, short amber status bars and fine dark model labels'],
 ['黑色陶瓷线圈，紫色透明线圈框，青色细灯','black ceramic coils, violet frosted translucent coil frames, tiny cyan LEDs and a silver calibration pattern'],
 ['珍珠白双臂，半透明青色关节，细红色警示纹','pearl-white articulated arms, translucent frosted cyan joints, thin red printed warning geometry and tiny blue LEDs'],
 ['石墨分线壳，透明冰蓝检修盖，银色走线印刷','graphite junction shell, frosted ice-blue inspection cover, silver circuit-path pad prints and tiny lime indicators'],
 ['钛银承重架，深蓝齿轮护板，青色灯带','titanium cradle, deep navy gear guards, very narrow cyan LED strips and clean white alignment decals'],
 ['黑色陶瓷刃，银色剪架，暗红半透明隔热罩','black ceramic blade, satin silver jaw frame, frosted dark-red heat shroud and one tiny red standby light; blade remains unlit'],
 ['黑钛接口，三个冰蓝透明锁环，白色端口印刷','black titanium hub, three frosted ice-blue locking collars, thin cyan status segments and small white port markings'],
 ['透明烟灰电源瓶，银色环架，品红分段灯条','smoked frosted translucent battery sleeves, satin silver binding rings, short magenta segmented indicators and minimal white model printing'],
 ['午夜蓝屏蔽鳍，银色盘面，细紫色环灯','midnight blue shielding fins, satin silver dish, one thin violet status ring and white geometric calibration prints'],
 ['钛银三角桁架，磨砂透明气缸，橙色小LED','satin titanium truss, frosted translucent pneumatic cylinder sleeve, tiny orange LEDs and black diagonal alignment marks'],
 ['黑钛W形机体，透明紫色气缸罩，青色细灯','black titanium W-frame, frosted violet cylinder covers, thin cyan status grooves and small silver model codes'],
 ['磨砂透明折叠壳，黑色芯片，青白印制电路纹','frosted translucent clamshell, dark chipset, cyan-white printed circuit geometry and short non-blooming blue LEDs'],
 ['珍珠白钳头，黑色绝缘，红色细灯和型号','pearl-white jaws, matte black insulators, narrow red status strips and tiny gray model printing'],
 ['磨砂半透明薄荷绿装甲瓣，钛银核心骨架','frosted translucent mint-green sliding petals over titanium skeleton, tiny violet LEDs and black geometric printed arrows'],
 ['银白曲面甲，半透明烟灰边层，青色边灯','satin silver-white curved shield, frosted smoky edge laminate, thin cyan edge status lights and gray geometric hatch print'],
 ['钛银关节与碳黑连杆，蓝色磨砂透明护罩','titanium joints and carbon-black links, frosted blue joint guards, a short amber LED and white engineering decals'],
 ['暗紫黑遮光瓣，银色线圈罩，极细红色状态线','deep violet-black shutters, satin silver coil shroud, very thin red standby lines and a small white hazard triangle; NO active flash'],
 ['银色采样盘，深蓝齿条，青色精密刻度','satin silver sensor discs, deep navy rack, fine cyan printed calibration geometry and tiny magenta status bars'],
 ['陶瓷白叉杆，透明冰蓝悬置罩，深灰型号字','ceramic white fork prongs, frosted ice-blue damper cover, tiny dim cyan LEDs and fine charcoal model printing'],
 ['半透明烟灰存储匣，银色释放杆，绿色小LED','smoked frosted translucent cartridge, satin silver release lever, tiny lime status indicators and white triangular chip-slot print'],
 ['黑钛多层甲，白陶瓷护边，青色分段灯带','black titanium stacked armor, white ceramic edges, thin segmented cyan status rails and sparse silver geometric printing'],
 ['石墨回收核，半透明琥珀检修盖，银色热管','graphite recovery canister, frosted translucent amber inspection cover, satin silver heatpipe and tiny ice-blue status LEDs; NO embers or soot'],
 ['磨砂透明冰蓝注入筒，银白推柄，青色细线','frosted translucent ice-blue service cylinder, silver-white plunger, thin cyan status line and black model-code print'],
 ['半透明紫色注入钥匙，黑钛拨轮，青色点灯','frosted translucent violet service key, black titanium tuning wheel, tiny cyan LEDs and fine white geometric pad print'],
 ['珍珠白断路钥匙，红色透明翻盖，黑色警示纹','pearl-white isolation key, frosted translucent red flip cover, black warning geometry and a tiny amber standby LED'],
 ['烟灰磨砂数据匣，蓝色透明拨盘，白色印刷','smoked frosted data cartridge, translucent blue selector ring, thin cyan status notches and fine white engineering print'],
 ['钛银快拆托座，透明冰蓝滑块，橙色锁扣','satin titanium sled, frosted translucent ice-blue removable module, restrained orange latches and tiny cyan locking indicators'],
 ['黑钛阶梯转接器，紫色透明绝缘层，银色印刷','black titanium stepped adapter, frosted violet insulation layers, thin cyan inset lines and silver geometric printed arrows'],
 ['银色薄片换热器，半透明青绿热管护罩','satin silver cooling fins, frosted translucent teal heatpipe guards, tiny amber status dots and sparse black engineering labels; no heat glow'],
 ['黑白禁装机体，透明红色隔离罩，分段红LED','black-and-white secured overdrive block, frosted translucent red safety shields, thin segmented red standby LEDs and tiny white hazard printing; NO aura'],
 ['钛银同步环，透明冰蓝脊柱罩，紫色精密灯带','satin titanium synchronization rings, frosted ice-blue spinal covers, narrow violet status lines and tiny dark geometric model printing']
];
const clean=s=>s.replace(/Worn |worn |Faded |faded |Chipped |chipped |Sooty |sooty |tarnished |aged |oxidized |oily |salvage /g,'').replace(/patched/g,'precision-jointed').replace(/burnt-orange/g,'graphite');
const cards=original.cards.map((c,i)=>({...c,subjectPrompt:clean(c.subjectPrompt),finish:finishes[i][0],finishPrompt:finishes[i][1]}));
const style='Use case: stylized-concept. Create ONE SQUARE 1536x1536 transparent 3x3 SPRITE SHEET of NINE different original HIGH-TECH CYBERWARE inventory items. Exact uniform three rows and three columns. Each cell one separate object, centered within the middle 72 percent of its cell, ALL parts and cables at least 14 percent away from cell boundaries. No object may cross a cell. Transparent gutters, no visible dividing lines, no labels outside the objects. Genuine alpha background; not white, not a checkerboard painted on the image. All nine items share polished contemporary sci-fi inventory-render quality: precision machining, coherent advanced industrial design, satin titanium, ceramic, carbon composite, FROSTED TRANSLUCENT POLYCARBONATE covers revealing some dark inner mechanics, and restrained sophisticated accent colors. Broad designed surfaces, strong clean readable silhouette at 90px, selective mechanical detail. Minimal wear, NOT rusty, NOT dirty, NOT antique, NOT steampunk, NO brown patina. Soft neutral studio lighting and narrow controlled metallic highlights. Deliberate futuristic details: THIN INSET LED LIGHT TRACES and a FEW SMALL status LEDs, sparse precision PAD-PRINTED GEOMETRIC graphics and tiny plausible model codes (such as AX-04, IO, small alignment marks) attached to physical surfaces. LEDs are sharply bounded, under one percent of each object area, no bloom or fog or emitted light spreading into transparent space. No glowing whole shells, no bright energy cores, no active effects, no flash, no beam, no sparks, no halo. Keep most surfaces mid-value so thin gameplay grid overlays remain readable. Three-quarter product view, whole object and cables in frame, no detached floating extras. No people, no hands, no whole robots, no cards or frames, no floor or background, no cast shadow outside the object, no watermark or real brand. CELL finish/material brief overrides any old worn colors in the structural brief. All empty cells must be fully transparent. Each item has a completely distinct engineered structure, not recolors of one model.';
const batches=[];for(let offset=0;offset<cards.length;offset+=9){const selection=cards.slice(offset,offset+9),id='sheet-'+String(batches.length+1).padStart(2,'0');const cells=Array.from({length:9},(_,i)=>selection[i]?{row:Math.floor(i/3),col:i%3,id:selection[i].id,name:selection[i].name}:{row:Math.floor(i/3),col:i%3,id:null});const prompt=style+'\n\n'+cells.map((cell,i)=>'CELL '+(i+1)+' (row '+(cell.row+1)+', column '+(cell.col+1)+'): '+(selection[i]?'Structure: '+selection[i].subjectPrompt+'\nHIGH-TECH FINISH OVERRIDE: '+selection[i].finishPrompt+'.':'EMPTY: fully transparent, no object.')).join('\n\n');batches.push({id,grid:3,cells,prompt});}
fs.writeFileSync(path.join(directory,'designs.json'),JSON.stringify({version:'cards-v2',generator:'built-in image_gen; user-requested 3x3 sheets',stylePrompt:style,cards},null,2)+'\n');
fs.writeFileSync(path.join(directory,'batches.json'),JSON.stringify({batches},null,2)+'\n');console.log(JSON.stringify({cards:cards.length,batches:batches.map(b=>({id:b.id,cards:b.cells.filter(c=>c.id).map(c=>c.id)}))}));
