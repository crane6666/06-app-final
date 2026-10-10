import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { motion } from 'framer-motion';
import { Tag } from 'lucide-react';
import { useAppData } from '../contexts/DataContext';
import { getCategoryColor, getCategoryName, getTotalShopCount } from '../data';
import type { Gate, Shop } from '../data';
import EmptyState from './EmptyState';
import { promoTrustLine } from '../trust';
import './TodayView.css';

/* ============================================
   TodayView · 「今日」桌面（安卓小组件风）
   天气 / 穿搭 / 今日吃什么 / 今日薅羊毛 / 燕小食
   天气数据源：Open-Meteo（免费、无需 key、支持 CORS）
   ============================================ */

/** 燕山大学（秦皇岛）坐标 */
const YSU_LAT = 39.9354;
const YSU_LNG = 119.6005;

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

interface WeatherNow {
  temp: number;   // 当前温度 ℃
  hi: number;     // 今日最高
  lo: number;     // 今日最低
  code: number;   // WMO 天气码
  wind: number;   // 风速 km/h
  humidity: number; // 相对湿度 %
}

function useWeather(): { weather: WeatherNow | null; failed: boolean } {
  const [weather, setWeather] = useState<WeatherNow | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${YSU_LAT}&longitude=${YSU_LNG}` +
      `&current=temperature_2m,weather_code,relative_humidity_2m,wind_speed_10m` +
      `&daily=temperature_2m_max,temperature_2m_min&timezone=Asia%2FShanghai&forecast_days=1`;
    fetch(url, { signal: controller.signal })
      .then((r) => { if (!r.ok) throw new Error('weather http'); return r.json(); })
      .then((j) => {
        setWeather({
          temp: Math.round(j.current.temperature_2m),
          hi: Math.round(j.daily.temperature_2m_max[0]),
          lo: Math.round(j.daily.temperature_2m_min[0]),
          code: j.current.weather_code as number,
          wind: Math.round(j.current.wind_speed_10m),
          humidity: Math.round(j.current.relative_humidity_2m),
        });
      })
      .catch((err) => { if (err?.name !== 'AbortError') setFailed(true); });
    return () => controller.abort();
  }, []);

  return { weather, failed };
}

/** WMO 天气码 → emoji + 文案 */
function weatherText(code: number): { emoji: string; text: string; rainy: boolean } {
  if (code === 0) return { emoji: '☀️', text: '晴', rainy: false };
  if (code <= 2) return { emoji: '🌤️', text: '多云间晴', rainy: false };
  if (code === 3) return { emoji: '☁️', text: '阴', rainy: false };
  if (code === 45 || code === 48) return { emoji: '🌫️', text: '有雾', rainy: false };
  if (code >= 51 && code <= 57) return { emoji: '🌦️', text: '毛毛雨', rainy: true };
  if (code >= 61 && code <= 67) return { emoji: '🌧️', text: '下雨', rainy: true };
  if (code >= 71 && code <= 77) return { emoji: '❄️', text: '下雪', rainy: true };
  if (code >= 80 && code <= 82) return { emoji: '🌦️', text: '阵雨', rainy: true };
  if (code === 85 || code === 86) return { emoji: '🌨️', text: '阵雪', rainy: true };
  if (code >= 95) return { emoji: '⛈️', text: '雷阵雨', rainy: true };
  return { emoji: '🌥️', text: '多云', rainy: false };
}

/** 穿搭建议：按今日最高温 + 降水 / 大风修正 */
function outfitAdvice(w: WeatherNow): { emoji: string; main: string; extra: string } {
  const { hi, code, wind } = w;
  const { rainy } = weatherText(code);
  let main: string; let emoji: string;
  if (hi >= 32) { emoji = '🎽'; main = '短袖短裤，注意防晒补水'; }
  else if (hi >= 26) { emoji = '👕'; main = '短袖就够用，早晚可加件薄衫'; }
  else if (hi >= 20) { emoji = '👚'; main = '长袖 T 恤或薄卫衣正好'; }
  else if (hi >= 12) { emoji = '🧥'; main = '卫衣加件薄外套，早晚偏凉'; }
  else if (hi >= 5) { emoji = '🧣'; main = '毛衣配厚外套，注意保暖'; }
  else { emoji = '🥶'; main = '羽绒服安排上，别硬扛'; }
  const extra: string[] = [];
  if (rainy) extra.push('有雨，出门带伞');
  if (wind >= 30) extra.push('风大，注意防风');
  if (hi - w.lo >= 10) extra.push(`温差 ${hi - w.lo}℃，早晚添衣`);
  return { emoji, main, extra: extra.join(' · ') };
}

/* ===== 今日吃什么：按日期确定性抽签，全校每天同一家 ===== */
interface DailyPick { shop: Shop; gateName: string; building?: string; floor?: string; direction: string }

function collectShops(gates: Gate[]): DailyPick[] {
  const all: DailyPick[] = [];
  gates.forEach((g) => {
    g.insideBuildings.forEach((b) => b.floors.forEach((f) => f.shops.forEach((s) => {
      all.push({ shop: s, gateName: g.name, building: b.name, floor: f.floorName, direction: '校内' });
    })));
    g.outsideBuildings.forEach((b) => b.floors.forEach((f) => f.shops.forEach((s) => {
      all.push({ shop: s, gateName: g.name, building: b.name, floor: f.floorName, direction: '校外' });
    })));
    g.insideSpots.forEach((s) => all.push({ shop: s, gateName: g.name, direction: '校内' }));
    g.outsideSpots.forEach((s) => all.push({ shop: s, gateName: g.name, direction: '校外' }));
  });
  return all;
}

function dailyPick(gates: Gate[]): DailyPick | null {
  const all = collectShops(gates);
  if (all.length === 0) return null;
  const now = new Date();
  let h = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  h = Math.imul(h, 2654435761) >>> 0; // knuth 散列，打散相邻日期
  return all[h % all.length];
}

/* ===== 问候语系统：节假日 > 期末季 > 天气 > 时段场景 > 兜底 =====
   想加文案：直接往对应数组里塞 { salutation, line } 即可 */
interface Greeting { salutation: string; line: string }

/** 实时时钟：每秒跳动 */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(t);
  }, []);
  return now;
}

/** 公历节日（MM-DD），每天可备多条 */
const SOLAR_HOLIDAYS: Record<string, Greeting[]> = {
  '01-01': [
    { salutation: '元旦快乐', line: '新的一年，flag 先不立，第一顿先吃好。' },
    { salutation: '元旦快乐', line: '去年没吃到的店，今年一家都别落下。' },
  ],
  '02-14': [
    { salutation: '情人节快乐', line: '有伴的带好饭搭子，没伴的对自己好一点。' },
    { salutation: '情人节快乐', line: '爱情可以等，热乎的饭不能等。' },
  ],
  '05-01': [
    { salutation: '劳动节快乐', line: '放假不劳动，干饭最光荣——干饭也是劳动。' },
    { salutation: '劳动节快乐', line: '把收藏夹里的店，一家一家打卡过去吧。' },
  ],
  '05-04': [
    { salutation: '青年节快乐', line: '年轻人，先吃饱，再谈理想。' },
    { salutation: '青年节快乐', line: '干饭青年，最光荣。' },
  ],
  '06-01': [
    { salutation: '儿童节快乐', line: '今天可以理直气壮地点儿童套餐。' },
    { salutation: '儿童节快乐', line: '大朋友也要过节，奖励自己一顿好的。' },
  ],
  '09-10': [
    { salutation: '教师节快乐', line: '给老师问声好，然后好好吃饭。' },
    { salutation: '教师节快乐', line: '感恩老师最好的方式：好好学习，好好干饭。' },
  ],
  '10-01': [
    { salutation: '国庆快乐', line: '假期第一天：睡到自然醒，再想想去哪吃。' },
    { salutation: '国庆快乐', line: '人从众的景区，不如校门口的小店。' },
  ],
  '10-02': [
    { salutation: '国庆假期', line: '假期第二天，人少的好店值得慢慢逛。' },
    { salutation: '国庆假期', line: '不赶时间的饭，最香。' },
  ],
  '10-03': [
    { salutation: '国庆假期', line: '假期过半之前，把想吃的店先排上号。' },
    { salutation: '国庆假期', line: '今天的任务：吃好、睡好、不想作业。' },
  ],
  '10-04': [
    { salutation: '国庆假期', line: '假期中段，适合探索没去过的校门。' },
    { salutation: '国庆假期', line: '别人在人挤人，你在慢悠悠干饭，赢麻了。' },
  ],
  '10-05': [
    { salutation: '国庆假期', line: '假期余额还够，想吃的店别留遗憾。' },
    { salutation: '国庆假期', line: '今天也请在干饭这件事上全力以赴。' },
  ],
  '10-06': [
    { salutation: '国庆假期', line: '假期开始倒计时，吃一家少一家的紧迫感来了。' },
    { salutation: '国庆假期', line: '收假前把最想吃的先安排上，别等。' },
  ],
  '10-07': [
    { salutation: '假期收官', line: '最后一天，用一顿好的给假期收尾。' },
    { salutation: '假期收官', line: '明天就要上课了，今晚吃顿好的压压惊。' },
  ],
  '12-25': [
    { salutation: '圣诞快乐', line: '今晚适合吃点有仪式感的。' },
    { salutation: '圣诞快乐', line: '不下雪也没关系，热乎的饭最治愈。' },
  ],
};

/** 农历节日（按公历日期表内置，覆盖 2025–2027） */
const LUNAR_HOLIDAYS: Record<string, Greeting[]> = {
  '2025-01-29': [
    { salutation: '过年好', line: '新年快乐！年夜饭吃饱，红包拿稳。' },
    { salutation: '过年好', line: '新的一年，也要好好干饭。' },
  ],
  '2026-02-17': [
    { salutation: '过年好', line: '新年快乐！年夜饭吃饱，红包拿稳。' },
    { salutation: '过年好', line: '新的一年，也要好好干饭。' },
  ],
  '2027-02-06': [
    { salutation: '过年好', line: '新年快乐！年夜饭吃饱，红包拿稳。' },
    { salutation: '过年好', line: '新的一年，也要好好干饭。' },
  ],
  '2025-05-31': [{ salutation: '端午安康', line: '甜粽咸粽，吃得开心就是好粽。' }],
  '2026-06-19': [{ salutation: '端午安康', line: '甜粽咸粽，吃得开心就是好粽。' }],
  '2027-06-09': [{ salutation: '端午安康', line: '甜粽咸粽，吃得开心就是好粽。' }],
  '2025-10-06': [
    { salutation: '中秋快乐', line: '月亮圆了，叫上想见的人一起吃顿好的。' },
    { salutation: '中秋快乐', line: '月饼配奶茶，年轻人的新吃法。' },
  ],
  '2026-09-25': [
    { salutation: '中秋快乐', line: '月亮圆了，叫上想见的人一起吃顿好的。' },
    { salutation: '中秋快乐', line: '月饼配奶茶，年轻人的新吃法。' },
  ],
  '2027-09-15': [
    { salutation: '中秋快乐', line: '月亮圆了，叫上想见的人一起吃顿好的。' },
    { salutation: '中秋快乐', line: '月饼配奶茶，年轻人的新吃法。' },
  ],
};

/** 期末季文案（6 月中–7 月初、12 月中–1 月初） */
const EXAM_SEASON: Greeting[] = [
  { salutation: '期末加油', line: '复习再忙也要好好吃饭，吃饱了脑子才转得动。' },
  { salutation: '期末加油', line: '考试周生存法则：咖啡续命，干饭回血。' },
  { salutation: '期末加油', line: '图书馆坐一天，值得一顿好的收尾。' },
];

/** 时段场景（分钟制区间），每档多条变体按「日期+小时」散列挑选 */
const TIME_SLOTS: { from: number; to: number; items: Greeting[] }[] = [
  {
    from: 0, to: 300, // 00:00–05:00 深夜
    items: [
      { salutation: '夜深了', line: '宿舍熄灯了吗？店都睡了，你也早点睡。' },
      { salutation: '夜深了', line: '这个点还醒着，是 DDL 追你，还是你在追 DDL？' },
      { salutation: '夜深了', line: '饿着肚子熬夜，掉的头发可不止一把。' },
    ],
  },
  {
    from: 300, to: 450, // 05:00–07:30 清晨
    items: [
      { salutation: '早安', line: '这个点醒的，不是去占座，就是失眠了。' },
      { salutation: '早安', line: '清晨的校园只有鸟和你——还有食堂的第一锅豆浆。' },
      { salutation: '早安', line: '起这么早，值得一顿正经早饭奖励自己。' },
    ],
  },
  {
    from: 450, to: 480, // 07:30–08:00 早八预警
    items: [
      { salutation: '早安', line: '早八倒计时！快点选个吃的，别让肚子和你一起迟到。' },
      { salutation: '早安', line: '早八人，醒醒！点名我帮不了你，干饭我能。' },
      { salutation: '早安', line: '快点选吧，再磨蹭，教室后排都没位置了。' },
      { salutation: '早安', line: '别错过早八——空着肚子听课，知识点会打滑的。' },
    ],
  },
  {
    from: 480, to: 570, // 08:00–09:30 早八进行中
    items: [
      { salutation: '早上好', line: '这个点刷到我，要么没课，要么这节课很无聊。' },
      { salutation: '早上好', line: '早八辛苦啦，再撑一会儿，下课就能想中午吃啥了。' },
      { salutation: '早上好', line: '要是正在教室里偷看我，别笑出声。' },
    ],
  },
  {
    from: 570, to: 660, // 09:30–11:00 上午
    items: [
      { salutation: '早上好', line: '课间十分钟，够你把午饭选好了。' },
      { salutation: '早上好', line: '上着课刷美食，是当代大学生的基本素养。' },
      { salutation: '早上好', line: '上午过半，先把午饭安排上，下午才有力气。' },
    ],
  },
  {
    from: 660, to: 780, // 11:00–13:00 午饭
    items: [
      { salutation: '中午好', line: '干饭铃响了！今天翻哪家的牌子？' },
      { salutation: '中午好', line: '犹豫就会败北——看看「今日吃什么」，直接冲。' },
      { salutation: '中午好', line: '食堂人海预警：要么现在冲，要么十二点半再去。' },
    ],
  },
  {
    from: 780, to: 870, // 13:00–14:30 午休
    items: [
      { salutation: '中午好', line: '吃饱了吗？困了就眯会儿，下午的课不会自己上。' },
      { salutation: '中午好', line: '饭后百步走——去校园里遛个弯再回来。' },
      { salutation: '中午好', line: '午休时间，适合翻翻收藏夹，规划下一顿。' },
    ],
  },
  {
    from: 870, to: 1020, // 14:30–17:00 下午
    items: [
      { salutation: '下午好', line: '犯困时间到，奶茶咖啡在优惠日历里等你翻牌。' },
      { salutation: '下午好', line: '人在教室坐，心在校外吃。' },
      { salutation: '下午好', line: '摸鱼刷到我了？顺手把晚饭也规划了吧。' },
    ],
  },
  {
    from: 1020, to: 1140, // 17:00–19:00 晚饭
    items: [
      { salutation: '傍晚好', line: '下课啦！约上饭搭子，今晚吃顿好的。' },
      { salutation: '傍晚好', line: '一天最幸福的时刻：决定晚饭吃什么。' },
      { salutation: '傍晚好', line: '用一顿好的，给今天的课收尾。' },
    ],
  },
  {
    from: 1140, to: 1290, // 19:00–21:30 晚间
    items: [
      { salutation: '晚上好', line: '晚自习还是散步？绕去小吃街转转也不错。' },
      { salutation: '晚上好', line: '校门口的灯亮起来了，正是觅食好时候。' },
      { salutation: '晚上好', line: '夜晚的美食街，藏着白天的两倍快乐。' },
    ],
  },
  {
    from: 1290, to: 1410, // 21:30–23:30 夜宵
    items: [
      { salutation: '晚上好', line: '这个点饿了不丢人，宵夜安排！' },
      { salutation: '晚上好', line: '夜宵是写进大学生守则里的快乐。' },
      { salutation: '晚上好', line: '吃完这顿就睡，明天又是能干饭的一天。' },
    ],
  },
  {
    from: 1410, to: 1440, // 23:30–24:00 入夜
    items: [
      { salutation: '夜深了', line: '今天的店逛完了，明天我还在这儿等你。' },
      { salutation: '夜深了', line: '晚安。明早的早饭，我已经帮你惦记上了。' },
    ],
  },
];

/** 非饭点/通用兜底变体 */
const FALLBACKS: Greeting[] = [
  { salutation: '你好', line: '不管你是为自己、为男朋友还是为女朋友做干饭规划，我都在这里。' },
  { salutation: '你好', line: '一个人吃是干饭，两个人吃是约会，一群人吃是团建——我都帮你安排。' },
  { salutation: '你好', line: '人生三大问：早上吃什么，中午吃什么，晚上吃什么。我负责回答。' },
];

/** 天气联动（覆盖时段文案，问候语保留） */
function weatherLine(w: WeatherNow): string | null {
  const wt = weatherText(w.code);
  if (wt.rainy) return `外面${wt.text}呢，带伞再出门，选家近的店，别淋成落汤鸡。`;
  if (w.hi >= 32) return `今天最高 ${w.hi}°，命是空调给的，胃口是冰饮救的。`;
  if (w.lo < 0) return `今天最低 ${w.lo}°，多穿点，热汤面在向你招手。`;
  return null;
}

function pad2(n: number) { return String(n).padStart(2, '0'); }

/** 生成问候：节日 > 期末季 > 时段 > 兜底，天气覆盖内容句 */
function pickGreeting(now: Date, weather: WeatherNow | null): Greeting {
  const mmdd = `${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
  const iso = `${now.getFullYear()}-${mmdd}`;

  const seed = (now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate()) * 24 + now.getHours();
  const hash = Math.imul(seed, 2654435761) >>> 0;
  const pickFrom = <T,>(arr: T[]): T => arr[hash % arr.length];

  // 1. 节日
  const holiday = SOLAR_HOLIDAYS[mmdd] ?? LUNAR_HOLIDAYS[iso];
  if (holiday) return pickFrom(holiday);

  // 2. 期末季（6 月中旬–7 月初、12 月中旬–1 月初）
  const m = now.getMonth() + 1;
  const d = now.getDate();
  if ((m === 6 && d >= 15) || (m === 7 && d <= 5) || (m === 12 && d >= 15) || (m === 1 && d <= 5)) {
    return pickFrom(EXAM_SEASON);
  }

  // 3. 时段
  const mins = now.getHours() * 60 + now.getMinutes();
  const slot = TIME_SLOTS.find((s) => mins >= s.from && mins < s.to);
  const base = slot ? pickFrom(slot.items) : pickFrom(FALLBACKS);

  // 4. 天气联动：换内容句，保留问候语
  const wLine = weather ? weatherLine(weather) : null;
  return wLine ? { salutation: base.salutation, line: wLine } : base;
}

const widgetMotion = (i: number) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { delay: 0.08 + i * 0.06, duration: 0.35 },
});

