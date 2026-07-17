// 燕山大学校门生活指南 - 完整数据（含坐标）
// 燕山大学中心坐标: 39.9048, 119.5415

export type Category = 'eat' | 'drink' | 'play' | 'fun' | 'use';

export interface Shop {
  name: string;
  category: Category;
  emoji: string;
  description: string;
  recommend: string;
  tags?: string[];
}

export interface Floor {
  floor: number;
  floorName: string;
  color: string;
  shops: Shop[];
}

export interface Building {
  id: string;
  name: string;
  emoji: string;
  description: string;
  accentColor: string;
  lat: number;
  lng: number;
  floors: Floor[];
}

export interface Gate {
  id: string;
  name: string;
  shortName: string;
  number: string;
  location: string;
  campus: '东区' | '西区';
  emoji: string;
  description: string;
  lat: number;
  lng: number;
  insideBuildings: Building[];
  outsideBuildings: Building[];
  insideSpots: Shop[];
  outsideSpots: Shop[];
}

export const CATEGORIES: { id: Category; name: string; color: string; emoji: string }[] = [
  { id: 'eat', name: '吃', color: '#ff6b35', emoji: '🍗' },
  { id: 'drink', name: '喝', color: '#4ecdc4', emoji: '🥤' },
  { id: 'play', name: '玩', color: '#a855f7', emoji: '🎮' },
  { id: 'fun', name: '乐', color: '#f59e0b', emoji: '🎵' },
  { id: 'use', name: '用', color: '#6b7280', emoji: '🛒' },
];

export const CAT_EMOJI: Record<string, string> = {
  eat: '🍗', drink: '🥤', play: '🎮', fun: '🎵', use: '🛒',
};

export function getCategoryColor(cat: string): string {
  return CATEGORIES.find(c => c.id === cat)?.color || '#888';
}

export function getCategoryName(cat: string): string {
  return CATEGORIES.find(c => c.id === cat)?.name || cat;
}

export function getTotalShopCount(gate: Gate): number {
  let count = 0;
  gate.insideBuildings.forEach(b => b.floors.forEach(f => count += f.shops.length));
  gate.outsideBuildings.forEach(b => b.floors.forEach(f => count += f.shops.length));
  count += gate.insideSpots.length + gate.outsideSpots.length;
  return count;
}

export function getGrandTotalShops(): number {
  return GATES.reduce((sum, g) => sum + getTotalShopCount(g), 0);
}

export function searchAllShops(query: string): { shop: Shop; gate: Gate; building?: string; floor?: string; direction: string }[] {
  const results: { shop: Shop; gate: Gate; building?: string; floor?: string; direction: string }[] = [];
  const q = query.toLowerCase();
  GATES.forEach(gate => {
    gate.insideBuildings.forEach(b => b.floors.forEach(f => f.shops.forEach(s => {
      if (s.name.toLowerCase().includes(q)) results.push({ shop: s, gate, building: b.name, floor: f.floorName, direction: '校内' });
    })));
    gate.outsideBuildings.forEach(b => b.floors.forEach(f => f.shops.forEach(s => {
      if (s.name.toLowerCase().includes(q)) results.push({ shop: s, gate, building: b.name, floor: f.floorName, direction: '校外' });
    })));
    gate.insideSpots.forEach(s => { if (s.name.toLowerCase().includes(q)) results.push({ shop: s, gate, direction: '校内' }); });
    gate.outsideSpots.forEach(s => { if (s.name.toLowerCase().includes(q)) results.push({ shop: s, gate, direction: '校外' }); });
  });
  return results;
}

