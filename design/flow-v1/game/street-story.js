/* 四条剧情共用一张赛程。只从剧情胜场推导进度，单人首胜另算。 */
(function(root, factory) {
  if (typeof module==='object' && module.exports) module.exports=factory(require('./engine.js'),require('./challenges.js'));
  else root.GuobaoStreet=factory(root.GuobaoEngine,root.GuobaoChallenges);
})(typeof globalThis!=='undefined'?globalThis:this,function(E, challengers){
  'use strict';
  const premise='冠军拿走一张盖好钢印的空白返修单。过保多久都得修，只能填一件。';
  const stories={
    linjin:{
      title:'半截布条', rivals:[2,1,3],
      intro:['我妈的义手已经捏不住针了。','等我赢回来，还得请她把我肘下这半截布缝好。'],
      beats:['游隼指指她的肘弯。“小心，线头开了。”','白瓷递来一枚别针。“先凑合一场。”','砾山认得那针脚。他的第一副拳套，也是林妈妈缝的。','红绫吐出一张红签。义手过保，整整九年。','铃声一响，林烬咬紧了布条。'],
      ending:'第二天，布条上多了两排细密的针脚。翻过来，里面还绣了四个字。“下回护脸。”'
    },
    baici:{
      title:'雨天故障', rivals:[0,2,3],
      intro:['一到雨天，我的义腿就锁死。原厂说我不会走路。','同一批腿，十七个人都“不会走路”。'],
      beats:['林烬抬头看了看棚顶。“快下雨了，速战速决。”','游隼捎来了第十七个签名，白瓷把它刻在膝盖上。','雨水漫上擂台。砾山关了顶棚，却没关掉镜头。','红绫扫过十七个签名，只认出一个相同的固件编号。','白瓷想好了。返修单上只填那个编号。'],
      ending:'原厂给整批义腿推送了修复程序。雨还没停，群里陆续传来十七段踩水声。'
    },
    youzhun:{
      title:'慢了半秒', rivals:[1,3,0],
      intro:['装这双快腿时，我抵押了半秒的神经反射。','腿早过保了，枪响还得等。今晚我来赎那半秒。'],
      beats:['白瓷看着他。“你每次都得先猜铃声吧？”','砾山等了半秒才出拳。游隼头一回觉得这人讨厌。','林烬晃了晃拳套。“别猜。看肩。”','红绫的扫描灯一亮，他就知道封条会从哪边飞来。','零号抬肩。他没等铃响就笑了。'],
      ending:'清晨的起跑线上，游隼终于听清了那声枪响。等他回过神，已经冲出去半条街。'
    },
    lishan:{
      title:'该下班了', rivals:[2,0,1],
      intro:['零号是我带出来的陪练机。它的下班键坏了，原厂说过保不修。','它已经连打了十一年。'],
      beats:['游隼问他要练几轮。砾山说，今天赶着去接个老伙计。','林烬一拳打在他的旧肩甲上。凹痕和零号的拳头一样大。','白瓷递了张旧工牌。“它还认得你吗？”','红绫验完工牌，打出一张存了十一年的加班单。','砾山敲了两下护栏。零号也敲了两下。'],
      ending:'修好按键的零号打了卡，在台阶上坐下来。过了一会儿，它往旁边挪了半个身位。'
    }
  };
  // 同一次改色的立绘、拳架、出招和终局共用缓存版本。
  const zeroPaint='olive1';
  const machines=[
    {id:'hongling',name:'红绫',art:'assets/street/hongling.webp',style:'验保机',
      ability:{name:'封签',text:'接管你一处未保护的空接口，变为它的一级接口。'}},
    {id:'linghao',name:'零号',art:'assets/street/linghao.webp?v='+zeroPaint,mediaVersion:zeroPaint,style:'十一年不败的陪练机',
      ability:{name:'回震',text:'你的未屏蔽牌威力 −2，零号同路最靠前的牌威力 +2。'}}
  ];
  const venues=[
    {name:'后巷拳台',level:'入门',tip:'先手抢线，别把前排的空位全让出去。'},
    {name:'夜班车场',level:'进阶',tip:'对手开始看分差，留一手能翻盘的牌。'},
    {name:'高架夜市',level:'强敌',tip:'小心对手用绝技扳回一路，别只押一条线。'},
    {name:'退件大厅',level:'擂主',tip:'红绫能夺走空接口。抢到要地，尽快落牌。'},
    {name:'原厂主擂',level:'拳王',tip:'零号的回震能同时削你、强化自己。用屏蔽甲顶住。'}
  ];
  const decks=[
    'c01 c01 c02 c02 c03 c34 c05 c06 c13 c14 c07 c08 c11 c23 s01',
    'c01 c01 c02 c34 c03 c03 c04 c05 c14 c14 c07 c08 c11 c15 s02',
    'c01 c01 c04 c02 c34 c14 c39 c05 c09 c08 c35 c26 c19 s01 c06',
    'c01 c01 c02 c34 c39 c04 c04 c14 c14 c08 c08 c35 c17 r01 r03',
    'c01 c01 c04 c04 c14 c14 c39 c39 c08 c08 c07 c35 r01 r01 r03'
  ].map(ids=>ids.split(' '));
  function story(hero){
    return Object.hasOwn(stories,hero)?stories[hero]:null;
  }
  function bout(hero,index){
    const book=story(hero);
    if (!book||!Number.isInteger(index)||index<0||index>=venues.length) return null;
    const npc=index<3?book.rivals[index]:index+1;
    const human=challengers[npc],machine=machines[npc-4];
    const opponent=human?{id:human.fighter,name:human.name,ability:E.abilities[human.fighter],style:human.style}:machine;
    const deck=decks[index].slice();
    // 以手牌配合各自绝技。第二擂需要更多前推，第三擂给砾山保留重拳。
    if(index===1&&opponent.id==='lishan')deck[14]='r01';
    if(index===1&&opponent.id==='youzhun'){
      deck[5]='c04';deck[7]='c39';
    }
    if(index===2&&opponent.id==='lishan'){
      deck[7]='c04';deck[13]='r01';deck[14]='c17';
    }
    return {hero,index,npc,opponent,...venues[index],line:book.beats[index],deck};
  }
  function resolve(encounter) {
    if (!encounter?.story||!encounter.campaign||encounter.solo) return null;
    const stage=bout(encounter.story.hero,encounter.story.index);
    return stage?.npc===encounter.npc?stage:null;
  }
  function progress(c,hero) {
    const cleared=new Set();
    for (const tx of c.transactions) {
      const mark=tx.match?.story;
      if(tx.reward&&tx.winner===0&&mark?.hero===hero&&bout(hero,mark.index)?.npc===tx.npc)cleared.add(mark.index);
    }
    let next=0;
    while (next<venues.length&&cleared.has(next)) next++;
    return next;
  }
  // 低阶对手先找能落牌的地方，再学会算分和留反制。只读本席手牌与公开局面。
  function choose(match,index) {
    const v=match.view(1);
    if (v.phase!=='playing'||v.turn!==1) return null;
    if (index===0 || (index===1 && v.revision%3!==0) || (index===2 && v.revision%5===0)) {
      const actions=E.searchActions(v,1,v.hand).filter(a=>a.type==='place'&&!a.wire);
      if(actions.length){
        if(index===0)return actions[0];
        const points=a=>E.cards[a.cid].power+(v.lanes[Math.floor(a.ti/5)][0]>0?1:0);
        return actions.sort((a,b)=>points(b)-points(a))[0];
      }
    }
    return match.chooseAction(1,{depth:index<3?1:3});
  }
  return {premise,story,machines,bout,resolve,progress,choose,count:venues.length};
});
