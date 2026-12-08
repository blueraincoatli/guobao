'use strict';
const path=require('node:path'),fs=require('node:fs');
const source=fs.existsSync(path.join(__dirname,'server.cjs'))?path.join(__dirname,'server.cjs'):path.resolve(__dirname,'../../flow-v1/server.cjs');
function createLabServer(options={}){
 const app=require(source).createServer({port:Number(process.env.THREE_LAB_PORT)||8790,host:process.env.THREE_LAB_HOST||'127.0.0.1',...options});
 const handlers=app.server.listeners('request');app.server.removeAllListeners('request');
 // Only this packaged, self-contained GLB bypasses the formal server's MIME allowlist.
 const modelPaths=new Set(['Cyborg.glb','CyborgFemale.glb'].map(name=>'/three-lab/assets/fighters/'+name));
 app.server.on('request',(req,res)=>{
  const raw=(req.url||'').split('?')[0];
  if(!modelPaths.has(raw)){for(const handler of handlers)handler.call(app.server,req,res);return;}
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405,{'Allow':'GET, HEAD'});res.end();return;}
  const target=path.join(path.dirname(source),raw.slice(1));
  fs.stat(target,(error,stat)=>{
   if(error||!stat.isFile()){res.writeHead(404);res.end();return;}
   res.writeHead(200,{'Content-Type':'model/gltf-binary','Content-Length':stat.size,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
   if(req.method==='HEAD')res.end();else fs.createReadStream(target).on('error',()=>res.destroy()).pipe(res);
  });
 });
 return app;
}
module.exports={createLabServer};
if(require.main===module){const app=createLabServer();app.listen().then(a=>{console.log('\n义体过保 · 独立3D实验');console.log('打开 http://127.0.0.1:'+a.port+'/three-lab/index.html');console.log('正式画面未替换；按Ctrl+C关闭本实验服务。\n');}).catch(e=>{console.error('实验服务未启动：'+e.message+'。可设置THREE_LAB_PORT选择其他端口；不会关闭已有服务。');process.exitCode=1;});['SIGINT','SIGTERM'].forEach(signal=>process.on(signal,()=>app.close().then(()=>process.exit(0))));}
