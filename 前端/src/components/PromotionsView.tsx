import { useState } from 'react';
import { CalendarOff } from 'lucide-react';
import { useAppData } from '../contexts/DataContext';
import type { Promotion } from '../data';
import { promoTrustLine, fmtDateCN } from '../trust';
import EmptyState from './EmptyState';

const DAY_ORDER: Promotion['dayGroup'][] = ['周一', '周二', '周三', '周四', '周五', '周末', '每月'];

/** 薅羊毛日历 · 独立页：按星期分栏的品牌优惠 */
export default function PromotionsView({ onOpenFeedback }: { onOpenFeedback?: () => void }) {
  const { promotions, promoDayOrder } = useAppData();
  const [day, setDay] = useState<Promotion['dayGroup'] | 'all'>('all');
  const [expandedAll, setExpandedAll] = useState(false);

  const visibleDays = (day === 'all' ? promoDayOrder : [day])
    .filter((dg) => promotions.some((p) => p.dayGroup === dg));
  const shownDays = day === 'all' && !expandedAll ? visibleDays.slice(0, 3) : visibleDays;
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
          <EmptyState
            icon={<CalendarOff size={22} strokeWidth={1.6} />}
            title={promotions.length === 0 ? '还没有收录任何优惠' : '这一天暂时没有收录的优惠'}
            hint="如果你知道这家店今天有活动，欢迎告诉我们"
            action={onOpenFeedback ? { label: '去提交优惠情报', onClick: onOpenFeedback } : undefined}
          />
        ) : (
          <div className="promo-grid">
            {shownDays.map((dg) => {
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
                        <div className="promo-trust">
                          {p.validUntil && <span>有效期至 {fmtDateCN(p.validUntil)}</span>}
                          {p.conditions && <span>条件：{p.conditions}</span>}
                          <span className="promo-trust-src">{promoTrustLine(p)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        )}
        {day === 'all' && !expandedAll && visibleDays.length > shownDays.length && (
          <button className="btn-ghost promo-expand" onClick={() => setExpandedAll(true)}>
            展开其余 {visibleDays.length - shownDays.length} 天 ↓
          </button>
        )}
        <footer className="page-footer"><p>优惠信息可能变动，以商家当日规则为准</p></footer>
      </main>
    </div>
  );
}
