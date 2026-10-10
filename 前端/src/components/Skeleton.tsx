/** 全站加载骨架屏：按路由类型区分首页 / 列表两种版式，替代白屏与转圈 */
export default function AppSkeleton({ page }: { page: string }) {
  const isHome = page === 'home';
  return (
    <div className="app-shell" aria-busy="true" aria-label="加载中">
      <aside className="sidebar skl-sidebar">
        <div className="skl skl-logo" />
        {[0, 1, 2, 3].map(i => <div key={i} className="skl skl-nav-item" style={{ animationDelay: `${i * 0.08}s` }} />)}
      </aside>
      <main className="app">
        <div className={isHome ? 'skeleton-page skeleton-home' : 'skeleton-page skeleton-list'}>
          {isHome ? (
            <>
              <div className="skl skl-kicker" />
              <div className="skl skl-title" />
              <div className="skl skl-title short" />
              <div className="skl-stats">
                {[0, 1, 2].map(i => <div key={i} className="skl skl-stat" />)}
              </div>
              <div className="skl skl-btn-row">
                <div className="skl skl-btn" />
                <div className="skl skl-btn ghost" />
              </div>
              <div className="skl skl-card" />
            </>
          ) : (
            <>
              <div className="skl skl-kicker" />
              <div className="skl skl-title" />
              <div className="skl skl-sub" />
              <div className="skl-grid">
                {[0, 1, 2, 3, 4, 5].map(i => <div key={i} className="skl skl-card" style={{ animationDelay: `${i * 0.06}s` }} />)}
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
