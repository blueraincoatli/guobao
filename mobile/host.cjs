'use strict';
// 在手机进程内启动。网页与对局规则随应用分发，局域网不需要访问外部资源。
const fs = require('node:fs');
const { createServer } = require('./server.cjs');
const [readyFile, addressFile] = process.argv.slice(2);
const options = { phoneHost:true };
if (addressFile) options.addresses = () => JSON.parse(fs.readFileSync(addressFile,'utf8'));
const app = createServer(options);
app.listen(8787).catch(error => {
  if (error.code !== 'EADDRINUSE') throw error;
  return app.listen(0);
}).then(address => {
  fs.writeFileSync(readyFile+'.tmp', String(address.port));
  fs.renameSync(readyFile+'.tmp', readyFile);
}).catch(error => fs.writeFileSync(readyFile, 'ERROR '+error.message));
