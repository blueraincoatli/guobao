'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib'),{execFileSync}=require('node:child_process');
const workspace=path.resolve(__dirname,'../../..'),root=path.join(workspace,'design/flow-v1');
const sha=buffer=>crypto.createHash('sha256').update(buffer).digest('hex');
const crcTable=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
function crc32(buffer){let value=0xffffffff;for(const b of buffer)value=crcTable[(value^b)&255]^(value>>>8);return (value^0xffffffff)>>>0;}
function zipFiles(files){
 const local=[],central=[];let offset=0;
 for(const name of [...files.keys()].sort()){
  const data=files.get(name),deflated=zlib.deflateRawSync(data,{level:9}),nameBytes=Buffer.from('guobao-three-lab/'+name),crc=crc32(data),head=Buffer.alloc(30),entry=Buffer.alloc(46);
  head.writeUInt32LE(0x04034b50);head.writeUInt16LE(20,4);head.writeUInt16LE(0x800,6);head.writeUInt16LE(8,8);head.writeUInt16LE(33,12);head.writeUInt32LE(crc,14);head.writeUInt32LE(deflated.length,18);head.writeUInt32LE(data.length,22);head.writeUInt16LE(nameBytes.length,26);
  entry.writeUInt32LE(0x02014b50);entry.writeUInt16LE(788,4);entry.writeUInt16LE(20,6);entry.writeUInt16LE(0x800,8);entry.writeUInt16LE(8,10);entry.writeUInt16LE(33,14);entry.writeUInt32LE(crc,16);entry.writeUInt32LE(deflated.length,20);entry.writeUInt32LE(data.length,24);entry.writeUInt16LE(nameBytes.length,28);entry.writeUInt32LE(((name.endsWith('.sh')?0o100755:0o100644)<<16)>>>0,38);entry.writeUInt32LE(offset,42);
  local.push(head,nameBytes,deflated);central.push(entry,nameBytes);offset+=head.length+nameBytes.length+deflated.length;
 }
 const directory=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(files.size,8);end.writeUInt16LE(files.size,10);end.writeUInt32LE(directory.length,12);end.writeUInt32LE(offset,16);return Buffer.concat([...local,directory,end]);
}
function buildLabRelease(){
 const git=args=>execFileSync('git',args,{cwd:workspace,encoding:'utf8'}).trim();
 const protectedFiles=['design/flow-v1/index.html','design/flow-v1/battle/index.html','design/flow-v1/game/engine.js','design/flow-v1/game/profile.js','design/flow-v1/server.cjs'];
 if(git(['diff','--name-only','feature/overnight-playable','--',...protectedFiles]))throw Error('正式入口或规则存在实验差异，停止打包');
 const changed=git(['diff','--name-only','feature/overnight-playable','--','design/flow-v1']).split('\n').filter(Boolean);
 if(changed.some(name=>!/^design\/flow-v1\/(three-lab\/|tests\/three-lab|screenshots\/three-lab)/.test(name)))throw Error('实验目录以外存在正式程序差异，停止打包');
 const files=new Map();
 function add(name,file){let data=fs.readFileSync(file);if(!/\.(png|jpe?g|webp|glb|bin|woff2?|ttf)$/i.test(name)){let text=data.toString('utf8').replace(/\r\n?/g,'\n');if(name.endsWith('.cmd'))text=text.replace(/\n/g,'\r\n');data=Buffer.from(text);}files.set(name,data);}
 for(const name of ['index.html','room.html','room.js','room.css','server.cjs','data.js','flow.js','theme.css','hud.css','card-ui.js','card-ui.css','card-copy.js','device-card.css','help.html','help.css','tactics.html','tactics.js','tactics.css','CURRENT-TACTICS.md','DEPLOY.md'])add(name,path.join(root,name));
 function tree(dir,allowed){for(const entry of fs.readdirSync(path.join(root,dir),{withFileTypes:true})){const name=dir+'/'+entry.name;if(entry.isDirectory())tree(name,allowed);else if(entry.isFile()&&allowed.test(name))add(name,path.join(root,name));}}
 for(const dir of ['game','pages','battle'])tree(dir,/\.(js|css|html)$/);tree('assets',/\.(png|svg|woff2?|ttf|txt)$/);tree('three-lab',/(?:\.(?:js|css|html|md|txt|png|jpe?g|webp|glb|gltf|bin|json)|(?:^|\/)LICENSE(?:\.[^/]*)?)$/i);
 add('serve-lab.cjs',path.join(__dirname,'serve-lab.cjs'));add('start.cmd',path.join(__dirname,'start-package.cmd'));
 for(const name of ['Dockerfile','compose.yaml','Caddyfile','.env.example','.dockerignore'])add(name,path.join(root,'deploy',name));
 files.set('start.sh',Buffer.from('#!/bin/sh\nset -eu\ncd "$(dirname "$0")"\nexec node serve-lab.cjs\n'));
 files.set('START-HERE.txt',Buffer.from('义体过保 · 独立3D实验包\nWindows双击start.cmd；其他平台运行sh start.sh。需要Node.js 20+，无需npm安装。\n打开http://127.0.0.1:8790/three-lab/index.html。此包独立于原项目；未包含用户存档、密钥或测试截图。\n包内保留正式UI基线供“返回正式入口”使用，正式入口和规则与feature/overnight-playable一致。\n完整说明在three-lab/README.md和three-lab/DESIGN-REVIEW.md。\n'));
 const manifest={format:'guobao-three-lab-v1',sourceRevision:git(['rev-parse','HEAD']),branch:git(['branch','--show-current']),sourceDirty:!!git(['status','--porcelain']),baselineRevision:git(['rev-parse','feature/overnight-playable']),protectedFiles:protectedFiles.map(name=>({path:name.slice('design/flow-v1/'.length),sha256:sha(files.get(name.slice('design/flow-v1/'.length)))})),files:[...files.keys()].sort().map(name=>({path:name,bytes:files.get(name).length,sha256:sha(files.get(name))}))};
 files.set('MANIFEST.json',Buffer.from(JSON.stringify(manifest,null,2)+'\n'));const zip=zipFiles(files),hash=sha(zip),dist=path.join(workspace,'dist'),directory=path.join(dist,'guobao-three-lab-'+hash.slice(0,12));fs.mkdirSync(directory,{recursive:true});
 for(const [name,data]of files){const target=path.join(directory,name);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,data);}
 const archive=path.join(dist,'guobao-three-lab.zip');fs.writeFileSync(archive,zip);fs.writeFileSync(archive+'.sha256',hash+'  guobao-three-lab.zip\n');const result={archive,directory,sha256:hash,bytes:zip.length,files:files.size,sourceRevision:manifest.sourceRevision,sourceDirty:manifest.sourceDirty};fs.writeFileSync(path.join(dist,'three-lab-LATEST.json'),JSON.stringify(result,null,2)+'\n');return result;
}
module.exports={buildLabRelease,crc32};if(require.main===module)console.log(JSON.stringify(buildLabRelease(),null,2));
