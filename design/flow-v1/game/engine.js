/* 自动生成：node tools/build-engine.cjs；规则来源为旧正式程序。 */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.GuobaoEngine=factory();})(typeof globalThis!=='undefined'?globalThis:this,function factory() {
  'use strict';
  var RULES_VERSION='candidate-v15.15';
  var RECONNECT_LIMIT=2,RECONNECT_LEVEL=2;
  var ABILITIES={"linjin":{"name":"焚线","text":"一张未被屏蔽的敌牌威力 −3。击破后，该格变为中立零级。"},"baici":{"name":"返修","text":"一张己方牌威力 +3。"},"youzhun":{"name":"跃接","text":"从己方接口跨越最多两格，将空格接为己方至少二级接口。"},"lishan":{"name":"断桩","text":"拆除一个敌方空接口，使其成为中立零级格。"}};
var CARDS=[
  {
    "id": "c01",
    "name": "前推驱动",
    "rank": 1,
    "power": 2,
    "rar": "common",
    "sym": "",
    "Y": [
      [
        0,
        1
      ]
    ],
    "R": [],
    "flavor": "最基础的星辉单位，向前延伸一格阵地。",
    "type": "unit",
    "original": "星光步兵"
  },
  {
    "id": "c02",
    "name": "抬升接头",
    "rank": 1,
    "power": 1,
    "rar": "common",
    "sym": "",
    "Y": [
      [
        -1,
        0
      ],
      [
        0,
        2
      ]
    ],
    "R": [],
    "flavor": "向上方一格和正前方两格布线。",
    "type": "unit",
    "original": "彗星雏鸟"
  },
  {
    "id": "c03",
    "name": "侧步驱动",
    "rank": 1,
    "power": 1,
    "rar": "common",
    "sym": "",
    "Y": [
      [
        0,
        1
      ],
      [
        1,
        1
      ]
    ],
    "R": [],
    "flavor": "向正前和相邻下斜前各布线一格，不再跨两列。",
    "type": "unit",
    "original": "星云蟹"
  },
  {
    "id": "c04",
    "name": "强扭电机",
    "rank": 1,
    "power": 3,
    "rar": "common",
    "sym": "",
    "Y": [],
    "R": [],
    "flavor": "一级3威力，不直接布线。可牺牲1威力飞线，接通斜上或斜下一个接口。",
    "type": "unit",
    "original": "北斗小熊"
  },
  {
    "id": "c05",
    "name": "供能接头",
    "rank": 1,
    "power": 1,
    "rar": "common",
    "sym": "",
    "Y": [
      [
        0,
        1
      ]
    ],
    "R": [
      [
        -1,
        1
      ]
    ],
    "eff": {
      "type": "buff",
      "amt": 2
    },
    "flavor": "部署时，红区内的友方卡牌威力+2。",
    "type": "unit",
    "original": "星芒鳐"
  },
  {
    "id": "c06",
    "name": "干扰探针",
    "rank": 1,
    "power": 1,
    "rar": "common",
    "sym": "",
    "Y": [
      [
        0,
        1
      ]
    ],
    "R": [
      [
        0,
        1
      ]
    ],
    "eff": {
      "type": "debuff",
      "amt": 1
    },
    "flavor": "向前方布线一格；仅正前一格敌牌减1威力，归零摧毁。",
    "type": "unit",
    "model": "EM-01 单点干扰探针",
    "original": "暗流星"
  },
  {
    "id": "c13",
    "name": "散扰线圈",
    "rank": 1,
    "power": 1,
    "rar": "common",
    "sym": "",
    "Y": [
      [
        0,
        1
      ]
    ],
    "R": [
      [
        -1,
        1
      ],
      [
        1,
        1
      ]
    ],
    "eff": {
      "type": "debuff",
      "amt": 1
    },
    "flavor": "向前方布线一格；仅上、下斜前两格敌牌各减1威力，归零摧毁。正前格不受技能影响。",
    "type": "unit",
    "model": "SC-01 双斜散扰线圈",
    "original": "星尘散布者"
  },
  {
    "id": "c14",
    "name": "双向接口",
    "rank": 1,
    "power": 2,
    "rar": "common",
    "sym": "",
    "Y": [
      [
        -1,
        1
      ],
      [
        1,
        1
      ]
    ],
    "R": [],
    "flavor": "向落点的前方斜上一格、斜下一格各布线，接通两处空阵地；不向正前或后方布线。",
    "type": "unit",
    "model": "BI-02 双斜接口",
    "original": "双星之影"
  },
  {
    "id": "c07",
    "name": "下挂支架",
    "rank": 2,
    "power": 4,
    "rar": "rare",
    "sym": "",
    "Y": [
      [
        0,
        1
      ],
      [
        1,
        0
      ]
    ],
    "R": [],
    "flavor": "凝视日蚀的哨兵，纵向与前方同时拓阵。",
    "type": "unit",
    "original": "蚀之守望者"
  },
  {
    "id": "c08",
    "name": "重拳伺服",
    "rank": 2,
    "power": 5,
    "rar": "rare",
    "sym": "",
    "Y": [
      [
        0,
        1
      ]
    ],
    "R": [],
    "flavor": "守护星冠的重装卫士，威力扎实。",
    "type": "unit",
    "original": "冠卫兵"
  },
  {
    "id": "c09",
    "name": "接口倍增器",
    "rank": 1,
    "power": 1,
    "rar": "rare",
    "sym": "",
    "Y": [
      [
        -1,
        0
      ],
      [
        1,
        0
      ]
    ],
    "R": [],
    "flavor": "不拓展任何阵地的孤高刺客，低耗高威。",
    "type": "unit",
    "model": "IO-02 双路接口倍增器",
    "socketBoost": 2,
    "original": "虚空潜行者"
  },
  {
    "id": "c10",
    "name": "胜路增压",
    "rank": 2,
    "power": 2,
    "rar": "rare",
    "sym": "",
    "Y": [
      [
        0,
        1
      ]
    ],
    "R": [],
    "eff": {
      "type": "lane",
      "amt": 4
    },
    "flavor": "所在车道获胜时，你的总分额外+4。",
    "type": "unit",
    "original": "星潮歌者"
  },
  {
    "id": "c11",
    "name": "脉冲助推",
    "rank": 2,
    "power": 2,
    "rar": "rare",
    "sym": "",
    "Y": [
      [
        0,
        1
      ],
      [
        -1,
        1
      ]
    ],
    "R": [
      [
        1,
        1
      ]
    ],
    "eff": {
      "type": "buff",
      "amt": 2
    },
    "flavor": "部署时，红区内的友方卡牌威力+2。",
    "type": "unit",
    "original": "脉冲星机关"
  },
  {
    "id": "c15",
    "name": "三向分线",
    "rank": 2,
    "power": 3,
    "rar": "rare",
    "sym": "",
    "Y": [
      [
        0,
        1
      ],
      [
        1,
        0
      ],
      [
        -1,
        0
      ]
    ],
    "R": [],
    "flavor": "二级3威力，向前方、上方和下方各布线一格；比下挂支架少1威力，多一个上方接口。",
    "type": "unit",
    "original": "中子核骑士"
  },
  {
    "id": "c19",
    "name": "双路供能",
    "rank": 2,
    "power": 4,
    "rar": "rare",
    "sym": "",
    "Y": [
      [
        0,
        1
      ]
    ],
    "R": [
      [
        -1,
        1
      ],
      [
        1,
        1
      ]
    ],
    "eff": {
      "type": "buff",
      "amt": 1
    },
    "flavor": "部署时，红区内的友方卡牌威力+1。",
    "type": "unit",
    "original": "流星雨指挥使"
  },
  {
    "id": "c21",
    "name": "斜接助推",
    "rank": 2,
    "power": 3,
    "rar": "rare",
    "sym": "",
    "Y": [
      [
        -1,
        1
      ]
    ],
    "R": [
      [
        1,
        1
      ]
    ],
    "eff": {
      "type": "buff",
      "amt": 2
    },
    "flavor": "部署时，红区内的友方卡牌威力+2。",
    "type": "unit",
    "original": "冠冕狮鹫"
  },
  {
    "id": "c12",
    "name": "高功供能",
    "rank": 2,
    "power": 3,
    "rar": "epic",
    "sym": "",
    "Y": [
      [
        0,
        1
      ],
      [
        -1,
        0
      ]
    ],
    "R": [
      [
        -1,
        1
      ]
    ],
    "eff": {
      "type": "buff",
      "amt": 3
    },
    "flavor": "部署时，红区内的友方卡牌威力+3。",
    "type": "unit",
    "original": "极光祭司"
  },
  {
    "id": "c16",
    "name": "重载动力",
    "rank": 3,
    "power": 6,
    "rar": "epic",
    "sym": "",
    "Y": [
      [
        0,
        1
      ]
    ],
    "R": [],
    "flavor": "恒星临终的怒吼，需要三级阵地才能召唤。",
    "type": "unit",
    "original": "超新星巨像"
  },
  {
    "id": "c17",
    "name": "熔断刃",
    "rank": 2,
    "power": 2,
    "rar": "epic",
    "sym": "",
    "Y": [
      [
        0,
        1
      ]
    ],
    "R": [
      [
        0,
        2
      ]
    ],
    "eff": {
      "type": "destroy",
      "amt": 0
    },
    "flavor": "部署时，摧毁红区内的一张敌方卡牌。",
    "type": "unit",
    "model": "FC-02 远距熔断切割器",
    "original": "黑洞捕食者"
  },
  {
    "id": "c18",
    "name": "三叉接口",
    "rank": 3,
    "power": 5,
    "rar": "epic",
    "sym": "",
    "Y": [
      [
        0,
        1
      ],
      [
        -1,
        1
      ],
      [
        1,
        1
      ]
    ],
    "R": [],
    "flavor": "横渡银河的巨影，一次吞下三格前方阵地。",
    "type": "unit",
    "original": "银河巨鲸"
  },
  {
    "id": "c20",
    "name": "深度干扰",
    "rank": 3,
    "power": 3,
    "rar": "epic",
    "sym": "",
    "Y": [
      [
        0,
        1
      ]
    ],
    "R": [
      [
        -1,
        1
      ],
      [
        0,
        2
      ],
      [
        1,
        1
      ]
    ],
    "eff": {
      "type": "debuff",
      "amt": 3
    },
    "flavor": "部署时，红区内的敌方卡牌威力-3（降到0则被摧毁）。",
    "type": "unit",
    "model": "EM-03 远距三点干扰器",
    "original": "事件视界"
  },
  {
    "id": "c22",
    "name": "极限动力",
    "rank": 3,
    "power": 7,
    "rar": "epic",
    "sym": "",
    "Y": [],
    "R": [],
    "flavor": "三级7威力，不布线，集中输出争夺本路。",
    "type": "unit",
    "original": "群星之冠"
  },
  {
    "id": "c23",
    "name": "数据分接",
    "rank": 2,
    "power": 2,
    "rar": "rare",
    "sym": "",
    "Y": [
      [
        0,
        1
      ]
    ],
    "R": [],
    "eff": {
      "type": "draw",
      "amt": 1
    },
    "flavor": "部署时，额外从牌组抽1张牌。",
    "type": "unit",
    "original": "星际赌徒"
  },
  {
    "id": "c24",
    "name": "断供探针",
    "rank": 2,
    "power": 2,
    "rar": "rare",
    "sym": "",
    "Y": [
      [
        0,
        1
      ]
    ],
    "R": [
      [
        -1,
        1
      ],
      [
        0,
        2
      ],
      [
        1,
        1
      ]
    ],
    "eff": {
      "type": "suppress",
      "amt": 1
    },
    "flavor": "部署时，红区内敌方阵地棋子-1（降到0变为中立）。",
    "type": "unit",
    "original": "重力井"
  },
  {
    "id": "c25",
    "name": "自适应核",
    "rank": 1,
    "power": 1,
    "rar": "rare",
    "sym": "",
    "Y": [
      [
        0,
        1
      ]
    ],
    "R": [],
    "eff": {
      "type": "grow",
      "amt": 1
    },
    "flavor": "向前方连通一个接口。在场时，每失去一张其他己方场上牌，本牌威力 +1，成长无上限。换装献祭和主动拆解也计入，外部强化另计。",
    "type": "unit",
    "original": "成长星核"
  },
  {
    "id": "c26",
    "name": "屏蔽装甲",
    "rank": 2,
    "power": 3,
    "rar": "rare",
    "sym": "",
    "Y": [
      [
        0,
        1
      ],
      [
        -1,
        0
      ]
    ],
    "R": [],
    "eff": {
      "type": "shield",
      "amt": 0
    },
    "flavor": "这张卡免疫敌方技能效果（减益/摧毁/超新星）。",
    "type": "unit",
    "original": "圣盾卫星"
  },
  {
    "id": "c27",
    "name": "拆解回收臂",
    "rank": 2,
    "power": 2,
    "rar": "epic",
    "sym": "",
    "Y": [
      [
        0,
        1
      ]
    ],
    "R": [
      [
        -1,
        1
      ],
      [
        1,
        1
      ]
    ],
    "eff": {
      "type": "devour",
      "amt": 0
    },
    "flavor": "部署时，摧毁红区内威力最高的一张友方卡牌，这张卡威力+被吞噬卡的威力。",
    "type": "unit",
    "original": "吞噬星云"
  },
  {
    "id": "c28",
    "name": "爆闪线圈",
    "rank": 3,
    "power": 4,
    "rar": "epic",
    "sym": "",
    "Y": [
      [
        0,
        1
      ]
    ],
    "R": [
      [
        -1,
        1
      ],
      [
        0,
        1
      ],
      [
        1,
        1
      ]
    ],
    "eff": {
      "type": "nova",
      "amt": 2
    },
    "flavor": "部署时，红区内所有卡牌（不分敌我）威力-2，降到0则被摧毁。",
    "type": "unit",
    "original": "超新星引爆"
  },
  {
    "id": "c29",
    "name": "反测增幅",
    "rank": 2,
    "power": 3,
    "rar": "epic",
    "sym": "",
    "Y": [
      [
        0,
        1
      ]
    ],
    "R": [
      [
        0,
        1
      ],
      [
        1,
        1
      ]
    ],
    "eff": {
      "type": "mimic",
      "amt": 2
    },
    "flavor": "部署时，红区内每有一张敌方卡牌，这张卡威力+2。",
    "type": "unit",
    "original": "日冕反射者"
  },
  {
    "id": "c30",
    "name": "断网震荡器",
    "rank": 2,
    "power": 1,
    "rar": "common",
    "sym": "",
    "Y": [],
    "R": [
      [
        0,
        1
      ],
      [
        0,
        2
      ]
    ],
    "eff": {
      "type": "suppress",
      "amt": 1
    },
    "flavor": "部署时，红区内敌方阵地棋子-1（降到0变为中立）。不延伸阵地。",
    "type": "unit",
    "original": "星震仪"
  },
  {
    "id": "c31",
    "name": "缓存接头",
    "rank": 1,
    "power": 1,
    "rar": "common",
    "sym": "",
    "Y": [
      [
        0,
        1
      ]
    ],
    "R": [],
    "eff": {
      "type": "draw",
      "amt": 1
    },
    "flavor": "部署时，额外从牌组抽1张牌。",
    "type": "unit",
    "original": "星云幻象"
  },
  {
    "id": "c32",
    "name": "重载屏蔽甲",
    "rank": 3,
    "power": 4,
    "rar": "epic",
    "sym": "",
    "Y": [
      [
        0,
        1
      ],
      [
        1,
        0
      ],
      [
        -1,
        0
      ]
    ],
    "R": [],
    "eff": {
      "type": "shield",
      "amt": 0
    },
    "flavor": "三级4威力，向前方、上方和下方布线；免疫敌方减益、摧毁及双方过载伤害。",
    "type": "unit",
    "original": "熵能守护兽"
  },
  {
    "id": "s01",
    "type": "spell",
    "name": "供能注入",
    "rank": 0,
    "power": 0,
    "rar": "common",
    "sym": "",
    "Y": [],
    "R": [
      [
        -1,
        0
      ],
      [
        0,
        1
      ],
      [
        1,
        0
      ]
    ],
    "eff": {
      "type": "buff",
      "amt": 1
    },
    "flavor": "以己方接口为注入点，上、下、前方三格的友方牌威力 +1。不占格，不连通接口。",
    "original": "星潮涨落"
  },
  {
    "id": "s02",
    "type": "spell",
    "name": "干扰注入",
    "rank": 0,
    "power": 0,
    "rar": "rare",
    "sym": "",
    "Y": [],
    "R": [
      [
        0,
        1
      ]
    ],
    "eff": {
      "type": "debuff",
      "amt": 2
    },
    "flavor": "以己方接口为注入点，仅正前一格敌牌威力减2，归零摧毁。不影响上、下、身后，不布线、不夺取阵地。",
    "model": "IN-E2 单点干扰协议",
    "original": "陨星坠落"
  },
  {
    "id": "s03",
    "type": "spell",
    "name": "断供指令",
    "rank": 0,
    "power": 0,
    "rar": "rare",
    "sym": "",
    "Y": [],
    "R": [
      [
        -1,
        0
      ],
      [
        0,
        -1
      ],
      [
        0,
        1
      ],
      [
        1,
        0
      ]
    ],
    "eff": {
      "type": "suppress",
      "amt": 1
    },
    "flavor": "法术：以己方一个阵地为锚点，相邻四格的敌方阵地棋子-1，归零变中立。不占格。",
    "original": "引力回响"
  },
  {
    "id": "s04",
    "type": "spell",
    "name": "数据刷新",
    "rank": 0,
    "power": 0,
    "rar": "common",
    "sym": "",
    "Y": [],
    "R": [],
    "eff": {
      "type": "draw",
      "amt": 2
    },
    "flavor": "法术：任意己方阵地为锚点，抽2张牌。不占格、不延伸阵地。",
    "original": "星图重绘"
  },
  {
    "id": "r01",
    "type": "replace",
    "name": "热插拔",
    "rank": 0,
    "power": 3,
    "rar": "rare",
    "sym": "",
    "Y": [
      [
        0,
        1
      ]
    ],
    "R": [],
    "flavor": "摧毁一张己方牌并在原格换装，无视接口等级；向前方连通一个接口。基础威力 3。",
    "original": "星屑转生"
  },
  {
    "id": "r02",
    "type": "replace",
    "name": "功率转接",
    "rank": 0,
    "power": 1,
    "rar": "epic",
    "sym": "",
    "Y": [
      [
        0,
        1
      ]
    ],
    "R": [],
    "eff": {
      "type": "inherit",
      "amt": 0
    },
    "flavor": "献祭：摧毁己方一张卡并在该格落位，威力+被献祭卡的威力。",
    "original": "星核裂变"
  },
  {
    "id": "r03",
    "type": "replace",
    "name": "余热重构",
    "rank": 0,
    "power": 1,
    "rar": "epic",
    "sym": "",
    "Y": [
      [
        -1,
        0
      ],
      [
        1,
        0
      ]
    ],
    "R": [],
    "eff": {
      "type": "inherit",
      "amt": 0
    },
    "flavor": "继承被换装牌的当前威力，再加1；向上、下布线，不向前布线。",
    "original": "超新星余烬"
  },
  {
    "id": "u01",
    "type": "summon",
    "name": "过载",
    "rank": 3,
    "power": 5,
    "rar": "epic",
    "sym": "",
    "Y": [
      [
        0,
        1
      ]
    ],
    "R": [
      [
        -1,
        0
      ],
      [
        0,
        -1
      ],
      [
        0,
        1
      ],
      [
        1,
        0
      ]
    ],
    "eff": {
      "type": "nova",
      "amt": 2
    },
    "flavor": "召唤（限1张）：十字范围内所有卡牌威力-2，归零则摧毁。圣盾免疫。",
    "original": "星冕降临"
  },
  {
    "id": "u02",
    "type": "summon",
    "name": "同频联动",
    "rank": 3,
    "power": 4,
    "rar": "epic",
    "sym": "",
    "Y": [
      [
        0,
        1
      ],
      [
        -1,
        1
      ],
      [
        1,
        1
      ]
    ],
    "R": [],
    "eff": {
      "type": "laneEcho",
      "amt": 0
    },
    "flavor": "召唤（限1张）：本车道每有一张己方卡牌，本卡威力+1。",
    "original": "银河回响"
  },
  {
    "id": "c33",
    "name": "余烬回收核",
    "original": "余烬回收核",
    "model": "RC-02 余烬回收核心",
    "type": "unit",
    "typeLabel": "配件",
    "rank": 2,
    "power": 2,
    "rar": "rare",
    "sym": "",
    "Y": [
      [
        0,
        1
      ]
    ],
    "R": [],
    "eff": {
      "type": "deathGrow",
      "amt": 2
    },
    "flavor": "在场时，己方每完成一次换装或主动拆解，本牌威力 +2。被敌方击破或过载误伤不触发。",
    "art": "assets/parts-boost.png"
  },
  {
    "id": "c34",
    "name": "下沉接头",
    "model": "DN-01 下折接头",
    "type": "unit",
    "typeLabel": "配件",
    "rank": 1,
    "power": 1,
    "rar": "common",
    "Y": [
      [
        1,
        0
      ],
      [
        0,
        2
      ]
    ],
    "R": [],
    "flavor": "向下方一格和正前方两格布线。",
    "art": "assets/cards-v3/c34.webp",
    "sym": ""
  },
  {
    "id": "c35",
    "name": "上托支架",
    "model": "BR-02 上托支架",
    "type": "unit",
    "typeLabel": "配件",
    "rank": 2,
    "power": 4,
    "rar": "rare",
    "Y": [
      [
        0,
        1
      ],
      [
        -1,
        0
      ]
    ],
    "R": [],
    "flavor": "向正前方和上方各布线一格。",
    "art": "assets/cards-v3/c35.webp",
    "sym": ""
  },
  {
    "id": "c36",
    "name": "下挂屏蔽甲",
    "model": "SH-03D 下挂屏蔽甲",
    "type": "unit",
    "typeLabel": "配件",
    "rank": 2,
    "power": 3,
    "rar": "rare",
    "Y": [
      [
        0,
        1
      ],
      [
        1,
        0
      ]
    ],
    "R": [],
    "eff": {
      "type": "shield",
      "amt": 0
    },
    "flavor": "向正前方和下方布线，护盾抵抗干扰。",
    "art": "assets/cards-v3/c36.webp",
    "sym": ""
  },
  {
    "id": "c37",
    "name": "下行高功供能",
    "model": "PW-02D 下行供能线圈",
    "type": "unit",
    "typeLabel": "配件",
    "rank": 2,
    "power": 3,
    "rar": "epic",
    "Y": [
      [
        0,
        1
      ],
      [
        1,
        0
      ]
    ],
    "R": [
      [
        1,
        1
      ]
    ],
    "eff": {
      "type": "buff",
      "amt": 3
    },
    "flavor": "向正前方和下方布线，斜下前方的友牌威力 +3。",
    "art": "assets/cards-v3/c37.webp",
    "sym": ""
  },
  {
    "id": "c38",
    "name": "交叉分线器",
    "model": "XJ-04 四臂分线器",
    "type": "unit",
    "typeLabel": "配件",
    "rank": 2,
    "power": 2,
    "rar": "rare",
    "Y": [
      [
        -1,
        -1
      ],
      [
        -1,
        1
      ],
      [
        1,
        -1
      ],
      [
        1,
        1
      ]
    ],
    "R": [
      [
        -1,
        -1
      ],
      [
        -1,
        1
      ],
      [
        1,
        -1
      ],
      [
        1,
        1
      ]
    ],
    "eff": {
      "type": "buff",
      "amt": 1
    },
    "flavor": "四个相邻对角格：空格布线，友牌威力 +1。",
    "art": "assets/cards-v3/c38.webp",
    "sym": ""
  },
  {
    "id": "c39",
    "name": "跨路中继",
    "model": "LR-02 跨路中继器",
    "type": "unit",
    "typeLabel": "配件",
    "rank": 1,
    "power": 1,
    "rar": "common",
    "Y": [
      [
        -2,
        1
      ],
      [
        2,
        1
      ]
    ],
    "R": [
      [
        -2,
        1
      ],
      [
        2,
        1
      ]
    ],
    "eff": {
      "type": "buff",
      "amt": 1
    },
    "flavor": "向前一列、上下相隔两行的格子：空格布线，友牌威力 +1。在上路或下路部署才能接到另一条边路。",
    "art": "assets/cards-v3/c39.webp",
    "sym": ""
  }
];
var DECKS=[
  {
    "id": "territory",
    "name": "抢线 · 三线突进",
    "desc": "用抬升或下沉接头争夺入口，交叉分线器从中路连接四角，跨路中继从边路接到对面边路。",
    "cards": [
      "c01",
      "c01",
      "c02",
      "c34",
      "c03",
      "c39",
      "c14",
      "c09",
      "c04",
      "c04",
      "c13",
      "c38",
      "c08",
      "c25",
      "c19"
    ]
  },
  {
    "id": "enhance",
    "name": "增幅 · 核心共振",
    "desc": "用增益强化主力，同时带上低阶干扰和减分协议；群体供能改为每张加1。",
    "cards": [
      "c01",
      "c04",
      "c04",
      "c03",
      "c03",
      "c25",
      "c05",
      "c05",
      "c11",
      "c12",
      "c09",
      "c06",
      "c13",
      "s02",
      "s01"
    ]
  },
  {
    "id": "rebuild",
    "name": "换装 · 余烬重构",
    "desc": "先装余烬回收核，每次换装让它获得 2 点威力。用干扰牌削弱敌方主力。",
    "cards": [
      "c33",
      "c01",
      "c02",
      "c03",
      "c03",
      "c14",
      "c04",
      "c06",
      "c13",
      "r01",
      "r02",
      "r03",
      "s02",
      "c17",
      "c09"
    ]
  }
];
var CMAP=Object.create(null);CARDS.forEach(function(c){CMAP[c.id]=c;});var G=null;
function isDeployCard(card){return card.type==="unit"||card.type==="summon";}

function canPlaceAt(p,card,t){
  if(!card||!t)return false;
  if(card.type==="spell")return t.owner===p;
  if(card.type==="replace")return !!t.card&&t.card.owner===p;
  return !t.card&&t.owner===p&&t.pawns>=card.rank;
}

function makeBoard(){
  var board=[];
  for(var r=0;r<3;r++){
    for(var c=0;c<5;c++){
      var owner=-1,pawns=0;
      if(c===0){owner=0;pawns=1;}
      if(c===4){owner=1;pawns=1;}
      board.push({r:r,c:c,owner:owner,pawns:pawns,card:null});
    }
  }
  return board;
}

function resolvePlacementBase(state,p,card,ti){
  var t=state.board[ti],cid=card.id;
  var mirror=(p===1)?-1:1;
  /* 法术牌：不占格、不延伸阵地，只以锚点结算红区技能 */
  if(card.type==="spell"){
    state.log.push(state.names[p]+" 在"+("上中下"[t.r])+"路第"+(t.c+1)+"格施放法术 "+card.sym+card.name+"。");
    resolveSkill(state,p,card,{power:0},t,mirror);
    return;
  }
  /* 献祭牌：摧毁己方原有卡牌，在该格落位，可继承威力 */
  var inherited=0;
  if(card.type==="replace"&&t.card&&t.card.owner===p){
    inherited=t.card.power;
    state.log.push("　献祭：摧毁己方 "+CMAP[t.card.cid].name+"（威力"+inherited+"）腾出格位。");
    destroyCard(state,ti,p,'replace');
  }
  var placed={cid:cid,owner:p,power:card.power,bonus:(card.eff&&card.eff.type==="lane")?card.eff.amt:0};
  if(card.type==="replace"&&card.eff&&card.eff.type==="inherit"){
    placed.power+=inherited;
    state.log.push("　裂变：继承被献祭卡威力+"+inherited+"（现"+placed.power+"）");
  }
  t.card=placed;
  state.log.push(state.names[p]+" 在"+("上中下"[t.r])+"路第"+(t.c+1)+"格部署了 "+card.sym+card.name+"（威力"+placed.power+"）。");
  card.Y.forEach(function(o){
    var rr=t.r+o[0],cc=t.c+o[1]*mirror;
    if(rr<0||rr>2||cc<0||cc>4)return;
    var q=state.board[rr*5+cc];if(q.card||interfaceProtected(q,p))return;state.expandedTargets.push(rr*5+cc);
    if(q.owner===p){q.pawns=Math.min(3,q.pawns+(card.socketBoost||1));}
    else if(q.owner===1-p){/*夺取,保留棋子数*/q.owner=p;}
    else{q.owner=p;q.pawns=1;}
  });
  resolveSkill(state,p,card,placed,t,mirror);
  /* 召唤牌：本车道每张己方卡+1威力 */
  if(card.eff&&card.eff.type==="laneEcho"){
    var echo=0;
    for(var ec=0;ec<5;ec++){
      var eq=state.board[t.r*5+ec];
      if(ec!==t.c&&eq.card&&eq.card.owner===p)echo++;
    }
    if(echo>0){
      placed.power+=echo;
      state.log.push("　召唤：银河回响，本车道每有己方卡+1，本卡威力+"+echo+"（现"+placed.power+"）");
    }
  }
}

function resolveSkill(state,p,card,placed,t,mirror){
  if(!(card.eff&&card.R.length&&["buff","debuff","destroy","suppress","nova","mimic","devour"].indexOf(card.eff.type)>=0))return;
  var enemiesHit=0,alliedBest=null;
  card.R.forEach(function(o){
    var rr=t.r+o[0],cc=t.c+o[1]*mirror;
    if(rr<0||rr>2||cc<0||cc>4)return;
    var q=state.board[rr*5+cc];
    var eff=card.eff;
    if(eff.type==="suppress"){if(q.card||interfaceProtected(q,p))return;
      if(q.owner===1-p&&q.pawns>0){
        q.pawns-=1;
        if(q.pawns<=0){q.owner=-1;q.pawns=0;state.log.push("　技能：敌方阵地塌陷为中立。");}
        else state.log.push("　技能：敌方阵地棋子-1。");
      }
      return;
    }
    if(!q.card)return;
    var c2=CMAP[q.card.cid];
    var prot=c2.eff&&c2.eff.type==="shield";
    if(eff.type==="buff"&&q.card.owner===p){
      changePower(state,rr*5+cc,eff.amt,'buff',t.r*5+t.c);
      state.log.push("　技能：友方 "+c2.name+" 威力+"+eff.amt+"（现"+q.card.power+"）");
    }
    if(eff.type==="debuff"&&q.card.owner===1-p){
      if(prot){state.blocked.push({ti:rr*5+cc,kind:eff.type,amount:eff.amt||0});state.log.push("　技能：敌方 "+c2.name+" 的圣盾抵消了减益。");return;}
      changePower(state,rr*5+cc,-eff.amt,'damage',t.r*5+t.c);
      if(q.card.power<=0){
        state.log.push("　技能：敌方 "+c2.name+" 威力归零，被摧毁！");
        destroyCard(state,rr*5+cc,p);
      }else{
        state.log.push("　技能：敌方 "+c2.name+" 威力-"+eff.amt+"（现"+q.card.power+"）");
      }
    }
    if(eff.type==="destroy"&&q.card.owner===1-p){
      if(prot){state.blocked.push({ti:rr*5+cc,kind:eff.type,amount:eff.amt||0});state.log.push("　技能：敌方 "+c2.name+" 的圣盾免疫了吞噬。");return;}
      state.log.push("　技能：敌方 "+c2.name+" 被黑洞吞噬！");
      destroyCard(state,rr*5+cc,p);
    }
    if(eff.type==="nova"){
      if(prot){state.blocked.push({ti:rr*5+cc,kind:eff.type,amount:eff.amt||0});state.log.push("　技能："+c2.name+" 的圣盾抵挡了超新星。");return;}
      changePower(state,rr*5+cc,-eff.amt,'damage',t.r*5+t.c);
      if(q.card.power<=0){state.log.push("　技能：超新星吞没 "+c2.name+"！");destroyCard(state,rr*5+cc,p);}
      else state.log.push("　技能："+c2.name+" 受超新星冲击，威力-"+eff.amt+"（现"+q.card.power+"）");
    }
    if(eff.type==="mimic"&&q.card.owner===1-p)enemiesHit++;
    if(eff.type==="devour"&&q.card.owner===p){
      if(!alliedBest||q.card.power>alliedBest.card.power)alliedBest=q;
    }
  });
  if(card.eff.type==="mimic"&&enemiesHit>0){
    placed.power+=card.eff.amt*enemiesHit;
    state.log.push("　技能：日冕反射，本卡威力+"+(card.eff.amt*enemiesHit)+"（现"+placed.power+"）");
  }
  if(card.eff.type==="devour"&&alliedBest){
    var ap=alliedBest.card.power;
    state.log.push("　技能：吞噬友方 "+CMAP[alliedBest.card.cid].name+"（威力"+ap+"），本卡威力+"+ap);
    destroyCard(state,alliedBest.r*5+alliedBest.c,p,'devour');
    placed.power+=ap;
  }
}

function clonePublicState(source){
  var board=source.board.map(function(t){
    return {r:t.r,c:t.c,owner:t.owner,pawns:t.pawns,reconnectGuard:t.reconnectGuard,card:t.card?Object.assign({},t.card):null};
  });
  return {phase:'playing',fighters:(source.fighters||['linjin','baici']).slice(),abilitySpent:(source.abilitySpent||[false,false]).slice(),reconnectSpent:(source.reconnectSpent||[0,0]).slice(),board:board,names:(source.names||["左方","右方"]).slice(),log:[]};
}

function simulatePublicMove(source,p,cid,ti){
  var card=CMAP[cid];
  if(!card||!canPlaceAt(p,card,source.board[ti]))return null;
  var state=clonePublicState(source);
  resolvePlacement(state,p,card,ti);
  state.lanes=laneScores(state.board);

  return state;
}

function laneScores(board){
  board=board||G.board;
  var res=[];
  for(var r=0;r<3;r++){
    var s=[0,0],bonus=[0,0];
    for(var c=0;c<5;c++){
      var t=board[r*5+c];
      if(t.card){s[t.card.owner]+=t.card.power;if(t.card.bonus)bonus[t.card.owner]+=t.card.bonus;}
    }
    var win=-1;
    if(s[0]>s[1])win=0;else if(s[1]>s[0])win=1;
    if(win>=0)s[win]+=bonus[win];
    res.push({s:s,win:win});
  }
  return res;
}

function aiSafetyValue(p,view,hand){
  var available=[];
  view.board.forEach(function(t,i){if(!t.card&&t.owner===p&&hand.some(function(id){return isDeployCard(CMAP[id])&&canPlaceAt(p,CMAP[id],t);}))available.push(i);});
  var exits=view.board.filter(function(t){return !t.card&&t.owner===p&&t.pawns>0;}).length;
  if(!hand.some(function(id){return isDeployCard(CMAP[id]);}))return Math.min(exits,5)*1.2;
  var worst=0;
  view.board.forEach(function(t){
    if(t.card||t.owner!==1-p||t.pawns<1)return;
    /* 未知对手手牌：用公开卡表估计一手可能抢走多少入口。 */
    CARDS.forEach(function(card){
      if(!isDeployCard(card)||card.rank>t.pawns)return;
      var hit=0;
      card.Y.forEach(function(o){var r=t.r+o[0],c=t.c+o[1]*(p===0?-1:1);if(r>=0&&r<3&&c>=0&&c<5&&available.indexOf(r*5+c)>=0)hit++;});
      worst=Math.max(worst,hit);
    });
  });
  return Math.min(available.length,6)*2.5+Math.min(exits,6)*1.1-worst*2.2-(available.length===0?22:0)-(available.length>0&&worst>=available.length?16:0);
}

function aiLaneValue(p,lanes){
  var value=0;
  lanes.forEach(function(lane){
    value+=(lane.s[p]-lane.s[1-p])*0.7;
    if(lane.win>=0)value+=(lane.win===p?1:-1)*lane.s[lane.win]*0.55;
  });
  return value;
}

function aiBoardValue(p,view){
  var value=aiLaneValue(p,view.lanes);
  view.board.forEach(function(t){
    if(t.card){
      var eff=CMAP[t.card.cid].eff;
      if(eff&&(eff.type==="grow"||eff.type==="deathGrow"))value+=t.card.owner===p?1:-1;
      return;
    }
    if(t.owner<0)return;
    var forward=t.owner===0?t.c:4-t.c;
    var access=1.1+forward*0.35+(t.pawns-1)*0.6;
    value+=t.owner===p?access:-access;
  });
  return value;
}

function movesForState(state,p,hand){
  var moves=[],seen={};
  hand.forEach(function(cid,hi){
    if(seen[cid])return;seen[cid]=true;
    state.board.forEach(function(t,ti){if(canPlaceAt(p,CMAP[cid],t))moves.push({hi:hi,ti:ti,cid:cid});});
  });
  return moves;
}

function aiStateValue(p,state,hand){
  var view=state.lanes?state:{board:state.board,lanes:laneScores(state.board)};
  var value=aiBoardValue(p,view)+aiSafetyValue(p,view,hand);


  return value;
}

function aiPublicReplies(state,p,ownHand,stats){
  var enemy=1-p,ranked=[],seen={},normal=[],risk=[];
  var ids=CARDS.map(function(card){return card.id;});
  movesForState(state,enemy,ids).forEach(function(mv){
    var view=simulatePublicMove(state,enemy,mv.cid,mv.ti);stats.simulations++;
    var normalValue=aiBoardValue(enemy,view);
    var blocked=aiSafetyValue(p,state,ownHand)-aiSafetyValue(p,view,ownHand);
    ranked.push({move:mv,state:view,normal:normalValue,risk:blocked+normalValue*0.08});
  });
  if(!ranked.length){
    var pass=clonePublicState(state);
    pass.lanes=laneScores(pass.board);return [{state:pass,move:null}];
  }
  normal=ranked.slice().sort(function(a,b){return b.normal-a.normal;});
  risk=ranked.slice().sort(function(a,b){return b.risk-a.risk;});
  var replies=[];
  function add(item){var key=item.move.cid+":"+item.move.ti;if(!seen[key]){seen[key]=true;replies.push(item);}}
  normal.slice(0,2).forEach(add);risk.slice(0,2).forEach(add);
  return replies;
}

function aiChooseMove(p,publicState,ownHand,opts){
  opts=opts||{};
  var state=clonePublicState(publicState),hand=ownHand.slice();
  var stats={roots:0,replies:0,simulations:0,depth:opts.depth===1?1:3};
  var roots=movesForState(state,p,hand).map(function(mv){
    var view=simulatePublicMove(state,p,mv.cid,mv.ti);stats.simulations++;
    var remaining=hand.filter(function(_,i){return i!==mv.hi;});
    var score=aiStateValue(p,view,remaining);
    /* 只让手里确有可接牌的全新落点进入候选，不凭空借未来抽牌。 */
    var unlocked=0;
    remaining.forEach(function(id){if(!isDeployCard(CMAP[id]))return;
      view.board.forEach(function(t,i){if(canPlaceAt(p,CMAP[id],t)&&!canPlaceAt(p,CMAP[id],state.board[i]))unlocked++;});
    });
    return {move:mv,state:view,remaining:remaining,score:score,priority:score+Math.min(unlocked,4)*2};
  });
  if(!roots.length)return {move:null,score:-Infinity,stats:stats};
  roots.sort(function(a,b){return (opts.depth===1?b.score-a.score:b.priority-a.priority)||b.score-a.score||a.move.hi-b.move.hi||a.move.ti-b.move.ti;});
  var best=null;
  roots.slice(0,10).forEach(function(root){
    stats.roots++;
    var score=root.score,plan=null;
    if(opts.depth!==1&&root.remaining.length){
      var replies=aiPublicReplies(root.state,p,root.remaining,stats),values=[];
      replies.forEach(function(reply){
        stats.replies++;
        var follow=movesForState(reply.state,p,root.remaining),top=null;
        follow.forEach(function(mv){
          var after=simulatePublicMove(reply.state,p,mv.cid,mv.ti);stats.simulations++;
          var rest=root.remaining.filter(function(_,i){return i!==mv.hi;});
          var value=aiStateValue(p,after,rest);
          if(!top||value>top.value)top={move:mv,value:value};
        });
        if(!top){var pass=clonePublicState(reply.state);top={move:null,value:aiStateValue(p,pass,root.remaining)};}
        values.push(top.value);
        if(!plan||top.value<plan.value)plan={reply:reply.move,follow:top.move,value:top.value};
      });
      var avg=values.reduce(function(a,b){return a+b;},0)/values.length;
      score=root.score*0.35+avg*0.45+Math.min.apply(null,values)*0.20;
    }
    if(!best||score>best.score)best={move:root.move,score:score,immediate:root.score,plan:plan};
  });
  best.stats=stats;return best;
}

function changePower(state,index,amount,kind,source){
  var target=state.board[index].card;
  if(!target||!amount)return;
  target.power+=amount;
  var changes=state.powerChanges||(state.powerChanges=[]);
  changes.push({ti:index,amount:amount,kind:kind,source:source});
}

function interfaceProtected(tile,actor){
  return tile.reconnectGuard===1-actor;
}

function releaseReconnect(state,actor){
  state.board.forEach(function(tile){if(tile.reconnectGuard===actor)delete tile.reconnectGuard;});
}

function reconnectOptions(state,actor,hand){
  if(!state||!isSeat(actor)||state.phase!=='playing'||state.lesson||(state.reconnectSpent||[0,0])[actor]>=RECONNECT_LIMIT)return [];
  if(!hand)hand=state.seat===actor?state.hand||[]:state.hands?state.hands[actor]:[];
  if(!hand.some(function(id){return isDeployCard(CMAP[id]);}))return [];
  if(!state.board.some(function(tile){return tile.card&&tile.card.owner===actor;}))return [];
  // 空接口等级不足同样会封锁部署；按手牌的实际落点判断，可换装时仍不能接入。
  if(movesForState(state,actor,hand.filter(function(id){return CMAP[id]&&CMAP[id].type!=='spell';})).length)return [];
  return state.board.map(function(tile,i){return !tile.card&&!interfaceProtected(tile,actor)?i:-1;}).filter(function(i){return i>=0;});
}

function applyReconnect(state,actor,index){
  state.powerChanges=[];
  releaseReconnect(state,actor);
  var tile=state.board[index];tile.owner=actor;tile.pawns=RECONNECT_LEVEL;tile.reconnectGuard=actor;
  if(!state.reconnectSpent)state.reconnectSpent=[0,0];
  state.reconnectSpent[actor]++;
}

function previewReconnect(view,actor,index,hand){
  if(!integer(index)||reconnectOptions(view,actor,hand).indexOf(index)<0)return null;
  var state=hydrate(view);applyReconnect(state,actor,index);
  return {board:copy(state.board),lanes:scores(state.board),expanded:[index],affected:[],changed:{},removed:[],placement:null,powerChanges:[],reconnectSpent:state.reconnectSpent.slice()};
}

function destroyCard(state,index,actor,cause){
  var tile=state.board[index],victim=tile.card;
  if(!victim)return;
  // 过载也可能移除己方牌，只有换装献祭和成功拆解属于主动回收。
  var recover=state.legacyRecovery||(actor===victim.owner&&(cause==='replace'||cause==='devour'));
  var watchers=state.board.map(function(tile){return tile.card;}).filter(function(card){
    var effect=card&&CMAP[card.cid].eff;
    return card&&card!==victim&&card.owner===victim.owner&&card.power>0&&effect&&
      (effect.type==='grow'||(recover&&effect.type==='deathGrow'));
  });
  tile.card=null;
  if(actor===1-victim.owner){
    tile.owner=-1;
    tile.pawns=0;
    delete tile.reconnectGuard;
  }
  if(!watchers.length)return;
  var events=state.destructionEvents||(state.destructionEvents=[]);
  if(events.length>=100){state.log.push('摧毁触发达到100次上限，停止追加成长事件。');return;}
  events.push({watchers:watchers});
}

function flushDestructionGrowth(state){
  var events=state.destructionEvents||[];
  delete state.destructionEvents;
  /* FIFO；整次行动的移除先结算，已被移除的核心不能靠成长救回。 */
  events.forEach(function(event){event.watchers.forEach(function(card){
    var index=state.board.findIndex(function(tile){return tile.card===card;});
    if(index<0||card.power<=0)return;
    var meta=CMAP[card.cid],effect=meta.eff;
    var amount=state.legacyRecovery&&effect.type==='deathGrow'?1:effect.amt;
    changePower(state,index,amount,effect.type,index);
    if(effect.type==='grow'){
      // 只累计自适应核的被动增量，供检视和日志显示。
      card.growth=(card.growth||0)+amount;
      state.log.push(meta.name+' 威力+'+amount+'（被动成长 +'+card.growth+'）');
    }else{
      state.log.push('　回收成长：'+meta.name+' 威力+'+amount+'（现'+card.power+'）');
    }
  });});
}

function resolvePlacement(state,p,card,ti){
  state.powerChanges=[];
  state.blocked=[];
  state.expandedTargets=[];
  resolvePlacementBase(state,p,card,ti);
  flushDestructionGrowth(state);
  releaseReconnect(state,p);
}

function searchActions(state,p,hand){
  var actions=[];
  movesForState(state,p,hand).forEach(function(m){
    actions.push({type:'place',hi:m.hi,cid:m.cid,ti:m.ti});
    if(m.cid==='c04'||m.cid==='c08')['up','down'].forEach(function(w){
      var row=Math.floor(m.ti/5)+(w==='up'?-1:1),col=m.ti%5+(p===0?1:-1);
      if(row>=0&&row<3&&col>=0&&col<5)actions.push({type:'place',hi:m.hi,cid:m.cid,ti:m.ti,wire:w});
    });
  });
  abilityOptions(state,p).forEach(function(ti){actions.push({type:'ability',ti:ti});});
  reconnectOptions(state,p,hand).forEach(function(ti){actions.push({type:'reconnect',ti:ti});});
  return actions;
}

function simulateAction(source,p,action){
  var state=clonePublicState(source);
  if(action.type==='place'){
    resolvePlacement(state,p,flylineCard(CMAP[action.cid],action.wire),action.ti);
    if(action.wire&&state.board[action.ti].card)state.board[action.ti].card.wire=action.wire;
  }else if(action.type==='ability'){
    applyAbility(state,p,action.ti);state.abilitySpent[p]=true;
  }else if(action.type==='reconnect'){
    applyReconnect(state,p,action.ti);
  }else if(action.type!=='pass')throw Error('不支持的模拟行动');
  if(action.type!=='reconnect')releaseReconnect(state,p);
  state.lanes=laneScores(state.board);return state;
}

function actionValue(p,state,hand){
  var value=aiStateValue(p,state,hand);
  /* 未用绝技保留少量机会价值；没有合法目标时不强留。 */
  if(!state.abilitySpent[p])value+=0.8;
  if(!state.abilitySpent[1-p])value-=0.8;
  return value;
}

function analyzeAction(publicState,p,ownHand,opts){
  opts=opts||{};
  var state=clonePublicState(publicState),hand=ownHand.slice(),stats={roots:0,replies:0,simulations:0,depth:opts.depth===1?1:3,capped:false};
  var cap=6000;
  function simulate(s,side,a){stats.simulations++;return simulateAction(s,side,a);}
  function rest(h,a){return a.type==='place'?h.filter(function(_,i){return i!==a.hi;}):h.slice();}
  function rank(s,side,h){var ranked=[];searchActions(s,side,h).some(function(a){if(stats.simulations>=cap){stats.capped=true;return true;}var next=simulate(s,side,a),remaining=rest(h,a);ranked.push({action:a,state:next,hand:remaining,value:actionValue(side,next,remaining)});return false;});return ranked.sort(function(a,b){return b.value-a.value;});}
  var roots=rank(state,p,hand),best=null;
  /* 公开反制是可能性，不读取对方持牌或未知补抽。 */
  roots.slice(0,8).forEach(function(root){
    if(stats.simulations>=cap){stats.capped=true;return;}stats.roots++;
    var score=root.value,plan=null;
    if(opts.depth!==1){
      var replies=rank(root.state,1-p,CARDS.map(function(c){return c.id;}));
      var risks=replies.slice().sort(function(a,b){return actionValue(p,a.state,root.hand)-actionValue(p,b.state,root.hand);});
      var selected=[],seen={};
      replies.slice(0,2).concat(risks.slice(0,2)).forEach(function(r){var key=JSON.stringify(r.action);if(!seen[key]){seen[key]=true;selected.push(r);}});
      if(!selected.length)selected=[{action:{type:'pass'},state:simulate(root.state,1-p,{type:'pass'})}];
      var values=[];
      selected.forEach(function(reply){
        stats.replies++;var follow=rank(reply.state,p,root.hand)[0];
        var value=follow?follow.value:actionValue(p,simulate(reply.state,p,{type:'pass'}),root.hand);
        values.push(value);if(!plan||value<plan.value)plan={reply:reply.action,follow:follow&&follow.action,value:value};
      });
      score=root.value*0.35+values.reduce(function(a,b){return a+b;},0)/values.length*0.45+Math.min.apply(null,values)*0.2;
    }
    if(!best||score>best.score)best={action:root.action,score:score,immediate:root.value,plan:plan};
  });
  return Object.assign(best||{action:{type:'pass'},score:actionValue(p,state,hand)}, {stats:stats});
}

function trainingCatalog(){
  return [
    {id:'wiring',kind:'basic',title:'布线争入口',prompt:'让中路第 3 格成为己方接口。',hand:['c01','c09'],at:6,level:1},
    {id:'counter',kind:'basic',title:'斜线夺接口',prompt:'从中路布线，夺取上路第 3 格的敌方接口。',hand:['c14','c04'],at:6,level:1,pieces:[[1,0,'c04',8]],enemy:2},
    {id:'recycle',kind:'basic',title:'献祭养核心',prompt:'把前推驱动换装为热插拔，让余烬回收核的威力从 2 升到 4。',hand:['r01','c04'],at:0,level:1,pieces:[[5,0,'c33'],[6,0,'c01']]},
    {id:'margin',kind:'puzzle',title:'一路压线',prompt:'只剩上路能出牌。最后一手，赢下整局。',hand:['c08','c10'],at:1,level:2,
      pieces:[[0,0,'c07'],[4,1,'c08'],[9,1,'c08'],[14,1,'c07']],
      explain:'上路只需超过 5 点。胜路增压让上路先以 6 点取胜，再拿 4 点奖励。重拳伺服只能打平全局。'},
    {id:'salvage',kind:'puzzle',title:'放弃上路',prompt:'两路都落后。只出一张牌，逆转总分。',hand:['c27','c08'],at:6,level:2,
      pieces:[[2,0,'c08'],[4,1,'c16'],[9,1,'c16']],
      explain:'上路的 5 点本来无法计分。拆解回收臂把它转给中路，中路以 7 比 6 取胜。'},
    {id:'surge',kind:'puzzle',title:'让出中路',prompt:'中路落后 8 点。最后一手，守住两条边路。',hand:['c22','c28'],at:6,level:3,
      pieces:[[2,0,'c26'],[4,1,'c01'],[7,1,'c04'],[9,1,'c08'],[10,0,'c07'],[12,1,'c07']],
      explain:'爆闪线圈同时打到三路。上路屏蔽装甲无损，下路从平手变为 4 比 2。让对手拿中路的 6 分就够了。'},
    {id:'outpost',kind:'map',title:'交错哨站',prompt:'双方各有一个边路前哨。抢中路，或从前哨深入对方后场。',sockets:[[0,5,12],[14,9,2]],opponent:'抢线',fighter:'youzhun',deck:0},
    {id:'divide',kind:'map',title:'南北对峙',prompt:'从下路向上展开。中路空无一人，先抢接口再守边线。',sockets:[[10,11,12],[4,3,2]],opponent:'增幅',fighter:'baici',deck:1},
    {id:'reactor',kind:'map',title:'双核电站',prompt:'双方中路各有三级接口。提防屏蔽装甲配合过载。',sockets:[[0,6,10],[4,8,14]],boost:[6,8],opponent:'屏蔽与胜路',fighter:'lishan',
      deck:['c01','c03','c14','c09','c09','c04','c04','c31','c31','c10','c10','c26','c36','c28','u01']}
  ];
}

function trainingBoard(item){
  var board=makeBoard();
  board.forEach(function(t){t.owner=-1;t.pawns=0;});
  function socket(i,owner,level){board[i].owner=owner;board[i].pawns=level;}
  if(item.kind==='map'){
    item.sockets.forEach(function(points,owner){
      points.forEach(function(i){socket(i,owner,(item.boost||[]).includes(i)?3:1);});
    });
  }else{
    socket(item.at,0,item.level);
    if(item.enemy!==undefined)socket(item.enemy,1,1);
    (item.pieces||[]).forEach(function(piece){
      var i=piece[0],owner=piece[1],card=CMAP[piece[2]];
      socket(i,owner,card.rank);
      board[i].card={cid:card.id,owner:owner,power:piece[3]||card.power,instance:'lesson-'+item.id+'-'+i};
    });
  }
  return board;
}

function lessonOutcome(state,id){
  if(state.result)return state.result.winner===0;
  if(id==='wiring')return state.board[7].owner===0;
  if(id==='counter')return state.board[2].owner===0&&state.board[1].card&&state.board[1].card.power===8;
  return !!state.board[5].card&&state.board[5].card.cid==='c33'&&state.board[5].card.power===4&&state.board[6].card&&state.board[6].card.cid==='r01';
}
  var serial = 0;
  function copy(value) { return JSON.parse(JSON.stringify(value)); }
  function isSeat(value) { return value === 0 || value === 1; }
  // 双人开局只由本机同屏或房间服务决定一次。恢复对局直接读取已保存的结果。
  function nextInitiative(previous, draw) {
    if (previous) {
      // 旧版没有记录先手，固定由左席开局。
      return { first: previous.initiative && previous.initiative.first === 1 ? 0 : 1, rotated: true };
    }
    var first = draw ? draw() : (globalThis.crypto.getRandomValues(new Uint8Array(1))[0] & 1);
    if (!isSeat(first)) throw Error('无效的先手席位');
    return { first: first, rotated: false };
  }
  function integer(value) { return typeof value === 'number' && Number.isInteger(value); }
  function scores(board) { return laneScores(board).map(function(lane) { return lane.s.slice(); }); }
  function validateDeck(ids) {
    var errors = [], counts = Object.create(null), summons = 0;
    if (!Array.isArray(ids) || ids.length !== 15) errors.push('牌组需要15张');
    (Array.isArray(ids) ? ids : []).forEach(function(id) {
      var card = CMAP[id];
      if (!card) { errors.push('未知卡牌'); return; }
      counts[id] = (counts[id] || 0) + 1;
      if (card.type === 'summon') summons++;
    });
    Object.keys(counts).forEach(function(id) {
      var c = CMAP[id], max = c.rar === 'epic' || c.type === 'summon' ? 1 : 2;
      if (counts[id] > max) errors.push(c.name + '超过同名上限');
    });
    if (summons > 1) errors.push('禁装合计最多1张');
    return { valid: errors.length === 0, errors: errors };
  }
  function hydrate(view) {
    return { phase:view.phase||'playing',board: copy(view.board), names: (view.names || ['左方','右方']).slice(),fighters:(view.fighters||['linjin','baici']).slice(),abilitySpent:(view.abilitySpent||[false,false]).slice(),reconnectSpent:(view.reconnectSpent||[0,0]).slice(), log: [] };
  }
  function legal(view, seat, cid, ti) {
    if (!view || !Array.isArray(view.board) || !isSeat(seat) || !integer(ti) || ti < 0 || ti > 14 || !view.board[ti] || !CMAP[cid]) return false;
    return !!canPlaceAt(seat, CMAP[cid], view.board[ti]);
  }
  function range(ti, offsets, seat) {
    var r = Math.floor(ti / 5), c = ti % 5;
    return offsets.map(function(o) { return [r + o[0], c + o[1] * (seat === 0 ? 1 : -1)]; })
      .filter(function(p) { return p[0] >= 0 && p[0] < 3 && p[1] >= 0 && p[1] < 5; })
      .map(function(p) { return p[0] * 5 + p[1]; });
  }
  function diff(before, after, card, ti, seat) {
    var changed = {}, removed = [];
    before.board.forEach(function(tile,i) {
      var old = tile.card, next = after.board[i].card;
      if (old && !next) { removed.push(i); changed[i] = -old.power; }
      else if (old && next && (i !== ti || card.type === 'spell') && (old.instance ? old.instance === next.instance : old.cid === next.cid && old.owner === next.owner)) {
        if (next.power !== old.power) changed[i] = next.power - old.power;
      }
    });
    if (card.type !== 'spell' && after.board[ti].card && after.board[ti].card.power !== card.power) changed[ti] = after.board[ti].card.power - card.power;
    return { board: copy(after.board), lanes: scores(after.board), expanded: copy(after.expandedTargets||[]),
      removedInterfaces: removed.filter(function(i){return before.board[i].owner!==-1&&after.board[i].owner===-1;}),
      affected: range(ti,card.R,seat), changed: changed, removed: removed, placement: card.type === 'spell' ? null : ti,
      powerChanges: copy(after.powerChanges||[]), blocked: copy(after.blocked||[]) };
  }
  function previewView(view, seat, cid, ti) {
    if (!legal(view,seat,cid,ti)) return null;
    var state = hydrate(view);
    var wire=arguments[4],card=flylineCard(CMAP[cid],wire);
    if(!card)return null;
    resolvePlacement(state,seat,card,ti);
    if(wire&&state.board[ti].card)state.board[ti].card.wire=wire;
    state.board.forEach(function(t,i) { if (t.card && !t.card.instance) t.card.instance = 'preview-' + cid + '-' + ti + '-' + i; });
    return diff(view,state,CMAP[cid],ti,seat);
  }
  function flylineCard(card,wire){
    if(!wire)return card;
    if(!card||['c04','c08'].indexOf(card.id)<0||['up','down'].indexOf(wire)<0)return null;
    return Object.assign({},card,{power:card.power-1,Y:[[wire==='up'?-1:1,1]]});
  }
  function abilityOptions(view,seat){
    if(!view||!isSeat(seat)||view.phase!=='playing'||view.abilitySpent&&view.abilitySpent[seat])return [];
    var fighter=(view.fighters||['linjin','baici'])[seat];
    return view.board.map(function(t,i){
      var c=t.card,valid=false;
      if(fighter==='linjin')valid=!!c&&c.owner!==seat&&!(CMAP[c.cid].eff&&CMAP[c.cid].eff.type==='shield');
      if(fighter==='baici')valid=!!c&&c.owner===seat;
      if(fighter==='lishan'||fighter==='hongling')valid=!c&&!interfaceProtected(t,seat)&&t.owner===1-seat&&t.pawns>0;
      if(fighter==='linghao')valid=!!c&&c.owner!==seat&&!(CMAP[c.cid].eff&&CMAP[c.cid].eff.type==='shield');
      if(fighter==='youzhun')valid=!c&&!interfaceProtected(t,seat)&&!(t.owner===seat&&t.pawns>=2)&&view.board.some(function(source){var distance=Math.abs(source.r-t.r)+Math.abs(source.c-t.c);return source.owner===seat&&source.pawns>0&&distance>0&&distance<=2;});
      return valid?i:-1;
    }).filter(function(i){return i>=0;});
  }
  function applyAbility(state,seat,ti){
    state.powerChanges=[];
    var fighter=state.fighters[seat],target=state.board[ti];
    if(fighter==='linjin'){changePower(state,ti,-3,'ability',ti);if(target.card.power<=0)destroyCard(state,ti,seat);}
    if(fighter==='baici')changePower(state,ti,3,'ability',ti);
    if(fighter==='youzhun'){target.owner=seat;target.pawns=Math.max(2,target.pawns);}
    if(fighter==='lishan'){target.owner=-1;target.pawns=0;}
    // 仅剧情右席。验保机接管一处未保护的空接口，陪练机打出一次同路反击。
    if(fighter==='hongling'){target.owner=seat;target.pawns=1;}
    if(fighter==='linghao'){
      var row=Math.floor(ti/5)*5;
      var ally=state.board.slice(row,row+5).findIndex(function(t){return t.card&&t.card.owner===seat;});
      if(ally>=0)changePower(state,row+ally,2,'ability',ti);
      changePower(state,ti,-2,'ability',ti);
      if(target.card.power<=0)destroyCard(state,ti,seat);
    }
    flushDestructionGrowth(state);
    releaseReconnect(state,seat);
  }
  function previewAbility(view,seat,ti,legacyRecovery){
    if(!integer(ti)||abilityOptions(view,seat).indexOf(ti)<0)return null;
    var state=hydrate(view);state.legacyRecovery=legacyRecovery;applyAbility(state,seat,ti);
    var changed={},removed=[];
    view.board.forEach(function(tile,index){var old=tile.card,next=state.board[index].card;
      if(old&&!next){changed[index]=-old.power;removed.push(index);}else if(old&&next&&old.power!==next.power)changed[index]=next.power-old.power;
    });
    return {board:copy(state.board),lanes:scores(state.board),affected:state.fighters[seat]==='linghao'?[ti].concat(Object.keys(changed).map(Number).filter(function(i){return i!==ti;})):[ti],expanded:['youzhun','hongling'].includes(state.fighters[seat])?[ti]:[],removedInterfaces:view.board[ti].owner!==-1&&state.board[ti].owner===-1?[ti]:[],changed:changed,removed:removed,placement:null,powerChanges:copy(state.powerChanges||[])};
  }
  function seeded(seed) {
    var x = typeof seed === 'number' ? seed >>> 0 : String(seed).split('').reduce(function(a,c) { return (Math.imul(a,31) + c.charCodeAt(0)) >>> 0; },2166136261);
    return function() { x += 0x6D2B79F5; var t = x; t = Math.imul(t ^ t >>> 15,t | 1); t ^= t + Math.imul(t ^ t >>> 7,t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function create(config) {
    config = config || {};
    var activity=config.practice&&trainingCatalog().find(function(x){return x.id===config.practice;});
    if(config.practice&&!activity)throw Error('无法识别的练习');
    var map=activity&&activity.kind==='map'?activity:null,lesson=map?null:activity;
    var chosen = config.decks || [DECKS[0].cards,DECKS[1].cards];
    if(map)chosen=[chosen[0],Array.isArray(map.deck)?map.deck:DECKS[map.deck].cards];
    if (!Array.isArray(chosen) || chosen.length !== 2 || !chosen.every(function(ids) { return validateDeck(ids).valid; })) throw Error('两副牌组都必须是合法的15张');
    var id = (typeof config.matchId==='string' && /^gb-[a-z0-9-]{1,80}$/.test(config.matchId) ? config.matchId : null) || 'gb-' + Date.now().toString(36) + '-' + (++serial), random = seeded(config.seed == null ? Date.now() + serial : config.seed), instance = 0;
    function shuffle(ids) { var a = ids.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    var presentationSeed=Math.floor(seeded('visual:'+(config.seed==null?id:config.seed))()*4294967296);
    var piles = chosen.map(shuffle);
    var labels = Array.isArray(config.names) && config.names.length === 2 ? config.names.map(function(n) { return String(n).slice(0,32); }) : ['玩家一','玩家二'];
    var fighters = Array.isArray(config.fighters) && config.fighters.length === 2 ? config.fighters.map(function(id,i) {
      if(i===1 && !activity && config.street===true && (id==='hongling'||id==='linghao'))return id;
      return ['linjin','baici','youzhun','lishan'].indexOf(id) >= 0 ? id : ['linjin','baici'][i];
    }) : ['linjin','baici'];
    var initiative = !activity && config.initiative && isSeat(config.initiative.first)
      ? { first: config.initiative.first, rotated: config.initiative.rotated === true } : null;
    var state = { id: id, revision: 0, phase: 'swap', turn: initiative ? initiative.first : 0, board: makeBoard(), names: labels,
      fighters: fighters, hands: piles.map(function(a) { return a.slice(0,5); }), decks: piles.map(function(a) { return a.slice(5); }),
      swapDone: [false,false], abilitySpent:[false,false],reconnectSpent:[0,0], passes: 0, log: [], played: [[],[]], result: null, notice: '' };
    if(activity)state.board=trainingBoard(activity);
    if(map){
      state.fighters[1]=map.fighter;
      state.names[1]='电脑 · '+map.opponent;
      state.swapDone=[true,true];state.phase='playing';
    }
    if(lesson){state.hands=[lesson.hand,[]];state.decks=[[],[]];state.phase='playing';state.turn=0;state.swapDone=[true,true];state.abilitySpent=[true,true];state.reconnectSpent=[RECONNECT_LIMIT,RECONNECT_LIMIT];}
    function addInstances() { state.board.forEach(function(t) { if (t.card && !t.card.instance) t.card.instance = id + '-card-' + (++instance); }); }
    // 保留原随机抽牌序列，沉底区按放入顺序抽取。
    var bottom=[0,0], regroupStreak=0;
    function takeCard(seat) {
      var pile=state.decks[seat], fresh=pile.length-bottom[seat];
      if(fresh) return pile.splice(Math.floor(random()*fresh),1)[0];
      bottom[seat]--;
      return pile.shift();
    }
    function regroupLimit(seat) {
      return lesson || regroupStreak>=2 ? 0 : Math.min(3,state.hands[seat].length,state.decks[seat].length);
    }
    function draw(seat) { if (!state.decks[seat].length) return null; var cid = takeCard(seat); state.hands[seat].push(cid); return cid; }
    function finishResult() {
      var lanes = laneScores(state.board), total = [0,0];
      lanes.forEach(function(l) { if (l.win >= 0) total[l.win] += l.s[l.win]; });
      state.result = { lanes: lanes.map(function(l) { return l.s.slice(); }), total: total, winner: total[0] === total[1] ? -1 : total[0] > total[1] ? 0 : 1 };
      state.phase = 'ended'; state.notice = '对局结束';
    }
    function ensureTurn() {
      if (state.phase !== 'playing') return;
      var skipped = [];
      while (!movesForState(state,state.turn,state.hands[state.turn]).length&&!abilityOptions(state,state.turn).length&&!reconnectOptions(state,state.turn,state.hands[state.turn]).length) {
        if(regroupLimit(state.turn) && movesForState(state,state.turn,state.decks[state.turn]).length) break;
        regroupStreak=0;
        skipped.push(state.names[state.turn] + '没有可用出牌，轮空');
        replayLocks[state.turn]=null;releaseReconnect(state,state.turn); state.passes++;
        if (state.passes >= 2) { finishResult(); return; }
        state.turn = 1 - state.turn;
      }
      if (skipped.length) state.notice = skipped.join('；');
    }
    function view(seat) {
      var output = { rulesVersion:RULES_VERSION,presentationSeed:presentationSeed,id: id, revision: state.revision, phase: state.phase, turn: state.turn, seat: isSeat(seat) ? seat : -1,
        swapDone: state.swapDone.slice(), board: copy(state.board), lanes: scores(state.board), handCounts: state.hands.map(function(a) { return a.length; }),
        deckCounts: state.decks.map(function(a) { return a.length; }), fighters: state.fighters.slice(), names: state.names.slice(), abilitySpent:state.abilitySpent.slice(),reconnectSpent:state.reconnectSpent.slice(), result: state.result ? copy(state.result) : null, notice: state.notice };
      if(initiative)output.initiative=copy(initiative);
      if(map)output.trainingMap={id:map.id,title:map.title,prompt:map.prompt};
      if(lesson||(map&&state.phase==='ended')){
        var done=state.phase==='ended';
        output.lesson={id:activity.id,kind:activity.kind,title:activity.title,prompt:activity.prompt,completed:done,success:done&&!!lessonOutcome(state,activity.id)};
        if(done)output.lesson.explain=activity.explain||activity.prompt;
      }
      if (isSeat(seat)) { output.hand = state.hands[seat].slice(); output.regroupLimit=regroupLimit(seat); }
      return output;
    }
    function fail(message) { return { ok: false, error: message, revision: state.revision }; }
    // 仅重放旧版已存档的行动。新提交不能建立或兑现旧锁定。
    var replayLocks=[null,null];
    if(map)ensureTurn();
    function act(seat,action,revision){return apply(seat,action,revision,false);}
    function restoreAction(seat,action){
      // 仅重演旧日志时沿用回收核原来的全场损失 +1，续局新行动用当前规则。
      state.legacyRecovery=!!action&&(!action.rulesVersion||action.rulesVersion==='candidate-v15.13');
      try{return apply(seat,action,undefined,true);}
      finally{delete state.legacyRecovery;}
    }
    function apply(seat, action, revision, restoring) {
      if (!isSeat(seat) || !action || typeof action !== 'object') return fail('无效玩家或行动');
      if (revision !== undefined && (!integer(revision) || revision !== state.revision)) return fail('局面已更新，请重试');
      if (state.phase === 'ended') return fail('对局已经结束');
      if (state.phase === 'animating') return fail('出牌结算中');
      var type = action.type;
      if(lesson&&type!=='place')return fail('练习只需部署一张牌，可预演或重试');
      if (state.phase === 'swap') {
        if (state.swapDone[seat]) return fail('已经确认出阵');
        if (type === 'swap') {
          var indices = action.indices;
          if (!Array.isArray(indices) || !indices.length || indices.length > state.decks[seat].length || new Set(indices).size !== indices.length || !indices.every(function(i) { return integer(i) && i >= 0 && i < state.hands[seat].length; })) return fail('无效的置换选择');
          var returned = indices.map(function(i) { var cid = state.hands[seat][i], pile = state.decks[seat]; state.hands[seat][i] = pile.splice(Math.floor(random() * pile.length),1)[0]; return cid; });
          Array.prototype.push.apply(state.decks[seat],returned);
        } else if (type === 'ready') {
          state.swapDone[seat] = true;
          if (state.swapDone.every(Boolean)) { state.phase = 'playing'; ensureTurn(); }
        } else return fail('请先确认出阵');
        state.revision++; return { ok: true, revision: state.revision };
      }
      if (state.turn !== seat) return fail('还没有轮到你');
      var oldLock=restoring && !action.rulesVersion && replayLocks[seat];
      if(restoring && type==='windup'){
        var target=action.ti+(seat===0?1:-1),tile=state.board[target];
        if(!integer(action.ti)||!tile||!state.board[action.ti]||tile.r!==state.board[action.ti].r)return fail('旧记录的入口无效');
        // 早期存档的核心成长规则不同，重演到此处时原目标可能已消失。保留已花的回合。
        replayLocks[seat]=tile.card&&tile.card.owner!==seat?{ti:action.ti,target:target,card:tile.card}:null;
        releaseReconnect(state,seat);
        state.notice='';state.passes=0;state.turn=1-seat;ensureTurn();state.revision++;
        return {ok:true,revision:state.revision};
      }
      replayLocks[seat]=null;
      if(type==='reconnect'){
        var reconnectBefore=view(seat),reconnectPreview=previewReconnect(reconnectBefore,seat,action.ti);
        if(!reconnectPreview)return fail('仅被封锁且没有部署落点时可应急接入，每局最多两次，只能选择空格');
        var reconnectPublic=view(-1);applyReconnect(state,seat,action.ti);regroupStreak=0;state.passes=0;state.phase='animating';state.notice='应急接入已建立，保护至你下次行动结束';state.revision++;
        return {ok:true,revision:state.revision,motion:{before:reconnectPublic,after:view(-1),placement:{p:seat,ti:action.ti,reconnect:true},preview:reconnectPreview}};
      }
      if(type==='ability'){
        var abilityBefore=view(-1),abilityPreview=previewAbility(abilityBefore,seat,action.ti,state.legacyRecovery);
        if(!abilityPreview)return fail('此格不能发动绝技，或本局绝技已使用');
        state.notice='';applyAbility(state,seat,action.ti);state.abilitySpent[seat]=true;regroupStreak=0;state.passes=0;state.phase='animating';state.revision++;
        return {ok:true,revision:state.revision,motion:{before:abilityBefore,after:view(-1),placement:{p:seat,ti:action.ti,ability:state.fighters[seat]},preview:abilityPreview}};
      }
      if (type === 'place') {
        var hi = action.hi, ti = action.ti;
        if (!integer(hi) || hi < 0 || hi >= state.hands[seat].length || !integer(ti) || !legal(state,seat,state.hands[seat][hi],ti)) return fail('这张牌不能放在该格');
        var cid = state.hands[seat][hi], baseCard = CMAP[cid];
        // 旧日志已部署的热插拔保留 4 点。续局新出牌始终使用当前卡表。
        if(restoring && cid==='r01' && (!action.rulesVersion || ['candidate-v15.13','candidate-v15.14'].includes(action.rulesVersion))){
          baseCard=Object.assign({},baseCard,{power:4});
        }
        var card = flylineCard(baseCard,action.wire), before = view(-1);
        if(!card)return fail('这张牌不能使用该飞线方向');
        state.notice = '';
        state.hands[seat].splice(hi,1); state.played[seat].push(cid);
        if(oldLock && oldLock.ti===ti && isDeployCard(card) && state.board[oldLock.target].card===oldLock.card)destroyCard(state,oldLock.target,seat);
        resolvePlacement(state,seat,card,ti); addInstances();
        if(action.wire&&state.board[ti].card)state.board[ti].card.wire=action.wire;
        if (card.type === 'spell' && card.eff && card.eff.type === 'draw') for (var extra = 0; extra < card.eff.amt; extra++) draw(seat);
        draw(seat);
        if (card.type !== 'spell' && card.eff && card.eff.type === 'draw') draw(seat);
        regroupStreak=0; state.passes = 0; state.phase = 'animating'; state.revision++;
        var after = view(-1), preview = diff(before,state,baseCard,ti,seat);
        return { ok: true, revision: state.revision, motion: { before: before, after: after, placement: { p: seat, hi: hi, ti: ti, cid: cid }, preview: preview } };
      }
      if(type==='regroup'){
        var picks=action.indices,hand=state.hands[seat];
        if(!Array.isArray(picks)||!picks.length||picks.length>regroupLimit(seat)||new Set(picks).size!==picks.length||
          !Array.from(picks).every(function(i){return integer(i)&&i>=0&&i<hand.length;}))return fail('无效的重组选择');
        var outgoing=picks.map(function(i){var old=hand[i];hand[i]=takeCard(seat);return old;});
        state.decks[seat].push.apply(state.decks[seat],outgoing);
        bottom[seat]+=picks.length;
        regroupStreak++;
        releaseReconnect(state,seat);
        state.passes=0;state.notice=state.names[seat]+'重组了'+picks.length+'张手牌';
        state.turn=1-seat;ensureTurn();state.revision++;
        return {ok:true,revision:state.revision};
      }
      if(type!=='pass')return fail('未知行动');
      state.notice='';
      regroupStreak=0;releaseReconnect(state,seat);state.passes++;
      if(state.passes>=2){finishResult();state.revision++;return {ok:true,revision:state.revision};}
      state.turn = 1 - seat; ensureTurn(); state.revision++; return { ok: true, revision: state.revision };
    }
    function finish() {
      if (state.phase !== 'animating') return fail('没有待完成的动画');
      if(lesson){if(lesson.kind==='puzzle')finishResult();else state.phase='ended';state.revision++;return {ok:true,revision:state.revision};}
      state.phase = 'playing'; state.turn = 1 - state.turn; state.notice = ''; ensureTurn(); state.revision++;
      return { ok: true, revision: state.revision };
    }
    function choose(seat, options) {
      if (!isSeat(seat) || state.phase !== 'playing' || seat !== state.turn) return null;
      var picked = aiChooseMove(seat,state,state.hands[seat],options);
      return picked.move ? { hi: picked.move.hi, ti: picked.move.ti } : null;
    }
    function chooseAction(seat, options) {
      if (!isSeat(seat) || state.phase !== 'playing' || seat !== state.turn) return null;
      var choice=analyzeAction(state,seat,state.hands[seat],options).action;
      if(choice.type==='pass' && regroupLimit(seat)){
        return {type:'regroup',indices:[0,1,2].slice(0,regroupLimit(seat))};
      }
      return choice;
    }

    function debugState() {
      var publicCopy = clonePublicState(state);
      return Object.assign(publicCopy,{ id: id, revision: state.revision, phase: state.phase, turn: state.turn, hands: copy(state.hands), decks: copy(state.decks),
        played: copy(state.played), passes: state.passes, swapDone: state.swapDone.slice(), abilitySpent:state.abilitySpent.slice(),reconnectSpent:state.reconnectSpent.slice(), fighters: state.fighters.slice(), result: state.result ? copy(state.result) : null });
    }
    return { view: view, act: act, restoreAction:restoreAction, finish: finish, choose: choose, chooseAction: chooseAction, debugState: debugState };
  }
  var training=trainingCatalog().map(function(x){
    return {id:x.id,kind:x.kind,title:x.title,prompt:x.prompt,opponent:x.opponent,board:trainingBoard(x)};
  });
  return { version:RULES_VERSION,training:training,cards: copy(CMAP), decks: copy(DECKS), create: create, nextInitiative: nextInitiative, validateDeck: validateDeck, previewView: previewView, legal: legal, scores: scores, flylineCard:flylineCard,abilities:copy(ABILITIES),abilityOptions:abilityOptions,previewAbility:previewAbility,reconnectLimit:RECONNECT_LIMIT,reconnectLevel:RECONNECT_LEVEL,reconnectOptions:reconnectOptions,previewReconnect:previewReconnect,analyzeAction:analyzeAction,searchActions:searchActions,simulateAction:simulateAction };
});
