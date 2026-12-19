'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { collectFiles } = require('../tools/build-release.cjs');
const root = path.resolve(__dirname, '../../..');
const source = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
const output = path.join(dist, 'cloudflare-rooms-assets');

// Only publish browser files from the release manifest and the online room entry.
// The staging directory is dedicated to this build and can be regenerated.
fs.mkdirSync(dist, { recursive: true });
if (fs.realpathSync(dist) !== path.join(fs.realpathSync(root), 'dist')) {
  throw new Error('出于目录安全考虑，请将 dist 放在工程目录内。');
}
if (fs.existsSync(output)) {
  if (fs.realpathSync(output) !== path.join(fs.realpathSync(dist), 'cloudflare-rooms-assets')) {
    throw new Error('无法确认房间资源输出目录。');
  }
  fs.rmSync(output, { recursive: true });
}
fs.mkdirSync(output);
const excluded = new Set(['room.html', 'event.html', 'event.js', 'event.css']);
for (const [name, contents] of collectFiles()) {
  const isBrowserFile = /\.(?:html|js|css|png|webp|svg|woff2?|ttf|json)$/.test(name);
  const isAssetNotice = name.startsWith('assets/') && name.endsWith('.txt');
  if (excluded.has(name) || !(isBrowserFile || isAssetNotice)) continue;
  const target = path.join(output, name);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, contents);
}
for (const name of ['online.html', 'online.js', 'online.css']) {
  fs.copyFileSync(path.join(__dirname, 'assets', name), path.join(output, name));
}

function copyScene(directory) {
  for (const entry of fs.readdirSync(path.join(source, directory), { withFileTypes: true })) {
    const name = directory + '/' + entry.name;
    if (entry.isDirectory()) copyScene(name);
    else if (entry.isFile() &&
        (/\.(?:html|css|js|png|jpe?g|webp|mp4|mp3|json|bin|txt)$/i.test(name) ||
          entry.name.startsWith('LICENSE'))) {
      fs.mkdirSync(path.dirname(path.join(output, name)), { recursive: true });
      fs.copyFileSync(path.join(source, name), path.join(output, name));
    }
  }
}
copyScene('three-lab');

// The 3D client shares its setup menu with the local version.
// Hosted invitations stay on this origin; the living-room entry explains local hosting.
const homePath = path.join(output, 'pages/entry-home.js');
let home = fs.readFileSync(homePath, 'utf8');
home = home.replace('href="https://play.heedvice.com/online.html"', 'href="/online.html"')
  .replace('data-local-room>', 'data-local-room="launcher">')
  .replace('三设备客厅模式：两位玩家各用手机查看手牌，电脑连接投影，仅显示公共棋盘。',
    '在线双人对战：告诉对手六位房间号，双方装配就绪后自动开赛。');
fs.writeFileSync(homePath, home);
const scenePath = path.join(output, 'three-lab/index.html');
const scene = fs.readFileSync(scenePath, 'utf8')
  .replace('<html lang="zh-CN"', '<html data-hosted lang="zh-CN"')
  .replace('href="three-lab/README.md"', 'href="/help.html#battle"')
  .replace('href="index.html#home">进入正式试玩', 'href="/three-lab/index.html?menu=home">返回首页')
  .replace('href="index.html#home">返回正式入口', 'href="/online.html">在线双人房间');
fs.writeFileSync(scenePath, scene);

// Publish a shared, content-addressed menu instead of blocking on each small file.
const {createHash} = require('node:crypto');
const asset = name => fs.readFileSync(path.join(output,name),'utf8');
const compact = path.join(__dirname,'assets/compact');
fs.cpSync(compact,path.join(output,'compact'),{recursive:true});
function bundle(name,ext,contents) {
  const hash = createHash('sha256').update(contents).digest('hex').slice(0,16);
  const file = 'bundle/'+name+'-'+hash+'.'+ext;
  fs.mkdirSync(path.dirname(path.join(output,file)),{recursive:true});
  fs.writeFileSync(path.join(output,file),contents);
  return file;
}
function styles(text) {
  return text.replaceAll(/(?:\.\.\/)?assets\/fonts\/fusion-pixel-12px-proportional-zh_hans\.otf\.woff2/g,'/compact/pixel.woff2')
    .replaceAll('../assets/fonts/Doto.ttf','/compact/digits.woff2');
}
function combine(html, name) {
  const scripts=[];
  const bundled=html.replace(/<script (?:defer )?src="([^"]+)"(?: defer)?><\/script>/g,(tag,file)=>{
    if(file==='game/screen-glitch.js')return tag;
    // The hosted room never displays the LAN QR code.
    if(file!=='room.js') scripts.push(asset(file).replace(/assets\/(fighter-[\w-]+\.webp)/g,'compact/$1?v=cyborg2'));
    return '';
  });
  const script=bundle(name,'js',scripts.join('\n;\n'));
  return bundled.replace('</title>','</title><script defer src="/'+script+'"></script>');
}
const hostedFile=name=>fs.readFileSync(path.join(__dirname,'assets',name),'utf8');
// 本地安装说明、试验记录和部署文档只随离线包分发。规则和卡牌仍来自共用帮助页。
const help=asset('help.html')
  .replace('组牌、三设备客厅、真实对局与48张卡牌规则','组牌、在线对战与48张卡牌规则')
  .replace('选择主题，展开查看。离线可读。','选择主题，展开查看。')
  .replace('成长只属于本机单人征战，没有云存档。','绑定邮箱后，单人战绩、信用点、收藏和牌组会自动同步。')
  .replace('在 3D 棋盘预演部署后','在棋盘预演部署后')
  .replace('客厅由房主终局后重开','双人房间由房主终局后重开')
  .replace('试玩说明','游戏与存档')
  .replace(/<section class="help-section" id="preview"[\s\S]*?<\/section>\s*<section class="help-section" id="tactics"[\s\S]*?<\/section>/,hostedFile('help-online.html'))
  .replace('义体过保 / 离线帮助','义体过保 / 游戏帮助')
  .replaceAll('href="index.html#setup"','href="/three-lab/index.html?menu=setup"')
  .replaceAll('href="index.html#home"','href="/three-lab/index.html?menu=home"');
