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
        (/\.(?:html|css|js|png|jpe?g|webp|mp4|json|bin|txt)$/i.test(name) ||
          entry.name === 'README.md' || entry.name.startsWith('LICENSE'))) {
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
    '在线双人对战：创建房间后把邀请链接发给对手，双方装配就绪后自动开赛。');
fs.writeFileSync(homePath, home);
const scenePath = path.join(output, 'three-lab/index.html');
const scene = fs.readFileSync(scenePath, 'utf8')
  .replace('href="index.html#home">返回正式入口', 'href="/online.html">在线双人房间');
fs.writeFileSync(scenePath, scene);
