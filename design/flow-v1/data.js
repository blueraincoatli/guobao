/* 显示资料；规则补丁由 tools/build-engine.cjs 同步。 */
window.FlowData = {
  "fighters": [
    {
      "id": "linjin",
      "name": "林烬",
      "art": "assets/fighter-player.webp",
      "tag": "灰烬未冷",
      "line": "保修早过了。还能打。",
      "number": "01",
      "ability": {
        "name": "焚线",
        "text": "一张未被屏蔽的敌牌威力 −3。击破后，该格变为中立零级。"
      }
    },
    {
      "id": "baici",
      "name": "白瓷",
      "art": "assets/fighter-baici.webp",
      "tag": "瓷面裂痕",
      "line": "裂了，再接上。",
      "number": "02",
      "ability": {
        "name": "返修",
        "text": "一张己方牌威力 +3。"
      }
    },
    {
      "id": "youzhun",
      "name": "游隼",
      "art": "assets/fighter-male-agile.webp",
      "tag": "极速掠袭",
      "line": "他们只看见我的残影。",
      "number": "03",
      "ability": {
        "name": "跃接",
        "text": "从己方接口跨越最多两格，将空格接为己方至少二级接口。"
      }
    },
    {
      "id": "lishan",
      "name": "砾山",
      "art": "assets/fighter-male-heavy.webp",
      "tag": "重装压境",
      "line": "旧零件，也有硬骨头。",
      "number": "04",
      "ability": {
        "name": "断桩",
        "text": "拆除一个敌方空接口，使其成为中立零级格。"
      }
    }
  ],
  "decks": [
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
      ],
      "title": "抢线"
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
      ],
      "title": "增幅"
    },
    {
      "id": "rebuild",
      "name": "换装 · 余烬重构",
      "desc": "先装余烬回收核，己方旧牌被献祭、拆解或消灭时积累威力；换装重新展开，干扰牌拆解敌方主力。",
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
      ],
      "title": "换装"
    }
  ],
  "cards": [
    {
      "id": "c01",
      "name": "前推驱动",
      "original": "前推驱动",
      "legacyName": "星光步兵",
      "model": "PD-02 基础直推伺服",
      "type": "unit",
      "typeLabel": "配件",
      "rank": 1,
      "power": 2,
      "rar": "common",
      "Y": [
        [
          0,
          1
        ]
      ],
      "R": [],
      "flavor": "向前方连通一个接口。基础威力 2。",
      "art": "assets/cards-v3/c01.webp"
    },
    {
      "id": "c02",
      "name": "抬升接头",
      "original": "抬升接头",
      "legacyName": "彗星雏鸟",
      "model": "UP-01 双轴抬升接头",
      "type": "unit",
      "typeLabel": "配件",
      "rank": 1,
      "power": 1,
      "rar": "common",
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
      "art": "assets/cards-v3/c02.webp"
    },
    {
      "id": "c03",
      "name": "侧步驱动",
      "original": "侧步驱动",
      "legacyName": "星云蟹",
      "model": "SD-01 斜向步态驱动",
      "type": "unit",
      "typeLabel": "配件",
      "rank": 1,
      "power": 1,
      "rar": "common",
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
      "art": "assets/cards-v3/c03.webp"
    },
    {
      "id": "c04",
      "name": "强扭电机",
      "original": "强扭电机",
      "legacyName": "北斗小熊",
      "model": "TM-03 高扭矩直推电机",
      "type": "unit",
      "typeLabel": "配件",
      "rank": 1,
      "power": 3,
      "rar": "common",
      "Y": [],
      "R": [],
      "flavor": "一级3威力，不直接布线。可牺牲1威力飞线，接通斜上或斜下一个接口。",
      "art": "assets/cards-v3/c04.webp"
    },
    {
      "id": "c05",
      "name": "供能接头",
      "original": "供能接头",
      "legacyName": "星芒鳐",
      "model": "PW-02 上斜供能接头",
      "type": "unit",
      "typeLabel": "配件",
      "rank": 1,
      "power": 1,
      "rar": "common",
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
      "flavor": "向前方连通一个接口；部署时，作用区内的友方牌威力 +2。",
      "art": "assets/cards-v3/c05.webp"
    },
    {
      "id": "c06",
      "name": "干扰探针",
      "original": "干扰探针",
      "legacyName": "暗流星",
      "model": "EM-01 单点干扰探针",
      "type": "unit",
      "typeLabel": "配件",
      "rank": 1,
      "power": 1,
      "rar": "common",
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
      "art": "assets/cards-v3/c06.webp"
    },
    {
      "id": "c13",
      "name": "散扰线圈",
      "original": "散扰线圈",
      "legacyName": "星尘散布者",
      "model": "SC-01 双斜散扰线圈",
      "type": "unit",
      "typeLabel": "配件",
      "rank": 1,
      "power": 1,
      "rar": "common",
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
      "art": "assets/cards-v3/c13.webp"
    },
    {
      "id": "c14",
      "name": "双向接口",
      "original": "双向接口",
      "legacyName": "双星之影",
      "model": "BI-02 双斜接口",
      "type": "unit",
      "typeLabel": "配件",
      "rank": 1,
      "power": 2,
      "rar": "common",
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
      "art": "assets/cards-v3/c14.webp"
    },
    {
      "id": "c07",
      "name": "下挂支架",
      "original": "下挂支架",
      "legacyName": "蚀之守望者",
      "model": "BR-04 下挂式分线支架",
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
          1,
          0
        ]
      ],
      "R": [],
      "flavor": "向前方和下方各连通一个接口。基础威力 4。",
      "art": "assets/cards-v3/c07.webp"
    },
    {
      "id": "c08",
      "name": "重拳伺服",
      "original": "重拳伺服",
      "legacyName": "冠卫兵",
      "model": "PS-05 重拳动力伺服",
      "type": "unit",
      "typeLabel": "配件",
      "rank": 2,
      "power": 5,
      "rar": "rare",
      "Y": [
        [
          0,
          1
        ]
      ],
      "R": [],
      "flavor": "向前方连通一个接口。基础威力 5。",
      "art": "assets/cards-v3/c08.webp"
    },
    {
      "id": "c09",
      "name": "接口倍增器",
      "original": "独立电池",
      "legacyName": "虚空潜行者",
      "model": "IO-02 双路接口倍增器",
      "type": "unit",
      "typeLabel": "配件",
      "rank": 1,
      "power": 1,
      "rar": "rare",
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
      "flavor": "不连通接口。仅需 1 级接口，基础威力 3。",
      "art": "assets/cards-v3/c09.webp",
      "socketBoost": 2
    },
    {
      "id": "c10",
      "name": "胜路增压",
      "original": "胜路增压",
      "legacyName": "星潮歌者",
      "model": "LB-04 胜路稳压阀",
      "type": "unit",
      "typeLabel": "配件",
      "rank": 2,
      "power": 2,
      "rar": "rare",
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
      "flavor": "向前方连通一个接口；所在路获胜时，总分额外 +4。",
      "art": "assets/cards-v3/c10.webp"
    },
    {
      "id": "c11",
      "name": "脉冲助推",
      "original": "脉冲助推",
      "legacyName": "脉冲星机关",
      "model": "PB-02 斜接脉冲助推器",
      "type": "unit",
      "typeLabel": "配件",
      "rank": 2,
      "power": 2,
      "rar": "rare",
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
      "flavor": "向前方和上斜前方连通接口；部署时，作用区内的友方牌威力 +2。",
      "art": "assets/cards-v3/c11.webp"
    },
    {
      "id": "c15",
      "name": "三向分线",
      "original": "三向分线",
      "legacyName": "中子核骑士",
      "model": "TH-04 三向动力分线器",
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
        ],
        [
          -1,
          0
        ]
      ],
      "R": [],
      "flavor": "二级3威力，向前方、上方和下方各布线一格；比下挂支架少1威力，多一个上方接口。",
      "art": "assets/cards-v3/c15.webp"
    },
    {
      "id": "c19",
      "name": "双路供能",
      "original": "双路供能",
      "legacyName": "流星雨指挥使",
      "model": "DP-01 双路低压供能器",
      "type": "unit",
      "typeLabel": "配件",
      "rank": 2,
      "power": 4,
      "rar": "rare",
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
      "flavor": "向前方连通一个接口；部署时，作用区内的友方牌威力 +1。",
      "art": "assets/cards-v3/c19.webp"
    },
    {
      "id": "c21",
      "name": "斜接助推",
      "original": "斜接助推",
      "legacyName": "冠冕狮鹫",
      "model": "OB-02 斜接供能支架",
      "type": "unit",
      "typeLabel": "配件",
      "rank": 2,
      "power": 3,
      "rar": "rare",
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
      "flavor": "向上斜前方连通一个接口；部署时，作用区内的友方牌威力 +2。",
      "art": "assets/cards-v3/c21.webp"
    },
    {
      "id": "c12",
      "name": "高功供能",
      "original": "高功供能",
      "legacyName": "极光祭司",
      "model": "HP-03 高功率供能器",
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
      "flavor": "向前方和上方连通接口；部署时，作用区内的友方牌威力 +3。",
      "art": "assets/cards-v3/c12.webp"
    },
    {
      "id": "c16",
      "name": "重载动力",
      "original": "重载动力",
      "legacyName": "超新星巨像",
      "model": "HD-06 三级重载动力组",
      "type": "unit",
      "typeLabel": "配件",
      "rank": 3,
      "power": 6,
      "rar": "epic",
      "Y": [
        [
          0,
          1
        ]
      ],
      "R": [],
      "flavor": "需 3 级接口。向前方连通一个接口，基础威力 6。",
      "art": "assets/cards-v3/c16.webp"
    },
    {
      "id": "c17",
      "name": "熔断刃",
      "original": "熔断刃",
      "legacyName": "黑洞捕食者",
      "model": "FC-02 远距熔断切割器",
      "type": "unit",
      "typeLabel": "配件",
      "rank": 2,
      "power": 2,
      "rar": "epic",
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
      "flavor": "向前方连通一个接口；部署时，摧毁作用区内的敌方牌。具有屏蔽效果的牌可免疫。",
      "art": "assets/cards-v3/c17.webp"
    },
    {
      "id": "c18",
      "name": "三叉接口",
      "original": "三叉接口",
      "legacyName": "银河巨鲸",
      "model": "TR-05 三叉前端接口",
      "type": "unit",
      "typeLabel": "配件",
      "rank": 3,
      "power": 5,
      "rar": "epic",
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
      "flavor": "向前方、上斜前方和下斜前方各连通一个接口。基础威力 5。",
      "art": "assets/cards-v3/c18.webp"
    },
    {
      "id": "c20",
      "name": "深度干扰",
      "original": "深度干扰",
      "legacyName": "事件视界",
      "model": "EM-03 远距三点干扰器",
      "type": "unit",
      "typeLabel": "配件",
      "rank": 3,
      "power": 3,
      "rar": "epic",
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
      "flavor": "向前方连通一个接口；部署时，作用区内的敌方牌威力 -3，降至 0 或以下则摧毁。",
      "art": "assets/cards-v3/c20.webp"
    },
    {
      "id": "c22",
      "name": "极限动力",
      "original": "极限动力",
      "legacyName": "群星之冠",
      "model": "MAX-07 极限输出动力组",
      "type": "unit",
      "typeLabel": "配件",
      "rank": 3,
      "power": 7,
      "rar": "epic",
      "Y": [],
      "R": [],
      "flavor": "三级7威力，不布线，集中输出争夺本路。",
      "art": "assets/cards-v3/c22.webp"
    },
    {
      "id": "c23",
      "name": "数据分接",
      "original": "数据分接",
      "legacyName": "星际赌徒",
      "model": "DS-01 扩展数据分接器",
      "type": "unit",
      "typeLabel": "配件",
      "rank": 2,
      "power": 2,
      "rar": "rare",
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
      "flavor": "向前方连通一个接口；部署时，额外从牌组抽 1 张牌。",
      "art": "assets/cards-v3/c23.webp"
    },
    {
      "id": "c24",
      "name": "断供探针",
      "original": "断供探针",
      "legacyName": "重力井",
      "model": "CUT-01 双点断供探针",
      "type": "unit",
      "typeLabel": "配件",
      "rank": 2,
      "power": 2,
      "rar": "rare",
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
      "flavor": "向前方连通一个接口；部署时，作用区内的敌方接口等级 -1，降至 0 则变为中立。",
      "art": "assets/cards-v3/c24.webp"
    },
    {
      "id": "c25",
      "name": "自适应核",
      "original": "自适应核",
      "legacyName": "成长星核",
      "model": "AD-01 自适应功率核心",
      "type": "unit",
      "typeLabel": "配件",
      "rank": 1,
      "power": 1,
      "rar": "rare",
      "Y": [
        [
          0,
          1
        ]
      ],
      "R": [],
      "eff": {
        "type": "grow",
        "amt": 1,
        "limit": 3
      },
      "flavor": "向前方连通一个接口。此后己方部署配件、换装或禁装时，本牌威力 +1，累计最多 +3。外部强化另计。",
      "art": "assets/cards-v3/c25.webp"
    },
    {
      "id": "c26",
      "name": "屏蔽装甲",
      "original": "屏蔽装甲",
      "legacyName": "圣盾卫星",
      "model": "SH-03 主动屏蔽装甲",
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
          -1,
          0
        ]
      ],
      "R": [],
      "eff": {
        "type": "shield",
        "amt": 0
      },
      "flavor": "向前方和上方连通接口。本牌免疫敌方减益、摧毁，以及双方的过载脉冲减威力效果。",
      "art": "assets/cards-v3/c26.webp"
    },
    {
      "id": "c27",
      "name": "拆解回收臂",
      "original": "拆解回收臂",
      "legacyName": "吞噬星云",
      "model": "RC-02 双点拆解回收臂",
      "type": "unit",
      "typeLabel": "配件",
      "rank": 2,
      "power": 2,
      "rar": "epic",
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
      "flavor": "向前方连通一个接口；部署时，摧毁作用区内威力最高的一张友方牌，本牌增加等同于其当前威力的威力。",
      "art": "assets/cards-v3/c27.webp"
    },
    {
      "id": "c28",
      "name": "爆闪线圈",
      "original": "爆闪线圈",
      "legacyName": "超新星引爆",
      "model": "NV-02 三点爆闪线圈",
      "type": "unit",
      "typeLabel": "配件",
      "rank": 3,
      "power": 4,
      "rar": "epic",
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
      "flavor": "向前方连通一个接口；部署时，作用区内所有牌威力 -2，降至 0 或以下则摧毁。具有屏蔽效果的牌可免疫。",
      "art": "assets/cards-v3/c28.webp"
    },
    {
      "id": "c29",
      "name": "反测增幅",
      "original": "反测增幅",
      "legacyName": "日冕反射者",
      "model": "RF-02 双点反测增幅器",
      "type": "unit",
      "typeLabel": "配件",
      "rank": 2,
      "power": 3,
      "rar": "epic",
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
      "flavor": "向前方连通一个接口；部署时，作用区内每有一张敌方牌，本牌威力 +2。",
      "art": "assets/cards-v3/c29.webp"
    },
    {
      "id": "c30",
      "name": "断网震荡器",
      "original": "断网震荡器",
      "legacyName": "星震仪",
      "model": "CUT-03 三点断网震荡器",
      "type": "unit",
      "typeLabel": "配件",
      "rank": 2,
      "power": 1,
      "rar": "common",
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
      "flavor": "不连通接口。部署时，作用区内的敌方接口等级 -1，降至 0 则变为中立。",
      "art": "assets/cards-v3/c30.webp"
    },
    {
      "id": "c31",
      "name": "缓存接头",
      "original": "缓存接头",
      "legacyName": "星云幻象",
      "model": "DS-01L 轻型缓存接头",
      "type": "unit",
      "typeLabel": "配件",
      "rank": 1,
      "power": 1,
      "rar": "common",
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
      "flavor": "向前方连通一个接口；部署时，额外从牌组抽 1 张牌。",
      "art": "assets/cards-v3/c31.webp"
    },
    {
      "id": "c32",
      "name": "重载屏蔽甲",
      "original": "重载屏蔽甲",
      "legacyName": "熵能守护兽",
      "model": "SH-06 三向重载屏蔽甲",
      "type": "unit",
      "typeLabel": "配件",
      "rank": 3,
      "power": 4,
      "rar": "epic",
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
      "art": "assets/cards-v3/c32.webp"
    },
    {
      "id": "s01",
      "name": "供能注入",
      "original": "供能注入",
      "legacyName": "星潮涨落",
      "model": "IN-P2 十字供能协议",
      "type": "spell",
      "typeLabel": "协议",
      "rank": 0,
      "power": 0,
      "rar": "common",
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
      "art": "assets/cards-v3/s01.webp"
    },
    {
      "id": "s02",
      "name": "干扰注入",
      "original": "干扰注入",
      "legacyName": "陨星坠落",
      "model": "IN-E2 单点干扰协议",
      "type": "spell",
      "typeLabel": "协议",
      "rank": 0,
      "power": 0,
      "rar": "rare",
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
      "art": "assets/cards-v3/s02.webp"
    },
    {
      "id": "s03",
      "name": "断供指令",
      "original": "断供指令",
      "legacyName": "引力回响",
      "model": "IN-C1 十字断供协议",
      "type": "spell",
      "typeLabel": "协议",
      "rank": 0,
      "power": 0,
      "rar": "rare",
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
      "flavor": "以任意己方接口为注入点，相邻四格的敌方接口等级 -1，降至 0 则变为中立。不占格，不连通接口。",
      "art": "assets/cards-v3/s03.webp"
    },
    {
      "id": "s04",
      "name": "数据刷新",
      "original": "数据刷新",
      "legacyName": "星图重绘",
      "model": "IN-D2 数据刷新协议",
      "type": "spell",
      "typeLabel": "协议",
      "rank": 0,
      "power": 0,
      "rar": "common",
      "Y": [],
      "R": [],
      "eff": {
        "type": "draw",
        "amt": 2
      },
      "flavor": "以任意己方接口为注入点，从牌组抽 2 张牌。不占格，不连通接口。",
      "art": "assets/cards-v3/s04.webp"
    },
    {
      "id": "r01",
      "name": "热插拔",
      "original": "热插拔",
      "legacyName": "星屑转生",
      "model": "SW-04 标准热插拔组件",
      "type": "replace",
      "typeLabel": "换装",
      "rank": 0,
      "power": 4,
      "rar": "rare",
      "Y": [
        [
          0,
          1
        ]
      ],
      "R": [],
      "flavor": "摧毁一张己方牌并在原格换装，无视接口等级；向前方连通一个接口。基础威力 4。",
      "art": "assets/cards-v3/r01.webp"
    },
    {
      "id": "r02",
      "name": "功率转接",
      "original": "功率转接",
      "legacyName": "星核裂变",
      "model": "SW-01 功率继承转接桥",
      "type": "replace",
      "typeLabel": "换装",
      "rank": 0,
      "power": 1,
      "rar": "epic",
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
      "flavor": "摧毁一张己方牌并在原格换装，无视接口等级；本牌基础威力 1，加上旧牌当前威力；向前方连通一个接口。",
      "art": "assets/cards-v3/r02.webp"
    },
    {
      "id": "r03",
      "name": "余热重构",
      "original": "余热重构",
      "legacyName": "超新星余烬",
      "model": "SW-03 余热功率重构器",
      "type": "replace",
      "typeLabel": "换装",
      "rank": 0,
      "power": 1,
      "rar": "epic",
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
      "art": "assets/cards-v3/r03.webp"
    },
    {
      "id": "u01",
      "name": "过载",
      "original": "过载",
      "legacyName": "星冕降临",
      "model": "MIL-N2 军用过载脉冲组",
      "type": "summon",
      "typeLabel": "禁装",
      "rank": 3,
      "power": 5,
      "rar": "epic",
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
      "flavor": "需 3 级接口。向前方连通接口；部署时，相邻四格的所有牌威力 -2，降至 0 或以下则摧毁，具有屏蔽效果的牌可免疫。整副牌组的禁装合计限 1 张。",
      "art": "assets/cards-v3/u01.webp"
    },
    {
      "id": "u02",
      "name": "同频联动",
      "original": "同频联动",
      "legacyName": "银河回响",
      "model": "MIL-L1 军用同频联动阵列",
      "type": "summon",
      "typeLabel": "禁装",
      "rank": 3,
      "power": 4,
      "rar": "epic",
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
      "flavor": "需 3 级接口。向前方及两侧斜前方连通接口；部署时，本路每有一张其他己方牌，本牌威力 +1。整副牌组的禁装合计限 1 张。",
      "art": "assets/cards-v3/u02.webp"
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
        "amt": 1
      },
      "flavor": "此牌在场时，每有一张其他己方牌被摧毁，本牌威力 +1；换装献祭、主动拆解和敌方消灭均计入。",
      "art": "assets/cards-v3/c33.webp"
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
      "art": "assets/cards-v3/c34.webp"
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
      "art": "assets/cards-v3/c35.webp"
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
      "art": "assets/cards-v3/c36.webp"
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
      "art": "assets/cards-v3/c37.webp"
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
      "art": "assets/cards-v3/c38.webp"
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
      "art": "assets/cards-v3/c39.webp"
    }
  ],
  "typeLabels": {
    "unit": "配件",
    "spell": "协议",
    "replace": "换装",
    "summon": "禁装"
  }
};
