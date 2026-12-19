'use strict';
// 终局影片的离线重制。原片逐帧恢复线条，保留部分原色笔触，音轨另在合成阶段写入。
// 输入是未加字幕的 30fps 原片目录。视频超分只在制作机执行，正式站不分发模型和工具。
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const src=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]),tool=path.resolve(process.argv[4]);
if(src===out)throw Error('输入与输出必须分开');
function run(exe,args){
 return execFileSync(exe,args.map(String),{windowsHide:true,encoding:'utf8',maxBuffer:8192*1024,timeout:600000,stdio:['ignore','pipe','pipe']});
}
function probe(file){
 const p=JSON.parse(run('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=width,height,r_frame_rate,nb_frames,pix_fmt','-of','json',file])).streams[0];
 assert.equal(p.r_frame_rate,'30/1');return p;
}
function master(id,role,portrait){
 const file=id+'-'+role+'.mp4',name=(portrait?'portrait/':'')+file,input=path.join(src,name),target=path.join(out,name);
 const {nb_frames,width,height}=probe(input);
 assert.deepEqual([width,height],portrait?[720,1280]:[1120,640]);
 const [w,h]=portrait?[1080,1920]:[2240,1280];
 const valid=f=>{
   const p=probe(f);assert.deepEqual([p.width,p.height,p.nb_frames,p.pix_fmt],[w,h,nb_frames,'yuv420p']);
 };
 if(fs.existsSync(target)){valid(target);return}
 fs.mkdirSync(path.dirname(target),{recursive:true});
 const tmp=fs.mkdtempSync(path.join(out,'frames-')),raw=path.join(tmp,'raw'),sharp=path.join(tmp,'sr');
 fs.mkdirSync(raw);fs.mkdirSync(sharp);
 const seq=dir=>path.join(dir,'%05d.png');
 run('ffmpeg',['-v','error','-nostdin','-i',input,'-an','-vf','scale=in_color_matrix=bt709:out_range=pc,format=rgb24','-fps_mode','passthrough','-compression_level','1',seq(raw)]);
 assert.equal(fs.readdirSync(raw).length,Number(nb_frames));
 run(tool,['-i',raw,'-o',sharp,'-m',path.join(path.dirname(tool),'models'),'-n','realesr-animevideov3','-s',2,'-j','2:2:3','-t',384,'-f','png']);
 assert.deepEqual(fs.readdirSync(raw).sort(),fs.readdirSync(sharp).sort());
 const blend='[0:v]format=gbrp[clean];[1:v]scale=iw*2:ih*2:flags=lanczos,format=gbrp[base];'+
   '[clean][base]blend=all_expr=0.76*A+0.24*B,scale='+w+':'+h+':flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p[v]';
 const dest=path.join(tmp,'clip.mp4');
 run('ffmpeg',['-v','error','-nostdin','-framerate',30,'-i',seq(sharp),'-framerate',30,'-i',seq(raw),'-filter_complex_threads',3,
   '-filter_complex',blend,'-map','[v]','-an','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
   '-c:v','libx264','-threads',5,'-preset','medium','-crf',portrait?19:19.5,'-tune','animation',
   '-maxrate',portrait?'9500k':'12500k','-bufsize',portrait?'10000k':'13000k','-movflags','+faststart',dest]);
 valid(dest);fs.renameSync(dest,target);
 console.log(name,nb_frames,'frames',w+'x'+h,fs.statSync(target).size);
 // 仅删除由本次命令在目标文件夹下创建的临时帧。
 if(path.dirname(tmp)===out&&path.basename(tmp).startsWith('frames-'))fs.rmSync(tmp,{recursive:true,force:true});
}
const ids=process.argv.length>5?process.argv.slice(5):['lishan','linjin','baici','youzhun','hongling','linghao'];
for(const id of ids){
 if(!/^(linjin|baici|youzhun|lishan|hongling|linghao)$/.test(id))throw Error('未知选手');
 for(const portrait of [false,true])for(const role of ['victory','defeat'])master(id,role,portrait);
}
