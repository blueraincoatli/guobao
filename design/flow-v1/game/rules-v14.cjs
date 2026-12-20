/* 第二轮试玩数据补丁：浏览器资料与权威引擎共用此输入。 */
'use strict';
module.exports={
  abilities:{
    linjin:{name:'焚线',text:'一张未被屏蔽的敌牌威力 −3。击破后，该格变为中立零级。'},
    baici:{name:'返修',text:'一张己方牌威力 +3。'},
    youzhun:{name:'跃接',text:'从己方接口跨越最多两格，将空格接为己方至少二级接口。'},
    lishan:{name:'断桩',text:'拆除一个敌方空接口，使其成为中立零级格。'}
  },
  cards:{
    s01:{R:[[-1,0],[0,1],[1,0]],eff:{type:'buff',amt:1},flavor:'以己方接口为注入点，上、下、前方三格的友方牌威力 +1。不占格，不连通接口。'},
    s02:{model:'IN-E2 单点干扰协议',R:[[0,1]],flavor:'以己方接口为注入点，仅正前一格敌牌威力减2，归零摧毁。不影响上、下、身后，不布线、不夺取阵地。'},
    c02:{Y:[[-1,0],[0,2]],flavor:'向上方一格和正前方两格布线。'},
    c03:{Y:[[0,1],[1,1]],flavor:'向正前和相邻下斜前各布线一格，不再跨两列。'},
    c04:{Y:[],flavor:'一级3威力，不直接布线。可牺牲1威力飞线，接通斜上或斜下一个接口。'},
    c06:{rank:1,power:1,model:'EM-01 单点干扰探针',R:[[0,1]],eff:{type:'debuff',amt:1},flavor:'向前方布线一格；仅正前一格敌牌减1威力，归零摧毁。'},
    c13:{model:'SC-01 双斜散扰线圈',R:[[-1,1],[1,1]],flavor:'向前方布线一格；仅上、下斜前两格敌牌各减1威力，归零摧毁。正前格不受技能影响。'},
    c14:{model:'BI-02 双斜接口',Y:[[-1,1],[1,1]],flavor:'向落点的前方斜上一格、斜下一格各布线，接通两处空阵地；不向正前或后方布线。'},
    c09:{name:'接口倍增器',model:'IO-02 双路接口倍增器',power:1,Y:[[-1,0],[1,0]],socketBoost:2},
    c15:{power:3,flavor:'二级3威力，向前方、上方和下方各布线一格；比下挂支架少1威力，多一个上方接口。'},
    c17:{rank:2,power:2,model:'FC-02 远距熔断切割器',R:[[0,2]]},
    c20:{power:3,model:'EM-03 远距三点干扰器',R:[[-1,1],[0,2],[1,1]]},
    c25:{eff:{type:'grow',amt:1},flavor:'向前方连通一个接口。在场时，每失去一张其他己方场上牌，本牌威力 +1，成长无上限。换装献祭和主动拆解也计入，外部强化另计。'},
    c24:{R:[[-1,1],[0,2],[1,1]]},
    c30:{R:[[0,1],[0,2]]},
    c22:{Y:[],flavor:'三级7威力，不布线，集中输出争夺本路。'},
    c32:{power:4,flavor:'三级4威力，向前方、上方和下方布线；免疫敌方减益、摧毁及双方过载伤害。'},
    r01:{power:3,flavor:'摧毁一张己方牌并在原格换装，无视接口等级；向前方连通一个接口。基础威力 3。'},
    r03:{power:1,Y:[[-1,0],[1,0]],flavor:'继承被换装牌的当前威力，再加1；向上、下布线，不向前布线。'}
  },
  addedCards:[{
    id:'c33',name:'余烬回收核',original:'余烬回收核',model:'RC-02 余烬回收核心',type:'unit',typeLabel:'配件',
    rank:2,power:2,rar:'rare',sym:'',Y:[[0,1]],R:[],eff:{type:'deathGrow',amt:2},
    flavor:'在场时，己方每完成一次换装或主动拆解，本牌威力 +2。被敌方击破或过载误伤不触发。',art:'assets/parts-boost.png'
  },
  {id:'c34',name:'下沉接头',model:'DN-01 下折接头',type:'unit',typeLabel:'配件',rank:1,power:1,rar:'common',Y:[[1,0],[0,2]],R:[],flavor:'向下方一格和正前方两格布线。',art:'assets/cards-v3/c34.webp'},
  {id:'c35',name:'上托支架',model:'BR-02 上托支架',type:'unit',typeLabel:'配件',rank:2,power:4,rar:'rare',Y:[[0,1],[-1,0]],R:[],flavor:'向正前方和上方各布线一格。',art:'assets/cards-v3/c35.webp'},
  {id:'c36',name:'下挂屏蔽甲',model:'SH-03D 下挂屏蔽甲',type:'unit',typeLabel:'配件',rank:2,power:3,rar:'rare',Y:[[0,1],[1,0]],R:[],eff:{type:'shield',amt:0},flavor:'向正前方和下方布线，护盾抵抗干扰。',art:'assets/cards-v3/c36.webp'},
  {id:'c37',name:'下行高功供能',model:'PW-02D 下行供能线圈',type:'unit',typeLabel:'配件',rank:2,power:3,rar:'epic',Y:[[0,1],[1,0]],R:[[1,1]],eff:{type:'buff',amt:3},flavor:'向正前方和下方布线，斜下前方的友牌威力 +3。',art:'assets/cards-v3/c37.webp'},
  {id:'c38',name:'交叉分线器',model:'XJ-04 四臂分线器',type:'unit',typeLabel:'配件',rank:2,power:2,rar:'rare',Y:[[-1,-1],[-1,1],[1,-1],[1,1]],R:[[-1,-1],[-1,1],[1,-1],[1,1]],eff:{type:'buff',amt:1},flavor:'四个相邻对角格：空格布线，友牌威力 +1。',art:'assets/cards-v3/c38.webp'},
  {id:'c39',name:'跨路中继',model:'LR-02 跨路中继器',type:'unit',typeLabel:'配件',rank:1,power:1,rar:'common',Y:[[-2,1],[2,1]],R:[[-2,1],[2,1]],eff:{type:'buff',amt:1},flavor:'向前一列、上下相隔两行的格子：空格布线，友牌威力 +1。在上路或下路部署才能接到另一条边路。',art:'assets/cards-v3/c39.webp'}],
  decks:{
    territory:{cards:['c01','c01','c02','c34','c03','c39','c14','c09','c04','c04','c13','c38','c08','c25','c19'],desc:'用抬升或下沉接头争夺入口，交叉分线器从中路连接四角，跨路中继从边路接到对面边路。'},
    enhance:{cards:['c01','c04','c04','c03','c03','c25','c05','c05','c11','c12','c09','c06','c13','s02','s01'],desc:'用增益强化主力，同时带上低阶干扰和减分协议；群体供能改为每张加1。'},
    rebuild:{cards:['c33','c01','c02','c03','c03','c14','c04','c06','c13','r01','r02','r03','s02','c17','c09'],desc:'先装余烬回收核，每次换装让它获得 2 点威力。用干扰牌削弱敌方主力。'}
  }
};
