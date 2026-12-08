'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const { buildRelease } = require('./build-release.cjs');
const root = path.resolve(__dirname, '..');
const dist = path.resolve(root, '../../dist');
const sha = data => crypto.createHash('sha256').update(data).digest('hex');
const table = Array.from({length:256}, (_, n) => {
  for (let i=0; i<8; i++) n=n&1 ? 0xedb88320^(n>>>1) : n>>>1;
  return n>>>0;
});
function crc32(data) {
  let crc=0xffffffff;
  for (const b of data) crc=table[(crc^b)&255]^(crc>>>8);
  return (crc^0xffffffff)>>>0;
}
function zipFiles(files) {
  const local=[], central=[];
  let offset=0;
  for (const name of [...files.keys()].sort()) {
    const data=files.get(name), packed=zlib.deflateRawSync(data,{level:9});
    const bytes=Buffer.from(name), crc=crc32(data), header=Buffer.alloc(30), entry=Buffer.alloc(46);
    header.writeUInt32LE(0x04034b50); header.writeUInt16LE(20,4); header.writeUInt16LE(0x800,6);
    header.writeUInt16LE(8,8); header.writeUInt16LE(33,12); header.writeUInt32LE(crc,14);
    header.writeUInt32LE(packed.length,18); header.writeUInt32LE(data.length,22); header.writeUInt16LE(bytes.length,26);
    entry.writeUInt32LE(0x02014b50); entry.writeUInt16LE(788,4); entry.writeUInt16LE(20,6);
    entry.writeUInt16LE(0x800,8); entry.writeUInt16LE(8,10); entry.writeUInt16LE(33,14);
    entry.writeUInt32LE(crc,16); entry.writeUInt32LE(packed.length,20); entry.writeUInt32LE(data.length,24);
    entry.writeUInt16LE(bytes.length,28); entry.writeUInt32LE((0o100644<<16)>>>0,38); entry.writeUInt32LE(offset,42);
    local.push(header,bytes,packed); central.push(entry,bytes); offset+=header.length+bytes.length+packed.length;
  }
  const directory=Buffer.concat(central), end=Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50); end.writeUInt16LE(files.size,8); end.writeUInt16LE(files.size,10);
  end.writeUInt32LE(directory.length,12); end.writeUInt32LE(offset,16);
  return Buffer.concat([...local,directory,end]);
}
function replaceOnce(text, before, after) {
  if (text.split(before).length!==2) throw Error('单人包入口不匹配，停止打包');
  return text.replace(before,after);
}
function buildPagesRelease() {
  const full=buildRelease();
  const source=JSON.parse(fs.readFileSync(path.join(full.directory,'MANIFEST.json'),'utf8'));
  const files=new Map();
  for (const file of source.files) {
    if (!/\.(html|js|css|png|webp|svg|woff2?|ttf|txt)$/.test(file.path)) continue;
    if (/^room\./.test(file.path)) continue;
    files.set(file.path,fs.readFileSync(path.join(full.directory,file.path)));
  }
  let home=files.get('pages/entry-home.js').toString();
  home=replaceOnce(home,
    '<a class="btn primary eh-fight-button" href="room.html"><span><small>LIVING ROOM</small>三设备客厅</span><b aria-hidden="true">→</b></a>',
    '<button class="btn primary eh-fight-button" data-eh-mode="ai"><span><small>SOLO MATCH</small>单人对战</span></button>');
  home=replaceOnce(home,
    '<button class="btn eh-deck-button" data-eh-mode="ai"><span><small>SOLO MATCH</small>单人对战</span><b aria-hidden="true">→</b></button>', '');
  home=home.replace('三设备客厅模式：两位玩家各用手机查看手牌，电脑连接投影，仅显示公共棋盘。',
    '当前为单人试玩包：征战、练习和 AI 对战可直接使用。互联网好友对战需要另行部署联机后端。');
  files.set('pages/entry-home.js',Buffer.from(home));
  let index=files.get('index.html').toString();
  index=index.replace('<small>真实对局试玩</small>','<small>单人试玩 · '+source.version.replace('candidate-','').toUpperCase()+'</small>');
  files.set('index.html',Buffer.from(index));
  files.set('START-HERE.txt',fs.readFileSync(path.join(root,'PAGES-TESTING.md')));
  files.set('_headers',Buffer.from('/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Cache-Control: no-cache\n'));
  files.set('404.html',Buffer.from('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>页面未找到</title><body><h1>页面未找到</h1><p>当前为单人试玩版。</p><a href="/index.html#home">返回义体过保首页</a></body></html>\n'));
  const manifest={format:'guobao-pages-solo-v1',version:source.version,sourceRevision:source.sourceRevision,
    sourceDirty:source.sourceDirty,multiplayer:false,offlineCache:false,
    files:[...files.keys()].sort().map(name=>({path:name,bytes:files.get(name).length,sha256:sha(files.get(name))}))};
  files.set('MANIFEST.json',Buffer.from(JSON.stringify(manifest,null,2)+'\n'));
  const zip=zipFiles(files), hash=sha(zip), directory=path.join(dist,'guobao-pages-solo-'+hash.slice(0,12));
  for (const [name,data] of files) {
    const target=path.join(directory,name);
    fs.mkdirSync(path.dirname(target),{recursive:true}); fs.writeFileSync(target,data);
  }
  // Git 集成使用固定输出路径；只清理由本脚本拥有的 dist/pages-solo。
  const fixed=path.resolve(dist,'pages-solo');
  if (path.dirname(fixed)!==dist || path.basename(fixed)!=='pages-solo') throw Error('输出目录越界');
  fs.rmSync(fixed,{recursive:true,force:true}); fs.cpSync(directory,fixed,{recursive:true});
  const archive=path.join(dist,'guobao-pages-solo.zip');
  fs.writeFileSync(archive,zip); fs.writeFileSync(archive+'.sha256',hash+'  guobao-pages-solo.zip\n');
  const result={archive,directory,buildOutput:fixed,sha256:hash,bytes:zip.length,files:files.size,version:source.version,fullProgramArchive:full.archive};
  fs.writeFileSync(path.join(dist,'pages-solo-LATEST.json'),JSON.stringify(result,null,2)+'\n');
  return result;
}
module.exports={buildPagesRelease};
if(require.main===module) console.log(JSON.stringify(buildPagesRelease(),null,2));