fs.writeFileSync(path.join(output,'help.html'),help);
let menu=combine(asset('index.html').replace('<small>真实对局试玩</small>',''),'menu');
const sheets=[];
menu=menu.replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,file)=>{
  sheets.push(styles(asset(file)).replace(/url\((['"]?)(?!\/|data:)([^'")]+)\1\)/g,(_match,quote,url)=>
    'url("'+new URL(url,'https://local/'+file).pathname+'")'));
  return '';
});
const menuStyle=bundle('menu','css',sheets.join('\n')+'\n'+hostedFile('account.css'));
fs.writeFileSync(path.join(output,'index.html'),menu.replace('</head>','<link rel="stylesheet" href="/'+menuStyle+'"></head>'));
// Start fetching the opening before the game bundle executes. Reuse this exact
// media element so the browser can keep its buffered bytes and range requests.
function preloadIntro(){
  const params=new URLSearchParams(location.search);
  if(['room','continue','scenario','bay','edit','menu','ladder'].some(key=>params.has(key)))return;
  const intro=params.get('intro');
  if(intro==='1')return; // WebGL replay
  if(intro!=='play' && intro!=='auto'){
    const navigation=performance.getEntriesByType('navigation')[0]?.type;
    if(navigation==='reload'||navigation==='back_forward'||history.state?.threeSetup?.route)return;
  }
  if(intro!=='play'){
    let reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
    try{
      reduced ||= !!JSON.parse(localStorage.getItem('guobao_three_display')||'{}')?.reducedMotion;
    }catch{}
    if(reduced){
      document.documentElement.dataset.introReduced='true';
      return;
    }
  }
  const video=document.createElement('video');
  if(!video.canPlayType('video/mp4; codecs="avc1.42E01E"'))return;
  video.preload='auto';
  video.muted=true;
  video.playsInline=true;
  video.src=matchMedia('(orientation:portrait)').matches?'/compact/intro-portrait.mp4':'/compact/intro-landscape.mp4';
  window.guobaoIntroClip=video;
  document.documentElement.dataset.introPending='true';
}
const entry=combine(scene,'entry').replace('</title>', '</title><script>('+preloadIntro.toString()+')()</script>');
const account=bundle('account','js',hostedFile('account.js'));
const runtime=fs.readdirSync(path.join(output,'three-lab/runtime'));
const menuFiles=[menuStyle,...Array.from(asset('index.html').matchAll(/src="\/(bundle\/[^"]+\.js)"/g),m=>m[1])];
const imports=runtime.filter(name=>asset('three-lab/runtime/scene.js').includes('from "./'+name+'"')).map(name=>
  '<link rel="modulepreload" href="/three-lab/runtime/'+name+'">');
for(const file of menuFiles) imports.push('<link rel="preload" as="'+(file.endsWith('.js')?'script':'style')+'" href="/'+file+'">');
imports.push('<script>if(new URLSearchParams(location.search).has("room")){const link=document.createElement("link");Object.assign(link,{rel:"preload",as:"fetch",crossOrigin:"anonymous",href:"/three-lab/assets/hand.bin"});document.head.append(link);}</script>');
fs.writeFileSync(scenePath,entry.replace('</head>',imports.join('')+'<script defer src="/'+account+'"></script></head>'));
fs.writeFileSync(path.join(output,'three-lab/style.css'),styles(asset('three-lab/style.css')));
fs.writeFileSync(path.join(output,'_headers'),[
  '/bundle/*',...runtime.filter(file=>file!=='scene.js').map(file=>'/three-lab/runtime/'+file)
].map(route=>route+'\n  Cache-Control: public, max-age=31536000, immutable').join('\n')+
  '\n/compact/*\n  Cache-Control: public, max-age=86400\n/three-lab/assets/*\n  Cache-Control: public, max-age=86400\n');