// ===== 1号门 =====
const G1: Gate = {
  id: 'gate1', name: '1号门', shortName: '正门', number: '一', location: '河北大街西段', campus: '东区', emoji: '🚪',
  description: '燕大最气派的校门，新生报到必经之地', lat: 39.9090, lng: 119.5450,
  insideBuildings: [
    { id: 'g1-lib', name: '图书馆', emoji: '📚', description: '燕大标志性建筑，顶层天台是最安静的自习圣地', accentColor: '#8B4513', lat: 39.9083, lng: 119.5442,
      floors: [{ floor: 1, floorName: '服务层', color: '#8B4513', shops: [
        { name: '服务台', category: 'use', emoji: '💁', description: '借书还书咨询', recommend: '找不到书来这里查！还能办借阅证延期' },
        { name: '学缘书店', category: 'use', emoji: '📖', description: '正版教材考研资料', recommend: '考研资料最全！比网上便宜还不用等快递' },
      ]}, { floor: 2, floorName: '自习区', color: '#A0522D', shops: [
        { name: '沉浸式自习区', category: 'play', emoji: '📖', description: '单人单桌带隔板', recommend: '期末占位要早上6点来！但真的安静' },
      ]}, { floor: 5, floorName: '天台', color: '#CD853F', shops: [
        { name: '天台自习区', category: 'play', emoji: '🌤️', description: '全校最安静的自习圣地', recommend: '燕大最安静的角落！能看风景又能学习' },
      ]}]
    },
    { id: 'g1-sport', name: '第一体育场', emoji: '🏟️', description: '标准400米操场，晨跑打卡圣地', accentColor: '#27ae60', lat: 39.9088, lng: 119.5458,
      floors: [{ floor: 1, floorName: '运动区', color: '#27ae60', shops: [
        { name: '田径跑道', category: 'play', emoji: '🏃', description: '标准400米塑胶跑道', recommend: '早上6点半晨跑大军集结地！' },
        { name: '足球场', category: 'play', emoji: '⚽', description: '天然草皮足球场', recommend: '晚上灯光开到9点！约一场球超爽' },
      ]}]
    },
  ],
  outsideBuildings: [
    { id: 'g1-out', name: '正门商业区', emoji: '🏪', description: '1号门对面沿街商铺', accentColor: '#e74c3c', lat: 39.9098, lng: 119.5465,
      floors: [{ floor: 1, floorName: '沿街商铺', color: '#e74c3c', shops: [
        { name: '熙成烧烤', category: 'eat', emoji: '🍢', description: '老牌烧烤东北风味', recommend: '毕业聚餐首选！烤茄子和烤韭菜是一绝' },
        { name: '北龙牛蛙锅', category: 'eat', emoji: '🐸', description: '唯一牛蛙专门店', recommend: '干锅牛蛙外焦里嫩，两个人一锅80块' },
        { name: '兰州牛肉拉面', category: 'eat', emoji: '🍜', description: '正宗甘肃师傅拉面', recommend: '二细是灵魂！汤是牛骨熬的真高汤' },
        { name: '贡茶', category: 'drink', emoji: '🧋', description: '奶盖茶是招牌', recommend: '熊猫奶盖茶甜咸刚好！奶盖厚实不腻' },
        { name: '蜜雪冰城', category: 'drink', emoji: '🥤', description: '性价比之王', recommend: '4块钱柠檬水！甜筒2块比脸还大' },
        { name: '晨光文具', category: 'use', emoji: '✏️', description: '文具办公用品', recommend: '考试周救命！打印纸5毛一张' },
        { name: '城市之光书店', category: 'fun', emoji: '📚', description: '独立文艺书店', recommend: '氛围感拉满！点杯咖啡坐一下午' },
      ]}]
    },
  ],
  insideSpots: [
    { name: '燕鸣湖畔', category: 'fun', emoji: '🦢', description: '图书馆旁的湖泊', recommend: '湖边长椅是情侣约会NO.1' },
    { name: '世纪楼', category: 'play', emoji: '🏛️', description: '东校区最高建筑', recommend: '楼顶看樱花季粉色海洋！' },
    { name: '教学楼群', category: 'play', emoji: '🏫', description: '一教到六教', recommend: '三教空调最足夏天首选！' },
  ],
  outsideSpots: [
    { name: '公交站', category: 'use', emoji: '🚌', description: '多路公交直达', recommend: '17路直达火车站！' },
  ]
};

