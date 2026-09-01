// 燕山大学校门生活指南 - 完整数据（含坐标）
// 数据来源：燕大生活指南数据调研.csv（127 条实地调研记录）
// 燕山大学中心坐标: 39.9065, 119.5420

export type Category = 'eat' | 'drink' | 'play' | 'fun' | 'use';

export interface Shop {
  id?: string;         // 后端 POI id（静态回退数据没有）
  name: string;
  category: Category;
  emoji: string;
  description: string;
  recommend: string;
  price?: string;      // 人均消费
  source?: string;     // 信息来源
  tags?: string[];
  photo?: string;      // 实拍照片（可选，弹窗头图）
  lat?: number;        // 店铺级坐标（可选，用于地图精确打点）
  lng?: number;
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

// ===== 优惠活动（薅羊毛日历） =====
export interface Promotion {
  brand: string;   // 品牌
  emoji: string;
  day: string;     // 原始时间描述
  deal: string;    // 优惠内容
  type: string;    // 品类（快餐/茶饮/火锅...）
  note?: string;   // 备注
  dayGroup: '周一' | '周二' | '周三' | '周四' | '周五' | '周末' | '每月';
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
  description: '燕大最气派的校门，新生报到必经之地', lat: 39.90141, lng: 119.53463,
  insideBuildings: [
    { id: 'g1-lib', name: '图书馆', emoji: '📚', description: '燕大标志性建筑，顶层天台是最安静的自习圣地', accentColor: '#8B4513', lat: 39.90348, lng: 119.53159,
      floors: [{ floor: 1, floorName: '服务层', color: '#8B4513', shops: [
        { name: '服务台', category: 'use', emoji: '💁', description: '借书还书咨询', recommend: '找不到书来这里查！还能办借阅证延期' },
        { name: '学缘书店', category: 'use', emoji: '📖', description: '正版教材考研资料', recommend: '考研资料最全！比网上便宜还不用等快递' },
      ]}, { floor: 2, floorName: '自习区', color: '#A0522D', shops: [
        { name: '沉浸式自习区', category: 'play', emoji: '📖', description: '单人单桌带隔板', recommend: '期末占位要早上6点来！但真的安静' },
      ]}, { floor: 5, floorName: '天台', color: '#CD853F', shops: [
        { name: '天台自习区', category: 'play', emoji: '🌤️', description: '全校最安静的自习圣地', recommend: '燕大最安静的角落！能看风景又能学习' },
      ]}]
    },
    { id: 'g1-sport', name: '第一体育场', emoji: '🏟️', description: '标准400米操场，晨跑打卡圣地', accentColor: '#27ae60', lat: 39.90130, lng: 119.53288,
      floors: [{ floor: 1, floorName: '运动区', color: '#27ae60', shops: [
        { name: '田径跑道', category: 'play', emoji: '🏃', description: '标准400米塑胶跑道', recommend: '早上6点半晨跑大军集结地！' },
        { name: '足球场', category: 'play', emoji: '⚽', description: '天然草皮足球场', recommend: '晚上灯光开到9点！约一场球超爽' },
      ]}]
    },
    { id: 'g1-lake', name: '燕鸣湖', emoji: '🦢', description: '图书馆旁的湖泊，燕大最美一角', accentColor: '#0ea5e9', lat: 39.90191, lng: 119.53093,
      floors: [{ floor: 1, floorName: '湖畔', color: '#0ea5e9', shops: [
        { name: '燕鸣湖畔', category: 'fun', emoji: '🦢', description: '图书馆旁的湖泊', recommend: '湖边长椅是情侣约会NO.1', photo: '/images/yanminghu.jpg' },
      ]}]
    },
  ],
  outsideBuildings: [
    { id: 'g1-out', name: '正门商业区', emoji: '🏪', description: '1号门对面沿街商铺', accentColor: '#e74c3c', lat: 39.90092, lng: 119.53465,
      floors: [{ floor: 1, floorName: '沿街商铺', color: '#e74c3c', shops: [
        { name: '柳州肥姨妈螺蛳粉', category: 'eat', emoji: '🍜', description: '1号门对面螺蛳粉专门店', recommend: '可以免费续粉，再配上一碗冰豆花解辣消腻', price: '人均约15元', source: '实地调研', tags: ['可续粉', '配冰豆花'], photo: '/images/shops/g1-luosifen.jpg' },
        { name: '熙成烧烤', category: 'eat', emoji: '🍢', description: '老牌烧烤东北风味', recommend: '毕业聚餐首选！烤茄子和烤韭菜是一绝', photo: '/images/shops/g1-xicheng.jpg' },
        { name: '北龙牛蛙锅', category: 'eat', emoji: '🐸', description: '唯一牛蛙专门店', recommend: '干锅牛蛙外焦里嫩，两个人一锅80块', photo: '/images/shops/g1-beilong.jpg' },
        { name: '兰州牛肉拉面', category: 'eat', emoji: '🍜', description: '正宗甘肃师傅拉面', recommend: '二细是灵魂！汤是牛骨熬的真高汤', photo: '/images/shops/g1-lanzhou.jpg' },
        { name: '贡茶', category: 'drink', emoji: '🧋', description: '奶盖茶是招牌', recommend: '熊猫奶盖茶甜咸刚好！奶盖厚实不腻', photo: '/images/shops/g1-gongcha.jpg' },
        { name: '蜜雪冰城', category: 'drink', emoji: '🥤', description: '性价比之王', recommend: '4块钱柠檬水！甜筒2块比脸还大', photo: '/images/shops/g1-mixue.jpg' },
        { name: '晨光文具', category: 'use', emoji: '✏️', description: '文具办公用品', recommend: '考试周救命！打印纸5毛一张', photo: '/images/shops/g1-chenguang.jpg' },
        { name: '城市之光书店', category: 'fun', emoji: '📚', description: '独立文艺书店', recommend: '氛围感拉满！点杯咖啡坐一下午', photo: '/images/shops/g1-bookstore.jpg' },
      ]}]
    },
  ],
  insideSpots: [
    { name: '世纪楼', category: 'play', emoji: '🏛️', description: '东校区最高建筑', recommend: '楼顶看樱花季粉色海洋！' },
    { name: '教学楼群', category: 'play', emoji: '🏫', description: '一教到六教', recommend: '三教空调最足夏天首选！' },
  ],
  outsideSpots: [
    { name: '公交站', category: 'use', emoji: '🚌', description: '多路公交直达', recommend: '17路直达火车站！', photo: '/images/shops/g1-bus.jpg' },
  ]
};

// ===== 2号门 =====
const G2: Gate = {
  id: 'gate2', name: '2号门', shortName: '东门', number: '二', location: '河北大街东段', campus: '东区', emoji: '🚪',
  description: '官方称河北大街东门，东校区东南侧入口，靠近宿舍楼群，沿河北大街西行可达茂业天地', lat: 39.90318, lng: 119.53695,
  insideBuildings: [
    { id: 'g2-c1', name: '山水园餐厅', emoji: '🍚', description: '东区最大食堂（山水园餐厅-2食堂），三层楼百个档口', accentColor: '#ff6b35', lat: 39.90150, lng: 119.52969,
      floors: [{ floor: 1, floorName: '一层基础餐饮', color: '#ff6b35', shops: [
        { name: '老张煎饼果子', category: 'eat', emoji: '🌯', description: '传奇煎饼摊', recommend: '毕业生最怀念！6块一套加里脊' },
        { name: '烤冷面', category: 'eat', emoji: '🍜', description: '酸甜口加辣条', recommend: '5块钱一份！傍晚下课边走边吃' },
        { name: '小公牛盖饭', category: 'eat', emoji: '🍚', description: '牛肉嫩滑酱汁浓郁', recommend: '牛肉给超多！黑椒汁拌饭一绝' },
        { name: '麻辣香锅', category: 'eat', emoji: '🌶️', description: '自选菜品辣度自由', recommend: '加方便面是神仙吃法！人均12' },
        { name: '兰州拉面', category: 'eat', emoji: '🍜', description: '手工拉面', recommend: '师傅现场拉面！毛细二细自己选' },
        { name: '麦多馅饼', category: 'eat', emoji: '🥧', description: '酥脆赶早课早餐', recommend: '照烧鸡腿馅是神！3块5一个' },
      ]}, { floor: 2, floorName: '二层特色餐厅', color: '#f39c12', shops: [
        { name: '饺子档', category: 'eat', emoji: '🥟', description: '手工包饺子', recommend: '冬至必吃！猪肉白菜15块20个' },
        { name: '麻辣烫档', category: 'eat', emoji: '🍲', description: '麻酱是灵魂', recommend: '麻酱自己调！加蒜泥香菜' },
        { name: '铁板烧', category: 'eat', emoji: '🔥', description: '铁板滋滋作响', recommend: '铁板牛肉饭隐藏菜单！现场炒' },
        { name: '烧腊饭', category: 'eat', emoji: '🍖', description: '广式烧腊', recommend: '叉烧甜度刚好！16块双拼' },
      ]}, { floor: 3, floorName: '三层风味餐饮', color: '#9b59b6', shops: [
        { name: '韩国石锅拌饭', category: 'eat', emoji: '🥘', description: '石锅滚烫辣酱滋滋', recommend: '石锅烧到300度！锅巴嘎嘣脆' },
        { name: '意面牛排', category: 'eat', emoji: '🥩', description: '西餐档口', recommend: '18块的意面！番茄酱现熬' },
        { name: '鸡公煲', category: 'eat', emoji: '🍗', description: '适合2-4人', recommend: '3人份只要38！加宽粉土豆' },
        { name: '酸菜鱼', category: 'eat', emoji: '🐟', description: '鱼片薄酸菜够味', recommend: '鱼片滑嫩无刺！汤底泡饭三碗' },
        { name: '奶茶店', category: 'drink', emoji: '🧋', description: '珍珠奶茶水果茶', recommend: '水果茶第二杯半价！真水果' },
      ]}]
    },
    // 燕鸣湖餐厅（即第三食堂，燕鸣湖畔）——CSV 12-14
    { id: 'g2-ymh', name: '燕鸣湖餐厅', emoji: '🦢', description: '第三食堂，燕鸣湖畔餐厅，烤鱼烤鸭一绝', accentColor: '#16a085', lat: 39.90248, lng: 119.52967,
      floors: [{ floor: 1, floorName: '一层', color: '#16a085', shops: [
        { name: '一楼烤鸭饭', category: 'eat', emoji: '🦆', description: '一楼烤鸭饭', recommend: '校内最好吃的烤鸭饭', price: '12-35元', source: '实地口碑' },
      ]}, { floor: 2, floorName: '二层', color: '#27ae60', shops: [
        { name: '二楼烤鱼', category: 'eat', emoji: '🐟', description: '二楼特色烤鱼', recommend: '性价比和口味校内外兼顾', price: '66元/条', source: '实地口碑' },
        { name: '二楼鸡公煲', category: 'eat', emoji: '🍗', description: '二楼鸡公煲', recommend: '味道很香，入味十足', price: '15-30元', source: '实地口碑' },
      ]}]
    },
  ],
  outsideBuildings: [
    { id: 'g2-night', name: '燕大夜市', emoji: '🌃', description: '东门外传奇夜市', accentColor: '#e74c3c', lat: 39.90328, lng: 119.53769,
      floors: [{ floor: 1, floorName: '夜市摊位', color: '#e74c3c', shops: [
        { name: '燕大夜市街景', category: 'fun', emoji: '🌃', description: '燕大小吃街夜景实拍', recommend: '东北大腰子、爆浆榴莲芝士饼、灌饼烤冷面一条街', source: '实地拍摄', photo: '/images/shops/g2-yejie.jpg' },
        { name: '烤鸭夹馍·烤鸭炒饭', category: 'eat', emoji: '🦆', description: '夜市烤鸭夹馍/炒饭摊，蜜雪冰城旁', recommend: '川味香辣、绝味孜然、奶香芝士多种口味可选', source: '实地拍摄', photo: '/images/shops/g2-kaoya.jpg' },
        { name: '燕大夜市炸串', category: 'eat', emoji: '🍡', description: 'C位炸串摊十年老店', recommend: '蘑菇和年糕必点！排队20分钟值得' },
        { name: '烤冷面摊', category: 'eat', emoji: '🍜', description: '酸甜加辣条', recommend: '5块钱一份分量超大' },
        { name: '麻辣烫推车', category: 'eat', emoji: '🍲', description: '露天自选现煮', recommend: '晚上十点后才出摊！人均12' },
        { name: '鲜榨果汁摊', category: 'drink', emoji: '🍹', description: '真水果现场榨汁', recommend: '西瓜汁芒果汁是招牌！' },
        { name: '东北烤苞米', category: 'eat', emoji: '🌽', description: '炭火慢烤', recommend: '玉米粒焦香！刷秘制酱料' },
        { name: '套圈游戏摊', category: 'play', emoji: '🎯', description: '套圈赢玩偶', recommend: '10块20个圈！大玩偶也能套中' },
        { name: '手机贴膜摊', category: 'use', emoji: '📱', description: '贴膜5块钱', recommend: '手艺不比店里差！' },
      ]}]
    },
    // 东区校外实地调研美食（CSV 24-29、58）
    { id: 'g2-food', name: '东区校外美食街', emoji: '🍲', description: '2号门对面及东区校外实地调研好店', accentColor: '#e67e22', lat: 39.90294, lng: 119.53750,
      floors: [{ floor: 1, floorName: '实地调研好店', color: '#e67e22', shops: [
        { name: '大门凤火锅鸡', category: 'eat', emoji: '🍗', description: '2号门对面火锅鸡', recommend: '在遍地火锅鸡的地方，大门凤是最爱！饼丝超级入味', source: '实地调研', tags: ['2号门对面'], photo: '/images/shops/g2-damenfeng.jpg' },
        { name: '圣比特自助(东区店)', category: 'eat', emoji: '🥩', description: '烤肉火锅自助', recommend: '东区校外目前最好的自助没有之一', price: '69.9元/人', source: '实地口碑', photo: '/images/shops/g2-shengbite.jpg' },
        { name: '喜三胖', category: 'eat', emoji: '🍖', description: '特色自助', recommend: '口味有技术含量，值得尝试', price: '59.9元/人', source: '同学推荐', photo: '/images/shops/g2-xisanpang.jpg' },
        { name: '北乞先生烧烤', category: 'eat', emoji: '🍢', description: '烧烤', recommend: '最惊艳的烧烤之一', price: '70元/人', source: '实地口碑', photo: '/images/shops/g2-beigai.jpg' },
        { name: '秦锅派火锅烤肉', category: 'eat', emoji: '🥘', description: '火锅烤肉自助', recommend: '自助餐性价比天花板', price: '30元/人', source: '口碑推荐', photo: '/images/shops/g2-qinguopai.jpg' },
        { name: '农大超越火锅鸡', category: 'eat', emoji: '🐔', description: '火锅鸡', recommend: '口味性价比没得挑，最好吃之一', price: '32元/人', source: '同学推荐', photo: '/images/shops/g2-nongda.jpg' },
        { name: '鸿姐老火锅', category: 'eat', emoji: '🌶️', description: '老火锅', recommend: '麻辣锅底味道超夯', price: '100元/人', source: '实地口碑', photo: '/images/shops/g2-hongjie.jpg' },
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

// ===== 4号门（东校区 · 西环路校门/外环门，过街即达西校区食堂圈） =====
const G4: Gate = {
  id: 'gate4', name: '4号门', shortName: '西环门', number: '四', location: '西环路', campus: '东区', emoji: '🚪',
  description: '官方称西环路校门（外环门），东校区西侧入口，过街即达西校区大食堂', lat: 39.90546, lng: 119.53009,
  insideBuildings: [
    // 西区大食堂：共三层 6 个餐厅（1F 清真/心怡、2F 禧进甲/二楼东、3F 大榕树/三楼东）——CSV 1-9
    { id: 'g4-cw', name: '西区大食堂', emoji: '🏫', description: '三层6个餐厅：清真/心怡、禧进甲/二楼东、大榕树/三楼东', accentColor: '#e67e22', lat: 39.90592, lng: 119.51488,
      floors: [{ floor: 1, floorName: '一层 · 清真餐厅/心怡餐厅', color: '#e67e22', shops: [
        { name: '佰士客', category: 'eat', emoji: '🍱', description: '一楼快餐简餐', recommend: '分量超大，性价比拉满', price: '15-30元', source: '实地口碑' },
        { name: '民族餐厅(清真)', category: 'eat', emoji: '🥘', description: '一楼家常简餐', recommend: '价格极低，学生性价比首选', price: '7-15元', source: '实地口碑' },
      ]}, { floor: 2, floorName: '二层 · 禧进甲/二楼东餐厅', color: '#f39c12', shops: [
        { name: '西南角面条', category: 'eat', emoji: '🍜', description: '二楼西南角面条档口', recommend: '夯就完了', price: '11-15元', source: '实地口碑' },
        { name: '二楼东小火锅', category: 'eat', emoji: '🍲', description: '二楼东小火锅套餐', recommend: '性价比高', price: '19.9元', source: '实地口碑' },
        { name: '西南角麻辣香锅', category: 'eat', emoji: '🌶️', description: '二楼西南角麻辣香锅', recommend: '学校里面最好吃的几家之一', price: '15-30元', source: '实地口碑' },
        { name: '二楼西饮品站', category: 'drink', emoji: '🧃', description: '二楼西鲜榨饮品', recommend: '纯鲜榨，不套路学生', price: '3-5元', source: '实地口碑' },
        { name: '二楼东夹肉饼', category: 'eat', emoji: '🥙', description: '二楼东夹肉饼', recommend: '价格亲民，口味对得起定价', price: '3.5元', source: '实地口碑' },
      ]}, { floor: 3, floorName: '三层 · 大榕树/三楼东餐厅', color: '#9b59b6', shops: [
        { name: '三楼塔斯汀', category: 'eat', emoji: '🍔', description: '三楼汉堡小食', recommend: '本人最喜欢的几家之一', price: '20-40元', source: '实地口碑', tags: ['周二会员日'] },
        { name: '三楼东套餐饭', category: 'eat', emoji: '🍚', description: '三楼东最西边家常套餐饭', recommend: '免费酸梅汤，饭口感很棒', price: '20-30元', source: '实地口碑' },
      ]}]
    },
    // 燕园餐厅（独立一栋大型食堂）——CSV 10-11
    { id: 'g4-yy', name: '燕园餐厅', emoji: '🏛️', description: '独立一栋大型食堂，三层应有尽有', accentColor: '#c0392b', lat: 39.90966, lng: 119.51235,
      floors: [{ floor: 1, floorName: '一层', color: '#c0392b', shops: [
        { name: '一楼炒菜窗口', category: 'eat', emoji: '🍳', description: '一楼菜窗口家常炒菜', recommend: '口味地道，做得就是好吃', price: '9-20元', source: '实地口碑' },
        { name: '一楼水饺', category: 'eat', emoji: '🥟', description: '一楼饮品旁鲜肉水饺', recommend: '西区最夯水饺没有之一', price: '13-20元', source: '实地口碑' },
      ]}]
    },
    { id: 'g4-gy', name: '广缘超市', emoji: '🏪', description: '西区生活核心区，一站式解决', accentColor: '#e74c3c', lat: 39.90651, lng: 119.51249,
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
    { id: 'g4-gym', name: '西大活', emoji: '🏸', description: '西校区大学生活动中心，室内运动场馆', accentColor: '#2ecc71', lat: 39.90336, lng: 119.51937,
      floors: [{ floor: 1, floorName: '场馆区', color: '#2ecc71', shops: [
        { name: '羽毛球馆', category: 'play', emoji: '🏸', description: '6片场地', recommend: '场地新灯光好！要预约' },
        { name: '乒乓球馆', category: 'play', emoji: '🏓', description: '可租拍子', recommend: '球拍能租！2块一小时' },
        { name: '篮球馆', category: 'play', emoji: '🏀', description: '木地板', recommend: '木地板弹性好！' },
      ]}]
    },
  ],
  outsideBuildings: [
    // 西环路美食街 + CSV 西区校外（15-23）
    { id: 'g4-ws', name: '西环路美食街', emoji: '🍜', description: '西门外平价美食 + 实地调研好店', accentColor: '#3498db', lat: 39.90526, lng: 119.52942,
      floors: [{ floor: 1, floorName: '沿街商铺', color: '#3498db', shops: [
        { name: '三合拉面', category: 'eat', emoji: '🍜', description: '10年老店', recommend: '老板甘肃人！二细是灵魂' },
        { name: '东北小厨', category: 'eat', emoji: '🍖', description: '6张桌子东北菜', recommend: '锅包肉地三鲜是一绝！', photo: '/images/shops/g4-dongbei.jpg' },
        { name: '旮旯麻辣烫', category: 'eat', emoji: '🌶️', description: '隐藏小店', recommend: '鸭掌牛肉锅是一绝！', photo: '/images/shops/g4-gala.jpg' },
        { name: '鑫鑫家常菜', category: 'eat', emoji: '🥘', description: '平价家常菜', recommend: '人均20吃三菜一汤！', photo: '/images/shops/g4-xinxin.jpg' },
      ]}, { floor: 2, floorName: '实地调研好店', color: '#e67e22', shops: [
        { name: '福阿宝砂锅', category: 'eat', emoji: '🥘', description: '西区校外砂锅煲类', recommend: '口碑超棒，值得专门去吃', price: '50元/人', source: '同学推荐', photo: '/images/shops/g4-fuabao.jpg' },
        { name: '袁记云饺', category: 'eat', emoji: '🥟', description: '西区校外香菇马蹄麻酱红油干拌', recommend: '饺子好吃，干拌口味一绝', price: '15-30元/人', source: '同学推荐', tags: ['周一0.1元加购云吞'], photo: '/images/shops/g4-yuanji.jpg' },
        { name: '沙拉煎饼', category: 'eat', emoji: '🥗', description: '西区校外沙拉煎饼', recommend: '低脂健康，减脂首选', price: '11-30元/人', source: '同学推荐', photo: '/images/shops/g4-shala.jpg' },
        { name: '卷饼烤冷面', category: 'eat', emoji: '🌯', description: '西区校外卷饼烤冷面', recommend: '手艺分层明显，好手艺才开店', price: '5-20元/人', source: '街头观察', photo: '/images/shops/g4-juanbing.jpg' },
        { name: '十八张烧烤', category: 'eat', emoji: '🍢', description: '西区校外东北大串', recommend: '味道正宗好吃，价格偏高', price: '70-200元/人', source: '同学推荐', photo: '/images/shops/g4-shibazhang.jpg' },
        { name: '招牌猪小串', category: 'eat', emoji: '🍡', description: '西区校外猪小串', recommend: '有68折优惠，口味无需多言', price: '40-60元/人', source: '商户活动', photo: '/images/shops/g4-zhuxiaochuan.jpg' },
        { name: '火锅鱼自助', category: 'eat', emoji: '🐟', description: '西区校外自助鱼锅', recommend: '爱吃鱼可以无限畅吃', price: '40元/人', source: '口碑推荐', photo: '/images/shops/g4-huoguoyu.jpg' },
        { name: '铁锅焖面', category: 'eat', emoji: '🍜', description: '西区校外东北铁锅焖面', recommend: '正宗东北菜，味道嘎嘎香', source: '同学推荐', photo: '/images/shops/g4-tieguomian.jpg' },
        { name: '半天妖烤鱼', category: 'eat', emoji: '🐠', description: '西区校外特色烤鱼', recommend: '经典老牌，味道永不过时', price: '50元/人', source: '大众口碑', photo: '/images/shops/g4-bantianyao.jpg' },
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

// ===== 7号门（山东堡路校门 · 西校区主出入口 · 小吃街） =====
const G7: Gate = {
  id: 'gate7', name: '7号门', shortName: '山东堡门', number: '七', location: '山东堡路', campus: '西区', emoji: '🚪',
  description: '官方称山东堡路校门，西校区主出入口，门外就是七号门小吃街', lat: 39.90287, lng: 119.51852,
  insideBuildings: [
    { id: 'g7-west', name: '西校区图书馆', emoji: '📖', description: '西区分馆，理工科书籍', accentColor: '#3498db', lat: 39.90902, lng: 119.52672,
      floors: [{ floor: 1, floorName: '阅览区', color: '#3498db', shops: [
        { name: '自习区', category: 'play', emoji: '📖', description: '人少座位多', recommend: '比东区图书馆人少座位随便挑' },
        { name: '小组讨论室', category: 'play', emoji: '🗣️', description: '可预约', recommend: '做小组作业必备！' },
      ]}]
    },
  ],
  outsideBuildings: [
    // 七号门小吃街（CSV 42-54 实地探店）
    { id: 'g7-snack', name: '七号门小吃街', emoji: '🌮', description: '七号门外小吃街，实地探店一手口碑', accentColor: '#e74c3c', lat: 39.90227, lng: 119.51730,
      floors: [{ floor: 1, floorName: '小吃街摊位', color: '#e74c3c', shops: [
        { name: '超大里脊肉饼', category: 'eat', emoji: '🥙', description: '里脊肉饼', recommend: '饼真的超级大，料比饼还多', source: '实地探店', photo: '/images/shops/g7-lijiroubing.jpg' },
        { name: '5.0肉蛋堡', category: 'eat', emoji: '🍔', description: '肉蛋堡', recommend: '口味评分五星，很好吃', source: '实地口碑', photo: '/images/shops/g7-roudanbao.jpg' },
        { name: '锡纸花甲粉', category: 'eat', emoji: '🍜', description: '花甲粉', recommend: '老板人非常好，花甲量超足，汤鲜味美', source: '实地探店', photo: '/images/shops/g7-huajiafen.jpg' },
        { name: '芝士火鸡面烤冷面', category: 'eat', emoji: '🧀', description: '火鸡面烤冷面', recommend: '和公富庄那家是夫妻店，非常夯', source: '商户关联', photo: '/images/shops/g7-zhishi.jpg' },
        { name: '卷卷烧饼', category: 'eat', emoji: '🫓', description: '卷卷烧饼、麻糍', recommend: '大姨特别热情，烧饼特别脆酱料足，麻糍也特别好吃', source: '实地探店', photo: '/images/shops/g7-juanjuan.jpg' },
        { name: '酱香饼', category: 'eat', emoji: '🥞', description: '酱香饼', recommend: '分量特别特别大，饼特别香，不是死面的', source: '实地探店', photo: '/images/shops/g7-jiangxiangbing.jpg' },
        { name: '老北京爆肚', category: 'eat', emoji: '🐂', description: '爆肚', recommend: '中规中矩，麻酱挺香，毛肚粉丝混合很黏糊', source: '实地探店', photo: '/images/shops/g7-baodu.jpg' },
        { name: '鸡柳棒', category: 'eat', emoji: '🍗', description: '鸡柳棒', recommend: '外皮特别脆，鸡肉特别嫩', source: '实地探店', photo: '/images/shops/g7-jiliubang.jpg' },
        { name: '酸梅菠萝冰', category: 'drink', emoji: '🍹', description: '饮品', recommend: '香精勾兑一般，唯一好的就是解腻', source: '实地探店' },
        { name: '秦皇岛鸭小怪', category: 'eat', emoji: '🦆', description: '鸭头、炒饭', recommend: '鸭头和炒饭强烈推荐，店主人很好，晚上买送很多素菜', source: '实地探店', photo: '/images/shops/g7-yaxiaoguai.jpg' },
        { name: '炸鸡馍', category: 'eat', emoji: '🍗', description: '甜辣炸鸡馍', recommend: '推荐甜辣，超级酥脆的鸡排', source: '实地探店', photo: '/images/shops/g7-zhajimo.jpg' },
        { name: '妈妈的味道', category: 'eat', emoji: '🥣', description: '肉丸疙瘩汤、玉米锅贴', recommend: '肉丸一吃就是自己汆的，真的是妈妈的味道', source: '实地探店', photo: '/images/shops/g7-mama.jpg' },
        { name: '宁宁鸡叉骨', category: 'eat', emoji: '🍖', description: '鸡叉骨', recommend: '一定要尝柠檬爆汁味招牌！炸得酥脆淋秘制酱料，口味可以双拼', source: '实地探店', photo: '/images/shops/g7-ningning.jpg' },
      ]}]
    },
    // 七号门对面（CSV 55-56、61）
    { id: 'g7-opp', name: '七号门对面', emoji: '🍻', description: '七号门正对面大排档与休闲', accentColor: '#f39c12', lat: 39.90206, lng: 119.51757,
      floors: [{ floor: 1, floorName: '沿街店面', color: '#f39c12', shops: [
        { name: '布小蛮大排档', category: 'eat', emoji: '🥘', description: '大排档家常菜', recommend: '很实惠', source: '实地口碑', photo: '/images/shops/g7-buxiaoman.jpg' },
        { name: '熙成烧烤(七号门店)', category: 'eat', emoji: '🍢', description: '烧烤', recommend: '非常好吃但小贵', source: '实地口碑', photo: '/images/shops/g7-xicheng.jpg' },
        { name: '竞岛网吧', category: 'play', emoji: '🎮', description: '网吧休闲', recommend: '休闲上网好去处', source: '周边了解', photo: '/images/shops/g7-jingdao.jpg' },
      ]}]
    },
    // 城市周边游（CSV 30、40-41、59-60、62-64）—— 店铺带独立坐标，地图直接打点
    { id: 'g7-city', name: '城市周边游', emoji: '🌊', description: '秦皇岛市区值得一去的吃喝玩乐坐标', accentColor: '#00bcd4', lat: 39.9056, lng: 119.5245,
      floors: [{ floor: 1, floorName: '市区好去处', color: '#00bcd4', shops: [
        { name: '秦皇小巷', category: 'eat', emoji: '🏮', description: '古风美食文化街区，210+商户', recommend: '小吃聚集街区品类丰富，晚上夜景超棒', source: '实地走访', tags: ['奥体街66号'] },
        { name: '芥岛(远洋店)', category: 'eat', emoji: '🍣', description: '日料菜品', recommend: '挺好吃的，不过小贵', price: '100元/人', source: '探店口碑', lat: 39.9128, lng: 119.5575 },
        { name: '骄色烤肉自助', category: 'eat', emoji: '🥩', description: '烤肉自助', recommend: '和茂业的圣比特差不多', source: '横向对比', lat: 39.9020, lng: 119.5360 },
        { name: '一点点(太阳城店)', category: 'drink', emoji: '🧋', description: '太阳城茶饮', recommend: '橘子奶青三分糖去冰加茶冻，新品挺不错', source: '实地调研', lat: 39.9285, lng: 119.5995 },
        { name: '西港花园', category: 'play', emoji: '⚓', description: '老港口改造的观光打卡地', recommend: '下午去，日落好看，还有蓝调时刻', source: '游玩推荐', lat: 39.9276, lng: 119.6358 },
        { name: '紫金山滑雪场', category: 'play', emoji: '⛷️', description: '冬季滑雪游玩', recommend: '去玩带个厚长外套', source: '游玩攻略', lat: 39.8832, lng: 119.2444 },
        { name: '秦皇岛北戴河机场', category: 'play', emoji: '✈️', description: '打卡观光（调研记录写作“南戴河国际机场”）', recommend: '美食群元老说挺好玩', source: '社群推荐', lat: 39.7039, lng: 119.1615 },
        { name: '山海关', category: 'play', emoji: '🏯', description: '天下第一关景区', recommend: '可以去但是逛完会有点小无聊', source: '游玩口碑', lat: 39.9813, lng: 119.7585 },
      ]}]
    },
    // 美食锦囊（秦皇岛美食锦囊.xlsx，22级哆啦A梦学姐，32家实测，顺序与原表一致）—— 店铺带坐标，地图直接打点
    { id: 'g7-jn', name: '美食锦囊', emoji: '🏆', description: '22级学姐的秦皇岛美食锦囊，32家实测全录（按原表顺序）', accentColor: '#f39c12', lat: 39.9056, lng: 119.5410,
      floors: [{ floor: 1, floorName: '锦囊全录', color: '#f39c12', shops: [
        { name: '老太太笨鸡店', category: 'eat', emoji: '🐔', description: '海港区开发区泰山路203-2号', recommend: '特制蘸料直接上桌，酸甜咸香全包含！鸡肉鲜嫩，冻豆腐和水晶粉一绝。⚠️比较辣', source: '美食锦囊·学姐榜单', tags: ['★★★★★★'], lat: 39.9242, lng: 119.5662 },
        { name: '农大超越火锅鸡', category: 'eat', emoji: '🍲', description: '海港区秦海路69号', recommend: '量大实惠，甜辣口味丰富还能涮菜，一定要记得盖泡面！', source: '美食锦囊·学姐榜单', tags: ['★★★★★'], lat: 39.8992, lng: 119.5512 },
        { name: '杨玉峰大碗麻辣烫', category: 'eat', emoji: '🌶️', description: '河北大街西段480号', recommend: '非常黏糊的麻辣烫，超长蟹棒必尝，学姐已办会员卡。⚠️比较辣', source: '美食锦囊·学姐榜单', tags: ['★★★★★'] },
        { name: '盛焰7080炭火烤肉', category: 'eat', emoji: '🥩', description: '海港区红安街34号', recommend: '价格实惠，小料辣白菜酸萝卜一绝，面包片夹菠萝牛肉辣白菜超解腻', source: '美食锦囊·学姐榜单', tags: ['★★★★★'], lat: 39.9280, lng: 119.5530 },
        { name: '烧烤（摆摊）', category: 'eat', emoji: '🍢', description: '红树湾燕大星苑东北角，罗森（祁连山南路174号）对面由南向北第二家', recommend: '可露天吃，扎啤醇香不涩口，棚子里还有煎肉', source: '美食锦囊·学姐榜单', tags: ['★★★★★'] },
        { name: '喝酒的地儿锦州烧烤', category: 'eat', emoji: '🍻', description: '海港区西港镇公富庄村门市8-19', recommend: '味道很好吃，宫后筋、油边都不错', source: '美食锦囊·学姐榜单', tags: ['★★★★★'], lat: 39.91172, lng: 119.50475 },
        { name: '盈鑫东北饭庄', category: 'eat', emoji: '🥘', description: '海港区惠泽街8-21', recommend: '居民区里价格亲民味道抗打，东北菜砂锅、秦皇岛特色炒菜都可', source: '美食锦囊·学姐榜单', tags: ['★★★★★'] },
        { name: '重庆鸡公煲', category: 'eat', emoji: '🐓', description: '海港区魁华馨苑西侧50米（河北大街×文昌路西行路南）', recommend: '偏咸辣重口，食材新鲜汤汁黏糊，油麦菜泡面超吸汁', source: '美食锦囊·学姐榜单', tags: ['★★★★★'], lat: 39.9035, lng: 119.5445 },
        { name: '桃园饭馆', category: 'eat', emoji: '🍗', description: '河北大街西段山东堡果园内334-3', recommend: '大盘鸡超级绝、菜量巨大，土豆搅碎盖饭每人两碗起步。⚠️从小门进左转，别去第一家同名店', source: '美食锦囊·学姐榜单', tags: ['★★★★★'] },
        { name: '东北大学夜市炒饭', category: 'eat', emoji: '🍚', description: '海港区泰山路143号（东北大学夜市）', recommend: '炒饭颗粒分明，洋葱解腻，牛肉外焦里嫩。⚠️要排队，老板态度巨差', source: '美食锦囊·学姐榜单', tags: ['★★★★★'], lat: 39.9070, lng: 119.5685 },
        { name: '港丽灌汤包', category: 'eat', emoji: '🥟', description: '河北大街西段456号', recommend: '灌汤包汤汁甜甜，紫菜蛋花汤鲜，黑米粥夯爆。⚠️茶叶蛋和咸菜一般', source: '美食锦囊·学姐榜单', tags: ['★★★★★'] },
        { name: '巫山烤鱼·鱼乐百川', category: 'eat', emoji: '🐟', description: '河北大街西段，燕山大学2号门西走100米', recommend: '眉公鱼清江鱼没刺，荔枝味甜辣，有免费冰淇淋和柠檬水', source: '美食锦囊·学姐榜单', tags: ['★★★★★'] },
        { name: '军琴川菜', category: 'eat', emoji: '🌶️', description: '白塔岭街道秦海路49号世纪海洋花园', recommend: '风味茄子、蛋炒饭、干锅土豆片物美价廉。⚠️不要点锅包肉', source: '美食锦囊·学姐榜单', tags: ['★★★★★'], lat: 39.9000, lng: 119.5505 },
        { name: '左老板的冰汤圆', category: 'eat', emoji: '🍧', description: '公富庄夜市（新址：长江西道与南岭东路交叉口西南侧）', recommend: '网红店味道真不错，汤圆软糯配芒果西瓜爆珠牛奶冰沙。⚠️要排超长队', source: '美食锦囊·学姐榜单', tags: ['★★★★★'], lat: 39.90762, lng: 119.49992, photo: '/images/shops/jn-bingtangyuan.jpg' },
        { name: 'PB西餐厅', category: 'eat', emoji: '🍝', description: '河北大街西段296号2层3层', recommend: '合格的漂亮饭，意面牛排都不错，店内装修漂亮', source: '美食锦囊·学姐榜单', tags: ['★★★★'] },
        { name: '谢宝林烤肉拌饭', category: 'eat', emoji: '🍛', description: '河北大街西段燕大科技楼109号房内', recommend: '烤肉和土豆泥都很香，量大管饱', source: '美食锦囊·学姐榜单', tags: ['★★★★'] },
        { name: '马子旺', category: 'eat', emoji: '🍜', description: '茂业天地五层', recommend: '酸菜牛肉面非常不错。⚠️除牛肉面外其他不推荐', source: '美食锦囊·学姐榜单', tags: ['★★★★'], lat: 39.90753, lng: 119.53978 },
        { name: '味之绝美蛙鱼火锅', category: 'eat', emoji: '🐸', description: '河北大街西段136号23-1', recommend: '川渝连锁，喜欢吃蛙吃辣的可以去体验', source: '美食锦囊·学姐榜单', tags: ['★★★★'], lat: 39.9040, lng: 119.5565 },
        { name: '鸿姐老火锅', category: 'eat', emoji: '🍲', description: '海港区西港镇文宏路2号', recommend: '经典川渝火锅，辣锅又香又辣沾油碟，红糖糍粑必点。⚠️除辣锅外不推荐', source: '美食锦囊·学姐榜单', tags: ['★★★★'], lat: 39.9118, lng: 119.5500 },
        { name: '嘉佳美式汉堡', category: 'eat', emoji: '🍔', description: '燕山大学1号门对面美食街', recommend: '招牌汉堡味道没得说。⚠️有点贵，一个汉堡50左右', source: '美食锦囊·学姐榜单', tags: ['★★★★'], lat: 39.90090, lng: 119.53465 },
        { name: '万两肉铺', category: 'eat', emoji: '🥓', description: '海港区纬五路16-10商铺', recommend: '肉香，老板店员人好，啤酒也香的漂亮饭。⚠️小贵，人均100', source: '美食锦囊·学姐榜单', tags: ['★★★★'], lat: 39.9245, lng: 119.5145 },
        { name: '麟宝烧烤', category: 'eat', emoji: '🍢', description: '海港区秦海路43号', recommend: '金条面包、鸡脆骨、爆炒、拍黄瓜都非常好吃。⚠️微贵', source: '美食锦囊·学姐榜单', tags: ['★★★★'], lat: 39.9003, lng: 119.5500 },
        { name: '麻辣香锅（鸡公煲旁）', category: 'eat', emoji: '🌶️', description: '就在重庆鸡公煲旁边', recommend: '咸香清爽口，很下饭。⚠️性价比为0，去了一定要少夹', source: '美食锦囊·学姐榜单', tags: ['★★★★'], lat: 39.9035, lng: 119.5442 },
        { name: '关东独一处', category: 'eat', emoji: '🥟', description: '海港区峨眉山南路24号', recommend: '菜量大价格实惠，茄盒锅包肉不错，拉皮清爽', source: '美食锦囊·学姐榜单', tags: ['★★★★'] },
        { name: '大舅家食堂', category: 'eat', emoji: '🍱', description: '海港区奥体中心广缘南门', recommend: '量大实惠非常好吃，还送可乐！', source: '美食锦囊·学姐榜单', tags: ['★★★★'], lat: 39.90790, lng: 119.54611 },
        { name: '上岸轻食', category: 'eat', emoji: '🥗', description: '河北大街西段与文胜路交叉口西80米', recommend: '确实很轻食，适合减脂健身。⚠️性价比稍差', source: '美食锦囊·学姐榜单', tags: ['★★★'], lat: 39.9045, lng: 119.5535 },
        { name: '安徽太和牛肉板面', category: 'eat', emoji: '🍜', description: '河北大街西段273-21-2号', recommend: '面条好吃汤不错。⚠️有点平平无奇', source: '美食锦囊·学姐榜单', tags: ['★★★'], lat: 39.9038, lng: 119.5405 },
        { name: '次姐现打虾滑自助老火锅', category: 'eat', emoji: '🦐', description: '海港区明日星城二区', recommend: '挺好吃虾滑也不错，但没什么特点', source: '美食锦囊·学姐榜单', tags: ['★★★'], lat: 39.9197, lng: 119.5130 },
        { name: '竹语面馆', category: 'eat', emoji: '🍝', description: '河北大街西段484号', recommend: 'biangbiang面非常好吃，其他面一般。⚠️他家总改名', source: '美食锦囊·学姐榜单', tags: ['★★★'] },
        { name: '椰椰甜甜', category: 'drink', emoji: '🥥', description: '开发区珠江道与泰山路交叉口南侧100米', recommend: '颜值抗打料多，这款偏酸。⚠️价格不美丽，性价比没有', source: '美食锦囊·学姐榜单', tags: ['★★'], lat: 39.9235, lng: 119.5655 },
        { name: '新疆焉耆凉皮', category: 'eat', emoji: '🍜', description: '海港区泰山路190号2层', recommend: '没啥味，炒凉皮应该会好吃', source: '美食锦囊·学姐榜单', tags: ['★'], lat: 39.9203, lng: 119.5670 },
        { name: '焱玖家麻辣猪蹄', category: 'eat', emoji: '⚠️', description: '避雷：别去', recommend: '速度极慢、没味、吃出塑料垃圾，店家不好好协商——学姐原话：别去', source: '美食锦囊·学姐榜单', tags: ['★ 避雷'] },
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

// ===== 3号门（文昌路校门 · 茂业门，近金梦沙滩） =====
const G3: Gate = {
  id: 'gate3', name: '3号门', shortName: '茂业门', number: '三', location: '文昌路', campus: '东区', emoji: '🚪',
  description: '官方称文昌路校门，门口就是茂业天地，南行过河北大街可达金梦沙滩', lat: 39.91040, lng: 119.53779,
  insideBuildings: [],
  outsideBuildings: [
    // 茂业天地（河北大街与文昌路交叉口西北角，CSV 33-39 + 圣比特茂业店24）
    { id: 'g7-my', name: '茂业天地', emoji: '🏬', description: '河北大街×文昌路西北角，燕大附近最大商场（含实地调研榜单好店）', accentColor: '#9b59b6', lat: 39.90753, lng: 119.53978,
      floors: [{ floor: -1, floorName: 'B1永辉超市', color: '#27ae60', shops: [
        { name: '永辉超市', category: 'use', emoji: '🛒', description: '周三88折', recommend: '每周三会员日全场88折！', photo: '/images/shops/my-yonghui.jpg' },
        { name: '水果区', category: 'use', emoji: '🍎', description: '比校内便宜', recommend: '西瓜切片一盒6块！' },
        { name: '熟食区', category: 'use', emoji: '🍗', description: '卤味凉菜烤鸭', recommend: '烤鸭半只18块皮脆肉嫩', photo: '/images/shops/my-shushi.jpg' },
        { name: '烘焙区', category: 'eat', emoji: '🍞', description: '现烤面包', recommend: '蛋挞2块钱一个比肯德基大', photo: '/images/shops/my-hongbei.jpg' },
      ]}, { floor: 1, floorName: 'F1美妆数码饮品', color: '#e91e63', shops: [
        { name: '星巴克', category: 'drink', emoji: '☕', description: '学习办公', recommend: '期末复习首选！WiFi稳定', photo: '/images/shops/my-starbucks.jpg' },
        { name: '瑞幸咖啡', category: 'drink', emoji: '☕', description: '9.9券', recommend: '9块9生椰拿铁真香！', photo: '/images/shops/my-luckin.jpg' },
        { name: '蜜雪冰城', category: 'drink', emoji: '🥤', description: '5块钱快乐', recommend: '冰淇淋2块甜筒比脸大', photo: '/images/shops/my-mixue.jpg' },
        { name: '美甲店', category: 'use', emoji: '💅', description: '学生价', recommend: '本甲59任意款！', photo: '/images/shops/my-meijia.jpg' },
        { name: '优衣库', category: 'use', emoji: '👕', description: '基础款', recommend: 'UT联名首发就来这抢！', photo: '/images/shops/my-uniqlo.jpg' },
      ]}, { floor: 2, floorName: 'F2服饰零售', color: '#3498db', shops: [
        { name: '三福百货', category: 'use', emoji: '🎁', description: '小饰品文具', recommend: '耳钉10块三对！' },
        { name: '眼镜店', category: 'use', emoji: '👓', description: '验光配镜', recommend: '学生配镜套餐199！', photo: '/images/shops/my-glasses.jpg' },
        { name: '抓娃娃机', category: 'play', emoji: '🧸', description: '约会神器', recommend: '10块15个币！' },
      ]}, { floor: 3, floorName: 'F3美食餐饮', color: '#e67e22', shops: [
        { name: '七公火锅鸡', category: 'eat', emoji: '🐔', description: '火锅鸡', recommend: '开发区火锅人气榜第2名', price: '39元/人', source: '平台榜单', photo: '/images/shops/my-qigong.jpg' },
        { name: '麦记牛奶', category: 'drink', emoji: '🥛', description: '甜品饮品', recommend: '河北大街西段甜品人气榜第1名', price: '19元/人', source: '平台榜单', photo: '/images/shops/my-maiji.jpg' },
        { name: '满园烤鸭·春饼', category: 'eat', emoji: '🦆', description: '烤鸭春饼', recommend: '秦皇岛东北菜人气榜第2名', price: '58元/人', source: '平台榜单', photo: '/images/shops/my-manyuan.jpg' },
        { name: '池奈·咖喱蛋包饭', category: 'eat', emoji: '🍛', description: '咖喱蛋包饭', recommend: '开发区日料人气榜第2名', price: '38元/人', source: '平台榜单', photo: '/images/shops/my-chinai.jpg' },
        { name: '北丐先生', category: 'eat', emoji: '🍢', description: '特色小吃简餐', recommend: '人非常多可能有点挤', source: '实地观察', photo: '/images/shops/my-beigai.jpg' },
        { name: '比格比萨', category: 'eat', emoji: '🍕', description: '披萨自助', recommend: '纯披萨自助，味道还是可以的', source: '实地口碑', photo: '/images/shops/my-bige.jpg' },
        { name: '胖哥俩肉蟹煲', category: 'eat', emoji: '🦀', description: '肉蟹煲', recommend: '好吃小贵', source: '探店口碑', photo: '/images/shops/my-panggelia.jpg' },
        { name: '圣比特自助(茂业店)', category: 'eat', emoji: '🥩', description: '烤肉火锅自助', recommend: '茂业店口味中规中矩，东区店更惊艳', price: '69.9元/人', source: '实地口碑', photo: '/images/shops/my-shengbite.jpg' },
        { name: '米村拌饭', category: 'eat', emoji: '🍚', description: '朝鲜拌饭', recommend: '石锅拌饭加蛋28！锅巴焦香', photo: '/images/shops/my-micun.jpg' },
        { name: '麻辣香锅', category: 'eat', emoji: '🌶️', description: '味道正', recommend: '加方便面隐藏吃法！', photo: '/images/shops/my-mlxg.jpg' },
      ]}, { floor: 4, floorName: 'F4娱乐运动', color: '#00bcd4', shops: [
        { name: '极梭运动公园', category: 'play', emoji: '🏃', description: '蹦床攀岩', recommend: '蹦床区能玩一下午！团建', photo: '/images/shops/my-jisuo.jpg' },
        { name: '凯斯琦健身', category: 'play', emoji: '💪', description: '学生卡优惠', recommend: '学生月卡199！器械新' },
        { name: 'IMAX影城', category: 'fun', emoji: '🎬', description: '学生半价', recommend: 'IMAX效果贼好！便宜20', photo: '/images/shops/my-imax.jpg' },
        { name: '密室逃脱', category: 'play', emoji: '🔐', description: '恐怖主题', recommend: '6人团购人均50！NPC在线', photo: '/images/shops/my-mishi.jpg' },
        { name: 'KTV', category: 'fun', emoji: '🎤', description: '小包宿舍', recommend: '小包3小时88！音响好', photo: '/images/shops/my-ktv.jpg' },
      ]}]
    },
    // 茂业楼下小吃街（CSV 31-32）
    { id: 'g7-food', name: '茂业楼下小吃街', emoji: '🍜', description: '茂业楼下小吃街与沿街美食', accentColor: '#ff6b35', lat: 39.90714, lng: 119.53978,
      floors: [{ floor: 1, floorName: '沿街档口', color: '#ff6b35', shops: [
        { name: '无名炒粉面饭小摊', category: 'eat', emoji: '🍳', description: '炒粉面饭', recommend: '有家炒粉面饭的和一家生蚝不错', source: '街头探店' },
        { name: '无名生蚝小摊', category: 'eat', emoji: '🦪', description: '烤生蚝', recommend: '有家炒粉面饭的和一家生蚝不错', source: '街头探店' },
        { name: '福哥海鲜城', category: 'eat', emoji: '🦐', description: '海鲜大排档', recommend: '蒜蓉扇贝辣炒花蛤一绝！4人200' },
        { name: '黄焖鸡米饭', category: 'eat', emoji: '🍗', description: '全国连锁', recommend: '小份加米饭16！汤汁拌饭' },
        { name: '沙县小吃', category: 'eat', emoji: '🍜', description: '蒸饺拌面', recommend: '蒸饺6块一笼！拌面香' },
        { name: '地下铁奶茶', category: 'drink', emoji: '🧋', description: '台式烤奶', recommend: '烤奶招牌！中杯7块' },
      ]}]
    },
    { id: 'g3-food', name: '文昌路小吃街', emoji: '🍜', description: '平价小吃聚集地', accentColor: '#e67e22', lat: 39.90871, lng: 119.53992,
      floors: [{ floor: 1, floorName: '沿街档口', color: '#e67e22', shops: [
        { name: '文昌路小吃街街景', category: 'fun', emoji: '🌃', description: '文昌路小吃街夜景实拍', recommend: '哈尔滨烤冷面、深夜炒饭王、红姐烤肉拌饭摊位一条街', source: '实地拍摄', photo: '/images/shops/g3-street.jpg' },
        { name: '韩国炸酱面石锅饭', category: 'eat', emoji: '🥘', description: '沿街韩式餐厅', recommend: '炸酱面配石锅饭，平价韩餐组合', source: '实地拍摄', photo: '/images/shops/g3-shiguo.jpg' },
        { name: '张记肉夹馍', category: 'eat', emoji: '🥙', description: '陕西风味', recommend: '馍现烤酥脆掉渣！8块' },
        { name: '安徽板面', category: 'eat', emoji: '🍜', description: '宽面条配牛肉', recommend: '辣椒香而不燥！小碗10块', photo: '/images/shops/g3-banmian.jpg' },
        { name: '地下铁奶茶', category: 'drink', emoji: '🧋', description: '台式烤奶', recommend: '茶香浓郁！中杯7块', photo: '/images/shops/g3-dxt.jpg' },
        { name: '水果切盒摊', category: 'eat', emoji: '🍉', description: '现切装盒', recommend: '西瓜哈密瓜双拼6块！' },
        { name: '电脑维修店', category: 'use', emoji: '💻', description: '重装系统30块', recommend: '还送杀毒软件！', photo: '/images/shops/g3-pcrepair.jpg' },
        { name: '眼镜店', category: 'use', emoji: '👓', description: '学生配镜150起', recommend: '验光师专业不忽悠', photo: '/images/shops/g3-glasses.jpg' },
        { name: '黄焖鸡米饭', category: 'eat', emoji: '🍗', description: '肉质鲜嫩', recommend: '小份加米饭16！' },
      ]}]
    },
  ],
  insideSpots: [
    { name: '教学楼群', category: 'play', emoji: '🏫', description: '一教到六教', recommend: '三教空调最足！' },
    { name: '理科实验楼', category: 'play', emoji: '🔬', description: '理工科实验室', recommend: '设备超新！' },
    { name: '文印店', category: 'use', emoji: '📠', description: '打印复印', recommend: '1毛一张！' },
  ],
  outsideSpots: [
    { name: '金梦沙滩(金梦海湾浴场)', category: 'play', emoji: '🏖️', description: '河北大街西段49号，奥体中心旁的海滨浴场', recommend: '3号门南行过河北大街即达，看海踩沙首选', photo: '/images/shops/g3-beach.jpg' },
  ]
};

// ===== 5号门 =====
const G5: Gate = {
  id: 'gate5', name: '5号门', shortName: '西苑门', number: '五', location: '天山南路', campus: '西区', emoji: '🚪',
  description: '靠近西苑宿舍区', lat: 39.90977, lng: 119.52991,
  insideBuildings: [],
  outsideBuildings: [
    { id: 'g5-xy', name: '西苑生活区', emoji: '🏘️', description: '西苑门口生活配套', accentColor: '#2ecc71', lat: 39.91074, lng: 119.52915,
      floors: [{ floor: 1, floorName: '沿街商铺', color: '#2ecc71', shops: [
        { name: '西苑面馆', category: 'eat', emoji: '🍜', description: '家常面馆', recommend: '鸡蛋西红柿打卤面12块！' },
        { name: '煎饼果子摊', category: 'eat', emoji: '🌯', description: '常年摆摊', recommend: '加里脊辣条6块！' },
        { name: '天山南路炒菜馆', category: 'eat', emoji: '🍳', description: '宿舍聚餐', recommend: '3荤2素加米饭80块！' },
        { name: '豆花甜品店', category: 'drink', emoji: '🍮', description: '夏日消暑', recommend: '冰豆花加芋圆8块！' },
        { name: '利联超市', category: 'use', emoji: '🏪', description: '日用品齐全', recommend: '洗护比广缘还便宜！' },
        { name: '广润图文快印', category: 'use', emoji: '📄', description: '5号门图文快印店', recommend: '论文打印装订，打印1毛胶装15块！', source: '实地拍摄', photo: '/images/shops/g5-guangrun.jpg' },
        { name: '素喜理发店', category: 'use', emoji: '💈', description: '5号门附近理发店', recommend: '学生价15块，男生剪发10分钟搞定！', source: '实地拍摄', photo: '/images/shops/g5-suxi.jpg' },
        { name: '十号峰潮美发', category: 'use', emoji: '💇', description: '5号门附近美发店', recommend: '洗剪吹造型学生价', source: '实地拍摄', photo: '/images/shops/g5-shifeng.jpg' },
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
  description: '官方称长江道校门，长江西道近燕大驾校路口，后勤车辆指定通道，南行可达艺术与设计学院组团', lat: 39.91670, lng: 119.51231,
  insideBuildings: [],
  outsideBuildings: [
    { id: 'g6-food', name: '长江道餐饮区', emoji: '🍜', description: '沿线平价美食', accentColor: '#3498db', lat: 39.91740, lng: 119.51114,
      floors: [{ floor: 1, floorName: '沿街商铺', color: '#3498db', shops: [
        { name: '咱家大馅蒸饺', category: 'eat', emoji: '🥟', description: '6号门沿线蒸饺', recommend: '大馅蒸饺皮薄馅足', source: '实地拍摄', photo: '/images/shops/g6-zanjia.jpg' },
        { name: '秦府饺子', category: 'eat', emoji: '🥟', description: '6号门沿线饺子馆', recommend: '手工水饺现包现煮', source: '实地拍摄', photo: '/images/shops/g6-qinfu.jpg' },
        { name: '老王头饺子', category: 'eat', emoji: '🥟', description: '6号门沿线饺子馆', recommend: '猪肉白菜15块20个！', source: '实地拍摄', photo: '/images/shops/g6-laowangtou.jpg' },
        { name: '黄焖鸡米饭', category: 'eat', emoji: '🍗', description: '全国连锁', recommend: '小份加米饭16！', photo: '/images/shops/g6-huangmenji.jpg' },
        { name: '沙县小吃', category: 'eat', emoji: '🍜', description: '蒸饺拌面', recommend: '蒸饺6块一笼！', photo: '/images/shops/g6-shaxian.jpg' },
        { name: '淮南牛肉汤', category: 'eat', emoji: '🍜', description: '汤鲜肉嫩', recommend: '配葱油饼吃绝了！' },
        { name: '蜜雪冰城', category: 'drink', emoji: '🥤', description: '夏日消暑', recommend: '冰淇淋2块甜筒比脸大！', photo: '/images/shops/g6-mixue.jpg' },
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

// ===== 优惠活动日历（CSV 65-127，共63条） =====
export const PROMOTIONS: Promotion[] = [
  // 周一
  { brand: '麦当劳', emoji: '🍟', day: '周一', deal: '会员日优惠', type: '快餐', dayGroup: '周一' },
  { brand: '喜茶', emoji: '🧋', day: '周一', deal: '免配送费', type: '茶饮', dayGroup: '周一' },
  { brand: '罗森', emoji: '🏪', day: '周一', deal: '15-5优惠', type: '便利店', dayGroup: '周一' },
  { brand: '蜜雪咖啡', emoji: '☕', day: '周一', deal: '咖啡3.99元', type: '咖啡', dayGroup: '周一' },
  { brand: '益禾堂', emoji: '🧋', day: '周一', deal: '会员日优惠', type: '茶饮', dayGroup: '周一' },
  { brand: '袁记云饺', emoji: '🥟', day: '周一', deal: '0.1元加购云吞', type: '云吞', dayGroup: '周一' },
  { brand: '一点点', emoji: '🧋', day: '周一', deal: '会员日送券/换牛乳券/加布丁', type: '茶饮', dayGroup: '周一' },
  { brand: '宝藏绿洲', emoji: '🥤', day: '周一', deal: '88折', type: '饮品', dayGroup: '周一' },
  { brand: '遇见小面', emoji: '🍜', day: '周一', deal: '免配送费', type: '面食', dayGroup: '周一' },
  // 周二
  { brand: '阿嬷手作', emoji: '🧋', day: '周二', deal: '免配送费', type: '茶饮', dayGroup: '周二' },
  { brand: '塔斯汀', emoji: '🍔', day: '周二', deal: '会员日优惠', type: '汉堡', dayGroup: '周二' },
  { brand: '罗森', emoji: '🏪', day: '周二', deal: '满20-4', type: '便利店', dayGroup: '周二' },
  { brand: '蛙小侠', emoji: '🐸', day: '周二', deal: '会员日优惠', type: '火锅', dayGroup: '周二' },
  { brand: '喜茶', emoji: '🧋', day: '周二', deal: '免费+加小料', type: '茶饮', dayGroup: '周二' },
  { brand: 'COCO', emoji: '🥤', day: '周二', deal: '小料免费', type: '茶饮', dayGroup: '周二' },
  { brand: '达美乐', emoji: '🍕', day: '周二', deal: '全单7折', type: '披萨', dayGroup: '周二' },
  { brand: '益禾堂', emoji: '🧋', day: '周二', deal: '5.8元薄荷奶绿', type: '茶饮', dayGroup: '周二' },
  { brand: '正新鸡排', emoji: '🍗', day: '周二', deal: '15元两个鸡排', type: '小吃', dayGroup: '周二' },
  { brand: '茉莉奶白', emoji: '🧋', day: '周二', deal: '堂食85折', type: '茶饮', dayGroup: '周二' },
  { brand: '王多鱼', emoji: '🍲', day: '周二', deal: '会员日优惠', type: '餐饮', dayGroup: '周二' },
  { brand: 'Taco Bell', emoji: '🌮', day: '周二', deal: '买一送一', type: '快餐', dayGroup: '周二' },
  { brand: '茉沏', emoji: '🧋', day: '周二', deal: '第二杯半价', type: '茶饮', dayGroup: '周二' },
  { brand: '呷哺呷哺', emoji: '🍲', day: '周二', deal: '畅吃半价', type: '火锅', dayGroup: '周二' },
  { brand: '好想来', emoji: '🍬', day: '周二', deal: '有优惠券', type: '零食', dayGroup: '周二' },
  { brand: '罗森', emoji: '🏪', day: '周二', deal: '酸奶鲜奶三件55折', type: '便利店', dayGroup: '周二' },
  // 周三
  { brand: '达美乐', emoji: '🍕', day: '周三', deal: '全单7折', type: '披萨', dayGroup: '周三' },
  { brand: '蜜雪冰城', emoji: '🥤', day: '周三', deal: '满12-2', type: '茶饮', dayGroup: '周三' },
  { brand: '必胜客', emoji: '🍕', day: '周三', deal: '尖叫星期三', type: '披萨', dayGroup: '周三' },
  { brand: '右禾', emoji: '🍲', day: '周三', deal: '满50-25', type: '餐饮', dayGroup: '周三' },
  { brand: '正新鸡排汉堡', emoji: '🍔', day: '周三', deal: '9.9元三个汉堡', type: '快餐', dayGroup: '周三' },
  { brand: '霸王茶姬', emoji: '🧋', day: '周三', deal: '外卖免配送费/堂食85折', type: '茶饮', dayGroup: '周三' },
  { brand: '茶百道', emoji: '🧋', day: '周三', deal: '会员免费中杯升大杯', type: '茶饮', dayGroup: '周三' },
  { brand: 'Tims', emoji: '☕', day: '周三', deal: '贝果堡套餐半价', type: '咖啡', dayGroup: '周三' },
  { brand: '塔斯汀', emoji: '🍔', day: '周三', deal: '翅桶券10几元6个', type: '汉堡', dayGroup: '周三' },
  { brand: '古茗', emoji: '🧋', day: '周三', deal: '12点抢免单券/买一送一', type: '茶饮', dayGroup: '周三' },
  { brand: '乐乐茶', emoji: '🧋', day: '周三', deal: '第二杯半价', type: '茶饮', dayGroup: '周三' },
  { brand: '茶颜悦色', emoji: '🧋', day: '周三', deal: '会员日优惠', type: '茶饮', dayGroup: '周三' },
  { brand: '吉田三上', emoji: '🍱', day: '周三', deal: '满100-50/50-25', type: '餐饮', dayGroup: '周三' },
  { brand: '汉堡王', emoji: '🍔', day: '周三', deal: '国王日9.9元狠霸王/双层芝士牛堡', type: '快餐', dayGroup: '周三' },
  { brand: '察理王子', emoji: '🧋', day: '周三', deal: '第二杯半价', type: '茶饮', dayGroup: '周三' },
  { brand: '海底捞', emoji: '🍲', day: '周三', deal: '会员日送一个菜品', type: '火锅', dayGroup: '周三' },
  { brand: '星巴克', emoji: '☕', day: '周三', deal: '蛋糕三明治7折+满30送美式', type: '咖啡', note: '需学生认证，小助手叠30-10券', dayGroup: '周三' },
  { brand: '享多味', emoji: '🍔', day: '周三', deal: '13元3个汉堡', type: '快餐', dayGroup: '周三' },
  { brand: '极拉图', emoji: '🍨', day: '周三', deal: '满30减15/15元4个球', type: '冰淇淋', dayGroup: '周三' },
  // 周四
  { brand: '肯德基', emoji: '🍗', day: '周四', deal: '疯狂星期四', type: '快餐', dayGroup: '周四' },
  { brand: '茶百道', emoji: '🧋', day: '周四', deal: '全场88折', type: '茶饮', dayGroup: '周四' },
  { brand: '汉堡王', emoji: '🍔', day: '周四', deal: '8.8元两件小食', type: '快餐', dayGroup: '周四' },
  { brand: '麦当劳', emoji: '🍟', day: '周四', deal: '麦麦熏鸡优惠', type: '快餐', dayGroup: '周四' },
  { brand: '老乡鸡', emoji: '🍗', day: '周四', deal: '送鸡腿', type: '快餐', dayGroup: '周四' },
  // 周五
  { brand: '华莱士', emoji: '🍔', day: '周五', deal: '会员日买一送一', type: '快餐', dayGroup: '周五' },
  { brand: '益禾堂', emoji: '🧋', day: '周五', deal: '半价/买一送一（每月18号同享）', type: '茶饮', dayGroup: '周五' },
  // 周末
  { brand: '饿了么', emoji: '🛵', day: '周五-周日', deal: '5折+整点红包40-20券', type: '外卖平台', note: '周末肯德基28元8个帕尼尼', dayGroup: '周末' },
  { brand: '罗森', emoji: '🏪', day: '周六', deal: '酸奶鲜奶三件55折', type: '便利店', dayGroup: '周末' },
  { brand: '肯德基', emoji: '🍗', day: '周六-周日', deal: '八拼五折', type: '快餐', dayGroup: '周末' },
  // 每月/常年
  { brand: '德克士', emoji: '🍗', day: '每月8/18/28号', deal: '会员日加1元得双份，18号买一送一', type: '快餐', dayGroup: '每月' },
  { brand: '零食有鸣', emoji: '🍬', day: '每月6号', deal: '会员日优惠', type: '零食', dayGroup: '每月' },
  { brand: '零食很忙', emoji: '🍬', day: '每月7号', deal: '会员日优惠', type: '零食', dayGroup: '每月' },
  { brand: '赵一鸣零食', emoji: '🍬', day: '每月8号', deal: '会员日优惠', type: '零食', dayGroup: '每月' },
  { brand: '好想来', emoji: '🍬', day: '每月8号', deal: '88折', type: '零食', dayGroup: '每月' },
  { brand: '古茗', emoji: '🧋', day: '每月20号', deal: '会员日优惠', type: '茶饮', dayGroup: '每月' },
  { brand: '美团', emoji: '🛵', day: '每月16/18号', deal: '16号搜神券，18号满36-18；每天10点/14点20-10券', type: '外卖平台', note: '需学生认证', dayGroup: '每月' },
  { brand: '海底捞', emoji: '🍲', day: '常年', deal: '大学生69折（周一至周五14-17点、22点后），其他时间88折', type: '火锅', dayGroup: '每月' },
  { brand: '袁记串串香', emoji: '🍢', day: '每月17/18号', deal: '吃一串送一串', type: '串串', dayGroup: '每月' },
];

export const PROMO_DAY_ORDER: Promotion['dayGroup'][] = ['周一', '周二', '周三', '周四', '周五', '周末', '每月'];

// 所有带坐标的店铺（用于地图店铺级打点）
export function getAllShopMarkers() {
  const markers: { lat: number; lng: number; shop: Shop; gate: Gate; building: Building }[] = [];
  GATES.forEach(g => {
    [...g.insideBuildings, ...g.outsideBuildings].forEach(b => {
      b.floors.forEach(f => f.shops.forEach(s => {
        if (s.lat !== undefined && s.lng !== undefined) markers.push({ lat: s.lat, lng: s.lng, shop: s, gate: g, building: b });
      }));
    });
  });
  return markers;
}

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
