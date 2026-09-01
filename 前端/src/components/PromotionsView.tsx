import { useState } from 'react';
import { useAppData } from '../contexts/DataContext';
import type { Promotion } from '../data';

const DAY_ORDER: Promotion['dayGroup'][] = ['周一', '周二', '周三', '周四', '周五', '周末', '每月'];

/** 薅羊毛日历 · 独立页：按星期分栏的品牌优惠 */
export default function PromotionsView() {
  const { promotions, promoDayOrder } = useAppData();
  const [day, setDay] = useState<Promotion['dayGroup'] | 'all'>('all');

  const visibleDays = day === 'all' ? promoDayOrder : [day];
  const count = day === 'all' ? promotions.length : promotions.filter((p) => p.dayGroup === day).length;

  return (
    <div className="promo-page">
      <header className="promo-header">
        <div className="masthead-kicker">薅羊毛日历 · 按日子吃更划算</div>
        <h1 className="promo-title">品牌优惠一览</h1>
        <p className="promo-sub">共收录 {promotions.length} 条品牌优惠，来自同学们的持续整理</p>

        {/* 星期筛选 */}
        <div className="detail-filters promo-day-filter">
          <button className={`df-btn ${day === 'all' ? 'active' : ''}`} onClick={() => setDay('all')}>全部</button>
          {DAY_ORDER.map((d) => (
            <button key={d} className={`df-btn ${day === d ? 'active' : ''}`} onClick={() => setDay(d)}>
              {d}<span className="pdf-count">{promotions.filter((p) => p.dayGroup === d).length}</span>
            </button>
          ))}
        </div>
      </header>

      <main className="promo-body">
        {count === 0 ? (
          <div className="empty">这一天暂无收录的优惠</div>
        ) : (
          <div className="promo-grid">
            {visibleDays.map((dg) => {
              const items = promotions.filter((p) => p.dayGroup === dg);
              if (items.length === 0) return null;
              return (
                <div key={dg} className="promo-day-card">
                  <div className="promo-day-title">{dg}<em>{items.length} 条</em></div>
                  {items.map((p, i) => (
                    <div key={`${p.brand}-${i}`} className="promo-item">
                      <div className="promo-text">
                        <span className="promo-brand">{p.brand}<em>{p.type}</em></span>
                        <span className="promo-deal">{p.deal}</span>
                        {p.note && <span className="promo-note">{p.note}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        )}
        <footer className="page-footer"><p>优惠信息可能变动，以商家当日规则为准</p></footer>
      </main>
    </div>
  );
}