// ===== 2号门 =====
const G2: Gate = {
  id: 'gate2', name: '2号门', shortName: '东门', number: '二', location: '河北大街东段', campus: '东区', emoji: '🚪',
  description: '东校区东侧入口，靠近宿舍楼群，晚上夜市最热闹', lat: 39.9095, lng: 119.5490,
  insideBuildings: [
    { id: 'g2-c1', name: '东区一食堂', emoji: '🍚', description: '东区最大食堂，三层楼百个档口', accentColor: '#ff6b35', lat: 39.9090, lng: 119.5485,
      floors: [{ floor: 1, floorName: '一层基础餐饮', color: '#ff6b35', shops: [
        { name: '老张煎饼果子', category: 'eat', emoji: '🌯', description: '传奇煎饼摊', recommend: '毕业生最怀念！6块一套加里脊' },
        { name: '烤冷面', category: 'eat', emoji: '🍜', description: '酸甜口加辣条', recommend: '5块钱一份！傍晚下课边走边吃' },
        { name: '小公牛盖饭', category: 'eat', emoji: '🍚', description: '牛肉嫩滑酱汁浓郁', recommend: '牛肉给超多！黑椒汁拌饭一绝' },
        { name: '麻辣香锅', category: 'eat', emoji: '🌶️', description: '自选菜品辣度自由', recommend: '加方便面是神仙吃法！人均12' },
        { name: '兰州拉面', category: 'eat', emoji: '🍜', description: '手工拉面', recommend: '师傅现场拉面！毛细二细自己选' },
        { name: '麦多馅饼', category: 'eat', emoji: '🥧', description: '酥脆赶早课早餐', recommend: '照烧鸡腿馅是神！3块5一个' },
      ]}, { floor: 2, floorName: '二层特色餐厅', color: '#f39c12', shops: [
        { name: '大榕树餐厅', category: 'eat', emoji: '🌳', description: '有大榕树景观', recommend: '燕大最浪漫食堂！拍照像网红店' },
        { name: '禧进甲餐厅', category: 'eat', emoji: '🍖', description: '经典餐厅价格亲民', recommend: '两荤一素只要10块！阿姨手不抖' },
        { name: '饺子档', category: 'eat', emoji: '🥟', description: '手工包饺子', recommend: '冬至必吃！猪肉白菜15块20个' },
        { name: '麻辣烫档', category: 'eat', emoji: '🍲', description: '麻酱是灵魂', recommend: '麻酱自己调！加蒜泥香菜' },
        { name: '铁板烧', category: 'eat', emoji: '🔥', description: '铁板滋滋作响', recommend: '铁板牛肉饭隐藏菜单！现场炒' },
        { name: '烧腊饭', category: 'eat', emoji: '🍖', description: '广式烧腊', recommend: '叉烧甜度刚好！16块双拼' },
      ]}, { floor: 3, floorName: '三层高端餐饮', color: '#9b59b6', shops: [
        { name: '燕园餐厅', category: 'eat', emoji: '🏛️', description: '最丰富应有尽有', recommend: '石锅拌饭锅巴焦脆！意面15块' },
        { name: '韩国石锅拌饭', category: 'eat', emoji: '🥘', description: '石锅滚烫辣酱滋滋', recommend: '石锅烧到300度！锅巴嘎嘣脆' },
        { name: '意面牛排', category: 'eat', emoji: '🥩', description: '西餐档口', recommend: '18块的意面！番茄酱现熬' },
        { name: '鸡公煲', category: 'eat', emoji: '🍗', description: '适合2-4人', recommend: '3人份只要38！加宽粉土豆' },
        { name: '酸菜鱼', category: 'eat', emoji: '🐟', description: '鱼片薄酸菜够味', recommend: '鱼片滑嫩无刺！汤底泡饭三碗' },
        { name: '奶茶店', category: 'drink', emoji: '🧋', description: '珍珠奶茶水果茶', recommend: '水果茶第二杯半价！真水果' },
      ]}]
    },
  ],
  outsideBuildings: [
    { id: 'g2-night', name: '燕大夜市', emoji: '🌃', description: '东门外传奇夜市', accentColor: '#e74c3c', lat: 39.9105, lng: 119.5505,
      floors: [{ floor: 1, floorName: '夜市摊位', color: '#e74c3c', shops: [
        { name: '燕大夜市炸串', category: 'eat', emoji: '🍡', description: 'C位炸串摊十年老店', recommend: '蘑菇和年糕必点！排队20分钟值得' },
        { name: '烤冷面摊', category: 'eat', emoji: '🍜', description: '酸甜加辣条', recommend: '5块钱一份分量超大' },
        { name: '麻辣烫推车', category: 'eat', emoji: '🍲', description: '露天自选现煮', recommend: '晚上十点后才出摊！人均12' },
        { name: '鲜榨果汁摊', category: 'drink', emoji: '🍹', description: '真水果现场榨汁', recommend: '西瓜汁芒果汁是招牌！' },
        { name: '东北烤苞米', category: 'eat', emoji: '🌽', description: '炭火慢烤', recommend: '玉米粒焦香！刷秘制酱料' },
        { name: '套圈游戏摊', category: 'play', emoji: '🎯', description: '套圈赢玩偶', recommend: '10块20个圈！大玩偶也能套中' },
        { name: '手机贴膜摊', category: 'use', emoji: '📱', description: '贴膜5块钱', recommend: '手艺不比店里差！' },
      ]}]
    },
  ],
  insideSpots: [
    { name: '东区浴室', category: 'use', emoji: '🚿', description: '公共浴室', recommend: '水温稳定！下午3-5点人最少' },
    { name: '快递驿站', category: 'use', emoji: '📦', description: '集中取件点', recommend: '所有快递都在这取！' },
    { name: '校园卡中心', category: 'use', emoji: '💳', description: '充值挂失补办', recommend: '丢卡10分钟补办！' },
  ],
  outsideSpots: []
};

