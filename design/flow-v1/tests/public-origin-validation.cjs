'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),{createServer}=require('../server.cjs');
(async()=>{const app=createServer({port:0,host:'127.0.0.1',publicOrigin:'https://guobao.example.test'}),address=await app.listen(),base='http://127.0.0.1:'+address.port;
  try{
    let r=await fetch(base+'/api/rooms',{method:'POST',headers:{Origin:'https://guobao.example.test'}});assert.equal(r.status,201);assert((await r.json()).joinUrl.startsWith('https://guobao.example.test/'));
    r=await fetch(base+'/api/rooms',{method:'POST',headers:{Origin:'https://evil.example'}});assert.equal(r.status,403);
    r=await fetch(base+'/api/network');assert.equal((await r.json()).publicUrl,'https://guobao.example.test/room.html');
    async function upgrade(origin){return new Promise((resolve,reject)=>{const req=http.request(base+'/ws',{headers:{Connection:'Upgrade',Upgrade:'websocket','Sec-WebSocket-Version':'13','Sec-WebSocket-Key':'dGhlIHNhbXBsZSBub25jZQ==',Origin:origin}});req.on('upgrade',(res,socket)=>{socket.destroy();resolve(res.statusCode);});req.on('response',res=>{res.resume();resolve(res.statusCode);});req.on('error',reject);req.end();});}
    assert.equal(await upgrade('https://guobao.example.test'),101);assert.equal(await upgrade('https://evil.example'),403);console.log('公网HTTPS源、分享地址、WebSocket升级与跨源拒绝：5项通过。');
  }finally{await app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
