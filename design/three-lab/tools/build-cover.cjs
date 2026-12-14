'use strict';
// Bake the existing WebGL cover at its original 30 Hz for fast startup on both orientations.
const path=require('node:path'),fs=require('node:fs');
const {once}=require('node:events');
const {spawn}=require('node:child_process');
const {createLabServer}=require('./serve-lab.cjs');
const root=path.resolve(__dirname,'../../..');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || path.join(root,'.cache/mobile-qa/node_modules/playwright'));
const runtime=path.join(root,'design/flow-v1/three-lab/runtime');
const boot=fs.readdirSync(runtime).find(name=>/^boot-terminal-.*\.js$/.test(name));
const fps=30;
async function bake(orientation,width,height){
  const filename='intro-'+orientation+'.mp4';
  if(!boot)throw Error('请先运行 npm run build');
  const server=createLabServer({port:0}),address=await server.listen();
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
  const out=path.join(root,'.cache',filename);
  const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-c:v','png','-framerate',String(fps),'-i','pipe:0','-an','-c:v','libx264','-pix_fmt','yuv420p','-preset','slow','-crf','21','-maxrate',width>height?'1800k':'980k','-bufsize',width>height?'2000k':'1100k','-movflags','+faststart',out],{stdio:['pipe','inherit','inherit'],windowsHide:true});
  const done=once(ff,'close');
  try{
    const page=await browser.newPage({viewport:{width,height}});
    await page.route('**/capture',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><link rel="stylesheet" href="three-lab/style.css"><canvas></canvas>'}));
    await page.goto('http://127.0.0.1:'+address.port+'/capture');
    const device=await page.evaluate(async ({file,width,height})=>{
      const {WebGLRenderer,loadBootLook,bootTerminal}=await import('/three-lab/runtime/'+file);
      await document.fonts.load('60px Guobao','义体过保析断接校核码失格');
      const images=await Promise.all(['foundry-radiance.webp','enclosure.webp','machining.webp','service-bay.jpg'].map(async name=>{
        const blob=await (await fetch('three-lab/assets/boot/'+name)).blob();
        return createImageBitmap(blob,{colorSpaceConversion:'none',premultiplyAlpha:'none',imageOrientation:name.endsWith('.jpg')?'flipY':'none'});
      }));
      const canvas=document.querySelector('canvas');
      const renderer=new WebGLRenderer({canvas,alpha:false,antialias:false,preserveDrawingBuffer:true});
      renderer.setSize(width,height,false);
      const terminal=bootTerminal(renderer,loadBootLook(images));
      window.frameAt=t=>{terminal.render(t,width,height);return canvas.toDataURL().split(',')[1];};
      const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
      return debug&&gl.getParameter(debug.UNMASKED_RENDERER_WEBGL);
    },{file:boot,width,height});
    console.log(device);
    for(let i=0;i<fps*7;i++){
      const frame=Buffer.from(await page.evaluate(t=>window.frameAt(t),i/fps),'base64');
      if(i%fps===0)console.log('frame',i,new Date().toISOString());
      if(!ff.stdin.write(frame))await once(ff.stdin,'drain');
    }
    ff.stdin.end();
    const [status]=await done;
    if(status!==0)throw Error('FFmpeg failed');
    fs.copyFileSync(out,path.join(root,'design/flow-v1/cloudflare/assets/compact',filename));
    console.log('bytes',fs.statSync(out).size);
  }finally{ff.stdin.end();await browser.close();await server.close();}
}
bake('landscape',1280,720).then(()=>bake('portrait',540,1170)).catch(error=>{console.error(error);process.exitCode=1});