// ===== 4号门 =====
const G4: Gate = {
  id: 'gate4', name: '4号门', shortName: '西门', number: '四', location: '西环路', campus: '西区', emoji: '🚪',
  description: '西校区西侧入口，紧邻广缘超市，生活最便利', lat: 39.9045, lng: 119.5380,
  insideBuildings: [
    { id: 'g4-gy', name: '广缘超市', emoji: '🏪', description: '西区生活核心区，一站式解决', accentColor: '#e74c3c', lat: 39.9048, lng: 119.5390,
      floors: [{ floor: 1, floorName: '生活服务层', color: '#e74c3c', shops: [
        { name: '快递驿站', category: 'use', emoji: '📦', description: '所有快递集中取件', recommend: '一次取完所有快递不用跑多个驿站' },
        { name: '瑞幸咖啡', category: 'drink', emoji: '☕', description: '生椰拿铁爆款', recommend: '早八人救星！9.9一杯' },
        { name: '沪上阿姨', category: 'drink', emoji: '🧋', description: '血糯米奶茶', recommend: '喝完半杯就饱了！晚饭钱都省了' },
        { name: '蜜雪冰城', category: 'drink', emoji: '🥤', description: '4块钱柠檬水', recommend: '一天炫两杯不心疼' },
        { name: '成大方圆药店', category: 'use', emoji: '💊', description: '24小时营业', recommend: '半夜发烧不用慌！医保能报销' },
        { name: '手机维修', category: 'use', emoji: '🔧', description: '贴膜清灰换屏', recommend: '贴膜只要10块钱！' },
      ]}, { floor: 2, floorName: '超市百货层', color: '#f39c12', shops: [
        { name: '生鲜果蔬区', category: 'use', emoji: '🥬', description: '晚上8点打折', recommend: '晚上8点后来捡漏！水果半价' },
        { name: '零食饮料区', category: 'use', emoji: '🍿', description: '进口网红零食', recommend: '网红零食上新快！' },
        { name: '日用百货区', category: 'use', emoji: '🧴', description: '洗漱用品一站式', recommend: '开学季必逛！比淘宝便宜' },
        { name: '文具用品区', category: 'use', emoji: '✏️', description: '考试周补货', recommend: '买笔送草稿纸！' },
        { name: '烘焙区', category: 'eat', emoji: '🍞', description: '现烤面包蛋糕', recommend: '蛋挞2块钱一个比肯德基大' },
      ]}]
    },
    { id: 'g4-cw', name: '西区大食堂', emoji: '🏫', description: '西区最大食堂群，三层满足所有口味', accentColor: '#e67e22', lat: 39.9048, lng: 119.5390,
      floors: [{ floor: 1, floorName: '一层基础餐饮', color: '#e67e22', shops: [
        { name: '渔粉', category: 'eat', emoji: '🍜', description: '鱼肉鲜嫩汤底奶白', recommend: '真鱼汤！12块鱼肉片给得足' },
        { name: '山西刀削面', category: 'eat', emoji: '🍜', description: '劲道有嚼劲', recommend: '师傅现场削的！双拼卤' },
        { name: '咖喱拌饭', category: 'eat', emoji: '🍛', description: '咖喱浓郁', recommend: '现熬的不是料包！9块钱' },
        { name: '粥铺', category: 'eat', emoji: '🥣', description: '养生粥早餐', recommend: '南瓜粥2块无限续！' },
        { name: '包子馒头', category: 'eat', emoji: '🥟', description: '手工包子', recommend: '肉包子1块5！豆浆免费' },
        { name: '麦多馅饼', category: 'eat', emoji: '🥧', description: '酥脆早餐', recommend: '照烧鸡腿馅！3块5' },
      ]}, { floor: 2, floorName: '二层特色风味', color: '#f39c12', shops: [
        { name: '大榕树餐厅', category: 'eat', emoji: '🌳', description: '有大榕树景观', recommend: '最浪漫食堂！拍照像网红店' },
        { name: '饺子档', category: 'eat', emoji: '🥟', description: '手工包饺子', recommend: '猪肉白菜15块20个' },
        { name: '麻辣烫', category: 'eat', emoji: '🍲', description: '麻酱灵魂', recommend: '自己调！人均15吃到撑' },
        { name: '铁板烧', category: 'eat', emoji: '🔥', description: '滋滋作响', recommend: '铁板牛肉饭隐藏菜单' },
        { name: '烧腊饭', category: 'eat', emoji: '🍖', description: '广式烧腊', recommend: '16块双拼广东朋友都说正宗' },
      ]}, { floor: 3, floorName: '三层高端餐饮', color: '#9b59b6', shops: [
        { name: '燕园餐厅', category: 'eat', emoji: '🏛️', description: '应有尽有', recommend: '天花板！意面15块' },
        { name: '韩国石锅拌饭', category: 'eat', emoji: '🥘', description: '石锅300度', recommend: '锅巴嘎嘣脆辣酱甜辣' },
        { name: '意面牛排', category: 'eat', emoji: '🥩', description: '西餐档口', recommend: '18块意面！牛排嫩' },
        { name: '金陵鸭血粉丝', category: 'eat', emoji: '🦆', description: '汤汁浓郁', recommend: '鸭血是真的！14块' },
        { name: '鸡公煲', category: 'eat', emoji: '🍗', description: '2-4人', recommend: '3人份38！加宽粉' },
        { name: '酸菜鱼', category: 'eat', emoji: '🐟', description: '鱼片薄酸菜够味', recommend: '无刺！汤底泡饭三碗' },
      ]}]
    },
    { id: 'g4-gym', name: '西校区体育馆', emoji: '🏸', description: '室内运动场馆', accentColor: '#2ecc71', lat: 39.9042, lng: 119.5382,
      floors: [{ floor: 1, floorName: '场馆区', color: '#2ecc71', shops: [
        { name: '羽毛球馆', category: 'play', emoji: '🏸', description: '6片场地', recommend: '场地新灯光好！要预约' },
        { name: '乒乓球馆', category: 'play', emoji: '🏓', description: '可租拍子', recommend: '球拍能租！2块一小时' },
        { name: '篮球馆', category: 'play', emoji: '🏀', description: '木地板', recommend: '木地板弹性好！' },
      ]}]
    },
  ],
  outsideBuildings: [
    { id: 'g4-ws', name: '西环路美食街', emoji: '🍜', description: '西门外平价美食', accentColor: '#3498db', lat: 39.9038, lng: 119.5370,
      floors: [{ floor: 1, floorName: '沿街商铺', color: '#3498db', shops: [
        { name: '三合拉面', category: 'eat', emoji: '🍜', description: '10年老店', recommend: '老板甘肃人！二细是灵魂' },
        { name: '东北小厨', category: 'eat', emoji: '🍖', description: '6张桌子东北菜', recommend: '锅包肉地三鲜是一绝！' },
        { name: '旮旯麻辣烫', category: 'eat', emoji: '🌶️', description: '隐藏小店', recommend: '鸭掌牛肉锅是一绝！' },
        { name: '西环路烧烤', category: 'eat', emoji: '🍢', description: '露天烧烤', recommend: '羊肉串2块！烟火气拉满' },
        { name: '鑫鑫家常菜', category: 'eat', emoji: '🥘', description: '平价家常菜', recommend: '人均20吃三菜一汤！' },
      ]}]
    },
  ],
  insideSpots: [
    { name: '第三体育场', category: 'play', emoji: '🏃', description: '夜跑大本营', recommend: '晚上8点后人最多！' },
    { name: '理工楼群', category: 'play', emoji: '⚗️', description: '机械电气计算机', recommend: '3D打印机免费用！' },
    { name: '燕大后山小径', category: 'play', emoji: '🌲', description: '林间小路', recommend: '秋天落叶金色地毯！' },
  ],
  outsideSpots: []
};

