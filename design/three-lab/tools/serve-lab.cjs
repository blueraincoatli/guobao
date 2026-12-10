'use strict';
const path=require('node:path'),fs=require('node:fs');
const source=fs.existsSync(path.join(__dirname,'server.cjs'))?path.join(__dirname,'server.cjs'):path.resolve(__dirname,'../../flow-v1/server.cjs');
function createLabServer(options={}){
 return require(source).createServer({port:Number(process.env.THREE_LAB_PORT)||8790,host:process.env.THREE_LAB_HOST||'0.0.0.0',...options});
}
module.exports={createLabServer};
if(require.main===module){const app=createLabServer();app.listen().then(a=>{console.log('\n义体过保 · 3D 完整版');console.log('打开 http://127.0.0.1:'+a.port+'/three-lab/index.html');console.log('手机与电脑连接同一局域网后，可在出阵配置创建客厅。按 Ctrl+C 关闭服务。\n');}).catch(e=>{console.error('实验服务未启动：'+e.message+'。可设置THREE_LAB_PORT选择其他端口；不会关闭已有服务。');process.exitCode=1;});['SIGINT','SIGTERM'].forEach(signal=>process.on(signal,()=>app.close().then(()=>process.exit(0))));}
