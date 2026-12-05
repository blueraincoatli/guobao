(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./engine.js'));else root.GuobaoChallenges=factory(root.GuobaoEngine);})(typeof globalThis!=='undefined'?globalThis:this,function(E){
  'use strict';
  var champion=['c01','c04','c09','c09','c14','c25','c31','c07','c08','s03','r03','c28','c29','c16','u01'];
  return [
    {fighter:'linjin',name:'林烬',style:'抢线 / 焚线拆牌',deck:E.decks[0].cards.slice()},
    {fighter:'baici',name:'白瓷',style:'强化 / 返修保住主力',deck:E.decks[1].cards.slice()},
    {fighter:'youzhun',name:'游隼',style:'回收 / 跃接展开',deck:E.decks[2].cards.slice()},
    {fighter:'lishan',name:'砾山',style:'禁装 / 断桩压缩入口',deck:champion}
  ];
});
