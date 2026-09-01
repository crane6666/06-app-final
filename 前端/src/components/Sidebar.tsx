import { House, Compass, DoorOpen, TicketPercent, SunMoon } from 'lucide-react';
import { NAV_ITEMS, type Page } from '../nav';
import { useTheme } from '../hooks/useTheme';

const ICONS = { home: House, gates: DoorOpen, explore: Compass, promotions: TicketPercent } as const;

/**
 * 全局导航：桌面端左侧竖排边栏（印刷目录风），移动端（≤860px）自动变为底部标签栏。
 */
export default function Sidebar({ page, onNavigate }: { page: Page; onNavigate: (p: Page) => void }) {
  const { isGlass, toggleTheme } = useTheme();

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
            const Icon = ICONS[item.id as keyof typeof ICONS];
            return (
              <button
                key={item.id}
                className={`side-item ${page === item.id || (page === 'gateDetail' && item.id === 'gates') ? 'active' : ''}`}
                onClick={() => onNavigate(item.id)}
              >
                <Icon size={15} strokeWidth={1.8} />
                <span className="si-label">{item.label}</span>
                <span className="si-num">{item.num}</span>
              </button>
            );
          })}
        </nav>

        <div className="side-foot">
          <button className="side-theme" onClick={toggleTheme}>
            <SunMoon size={14} strokeWidth={1.8} />
            <span>{isGlass ? '夜印 · 掌灯' : '纸面 · 白昼'}</span>
          </button>
          <p className="side-note">实地走访 · 持续更新</p>
        </div>
      </aside>

      {/* 移动端底部标签栏 */}
      <nav className="bottom-bar">
        {NAV_ITEMS.map((item) => {
          const Icon = ICONS[item.id as keyof typeof ICONS];
          return (
            <button
              key={item.id}
              className={`bb-item ${page === item.id || (page === 'gateDetail' && item.id === 'gates') ? 'active' : ''}`}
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
