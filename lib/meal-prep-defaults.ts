import type { MealPrepData } from './types';

export function getDefaultMealPrepData(): MealPrepData {
  return {
    shoppingCycleId: 'cycle-1',
    rewardedDates: {},
    shoppingItems: [
      // 家家悦 (jiajiayue) - weekly
      { id: 'shop-jjy-1', name: '去骨鸡腿肉 / 鸡琵琶腿', spec: '900g~1kg（分3次用）', channel: 'jiajiayue', category: 'weekly', checked: false },
      { id: 'shop-jjy-2', name: '瘦牛肉片或猪里脊', spec: '350g', channel: 'jiajiayue', category: 'weekly', checked: false },
      { id: 'shop-jjy-3', name: '鸡蛋', spec: '补足15个', channel: 'jiajiayue', category: 'weekly', checked: false },
      { id: 'shop-jjy-4', name: '纯牛奶', spec: '补足6盒', channel: 'jiajiayue', category: 'weekly', checked: false },
      { id: 'shop-jjy-5', name: '菌菇（香菇/杏鲍菇/海鲜菇）', spec: '2盒', channel: 'jiajiayue', category: 'weekly', checked: false },
      // 家家悦 (jiajiayue) - pantry
      { id: 'shop-jjy-6', name: '杂粮（糙米/三色藜麦/黑米）', spec: '1小袋', channel: 'jiajiayue', category: 'pantry', checked: false },
      { id: 'shop-jjy-7', name: '挂面 / 荞麦面', spec: '1把（200~300g）', channel: 'jiajiayue', category: 'pantry', checked: false },
      { id: 'shop-jjy-8', name: '生抽 / 蚝油 / 料酒', spec: '按需补', channel: 'jiajiayue', category: 'pantry', checked: false },
      // 门口摆摊 (stall) - weekly
      { id: 'shop-stall-1', name: '西兰花', spec: '1~2颗', channel: 'stall', category: 'weekly', checked: false },
      { id: 'shop-stall-2', name: '番茄', spec: '3~4个', channel: 'stall', category: 'weekly', checked: false },
      { id: 'shop-stall-3', name: '胡萝卜', spec: '1~2根', channel: 'stall', category: 'weekly', checked: false },
      { id: 'shop-stall-4', name: '娃娃菜或生菜', spec: '1袋', channel: 'stall', category: 'weekly', checked: false },
      { id: 'shop-stall-5', name: '甜玉米或小蜜薯', spec: '玉米2根 / 蜜薯2~3个', channel: 'stall', category: 'weekly', checked: false },
      { id: 'shop-stall-6', name: '香蕉', spec: '3~4根', channel: 'stall', category: 'weekly', checked: false, note: '练前 / 下午加餐' },
      // 京东 (jd) - weekly & pantry
      { id: 'shop-jd-1', name: '冻大虾仁', spec: '400~500g/袋', channel: 'jd', category: 'weekly', checked: false },
      { id: 'shop-jd-2', name: '冷冻去骨鸡腿排', spec: '大袋囤货', channel: 'jd', category: 'pantry', checked: false },
      { id: 'shop-jd-3', name: '大米 / 杂粮', spec: '大袋', channel: 'jd', category: 'pantry', checked: false },
      { id: 'shop-jd-4', name: '整箱纯牛奶', spec: '1箱', channel: 'jd', category: 'pantry', checked: false },
      { id: 'shop-jd-5', name: '燕麦片', spec: '1袋/罐', channel: 'jd', category: 'pantry', checked: false },
      // 淘宝 (taobao) - pantry
      { id: 'shop-tb-1', name: '空气炸锅硅油纸', spec: '1份', channel: 'taobao', category: 'pantry', checked: false, note: '免刷锅神器' },
      { id: 'shop-tb-2', name: '黑胡椒海盐研磨瓶', spec: '1瓶', channel: 'taobao', category: 'pantry', checked: false },
      { id: 'shop-tb-3', name: '新奥尔良腌料', spec: '1袋', channel: 'taobao', category: 'pantry', checked: false, note: '0厨艺烤鸡腿' },
      { id: 'shop-tb-4', name: '抽真空保鲜袋', spec: '1卷/盒', channel: 'taobao', category: 'pantry', checked: false },
    ],
    days: [
      {
        id: 'tue',
        label: '周二晚·序章',
        weekdayNumbers: [2],
        title: '启动备餐 + 锁定周三午饭',
        menuSummary: '空气炸锅烤鸡腿排 + 蒸时蔬 + 杂粮饭，分装腌3份肉抽真空',
        steps: [
          { id: 'tue-1', text: '采买本周生鲜与主食，按肉菜蛋奶分类入大冰箱', cookware: '大冰箱', done: false },
          { id: 'tue-2', text: '煮2~3顿量杂粮饭（糙米/三色藜麦/大米），盛出冷却分装', cookware: '多功能电饭煲', done: false },
          { id: 'tue-3', text: '水煮4个鸡蛋放凉备用（周三/周四早餐与加餐）', cookware: '铁锅', done: false },
          { id: 'tue-4', text: '分装腌制3份肉：①新奥尔良烤鸡腿排 ②生抽料酒鸡腿丁 ③生抽黑胡椒牛肉片，②③抽真空冷藏', cookware: '抽真空保鲜盒', done: false },
          { id: 'tue-5', text: '空气炸锅垫硅油纸烤①号鸡腿排（180°C 16分钟，中途翻面）；同时铁锅加蒸篦子水开蒸西兰花、胡萝卜、玉米8分钟', cookware: '空气炸锅 / 铁锅+蒸篦子', done: false },
          { id: 'tue-6', text: '将烤鸡腿排+蒸时蔬+1份杂粮饭装入抽真空保鲜盒，锁定周三午饭', cookware: '抽真空保鲜盒', done: false },
        ],
      },
      {
        id: 'wed',
        label: '周三',
        weekdayNumbers: [3],
        title: '早练能量 + 电饭煲一锅双吃',
        menuSummary: '燕麦牛奶水煮蛋 → 蒸热烤鸡腿饭 → 晚做鸡腿香菇焖饭（留明午）',
        steps: [
          { id: 'wed-1', text: '练前垫口：1块速食面包或半根香蕉（快速补糖不胃胀）', done: false },
          { id: 'wed-2', text: '早餐：不粘锅煮燕麦45g + 牛奶250ml，配2个水煮蛋', cookware: '不粘锅', done: false },
          { id: 'wed-3', text: '出门随身带1盒纯牛奶 + 1个水煮蛋作上午/工位加餐', done: false },
          { id: 'wed-4', text: '11:38 回家铁锅蒸篦子蒸热周三午饭（8~10分钟）；想吃脆皮可将鸡腿排入空气炸锅180°C复热4分钟，饭后午睡30分钟', cookware: '铁锅+蒸篦子 / 空气炸锅', done: false },
          { id: 'wed-5', text: '16:45 下午加餐（香蕉或牛奶）防晚餐暴食', done: false },
          { id: 'wed-6', text: '19:15 鸡腿丁+香菇+胡萝卜+大米杂粮入电饭煲一锅焖饭（做2人份），盛出1份当晚吃，另1份抽真空留周四午饭', cookware: '多功能电饭煲 / 抽真空保鲜盒', done: false },
        ],
      },
      {
        id: 'thu',
        label: '周四',
        weekdayNumbers: [4],
        title: '焖饭复热 + 番茄牛肉一锅分两顿',
        menuSummary: '燕麦牛奶双煎蛋 → 蒸热焖饭 → 番茄牛肉菌菇面（浇头留明午）',
        steps: [
          { id: 'thu-1', text: '早餐：不粘锅煮燕麦牛奶 + 少油煎2个鸡蛋，撒黑胡椒海盐', cookware: '不粘锅', done: false },
          { id: 'thu-2', text: '出门带1盒纯牛奶 + 1根香蕉', done: false },
          { id: 'thu-3', text: '11:38 铁锅蒸篦子蒸热周三留的鸡腿香菇焖饭（8分钟），饭后午睡30分钟', cookware: '铁锅+蒸篦子', done: false },
          { id: 'thu-4', text: '16:45 下午加餐（香蕉或牛奶）', done: false },
          { id: 'thu-5', text: '19:15 不粘锅炒出番茄汁后下牛肉片、菌菇和娃娃菜煮熟，先盛一半菜汤抽真空做周五午饭浇头；剩一半加水下80g干挂面煮4分钟', cookware: '不粘锅 / 抽真空保鲜盒', done: false },
        ],
      },
      {
        id: 'fri',
        label: '周五',
        weekdayNumbers: [5],
        title: '浇头复热 + 鲜虾时蔬轻松收官',
        menuSummary: '燕麦牛奶蛋 → 蒸热番茄牛肉菜 → 蒜蓉冻虾仁/虾仁滑蛋+蒸时蔬',
        steps: [
          { id: 'fri-1', text: '早餐：不粘锅燕麦牛奶 + 2个鸡蛋（水煮或煎蛋均可）', cookware: '不粘锅', done: false },
          { id: 'fri-2', text: '11:38 铁锅蒸篦子蒸热周四留的番茄牛肉菜与主食（8分钟）', cookware: '铁锅+蒸篦子', done: false },
          { id: 'fri-3', text: '16:45 下午加餐（香蕉/牛奶）', done: false },
          { id: 'fri-4', text: '19:15 不粘锅做蒜蓉冻虾仁或虾仁滑蛋（200g虾仁），同步铁锅蒸西兰花与小蜜薯（8~10分钟），周五轻松收官不用留明午', cookware: '不粘锅 / 铁锅+蒸篦子', done: false },
        ],
      },
      {
        id: 'weekend',
        label: '周末',
        weekdayNumbers: [6, 7],
        title: '周六恢复自由餐 + 周日下午40分钟备下周',
        menuSummary: '周六早午餐+三分化爽练+干净外食；周日16:00 备下周肉菜蛋饭',
        steps: [
          { id: 'wknd-1', text: '周六自然醒吃丰盛早午餐，完成三分化高强度训练', done: false },
          { id: 'wknd-2', text: '周六晚餐安排干净自由餐：潮汕牛肉火锅 / 少油烤鱼 / 烤箱大鸡腿烤时蔬', cookware: '烤箱（在家做时）', done: false },
          { id: 'wknd-3', text: '周日 16:00 启动40分钟备餐：采购补齐下周食材 + 腌制3份肉抽真空 + 切耐放蔬菜抽真空', cookware: '抽真空保鲜盒 / 大冰箱', done: false },
          { id: 'wknd-4', text: '周日同步煮下周前几顿杂粮饭 + 水煮6个鸡蛋放凉冷藏，下周节奏直接起飞', cookware: '多功能电饭煲 / 铁锅', done: false },
        ],
      },
    ],
    emergencyPlan: {
      triggerTimeHint: '加班到 20:30 后累到不想动火时直接启动，绝不自责、不彻底摆烂就是赢',
      quickRecipes: [
        {
          id: 'emg-1',
          title: '① 8分钟一锅水煮面',
          durationMinutes: 8,
          cookware: '铁锅或小煮锅',
          steps: [
            '铁锅烧水直接下冻虾仁和挂面煮开',
            '打入2个鸡蛋、放入娃娃菜再煮3~4分钟',
            '出锅淋1勺生抽、半勺醋和少许辣椒油直接开吃',
          ],
        },
        {
          id: 'emg-2',
          title: '② 12分钟免看火空气炸锅餐',
          durationMinutes: 12,
          cookware: '空气炸锅 + 铁锅蒸篦子',
          steps: [
            '空气炸锅垫硅油纸，放入冷冻腌鸡排 180°C 烤 12 分钟（免看火）',
            '同时铁锅放蒸篦子顺手蒸1根玉米或1把娃娃菜（8分钟）',
            '无需刷炸锅，抽掉硅油纸即可收工',
          ],
        },
      ],
      diningOutRules: [
        '沙县小吃：鸡腿饭去鸡皮 + 米饭吃 2/3 + 额外加一份烫青菜',
        '便利店急救：即食鸡胸肉 + 2个茶叶蛋 + 1个饭团或甜玉米',
        '外食聚餐优选：潮汕牛肉火锅（清汤）/ 麻辣烫（选清汤骨汤、少麻酱多蔬菜瘦肉）/ 烤鱼（要求少油）',
      ],
    },
  };
}
