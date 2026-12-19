'use strict';
// ffprobe 检查每条影片的屏幕比例、30fps 时间轴和音轨；同角色横竖屏的 PCM 必须相同。
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const {peak,read,R}=require('./sound/dsp.cjs');
const root=path.resolve(__dirname,'../../flow-v1/three-lab/assets/knockout');
const expected={linjin:[96,86,38],baici:[92,84,35],youzhun:[84,80,31],lishan:[108,94,43],hongling:[91,83,19],linghao:[91,83,19]};
let count=0,size=0,max=0;
for(const [id,[win,loss,hit]] of Object.entries(expected)){
  for(const role of ['victory','defeat']){
    const n=role==='victory'?win:loss,t=(role==='victory'?hit:19)/30;
    let track=null;
    for(const hd of [true,false])for(const phone of [true,false]){
      const file=path.join(root,hd?'hd':'',phone?'portrait':'',id+'-'+role+'.mp4');
      const meta=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',file],{windowsHide:true}));
      const [v,a]=meta.streams;
      assert.deepEqual([v.codec_name,v.r_frame_rate,v.pix_fmt,+v.nb_frames],['h264','30/1','yuv420p',n],file);
      assert.deepEqual([v.width,v.height],hd?phone?[1080,1920]:[2240,1280]:phone?[720,1280]:[1120,640],file);
      assert.deepEqual([a.codec_name,a.channels,+a.sample_rate],['aac',2,R],file);
      assert(Math.abs(a.duration-n/30)<.035&&Math.abs(v.duration-n/30)<.001,file);
      const audio=read(file,2);
      if(track)assert(Buffer.from(audio.buffer,audio.byteOffset,audio.byteLength).equals(track),file);
      else track=Buffer.from(audio.buffer,audio.byteOffset,audio.byteLength);
      const high=peak(audio);
      const blow=peak(audio.slice(Math.round((t-.010)*2*R),Math.round((t+.090)*2*R)));
      assert(high<1&&blow>.42,file+' '+high+'/'+blow);
      max=Math.max(high,max);
      size+=fs.statSync(file).size;
      count++;
    }
    console.log(id,role,n+'f');
  }
}
console.log(count+' 条影片通过，合计 '+(size/1e6).toFixed(1)+' MB，解码峰值 '+(20*Math.log10(max)).toFixed(2)+' dBFS');
