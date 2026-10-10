/** 顶层导航定义（侧边栏 / 移动端底部标签栏共用） */
export type Page = 'home' | 'manual' | 'xiaoshi' | 'gateDetail' | 'mine' | 'favorites' | 'recommend' | 'wishlist' | 'feedback' | 'settings' | 'notfound';

export interface NavItem {
  id: Page;
  label: string;
  /** 印刷目录风格的编号字 */
  num: string;
}

/** 主导航（侧边栏主分组 / 移动端底部标签栏） */
export const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: '今日', num: '壹' },
  { id: 'manual', label: '指南', num: '贰' },
  { id: 'mine', label: '我的', num: '叁' },
  { id: 'xiaoshi', label: '燕小食', num: '肆' },
];

/** 「我的」分组：个人向栏目（仅侧边栏直接展示；移动端经「我的」聚合页进入） */
export interface MineItem {
  id: 'favorites' | 'recommend' | 'wishlist';
  label: string;
  desc: string;
}

export const MINE_ITEMS: MineItem[] = [
  { id: 'favorites', label: '爱吃', desc: '我收藏的店铺' },
  { id: 'recommend', label: '我来推荐', desc: '把好吃的分享给大家' },
  { id: 'wishlist', label: '想去清单', desc: '记下来，慢慢去逛' },
];
