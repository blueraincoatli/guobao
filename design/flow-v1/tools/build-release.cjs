'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),workspace=path.resolve(root,'../..');
function hash(buffer){return crypto.createHash('sha256').update(buffer).digest('hex');}
function collectFiles(){
 const files=new Map(),add=(name,file)=>{var data=fs.readFileSync(file);if(!/\.(png|webp|woff2?|ttf)$/.test(name)){var text=data.toString('utf8').replace(/\r\n?/g,'\n');data=Buffer.from(name.endsWith('.cmd')?text.replace(/\n/g,'\r\n'):text);}files.set(name,data);};
 const top=['index.html','room.html','room.js','room.css','event.html','event.js','event.css','server.cjs','tournament.cjs','data.js','flow.js','theme.css','hud.css','card-ui.js','card-ui.css','card-copy.js','device-card.css','help.html','help.css','tactics.html','tactics.js','tactics.css','CURRENT-TACTICS.md'];
 for(const name of top)add(name,path.join(root,name));
 function tree(relative,allowed){for(const entry of fs.readdirSync(path.join(root,relative),{withFileTypes:true})){const rel=relative+'/'+entry.name;if(entry.isDirectory())tree(rel,allowed);else if(entry.isFile()&&allowed.test(entry.name))add(rel,path.join(root,rel));}}
 for(const dir of ['game','pages','battle'])tree(dir,/\.(js|css|html)$/);
 tree('assets',/\.(png|webp|json|svg|woff2?|ttf|txt)$/);
 for(const name of ['Dockerfile','compose.yaml','Caddyfile','.env.example','.dockerignore','start.cmd','start.sh','DEPLOY.md'])add(name,path.join(root,'deploy',name));
 return files;
}
function buildRelease(){
 const files=collectFiles();
 let revision='unversioned',dirty=true;
 try{revision=execFileSync('git',['rev-parse','HEAD'],{cwd:workspace,encoding:'utf8'}).trim();dirty=!!execFileSync('git',['status','--porcelain'],{cwd:workspace,encoding:'utf8'}).trim();}catch(_){}
 const manifest={format:'guobao-release-v1',version:require('../game/engine.js').version,sourceRevision:revision,sourceDirty:dirty,files:Array.from(files.keys()).sort().map(name=>({path:name,bytes:files.get(name).length,sha256:hash(files.get(name))}))};
 files.set('MANIFEST.json',Buffer.from(JSON.stringify(manifest,null,2)+'\n'));
 /* 固定排序、权限、uid/gid与mtime；同一输入产生字节一致的tar.gz。 */
 const blocks=[];
 function octal(buffer,offset,length,value){buffer.write(value.toString(8).padStart(length-1,'0')+'\0',offset,length,'ascii');}
 for(const name of Array.from(files.keys()).sort()){
  const data=files.get(name),header=Buffer.alloc(512),tarName='guobao/'+name;if(Buffer.byteLength(tarName)>100)throw Error('发行路径过长：'+name);
  header.write(tarName,0,100,'utf8');octal(header,100,8,name==='start.sh'?0o755:0o644);octal(header,108,8,0);octal(header,116,8,0);octal(header,124,12,data.length);octal(header,136,12,0);header.fill(32,148,156);header[156]=48;header.write('ustar\0',257,6,'ascii');header.write('00',263,2,'ascii');const sum=header.reduce((a,b)=>a+b,0);header.write(sum.toString(8).padStart(6,'0')+'\0 ',148,8,'ascii');blocks.push(header,data);if(data.length%512)blocks.push(Buffer.alloc(512-data.length%512));
 }
 blocks.push(Buffer.alloc(1024));const archive=zlib.gzipSync(Buffer.concat(blocks),{level:9}),fingerprint=hash(archive),dist=path.join(workspace,'dist'),directory=path.join(dist,'guobao-'+fingerprint.slice(0,12));fs.mkdirSync(directory,{recursive:true});
 for(const [name,data]of files){const target=path.join(directory,name);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,data);}
 const archivePath=path.join(dist,'guobao-candidate.tar.gz');fs.writeFileSync(archivePath,archive);fs.writeFileSync(archivePath+'.sha256',fingerprint+'  guobao-candidate.tar.gz\n');
 const result={archive:archivePath,directory,sha256:fingerprint,bytes:archive.length,fileCount:files.size,sourceRevision:revision,sourceDirty:dirty};fs.writeFileSync(path.join(dist,'LATEST.json'),JSON.stringify(result,null,2)+'\n');return result;
}
module.exports={buildRelease,collectFiles};
if(require.main===module)console.log(JSON.stringify(process.argv.includes('--list')?Array.from(collectFiles().keys()):buildRelease(),null,2));