// ===== 7号门 =====
const G7: Gate = {
  id: 'gate7', name: '7号门', shortName: '茂业门', number: '七', location: '山东堡路', campus: '西区', emoji: '🚪',
  description: '直通茂业天地商圈，购物娱乐最方便', lat: 39.9030, lng: 119.5355,
  insideBuildings: [
    { id: 'g7-west', name: '西校区图书馆', emoji: '📖', description: '西区分馆，理工科书籍', accentColor: '#3498db', lat: 39.9025, lng: 119.5365,
      floors: [{ floor: 1, floorName: '阅览区', color: '#3498db', shops: [
        { name: '自习区', category: 'play', emoji: '📖', description: '人少座位多', recommend: '比东区图书馆人少座位随便挑' },
        { name: '小组讨论室', category: 'play', emoji: '🗣️', description: '可预约', recommend: '做小组作业必备！' },
      ]}]
    },
  ],
  outsideBuildings: [
    { id: 'g7-my', name: '茂业天地', emoji: '🏬', description: '燕大附近最大商场', accentColor: '#9b59b6', lat: 39.9020, lng: 119.5345,
      floors: [{ floor: -1, floorName: 'B1永辉超市', color: '#27ae60', shops: [
        { name: '永辉超市', category: 'use', emoji: '🛒', description: '周三88折', recommend: '每周三会员日全场88折！' },
        { name: '水果区', category: 'use', emoji: '🍎', description: '比校内便宜', recommend: '西瓜切片一盒6块！' },
        { name: '熟食区', category: 'use', emoji: '🍗', description: '卤味凉菜烤鸭', recommend: '烤鸭半只18块皮脆肉嫩' },
        { name: '烘焙区', category: 'eat', emoji: '🍞', description: '现烤面包', recommend: '蛋挞2块钱一个比肯德基大' },
      ]}, { floor: 1, floorName: 'F1美妆数码饮品', color: '#e91e63', shops: [
        { name: '星巴克', category: 'drink', emoji: '☕', description: '学习办公', recommend: '期末复习首选！WiFi稳定' },
        { name: '瑞幸咖啡', category: 'drink', emoji: '☕', description: '9.9券', recommend: '9块9生椰拿铁真香！' },
        { name: '蜜雪冰城', category: 'drink', emoji: '🥤', description: '5块钱快乐', recommend: '冰淇淋2块甜筒比脸大' },
        { name: '美甲店', category: 'use', emoji: '💅', description: '学生价', recommend: '本甲59任意款！' },
        { name: '数码配件', category: 'use', emoji: '📱', description: '手机壳数据线', recommend: '数据线9块9三条！' },
        { name: '优衣库', category: 'use', emoji: '👕', description: '基础款', recommend: 'UT联名首发就来这抢！' },
      ]}, { floor: 2, floorName: 'F2服饰零售', color: '#3498db', shops: [
        { name: '三福百货', category: 'use', emoji: '🎁', description: '小饰品文具', recommend: '耳钉10块三对！' },
        { name: '眼镜店', category: 'use', emoji: '👓', description: '验光配镜', recommend: '学生配镜套餐199！' },
        { name: '潮牌服饰', category: 'use', emoji: '👗', description: '年轻潮流', recommend: '学生折扣季超划算！' },
        { name: '抓娃娃机', category: 'play', emoji: '🧸', description: '约会神器', recommend: '10块15个币！' },
      ]}, { floor: 3, floorName: 'F3美食餐饮', color: '#e67e22', shops: [
        { name: '米村拌饭', category: 'eat', emoji: '🍚', description: '朝鲜拌饭', recommend: '石锅拌饭加蛋28！锅巴焦香' },
        { name: '丼坊', category: 'eat', emoji: '🍱', description: '日式盖饭', recommend: '牛肉丼肉多到吃不完！' },
        { name: '芝士农场', category: 'eat', emoji: '🧀', description: '西餐约会', recommend: '双人套餐138！发朋友圈像300' },
        { name: '麻辣香锅', category: 'eat', emoji: '🌶️', description: '味道正', recommend: '加方便面隐藏吃法！' },
        { name: '酸菜鱼', category: 'eat', emoji: '🐟', description: '鱼片薄', recommend: '3人份只要58！泡饭三碗' },
        { name: '奶茶档', category: 'drink', emoji: '🧋', description: '多款可选', recommend: '沙发最舒服第二杯半价' },
      ]}, { floor: 4, floorName: 'F4娱乐运动', color: '#00bcd4', shops: [
        { name: '极梭运动公园', category: 'play', emoji: '🏃', description: '蹦床攀岩', recommend: '蹦床区能玩一下午！团建' },
        { name: '凯斯琦健身', category: 'play', emoji: '💪', description: '学生卡优惠', recommend: '学生月卡199！器械新' },
        { name: 'IMAX影城', category: 'fun', emoji: '🎬', description: '学生半价', recommend: 'IMAX效果贼好！便宜20' },
        { name: '密室逃脱', category: 'play', emoji: '🔐', description: '恐怖主题', recommend: '6人团购人均50！NPC在线' },
        { name: 'KTV', category: 'fun', emoji: '🎤', description: '小包宿舍', recommend: '小包3小时88！音响好' },
      ]}]
    },
    { id: 'g7-food', name: '茂业周边美食', emoji: '🍜', description: '茂业门外沿街美食', accentColor: '#ff6b35', lat: 39.9015, lng: 119.5338,
      floors: [{ floor: 1, floorName: '沿街档口', color: '#ff6b35', shops: [
        { name: '福哥海鲜城', category: 'eat', emoji: '🦐', description: '海鲜大排档', recommend: '蒜蓉扇贝辣炒花蛤一绝！4人200' },
        { name: '黄焖鸡米饭', category: 'eat', emoji: '🍗', description: '全国连锁', recommend: '小份加米饭16！汤汁拌饭' },
        { name: '沙县小吃', category: 'eat', emoji: '🍜', description: '蒸饺拌面', recommend: '蒸饺6块一笼！拌面香' },
        { name: '地下铁奶茶', category: 'drink', emoji: '🧋', description: '台式烤奶', recommend: '烤奶招牌！中杯7块' },
        { name: '麻辣烫', category: 'eat', emoji: '🍲', description: '麻酱灵魂', recommend: '人均12吃到撑！' },
      ]}]
    },
  ],
  insideSpots: [
    { name: '创新创业基地', category: 'play', emoji: '💡', description: '创业孵化器', recommend: '免费场地对接投资人！' },
    { name: '西校区活动中心', category: 'fun', emoji: '🎭', description: '社团活动', recommend: '街舞社话剧社超精彩！' },
  ],
  outsideSpots: [
    { name: '新澳海底世界', category: 'play', emoji: '🐠', description: '海洋馆', recommend: '学生证有优惠！' },
  ]
};

