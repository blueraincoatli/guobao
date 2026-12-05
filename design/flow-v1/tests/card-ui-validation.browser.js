(function(){
  var results=[];
  function check(ok,name,detail){results.push({ok:!!ok,name:name,detail:detail});if(!ok)throw Error(name+': '+JSON.stringify(detail));}
  var cards=Array.from(document.querySelectorAll('.hand .card-face,.field-card,.sample-wrap .card-face')).filter(function(card){return card.getClientRects().length>0;});
  check(cards.length>=11,'手牌与场上共用信息栏');
  cards.forEach(function(card){
    var strip=card.querySelector('.card-readout'),art=card.querySelector('.card-art,.art-grid');
    var bank=card.querySelector('.card-interfaces'),rank=Number(bank.dataset.level);
    check(bank.querySelectorAll('.card-interface-port').length===rank,'实体接口数量等于等级 '+rank);
    check(bank.parentElement===card&&bank.offsetLeft===0&&bank.offsetTop===0,'接口使用与底仓相同的根坐标');
    var rail=bank.querySelector('.interface-mount-rail').getBBox();
    check(rail.x<0&&rail.x+rail.width>0&&rail.y>=100&&rail.y+rail.height<=138,'安装座跨接底仓左边缘');
    var wire=bank.querySelector('.harness-route').getBBox();
    check(wire.x>=-4.1&&wire.x+wire.width<=.1&&wire.y>=103&&wire.y+wire.height<=134,'走线贴壳且保持在底仓高度');
    check(getComputedStyle(bank.querySelector('.interface-cable')).strokeWidth==='3.9px','线缆加粗');
    Array.from(bank.querySelectorAll('.card-interface-port')).forEach(function(port){var flange=port.querySelector('.edge-flange').getBBox();check(flange.x<0&&flange.x+flange.width>0,'每个接头法兰嵌入壳体');});
    check(getComputedStyle(card).clipPath==='none','装置轮廓允许侧边接口和线缆伸出');
    check(!!card.querySelector('.device-enclosure'),'有独立金属底仓');
    check(strip.contains(card.querySelector('.card-name'))&&strip.contains(card.querySelector('.card-value')),'牌名与分值同栏');
    var artBottom=art.offsetTop+art.offsetHeight;
    check(strip.offsetTop>=artBottom-1,'下栏不进入5×5区域',{artBottom:artBottom,stripTop:strip.offsetTop});
  });
  check(document.querySelectorAll('.card-top,.rank-mark').length===0,'移除上方等级与威力');
  var self=document.querySelector('.hand .is-self');
  check(getComputedStyle(self,'::after').backgroundImage.includes('origin-reticle.svg'),'原点使用科技定位线');
  var both=document.querySelector('.hand .is-both');
  check(getComputedStyle(both,'::after').borderTopColor==='rgb(180, 255, 141)','复合格统一绿色');
  check(!getComputedStyle(both,'::after').backgroundImage.includes('135deg'),'复合格无对角分区');
  check(document.documentElement.scrollWidth<=innerWidth+1,'无横向溢出');
  return {date:'2026-12-05',viewport:[innerWidth,innerHeight],passed:true,checks:results};
})();