/* ========== 主视图 ========== */
export default function TodayView({ onOpenManual, onPromotions, onOpenShop }: {
  onOpenManual: () => void;
  onPromotions: () => void;
  onOpenShop: (s: Shop, gateName: string, building?: string, floor?: string, location?: string) => void;
}) {
  const { gates, promotions, promoDayOrder } = useAppData();
  const { weather, failed } = useWeather();

  const now = useNow(); // 实时时钟，每秒更新
  const dateLine = `${now.getMonth() + 1}月${now.getDate()}日 · ${WEEKDAYS[now.getDay()]}`;
  const timeLine = `${pad2(now.getHours())}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())}`;
  const greet = pickGreeting(now, weather);

  // 今日优惠组（周日归入周末）
  const todayGroup = (() => {
    const d = now.getDay();
    return d === 0 || d === 6 ? '周末' : promoDayOrder[d - 1];
  })();
  const todayDeals = promotions.filter((p) => p.dayGroup === todayGroup).slice(0, 3);

  const pick = useMemo(() => dailyPick(gates), [gates]);
  const outfit = weather ? outfitAdvice(weather) : null;
  const wtext = weather ? weatherText(weather.code) : null;

  return (
    <div className="today-page">
      {/* 页头：日期 + 问候 */}
      <motion.header className="today-header" {...widgetMotion(0)}>
        <p className="masthead-kicker">燕山大学校园生活指南</p>
        <h1 className="today-date">{dateLine}</h1>
        <p className="today-clock" aria-label="当前时间">{timeLine}</p>
        <p className="today-greeting">
          {greet.salutation}，同学。{greet.line}
        </p>
        <p className="today-stats-line">
          {gates.length} 座校门 · {gates.reduce((s, g) => s + getTotalShopCount(g), 0)} 家店 · 今天也慢慢逛
        </p>
      </motion.header>

      {/* 小组件网格 */}
      <div className="today-grid">
        {/* 天气（整行宽卡） */}
        <motion.section className="tw tw-weather" {...widgetMotion(1)} aria-label="今日天气">
          <div className="tw-title">小岛天气 · 秦皇岛</div>
          {weather && wtext ? (
            <div className="tw-weather-body">
              <div className="tw-weather-main">
                <span className="tw-weather-emoji">{wtext.emoji}</span>
                <span className="tw-weather-temp">{weather.temp}°</span>
                <span className="tw-weather-text">{wtext.text}</span>
              </div>
              <div className="tw-weather-meta">
                <span>{weather.lo}° / {weather.hi}°</span>
                <span>湿度 {weather.humidity}%</span>
                <span>风速 {weather.wind} km/h</span>
              </div>
            </div>
          ) : (
            <p className="tw-fallback">{failed ? '天气暂时开小差了，待会再来看看' : '天气加载中…'}</p>
          )}
        </motion.section>

        {/* 穿搭 */}
        <motion.section className="tw" {...widgetMotion(2)} aria-label="今日穿搭建议">
          <div className="tw-title">今日穿搭</div>
          {outfit ? (
            <div className="tw-outfit-body">
              <span className="tw-outfit-emoji">{outfit.emoji}</span>
              <p className="tw-outfit-main">{outfit.main}</p>
              {outfit.extra && <p className="tw-outfit-extra">{outfit.extra}</p>}
            </div>
          ) : (
            <p className="tw-fallback">{failed ? '天气没拿到，穿搭先凭感觉' : '想想今天穿什么…'}</p>
          )}
        </motion.section>

        {/* 今日吃什么 */}
        <motion.section className="tw" {...widgetMotion(3)} aria-label="今日吃什么">
          <div className="tw-title">今日吃什么</div>
          {pick ? (
            <button
              className="tw-pick"
              style={{ '--cat-color': getCategoryColor(pick.shop.category) } as CSSProperties}
              onClick={() => onOpenShop(pick.shop, pick.gateName, pick.building, pick.floor, pick.direction)}
            >
              <span className="tw-pick-emoji">{pick.shop.emoji || '🍽️'}</span>
              <span className="tw-pick-name">{pick.shop.name}</span>
              <span className="tw-pick-meta">
                {getCategoryName(pick.shop.category)} · {pick.gateName}{pick.building ? ` · ${pick.building}` : ''}
                {pick.shop.price ? ` · 人均 ${pick.shop.price}` : ''}
              </span>
              <span className="tw-pick-cta">点我看详情 →</span>
            </button>
          ) : (
            <p className="tw-fallback">店铺数据加载中…</p>
          )}
        </motion.section>

        {/* 今日薅羊毛 */}
        <motion.section className="tw tw-wide" {...widgetMotion(4)} aria-label="今日优惠">
          <div className="tw-title">今日薅羊毛 · {todayGroup}</div>
          {todayDeals.length === 0 ? (
            <EmptyState
              icon={<Tag size={22} strokeWidth={1.6} />}
              title="今天还没收录到优惠"
              hint="同学们正在扫街整理，改天再来翻翻"
              action={{ label: '查看全部优惠', onClick: onPromotions }}
            />
          ) : (
            <div className="tw-deals">
              {todayDeals.map((p, i) => (
                <div key={i} className="tw-deal">
                  <span className="tw-deal-brand">{p.brand}<em>{p.type}</em></span>
                  <span className="tw-deal-text">{p.deal}</span>
                  <span className="tw-deal-trust">{promoTrustLine(p)}</span>
                </div>
              ))}
            </div>
          )}
          <button className="tw-more" onClick={onPromotions}>查看全部 {promotions.length} 条优惠 →</button>
        </motion.section>

        {/* 燕小食（并入首页的 AI 助手卡） */}
        <motion.section className="tw tw-wide tw-xiaoshi" {...widgetMotion(5)} aria-label="燕小食 AI 助手">
          <div className="tw-title">燕小食 · 本地 AI 助手</div>
          <div className="tw-xiaoshi-body">
            <div className="xiaoshi-seal">食</div>
            <div className="tw-xiaoshi-text">
              <p>一只正在长大的本地 AI。以后「今天吃什么」「哪家店还开着」「优惠怎么用」，都可以直接问它。</p>
              <div className="xiaoshi-input-mock">
                <span>问问燕小食，比如「东门有什么宵夜」…</span>
                <span className="xiaoshi-soon">筹备中</span>
              </div>
            </div>
          </div>
        </motion.section>
      </div>

      {/* 主 CTA */}
      <motion.div className="today-cta" {...widgetMotion(6)}>
        <button className="btn-primary" onClick={onOpenManual}>打开指南 <span>→</span></button>
      </motion.div>

      <footer className="page-footer">
        <p>燕山大学周边生活指南 · 探索校园美食与生活</p>
      </footer>
    </div>
  );
}
