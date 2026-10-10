import { House, BookOpen, CircleUserRound, Bot, Heart, Megaphone, ListChecks, Settings } from 'lucide-react';
import { NAV_ITEMS, MINE_ITEMS, type Page } from '../nav';

const MAIN_ICONS = { home: House, manual: BookOpen, mine: CircleUserRound, xiaoshi: Bot } as const;
const MINE_ICONS = { favorites: Heart, recommend: Megaphone, wishlist: ListChecks } as const;

/**
 * 全局导航：桌面端左侧竖排边栏（印刷目录风），移动端（≤860px）自动变为底部标签栏。
 * 桌面边栏分两组：主导航 + 「我的」个人栏目（设置直接唤起设置面板）。
 */
export default function Sidebar({ page, onNavigate, onOpenSettings }: { page: Page; onNavigate: (p: Page) => void; onOpenSettings: () => void }) {

  return (
    <>
      {/* 桌面侧边栏 */}
      <aside className="side-nav">
        <div className="side-brand">
          <div className="brand-seal">燕</div>
          <div className="brand-name">燕大生活指南</div>
          <div className="brand-sub">YSU CAMPUS GUIDE</div>
        </div>

        <nav className="side-group">
          {NAV_ITEMS.map((item) => {
            const Icon = MAIN_ICONS[item.id as keyof typeof MAIN_ICONS];
            return (
              <button
                key={item.id}
                className={`side-item ${page === item.id || (page === 'gateDetail' && item.id === 'manual') ? 'active' : ''}`}
                onClick={() => onNavigate(item.id)}
              >
                <Icon size={15} strokeWidth={1.8} />
                <span className="si-label">{item.label}</span>
                <span className="si-num">{item.num}</span>
              </button>
            );
          })}
        </nav>

        <div className="side-group-label">我的</div>
        <nav className="side-group">
          {MINE_ITEMS.map((item) => {
            const Icon = MINE_ICONS[item.id as keyof typeof MINE_ICONS];
            return (
              <button
                key={item.id}
                className={`side-item ${page === item.id ? 'active' : ''}`}
                onClick={() => onNavigate(item.id)}
              >
                <Icon size={15} strokeWidth={1.8} />
                <span className="si-label">{item.label}</span>
              </button>
            );
          })}
          <button className="side-item" onClick={onOpenSettings}>
            <Settings size={15} strokeWidth={1.8} />
            <span className="si-label">设置</span>
          </button>
        </nav>

        <div className="side-foot">
          <p className="side-note">实地走访 · 持续更新</p>
        </div>
      </aside>

      {/* 移动端底部标签栏 */}
      <nav className="bottom-bar">
        {NAV_ITEMS.map((item) => {
          const Icon = MAIN_ICONS[item.id as keyof typeof MAIN_ICONS];
          return (
            <button
              key={item.id}
              className={`bb-item ${page === item.id || (page === 'gateDetail' && item.id === 'manual') || (['favorites', 'recommend', 'wishlist'].includes(page) && item.id === 'mine') ? 'active' : ''}`}
              onClick={() => onNavigate(item.id)}
            >
              <Icon size={19} strokeWidth={1.8} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
