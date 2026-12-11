'use strict';
// 在手机进程内启动。网页与对局规则随应用分发，局域网不需要访问外部资源。
const fs = require('node:fs');
const path = require('node:path');
const { createServer } = require('./server.cjs');
const [readyFile, addressFile] = process.argv.slice(2);
// Android 的解包目录带版本号；iOS 的应用包只读。赛事放在各自的持久数据目录。
const eventDirectory = path.join(addressFile ? path.dirname(__dirname) : path.dirname(readyFile),'tournaments');
const options = { phoneHost:true,eventDirectory };
if (addressFile) options.addresses = () => JSON.parse(fs.readFileSync(addressFile,'utf8'));
const app = createServer(options);
const portFile=path.join(eventDirectory,'port');
let preferred=8787;
try { const value=Number(fs.readFileSync(portFile,'utf8'));if(Number.isInteger(value)&&value>0&&value<=65535)preferred=value; } catch {}
app.listen(preferred).catch(error => {
  if (error.code !== 'EADDRINUSE') throw error;
  return app.listen(0);
}).then(address => {
  fs.mkdirSync(eventDirectory,{recursive:true});
  fs.writeFileSync(portFile+'.tmp',String(address.port));
  fs.renameSync(portFile+'.tmp',portFile);
  fs.writeFileSync(readyFile+'.tmp', String(address.port));
  fs.renameSync(readyFile+'.tmp', readyFile);
}).catch(error => fs.writeFileSync(readyFile, 'ERROR '+error.message));