// ===== 3号门 =====
const G3: Gate = {
  id: 'gate3', name: '3号门', shortName: '文昌门', number: '三', location: '文昌路', campus: '东区', emoji: '🚪',
  description: '靠近教学楼和实验室', lat: 39.9040, lng: 119.5455,
  insideBuildings: [],
  outsideBuildings: [
    { id: 'g3-food', name: '文昌路小吃街', emoji: '🍜', description: '平价小吃聚集地', accentColor: '#e67e22', lat: 39.9033, lng: 119.5450,
      floors: [{ floor: 1, floorName: '沿街档口', color: '#e67e22', shops: [
        { name: '张记肉夹馍', category: 'eat', emoji: '🥙', description: '陕西风味', recommend: '馍现烤酥脆掉渣！8块' },
        { name: '安徽板面', category: 'eat', emoji: '🍜', description: '宽面条配牛肉', recommend: '辣椒香而不燥！小碗10块' },
        { name: '地下铁奶茶', category: 'drink', emoji: '🧋', description: '台式烤奶', recommend: '茶香浓郁！中杯7块' },
        { name: '水果切盒摊', category: 'eat', emoji: '🍉', description: '现切装盒', recommend: '西瓜哈密瓜双拼6块！' },
        { name: '电脑维修店', category: 'use', emoji: '💻', description: '重装系统30块', recommend: '还送杀毒软件！' },
        { name: '眼镜店', category: 'use', emoji: '👓', description: '学生配镜150起', recommend: '验光师专业不忽悠' },
        { name: '黄焖鸡米饭', category: 'eat', emoji: '🍗', description: '肉质鲜嫩', recommend: '小份加米饭16！' },
      ]}]
    },
  ],
  insideSpots: [
    { name: '教学楼群', category: 'play', emoji: '🏫', description: '一教到六教', recommend: '三教空调最足！' },
    { name: '理科实验楼', category: 'play', emoji: '🔬', description: '理工科实验室', recommend: '设备超新！' },
    { name: '文印店', category: 'use', emoji: '📠', description: '打印复印', recommend: '1毛一张！' },
  ],
  outsideSpots: []
};

