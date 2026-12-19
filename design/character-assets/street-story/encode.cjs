'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {spawn,execFileSync}=require('node:child_process');
const {once}=require('node:events'),assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const fps=30;
function probe(file){
 const data=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_name,pix_fmt,width,height,r_frame_rate,nb_frames,sample_rate,duration','-of','json',file],{encoding:'utf8',windowsHide:true}));
 const [v,a]=data.streams;
 assert.equal(v.codec_name,'h264');assert.equal(v.r_frame_rate,'30/1');assert.equal(v.pix_fmt,'yuv420p');
 assert.equal(a.codec_name,'aac');assert.equal(a.sample_rate,'48000');
 assert(Math.abs(v.duration-a.duration)<.04,'音画不同步 '+file);
 return {frames:+v.nb_frames,width:v.width,height:v.height,duration:+v.duration,bytes:fs.statSync(file).size}
}
async function encode(file,count,audio,draw,{crf=15,codec='mjpeg'}={}){
 assert.equal(audio.length,count*1600*4,'声轨长度不符');
 const pcm=path.join(os.tmpdir(),'impact-'+randomUUID()+'.pcm');
 fs.mkdirSync(path.dirname(file),{recursive:true});
 fs.writeFileSync(pcm,audio,{flag:'wx'});
 const stage=path.join(path.dirname(file),'.'+randomUUID()+'.mp4');
 const child=spawn('ffmpeg',['-loglevel','error','-hide_banner','-xerror','-y','-f','image2pipe','-framerate','30','-vcodec',codec,'-i','pipe:0',
   '-f','s16le','-ar','48000','-ac','2','-i',pcm,'-map','0:v','-map','1:a','-c:v','libx264','-crf',String(crf),'-threads','4','-preset','medium',
   '-pix_fmt','yuv420p','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-vf','scale=out_color_matrix=bt709:out_range=tv',
   '-c:a','aac','-b:a','192k','-movflags','+faststart',stage],{windowsHide:true,stdio:['pipe','ignore','inherit']});
 const done=once(child,'close');
 let error;
 child.stdin.on('error',e=>{error=e});
 try{
   for(let i=0;i<count;i++){
     const buf=await draw(i);
     if(error)throw error;
     if(!child.stdin.write(buf))await once(child.stdin,'drain');
   }
   child.stdin.end();assert.equal((await done)[0],0,'编码中断');
   const stats=probe(stage);assert.equal(stats.frames,count);
   fs.renameSync(stage,file);
   console.log(path.basename(file),stats);
 }finally{
   if(child.exitCode===null){child.kill();await done}
   fs.unlinkSync(pcm);
   if(fs.existsSync(stage))fs.unlinkSync(stage)
 }
}
module.exports={encode,probe,fps};
