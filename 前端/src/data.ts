// 燕山大学校门生活指南 - 类型定义与数据工具
// 校门/店铺/优惠数据已抽离为 public/data/gates.json 与 public/data/promotions.json，
// 由 DataContext 统一加载（API 优先，静态 JSON 回退），前后端共用同一份数据。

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
  /** 最近实地核实日期（YYYY-MM-DD）；null/缺省表示待核实，界面会标注警示色 */
  lastVerifiedAt?: string | null;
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
  deal: string;    // 优惠内容（「优惠动作 · 门槛 · 有效期」模板）
  type: string;    // 品类（快餐/茶饮/火锅...）
  note?: string;   // 备注
  dayGroup: '周一' | '周二' | '周三' | '周四' | '周五' | '周末' | '每月';
  /** 有效期截止日（YYYY-MM-DD），null/缺省 = 待核实 */
  validUntil?: string | null;
  /** 使用条件（如"需学生认证""仅限堂食"），null/缺省 = 待核实 */
  conditions?: string | null;
  /** 信息来源（如"店铺官方群""店员告知"），null/缺省 = 待核实 */
  source?: string | null;
  /** 最近一次核实日期（YYYY-MM-DD），null/缺省 = 待核实 */
  verifiedAt?: string | null;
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



export const PROMO_DAY_ORDER: Promotion['dayGroup'][] = ['周一', '周二', '周三', '周四', '周五', '周末', '每月'];