// ===== 5号门 =====
const G5: Gate = {
  id: 'gate5', name: '5号门', shortName: '西苑门', number: '五', location: '天山南路', campus: '西区', emoji: '🚪',
  description: '靠近西苑宿舍区', lat: 39.9015, lng: 119.5410,
  insideBuildings: [],
  outsideBuildings: [
    { id: 'g5-xy', name: '西苑生活区', emoji: '🏘️', description: '西苑门口生活配套', accentColor: '#2ecc71', lat: 39.9008, lng: 119.5405,
      floors: [{ floor: 1, floorName: '沿街商铺', color: '#2ecc71', shops: [
        { name: '西苑面馆', category: 'eat', emoji: '🍜', description: '家常面馆', recommend: '鸡蛋西红柿打卤面12块！' },
        { name: '煎饼果子摊', category: 'eat', emoji: '🌯', description: '常年摆摊', recommend: '加里脊辣条6块！' },
        { name: '天山南路炒菜馆', category: 'eat', emoji: '🍳', description: '宿舍聚餐', recommend: '3荤2素加米饭80块！' },
        { name: '豆花甜品店', category: 'drink', emoji: '🍮', description: '夏日消暑', recommend: '冰豆花加芋圆8块！' },
        { name: '利联超市', category: 'use', emoji: '🏪', description: '日用品齐全', recommend: '洗护比广缘还便宜！' },
        { name: '打印店', category: 'use', emoji: '📄', description: '论文装订', recommend: '打印1毛胶装15块！' },
        { name: '理发店', category: 'use', emoji: '💈', description: '学生价15块', recommend: '男生剪发10分钟搞定！' },
      ]}]
    },
  ],
  insideSpots: [
    { name: '西苑宿舍区', category: 'use', emoji: '🏠', description: '主要宿舍楼群', recommend: '楼下就有售货机！' },
    { name: '西校区浴室', category: 'use', emoji: '🚿', description: '公共浴室', recommend: '晚上7-9点人最少' },
  ],
  outsideSpots: []
};

