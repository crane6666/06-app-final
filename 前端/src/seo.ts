// 按路由动态生成 <title> / description / Open Graph 标签
// 内容一律从当前数据源（gates / promotions）计算，不硬编码具体数字；
// 构建时预渲染脚本通过 window.__seo.setOrigin() 指定线上域名后复用同一套逻辑。
import { getTotalShopCount } from './data';
import type { Gate, Promotion } from './data';
import type { Page } from './nav';

export type ManualTab = 'gates' | 'explore' | 'promotions';

export const SITE_NAME = '燕山大学·校园生活指南';

export interface SeoInput {
  page: Page;
  tab: ManualTab;
  gateId: string | null;
  gates: Gate[];
  promotions: Promotion[];
}

export interface RouteMeta {
  title: string;
  description: string;
  /** OG 分享图（站内绝对路径，注入时拼上站点源） */
  imagePath?: string;
  /** 个人向页面：标记 noindex */
  noindex?: boolean;
}

function grandTotalShops(gates: Gate[]): number {
  return gates.reduce((sum, g) => sum + getTotalShopCount(g), 0);
}

/** 由路由 + 数据计算该页的元信息（首页 title 固定为站点名） */
export function buildRouteMeta(input: SeoInput): RouteMeta {
  const { page, tab, gateId, gates, promotions } = input;
  const totalShops = grandTotalShops(gates);

  switch (page) {
    case 'home': {
      const gateNames = gates.map(g => g.name).join('、');
      return {
        title: SITE_NAME,
        description: gates.length
          ? `燕山大学${gates.length}座校门（${gateNames}）周边共收录 ${totalShops} 家店铺、${promotions.length} 条学生优惠，一份由同学们一步一步走出来的校园生活指南。`
          : '燕山大学校园生活指南：校门、店铺与学生优惠。',
        imagePath: gates.length ? `/images/${gates[0].id}.jpg` : undefined,
      };
    }
    case 'manual': {
      if (tab === 'promotions') {
        const brands = [...new Set(promotions.map(p => p.brand))];
        return {
          title: `薅羊毛日历 · ${SITE_NAME}`,
          description: `按星期分组的校园优惠日历：收录 ${promotions.length} 条优惠，覆盖 ${brands.length} 个品牌（${brands.slice(0, 6).join('、')}${brands.length > 6 ? ' 等' : ''}），麦当劳、肯德基、瑞幸们的会员日都在这里。`,
        };
      }
      if (tab === 'explore') {
        const east = gates.filter(g => g.campus === '东区').length;
        const west = gates.filter(g => g.campus === '西区').length;
        return {
          title: `探索周边 · ${SITE_NAME}`,
          description: `按校门探索燕山大学周边：东区 ${east} 座、西区 ${west} 座校门，校内楼栋与校外街区位置一览，共收录 ${totalShops} 家店。`,
        };
      }
      return {
        title: `校门导览 · ${SITE_NAME}`,
        description: gates.length
          ? `燕山大学${gates.length}座校门导览：${gates.map(g => `${g.name}（${g.shortName}）`).join('、')}，每座校门周边的店铺与好去处。`
          : '燕山大学七座校门导览。',
        imagePath: gates.length ? `/images/${gates[0].id}.jpg` : undefined,
      };
    }
    case 'gateDetail': {
      const gate = gates.find(g => g.id === gateId);
      if (!gate) {
        return { title: `校门导览 · ${SITE_NAME}`, description: '燕山大学校门导览。' };
      }
      const desc = gate.description.trim().replace(/[。！？]$/, '');
      return {
        title: `${gate.name}（${gate.shortName}）· ${SITE_NAME}`,
        description: `${desc}。位于${gate.location}（${gate.campus}），周边收录 ${getTotalShopCount(gate)} 家店铺。`,
        imagePath: `/images/${gate.id}.jpg`,
      };
    }
    case 'mine':
      return { title: `我的 · ${SITE_NAME}`, description: '个人中心：我的收藏、我来推荐与想去清单。', noindex: true };
    case 'favorites':
      return { title: `爱吃 · 我的收藏 · ${SITE_NAME}`, description: '我在燕山大学生活指南里收藏的店铺，登录后同步。', noindex: true };
    case 'recommend':
      return { title: `我来推荐 · ${SITE_NAME}`, description: '把好吃的店铺推荐给其他同学，先经审核再公开。', noindex: true };
    case 'wishlist':
      return { title: `想去清单 · ${SITE_NAME}`, description: '把想逛的店记下来，慢慢去逛。', noindex: true };
    case 'feedback':
      return { title: `我要纠错 / 提交新店 · ${SITE_NAME}`, description: '发现店铺关门、信息有误或优惠失效？欢迎提交纠错与新店推荐。', noindex: true };
    case 'xiaoshi':
      return {
        title: `燕小食 · AI 助手 · ${SITE_NAME}`,
        description: '燕小食是燕山大学生活指南的 AI 助手，聊聊校门、店铺和优惠，帮你快速找到答案。',
      };
    case 'settings':
      return { title: `设置 · ${SITE_NAME}`, description: '账号登录与应用设置。', noindex: true };
    case 'notfound':
      return { title: `页面不存在 · ${SITE_NAME}`, description: '你要找的页面不存在或已被移动。', noindex: true };
  }
}

/* ===== 注入与预渲染钩子 ===== */

let forcedOrigin: string | null = null;
let lastInput: SeoInput | null = null;

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

/** 把当前路由的元信息写进 document（客户端导航与预渲染共用同一入口） */
export function applyRouteMeta(input: SeoInput) {
  lastInput = input;
  const meta = buildRouteMeta(input);
  const origin = forcedOrigin ?? window.location.origin;
  const url = origin + window.location.pathname;

  document.title = meta.title;
  upsertMeta('name', 'description', meta.description);
  upsertMeta('property', 'og:title', meta.title);
  upsertMeta('property', 'og:description', meta.description);
  upsertMeta('property', 'og:url', url);
  upsertMeta('property', 'og:site_name', SITE_NAME);
  upsertMeta('property', 'og:type', 'website');
  if (meta.imagePath) upsertMeta('property', 'og:image', origin + meta.imagePath);

  const robots = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
  if (meta.noindex) upsertMeta('name', 'robots', 'noindex');
  else if (robots) robots.remove();
}

interface SeoHook {
  /** 预渲染时指定线上站点源（og:url / og:image 用），并重算当前页元信息 */
  setOrigin(origin: string): void;
  /** 用最近一次输入重算（数据异步到达后刷新） */
  refresh(): void;
}

declare global {
  interface Window { __seo?: SeoHook }
}

if (typeof window !== 'undefined') {
  window.__seo = {
    setOrigin(origin: string) {
      forcedOrigin = origin.replace(/\/+$/, '');
      if (lastInput) applyRouteMeta(lastInput);
    },
    refresh() {
      if (lastInput) applyRouteMeta(lastInput);
    },
  };
}
