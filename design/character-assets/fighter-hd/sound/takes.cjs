'use strict';
// 一次性整理素材。将 credits.txt 所列的原包解开至同一目录，参数传入该目录。
// 游戏只读取混好的 mp3，此处的独立录音片段供离线重混使用。
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.resolve(process.argv[2]), rate=48000;
const sources=[];
function collect(dir){
  for(const file of fs.readdirSync(dir,{withFileTypes:true})){
    const full=path.join(dir,file.name);
    if(file.isDirectory())collect(full);
    else if(/\.(wav|flac|mp3)$/i.test(full))sources.push(full.replaceAll('\\','/'));
  }
}
collect(root);
const parts=[],map={};
let start=0;
function take(id,ending,from=0,length=2){
  const file=sources.find(f=>f.endsWith('/'+ending));
  if(!file)throw Error('缺少录音 '+ending);
  const data=execFileSync('ffmpeg',['-v','error','-nostdin','-ss',String(from),'-i',file,'-t',String(length),'-ac','1','-ar',String(rate),'-f','s16le','pipe:1'],{windowsHide:true,maxBuffer:5000000});
  if(!data.length)throw Error('录音为空 '+ending);
  map[id]={file:ending,start,samples:data.length/2};
  start+=data.length/2;
  parts.push(data);
}
const nn=i=>String(i).padStart(2,'0');
for(const i of [10,14,16,20,22,24,28,32,33,34,36])take('h'+i,'hit'+nn(i)+'.mp3.flac',0,.74);
for(const i of [2,3,4,5])take('p'+i,'qubodupPunch'+nn(i)+'.flac');
for(const i of [3,6,7,10])take('t'+i,'wet_towel_on_floor-'+nn(i)+'.flac');
for(const [i,key] of ['metal_button_press1','metal_button_press2','metal_interaction1','metal_interaction2','metal_swing1'].entries())take('m'+(i+1),key+'.wav');
for(const i of [2,3])for(const name of ['attack1','attack2','attack3','jump1'])take('v'+i+name,'Type '+i+'/'+name+'.wav');
for(const id of ['1yell9','1yell15','3yell3','3yell4','3grunt4'])take(id,id+'.wav');
for(const [i,t,d] of [[3,1.5,4.8],[4,1.15,4.4],[6,2.5,3.4],[10,3,25]]){
  const fn=sources.find(f=>f.includes('Crowd Cheering Sounds - '+nn(i)+' - '));
  take('c'+i,path.basename(fn),t,d);
}
execFileSync('ffmpeg',['-v','error','-nostdin','-y','-f','s16le','-ar',String(rate),'-ac','1','-i','pipe:0','-compression_level','10',path.join(__dirname,'takes.flac')],{input:Buffer.concat(parts),windowsHide:true});
fs.writeFileSync(path.join(__dirname,'takes.json'),JSON.stringify(map,null,2)+'\n');