// ===== 6号门 =====
const G6: Gate = {
  id: 'gate6', name: '6号门', shortName: '长江门', number: '六', location: '长江道', campus: '西区', emoji: '🚪',
  description: '靠近教师公寓和后勤服务区', lat: 39.9065, lng: 119.5365,
  insideBuildings: [],
  outsideBuildings: [
    { id: 'g6-food', name: '长江道餐饮区', emoji: '🍜', description: '沿线平价美食', accentColor: '#3498db', lat: 39.9058, lng: 119.5358,
      floors: [{ floor: 1, floorName: '沿街商铺', color: '#3498db', shops: [
        { name: '长江道饺子馆', category: 'eat', emoji: '🥟', description: '手工水饺', recommend: '猪肉白菜15块20个！' },
        { name: '黄焖鸡米饭', category: 'eat', emoji: '🍗', description: '全国连锁', recommend: '小份加米饭16！' },
        { name: '沙县小吃', category: 'eat', emoji: '🍜', description: '蒸饺拌面', recommend: '蒸饺6块一笼！' },
        { name: '淮南牛肉汤', category: 'eat', emoji: '🍜', description: '汤鲜肉嫩', recommend: '配葱油饼吃绝了！' },
        { name: '蜜雪冰城', category: 'drink', emoji: '🥤', description: '夏日消暑', recommend: '冰淇淋2块甜筒比脸大！' },
      ]}]
    },
  ],
  insideSpots: [
    { name: '后勤服务楼', category: 'use', emoji: '🏢', description: '维修报修', recommend: '24小时上门免费！' },
    { name: '教师餐厅', category: 'eat', emoji: '🍽️', description: '学生也能进', recommend: '糖醋里脊清蒸鱼一绝！' },
  ],
  outsideSpots: []
};

export const GATES: Gate[] = [G1, G2, G3, G4, G5, G6, G7];

// 所有店铺marker数据（用于地图）
export function getAllMapMarkers() {
  const markers: { lat: number; lng: number; name: string; emoji: string; category: Category; gateName: string; type: 'gate' | 'building' | 'shop' }[] = [];
  
  GATES.forEach(g => {
    markers.push({ lat: g.lat, lng: g.lng, name: g.name, emoji: g.emoji, category: 'use', gateName: g.name, type: 'gate' });
    [...g.insideBuildings, ...g.outsideBuildings].forEach(b => {
      markers.push({ lat: b.lat, lng: b.lng, name: b.name, emoji: b.emoji, category: 'use', gateName: g.name, type: 'building' });
    });
  });
  
  return markers;
}
