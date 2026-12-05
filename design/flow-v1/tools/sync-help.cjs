'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,'data.js'),'utf8'),ctx);vm.runInNewContext(fs.readFileSync(path.join(root,'card-copy.js'),'utf8'),ctx);
const types={unit:'配件',spell:'协议',replace:'换装',summon:'禁装'},rarities={common:'普通',rare:'稀有',epic:'史诗'};
const escape=x=>String(x||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let html=fs.readFileSync(path.join(root,'help.html'),'utf8');
const rendered={};
for(const card of ctx.window.FlowData.cards){
  const y=card.Y.map(o=>o.join(',')),r=card.R.map(o=>o.join(','));let grid='';
  for(let row=-2;row<=2;row++)for(let col=-2;col<=2;col++){const k=[row,col].join(','),cls=!row&&!col?'is-origin':y.includes(k)&&r.includes(k)?'is-both':y.includes(k)?'is-y':r.includes(k)?'is-r':'';grid+='<i class="help-cell '+cls+'"></i>';}
  const text=ctx.window.CardCopy.text(card),range=points=>points.length?points.map(p=>'['+p.join(',')+']').join(' '):'无';
  const replacement='<details class="help-card" id="card-'+card.id+'"><summary><span class="help-card-id">'+card.id+'</span>'+escape(card.name)+'</summary><div class="help-card-body"><p class="help-card-model">'+escape(card.model)+'</p><p class="help-card-stats"><span>'+types[card.type]+'</span><span>'+rarities[card.rar]+'</span><span>'+card.rank+'阶接口</span><span>基础威力 '+card.power+'</span></p><p class="help-card-flavor">'+escape(text)+'</p><div class="help-card-range"><div class="help-range-grid" aria-hidden="true">'+grid+'</div><div class="help-card-coordinates"><p><b>Y 布线</b><br><code>'+range(card.Y)+'</code></p><p><b>R 作用区</b><br><code>'+range(card.R)+'</code></p></div></div></div></details>';
  rendered[card.id]=replacement;
}
const groups=Object.keys(types).map(type=>{const cards=ctx.window.FlowData.cards.filter(c=>c.type===type);return '<div class="help-card-group"><h3>'+types[type]+' / '+cards.length+'种</h3><div class="help-card-grid">\n'+cards.map(c=>rendered[c.id]).join('\n')+'\n</div></div>';}).join('\n');
html=html.replace(/(<section class="help-section" id="cards"[^>]*>)[\s\S]*?(<\/section>)/,(_,start,end)=>start+'\n<div class="help-section-title"><h2 id="cards-title"><small>04 /</small> 卡牌详情</h2><a href="#contents">目录</a></div>\n'+groups+'\n'+end);
html=html.replace(/卡牌详情 <span>\d+<\/span>/,'卡牌详情 <span>'+ctx.window.FlowData.cards.length+'</span>');
fs.writeFileSync(path.join(root,'help.html'),html);console.log('已同步'+ctx.window.FlowData.cards.length+'张卡牌帮助。');
