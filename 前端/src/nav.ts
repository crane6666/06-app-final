/** 顶层导航定义（侧边栏 / 移动端底部标签栏共用） */
export type Page = 'home' | 'gates' | 'explore' | 'promotions' | 'gateDetail';

export interface NavItem {
  id: Page;
  label: string;
  /** 印刷目录风格的编号字 */
  num: string;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: '首页', num: '壹' },
  { id: 'gates', label: '校门导览', num: '贰' },
  { id: 'explore', label: '探索周边', num: '叁' },
  { id: 'promotions', label: '薅羊毛日历', num: '肆' },
];
