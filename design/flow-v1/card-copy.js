/* 主界面只显示核心能力；完整原文与规则留在帮助。 */
(function () {
  'use strict';
  window.CardCopy = { text: function (card) {
    var e = card.eff || {}, n = e.amt;
    var trigger = card.type === 'spell' ? '注入：' : '部署：';
    if(card.socketBoost)return '布线：上、下己方空接口各 +2级（最高3级）；不增加牌的威力。有牌格无效，中立或敌方空接口按常规夺取。';
    switch (e.type) {
      case 'buff': if(['c37','c38','c39'].includes(card.id))return card.flavor; return card.id==='s01'?trigger+'上、下、前方三格友牌威力 +'+n+'。':trigger + '范围内友牌威力 +' + n + '。';
      case 'debuff': return trigger + (card.id==='c06'||card.id==='s02'?'仅正前1格':card.id==='c13'?'仅上、下斜前2格':'范围内')+'敌牌威力 −' + n + '，击破后该格变为中立零级。'+(card.id==='c13'?'正前格不减威力。':card.id==='s02'?'不布线，不夺地。':'');
      case 'destroy': return trigger + '摧毁范围内敌牌，被击破的格子变为中立零级。';
      case 'suppress': return trigger + '范围内敌方空接口降1级；有牌格无效。';
      case 'nova': return trigger + '范围内敌我牌威力 −' + n + '，归零摧毁。屏蔽牌免疫。';
      case 'mimic': return trigger + '范围内每有1张敌牌，本牌威力 +' + n + '。';
      case 'devour': return trigger + '拆解范围内威力最高的1张友牌，获得其威力。';
      case 'grow': return '在场时，每失去一张其他己方场上牌，威力 +' + n + '，不限距离，成长无上限。献祭、拆解也计入，单纯落牌不触发。';
      case 'deathGrow': return '在场时，己方每完成一次换装或主动拆解，本牌威力 +'+n+'。敌方击破和过载误伤不触发。';
      case 'shield': return '免疫敌方减益和摧毁，也免疫双方的爆闪线圈与过载。';
      case 'inherit': return '继承被换装牌的当前威力，再加基础威力 '+card.power+'。'+(card.id==='r03'?'向上、下布线，不向前。':'向前布线。');
      case 'lane': return '赢下本路时，总分 +' + n + '。';
      case 'laneEcho': return '部署时，同路每张其他友牌使本牌威力 +1。';
      case 'draw': return '额外抽' + n + '张。';
      default:
        if(card.type==='replace')return '替换友牌，无视接口等级。';
        var route=(card.Y||[]).map(function(o){return (o[0]<0?'上'+(-o[0]):o[0]>0?'下'+o[0]:'')+(o[1]<0?'后'+(-o[1]):o[1]>0?'前'+o[1]:'');}).join('、');
        return (route?'布线：'+route+'。':'不布线，以威力争夺本路。')+(['c04','c08'].indexOf(card.id)>=0?'可飞线：威力 −1，接通斜上或斜下1格。':'');
    }
  }};
  // 整卡图印有威力。热插拔调整后用新地址，避免命中旧版 4 点卡面。
  window.CardCopy.setupArt = function (card, thumbnail) {
    const version = card.id === 'r01' ? '?power=' + card.power : '';
    return 'three-lab/assets/setup-cards/' + (thumbnail ? 'thumbs/' : '') + encodeURIComponent(card.id) + '.webp' + version;
  };
}());
