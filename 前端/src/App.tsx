import { useState, useMemo, useCallback, useEffect } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, SearchX, Store } from 'lucide-react';
import {
  CATEGORIES, getCategoryColor, getCategoryName, getTotalShopCount,
} from './data';
import type { Gate, Shop, Building } from './data';
import { ThemeProvider } from './contexts/ThemeContext';
import { useIsMobile } from './hooks/useIsMobile';
import { useAppData } from './contexts/DataContext';
import { useAuth } from './contexts/AuthContext';
import {
  fetchComments as apiFetchComments,
  toggleFavorite as apiToggleFavorite,
  fetchMyFavorites as apiFetchMyFavorites,
  postComment as apiPostComment,
} from './api';
import SettingsView from './components/SettingsView';
import PromotionsView from './components/PromotionsView';
import Sidebar from './components/Sidebar';
import type { Page } from './nav';
import { applyRouteMeta, type ManualTab } from './seo';
import { relativeVerified, fmtMD } from './trust';
import VerifyBadge from './components/VerifyBadge';
import FeedbackView from './components/FeedbackView';
import EmptyState from './components/EmptyState';
import AppSkeleton from './components/Skeleton';
import ErrorView from './components/ErrorView';
import NotFoundView from './components/NotFoundView';
import ExploreView from './components/ExploreView';
import { FavoritesView, RecommendView, WishlistView, MineView } from './components/MineViews';
import WelcomeOnboarding from './components/WelcomeOnboarding';
import TodayView from './components/TodayView';
import './App.css';

/* ===== TYPES ===== */

/* ===== PAGE TRANSITION ===== */
const pageTransition = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -20 }, transition: { duration: 0.35, ease: 'easeInOut' as const } };

/* ===== 校门照片取景锚点 =====
   七号门照片上半几乎全是天空、校门主体在画面底部，background-position: center
   的 cover 裁切会把校门裁没；按张把可见区域往下锚（卡片与详情页头图共用） */
const GATE_IMG_POSITION = ['center', 'center', 'center', 'center', 'center', 'center', 'center 88%'];

/* ===== HISTORY 路由：每页有独立可分享 URL，支持浏览器前进/后退 =====
   部署时需把所有未知路径回退到 index.html（见 public/_redirects 与部署说明）
   /                今日（首页小组件桌面，原欢迎页；燕小食已并入）
   /manual/gates    指南 · 校门导览（ explore / promotions 同理）
   /gate/gate3      校门详情页 */
const MANUAL_TABS: ManualTab[] = ['gates', 'explore', 'promotions'];

interface RouteState { page: Page; tab: ManualTab; gateId: string | null }

function parsePath(pathname: string): RouteState {
  const parts = pathname.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
  if (parts[0] === 'manual') {
    const tab = MANUAL_TABS.includes(parts[1] as ManualTab) ? (parts[1] as ManualTab) : 'gates';
    return { page: 'manual', tab, gateId: null };
  }
  if (parts[0] === 'xiaoshi') return { page: 'xiaoshi', tab: 'gates', gateId: null };
  if (parts[0] === 'mine') return { page: 'mine', tab: 'gates', gateId: null };
  if (parts[0] === 'favorites') return { page: 'favorites', tab: 'gates', gateId: null };
  if (parts[0] === 'recommend') return { page: 'recommend', tab: 'gates', gateId: null };
  if (parts[0] === 'wishlist') return { page: 'wishlist', tab: 'gates', gateId: null };
  if (parts[0] === 'feedback') return { page: 'feedback', tab: 'gates', gateId: null };
  if (parts[0] === 'settings') return { page: 'settings', tab: 'gates', gateId: null };
  if (parts[0] === 'gate' && parts[1]) return { page: 'gateDetail', tab: 'gates', gateId: parts[1] };
  if (parts.length === 0) return { page: 'home', tab: 'gates', gateId: null };
  return { page: 'notfound', tab: 'gates', gateId: null };
}

/* ===== MAIN APP ===== */
export default function App() {
  const isMobile = useIsMobile();
  const { gates, promotions, loading, error, refetch } = useAppData();
  const [page, setPage] = useState<Page>(() => parsePath(window.location.pathname).page);
  const [manualTab, setManualTab] = useState<ManualTab>(() => parsePath(window.location.pathname).tab);
  const [selectedGateId, setSelectedGateId] = useState<string | null>(() => parsePath(window.location.pathname).gateId);
  const [selectedShop, setSelectedShop] = useState<{ shop: Shop; gateName: string; building?: string; floor?: string; location: string } | null>(null);
  const [exploreGate, setExploreGate] = useState<Gate | null>(null);
  const [exploreBuilding, setExploreBuilding] = useState<Building | null>(null);

  // 浏览器前进/后退（popstate）& 直接粘贴链接：统一由 applyRoute 落地状态
  const applyRoute = useCallback(() => {
    const r = parsePath(window.location.pathname);
    setPage(r.page);
    setManualTab(r.tab);
    setSelectedGateId(r.gateId);
    window.scrollTo(0, 0);
  }, []);
  useEffect(() => {
    window.addEventListener('popstate', applyRoute);
    return () => window.removeEventListener('popstate', applyRoute);
  }, [applyRoute]);

  // 导航只写 history，状态由 applyRoute 统一落地（单一事实源）
  const nav = useCallback((path: string) => {
    const target = path === '' ? '/' : path;
    if (window.location.pathname === target) {
      window.scrollTo(0, 0);
      return;
    }
    window.history.pushState({}, '', target);
    applyRoute();
  }, [applyRoute]);
  const goTo = useCallback((p: Page) => { nav(p === 'home' ? '/' : `/${p}`); }, [nav]);
  const goToGate = useCallback((gate: Gate) => { nav(`/gate/${gate.id}`); }, [nav]);
  const goToManual = useCallback((tab: ManualTab = 'gates') => { nav(`/manual/${tab}`); }, [nav]);
  const openShop = useCallback((shop: Shop, gateName: string, building?: string, floor?: string, location = '校内') => {
    setSelectedShop({ shop, gateName, building, floor, location });
  }, []);
  const locateOnSchema = useCallback((gate: Gate, building?: Building) => {
    setExploreGate(gate);
    setExploreBuilding(building ?? null);
    nav('/manual/explore');
  }, [nav]);

  // 校门数据可能异步到达（静态 JSON / API），按 id 对齐当前选中校门
  const activeGate = useMemo(
    () => gates.find(g => g.id === selectedGateId) ?? null,
    [gates, selectedGateId]
  );

  // 每个路由动态注入独立的 title / description / OG 标签（内容取自当前数据）
  useEffect(() => {
    applyRouteMeta({ page, tab: manualTab, gateId: selectedGateId, gates, promotions });
  }, [page, manualTab, selectedGateId, gates, promotions]);

  // 空闲时预载校门照片，避免首次进入指南页时卡片图片陆续到达造成闪烁
  useEffect(() => {
    const t = window.setTimeout(() => {
      for (let i = 1; i <= 7; i++) {
        const img = new Image();
        img.src = `/images/gate${i}.jpg`;
      }
    }, 1200);
    return () => window.clearTimeout(t);
  }, []);

  if (loading && gates.length === 0) {
    return <AppSkeleton page={page} />;
  }

  if (error && gates.length === 0) {
    return <ErrorView onRetry={refetch} isRetrying={loading} />;
  }

  return (
    <MotionConfig reducedMotion={isMobile ? 'always' : 'never'}>
      <div className="app-shell">
        <Sidebar page={page} onNavigate={goTo} onOpenSettings={() => goTo('settings')} />
        <main className="app">
          <AnimatePresence mode="wait">
            {page === 'home' && (
              <motion.div key="home" {...pageTransition}>
                <TodayView onOpenManual={() => goToManual('gates')} onPromotions={() => goToManual('promotions')} onOpenShop={openShop} />
              </motion.div>
            )}
            {page === 'manual' && (
              <motion.div key="manual" {...pageTransition}>
                <ManualView tab={manualTab} onTabChange={setManualTab} onSelectGate={goToGate} onOpenShop={openShop} onViewList={goToGate} onOpenFeedback={() => nav('/feedback')} exploreGate={exploreGate} exploreBuilding={exploreBuilding} />
              </motion.div>
            )}
            {page === 'mine' && (
              <motion.div key="mine" {...pageTransition}>
                <MineView onNavigate={(p) => goTo(p)} onOpenSettings={() => goTo('settings')} />
              </motion.div>
            )}
            {page === 'favorites' && (
              <motion.div key="favorites" {...pageTransition}>
                <FavoritesView onOpenShop={openShop} onOpenSettings={() => goTo('settings')} onBrowse={() => goTo('manual')} />
              </motion.div>
            )}
            {page === 'recommend' && (
              <motion.div key="recommend" {...pageTransition}>
                <RecommendView />
              </motion.div>
            )}
            {page === 'wishlist' && (
              <motion.div key="wishlist" {...pageTransition}>
                <WishlistView onOpenShop={openShop} />
              </motion.div>
            )}
            {page === 'feedback' && (
              <motion.div key="feedback" {...pageTransition}>
                <FeedbackView />
              </motion.div>
            )}
            {page === 'settings' && (
              <motion.div key="settings" {...pageTransition}>
                <SettingsView />
              </motion.div>
            )}
            {page === 'xiaoshi' && (
              <motion.div key="xiaoshi" {...pageTransition}>
                <XiaoshiView onOpenManual={() => goToManual('gates')} />
              </motion.div>
            )}
            {page === 'notfound' && (
              <motion.div key="notfound" {...pageTransition}>
                <NotFoundView onHome={() => goTo('home')} onManual={() => goToManual('gates')} onPromotions={() => goToManual('promotions')} />
              </motion.div>
            )}
            {page === 'gateDetail' && !activeGate && (
              <motion.div key="notfound-gate" {...pageTransition}>
                <NotFoundView onHome={() => goTo('home')} onManual={() => goToManual('gates')} onPromotions={() => goToManual('promotions')} />
              </motion.div>
            )}
            {page === 'gateDetail' && activeGate && (
              <motion.div key={'gateDetail-' + activeGate.id} {...pageTransition}>
                <GateDetailView gate={activeGate} onBack={() => goToManual('gates')} onOpenShop={openShop} onLocate={(b) => locateOnSchema(activeGate, b)} />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Shop Detail Modal - Global */}
          <AnimatePresence>
            {selectedShop && (
              <ShopModal data={selectedShop} onClose={() => setSelectedShop(null)} onOpenFeedback={() => { setSelectedShop(null); nav('/feedback'); }} />
            )}
          </AnimatePresence>

          {/* 全站纠错入口 */}
          <footer className="app-footer">
            <button className="app-footer-link" onClick={() => nav('/feedback')}>发现信息有误？我要纠错 · 提交新店 →</button>
            <p className="app-footer-note">数据由同学实地整理 · 核实日期见卡片标注</p>
          </footer>
        </main>

        {/* 首次进入引导：仅未登录游客 + 首次访问显示（?welcome=1 可强制触发） */}
        <WelcomeOnboarding />
      </div>
    </MotionConfig>
  );
}

/* ========== GATES VIEW ========== */
function GatesView({ onSelectGate }: { onSelectGate: (g: Gate) => void }) {
  const { gates: GATES } = useAppData();

  return (
    <div className="gates-page">
      {/* Header */}
      <header className="gates-header">
        <div className="masthead-kicker">第贰编 · 校门导览</div>
        <h1 className="gates-title">选择校门</h1>
        <p className="gates-subtitle">7个校门 · 点击探索每一个角落</p>
      </header>

      {/* Gate Cards */}
      <main className="gates-grid">
        {GATES.map((gate, i) => (
          <motion.button key={gate.id} className="gate-card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05, duration: 0.3 }} whileTap={{ scale: 0.99 }} onClick={() => onSelectGate(gate)}>
            <div className="gate-card-img" style={{ backgroundImage: `url(/images/gate${i + 1}.jpg)`, backgroundPosition: GATE_IMG_POSITION[i] ?? 'center' }}>
              <div className="gate-card-overlay" />
              <div className="gate-card-badge">{gate.number}号门</div>
            </div>
            <div className="gate-card-body">
              <div className="gate-card-header">
                <h2>{gate.name}</h2>
                <span className="campus-tag">{gate.campus}</span>
              </div>
              <p className="gate-card-loc">{gate.location}</p>
              <p className="gate-card-desc">{gate.description}</p>
              <div className="gate-card-stats">
                <span>{getTotalShopCount(gate)}家店铺</span>
                {gate.insideBuildings.length > 0 && <span>{gate.insideBuildings.length}个建筑</span>}
                {gate.outsideBuildings.length > 0 && <span>{gate.outsideBuildings.length}个商圈</span>}
              </div>
              <div className="gate-card-buildings">
                {[...gate.insideBuildings, ...gate.outsideBuildings].slice(0, 3).map(b => (
                  <span key={b.id} className="building-tag">{b.name}</span>
                ))}
                {[...gate.insideBuildings, ...gate.outsideBuildings].length > 3 && (
                  <span className="building-tag more">+{[...gate.insideBuildings, ...gate.outsideBuildings].length - 3}</span>
                )}
              </div>
              <p className="gate-card-link">查看详情 →</p>
            </div>
          </motion.button>
        ))}
      </main>

      <footer className="page-footer">
        <p>燕山大学周边生活指南 · 探索校园美食与生活</p>
      </footer>
    </div>
  );
}

/* ========== GATE DETAIL VIEW ========== */
function GateDetailView({ gate, onBack, onOpenShop, onLocate }: { gate: Gate; onBack: () => void; onOpenShop: (s: Shop, gn: string, b?: string, f?: string, l?: string) => void; onLocate?: (b: Building) => void }) {
  const { gates: GATES, searchAllShops } = useAppData();
  const [activeCat, setActiveCat] = useState('all');
  const [activeSection, setActiveSection] = useState<'inside' | 'outside'>('inside');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedBuildings, setExpandedBuildings] = useState<Record<string, boolean>>({});

  const toggleBuilding = (id: string) => setExpandedBuildings(p => ({ ...p, [id]: !p[id] }));

  const filterShops = (shops: Shop[]) => {
    if (activeCat === 'all' && !searchQuery) return shops;
    return shops.filter(s => (activeCat === 'all' || s.category === activeCat) && (!searchQuery || s.name.toLowerCase().includes(searchQuery.toLowerCase())));
  };

  const searchResults = useMemo(() => searchQuery ? searchAllShops(searchQuery).filter(r => r.gate.id === gate.id) : null, [searchQuery, gate.id]);

  const currentBuildings = activeSection === 'inside' ? gate.insideBuildings : gate.outsideBuildings;
  const currentSpots = activeSection === 'inside' ? gate.insideSpots : gate.outsideSpots;
  const visibleShopCount = currentBuildings.reduce((s, b) => s + b.floors.reduce((fs, f) => fs + filterShops(f.shops).length, 0), 0) + filterShops(currentSpots).length;

  // Get hero image index
  const gateIdx = GATES.findIndex(g => g.id === gate.id);
  const heroImg = ['/images/gate1.jpg', '/images/gate2.jpg', '/images/gate3.jpg', '/images/gate4.jpg', '/images/gate5.jpg', '/images/gate6.jpg', '/images/gate7.jpg'][gateIdx] || '/images/gate1.jpg';


  return (
    <div className="gate-detail-page">
      {/* Hero */}
      <div className="detail-hero" style={{ backgroundImage: `url(${heroImg})`, backgroundPosition: GATE_IMG_POSITION[gateIdx] ?? 'center' }}>
        <div className="detail-hero-overlay" />
        <div className="detail-hero-content">
          <button className="btn-back glass" onClick={onBack}>← 校门列表</button>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <div className="detail-hero-badge">{gate.number}号门</div>
            <h1 className="detail-hero-title">{gate.name}</h1>
            <p className="detail-hero-loc">{gate.location}</p>
            <p className="detail-hero-desc">{gate.description}</p>
          </motion.div>
        </div>
      </div>

      {/* Controls */}
      <div className="detail-controls">
        {/* Section Tabs */}
        <div className="detail-section-tabs">
          <button className={`detail-section-tab ${activeSection === 'inside' ? 'active' : ''}`} onClick={() => setActiveSection('inside')}>
            校内 <span className="d-tab-count">{gate.insideBuildings.reduce((s, b) => s + b.floors.reduce((fs, f) => fs + f.shops.length, 0), 0) + gate.insideSpots.length}</span>
          </button>
          <button className={`detail-section-tab ${activeSection === 'outside' ? 'active' : ''}`} onClick={() => setActiveSection('outside')}>
            校外 <span className="d-tab-count">{gate.outsideBuildings.reduce((s, b) => s + b.floors.reduce((fs, f) => fs + f.shops.length, 0), 0) + gate.outsideSpots.length}</span>
          </button>
        </div>

        {/* Search */}
        <div className="detail-search">
          <span className="ds-icon"><Search size={15} /></span>
          <input type="text" placeholder={`搜索${activeSection === 'inside' ? '校内' : '校外'}店铺...`} value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
          {searchQuery && <button className="ds-clear" aria-label="清除搜索" onClick={() => setSearchQuery('')}>✕</button>}
        </div>

        {/* Category Filters */}
        <div className="detail-filters">
          <button className={`df-btn ${activeCat === 'all' ? 'active' : ''}`} onClick={() => setActiveCat('all')}>全部</button>
          {CATEGORIES.map(c => (
            <button key={c.id} className={`df-btn ${activeCat === c.id ? 'active' : ''}`}
              style={activeCat === c.id ? { background: c.color, color: '#fff', borderColor: c.color } : {}}
              onClick={() => setActiveCat(c.id)}>
              <span className="cat-dot" style={{ '--cat-dot-color': activeCat === c.id ? '#fff' : c.color } as React.CSSProperties} /> {c.name}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <main className="detail-content">
        {searchQuery && searchResults ? (
          <div className="detail-search-results">
            <div className="dsr-header">
              <h3>"{searchQuery}"</h3>
              <span>{searchResults.length}家</span>
            </div>
            {searchResults.length === 0 ? (
              <EmptyState
                icon={<SearchX size={22} strokeWidth={1.6} />}
                title={`没找到和「${searchQuery}」相关的店`}
                hint="换个关键词试试，它可能在别的校门"
                action={{ label: '清除搜索', onClick: () => setSearchQuery('') }}
              />
            ) : (
              <div className="shop-grid">
                {searchResults.map((r, i) => (
                  <motion.button key={i} className="shop-card" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.02 }}
                    style={{ '--cat-color': getCategoryColor(r.shop.category) } as React.CSSProperties}
                    onClick={() => onOpenShop(r.shop, gate.name, r.building, r.floor, r.direction)}>
                    <span className="sc-name">{r.shop.name}</span>
                    <span className="sc-cat"><span className="cat-dot" style={{ '--cat-dot-color': getCategoryColor(r.shop.category) } as React.CSSProperties} /> {getCategoryName(r.shop.category)}</span>
                    {r.building && <span className="sc-loc">{r.building}</span>}
                    <VerifyBadge date={r.shop.lastVerifiedAt} />
                  </motion.button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="detail-section-label">
              <h3>{activeSection === 'inside' ? '校内方向' : '校外方向'}</h3>
              <span>{visibleShopCount} 家</span>
            </div>

            {visibleShopCount === 0 && !searchQuery && (
              <EmptyState
                icon={<Store size={22} strokeWidth={1.6} />}
                title={activeCat !== 'all' ? `这边暂时没有「${getCategoryName(activeCat)}」类店铺` : '这个方向暂时没有收录店铺'}
                hint="换个分类看看，或者去另一边逛逛"
                action={activeCat !== 'all'
                  ? { label: '清除筛选', onClick: () => setActiveCat('all') }
                  : { label: activeSection === 'inside' ? '看看校外方向' : '看看校内方向', onClick: () => setActiveSection(activeSection === 'inside' ? 'outside' : 'inside') }}
              />
            )}

            {currentBuildings.map(b => {
              const expanded = expandedBuildings[b.id] !== false;
              const hasVisible = b.floors.some(f => filterShops(f.shops).length > 0);
              if (!hasVisible) return null;
              return (
                <div key={b.id} className="detail-building" style={{ '--accent': b.accentColor } as React.CSSProperties}>
                  <div className="db-header" onClick={() => toggleBuilding(b.id)}>
                    <div className="db-info"><h3>{b.name}</h3><p>{b.description}</p></div>
                    {onLocate && (
                      <button className="db-locate" title="在示意图中查看" onClick={e => { e.stopPropagation(); onLocate && onLocate(b); }}>看位置</button>
                    )}
                    <span className="db-toggle">{expanded ? '▼' : '▶'}</span>
                  </div>
                  {expanded && (
                    <div className="db-body">
                      {b.floors.map(f => {
                        const filtered = filterShops(f.shops);
                        if (filtered.length === 0) return null;
                        return (
                          <div key={f.floor} className="db-floor">
                            <div className="floor-header">
                              <div className="floor-badge" style={{ background: f.color }}>{f.floor > 0 ? `${f.floor}F` : f.floor === 0 ? 'GF' : `B${Math.abs(f.floor)}`}</div>
                              <span className="floor-title">{f.floorName}</span>
                            </div>
                            <div className="shop-grid">
                              {filtered.map((s, idx) => (
                                <motion.button key={idx} className="shop-card"
                                  style={{ '--cat-color': getCategoryColor(s.category) } as React.CSSProperties}
                                  onClick={() => onOpenShop(s, gate.name, b.name, f.floorName, activeSection === 'inside' ? '校内' : '校外')}>
                                  <span className="sc-name">{s.name}</span>
                                  <span className="sc-cat"><span className="cat-dot" style={{ '--cat-dot-color': getCategoryColor(s.category) } as React.CSSProperties} /> {getCategoryName(s.category)}</span>
                                  <VerifyBadge date={s.lastVerifiedAt} />
                                </motion.button>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {filterShops(currentSpots).length > 0 && (
              <div className="detail-building">
                <div className="db-header no-toggle"><div className="db-info"><h3>其他地点</h3></div></div>
                <div className="db-body">
                  <div className="shop-grid">
                    {filterShops(currentSpots).map((s, i) => (
                      <motion.button key={i} className="shop-card"
                        style={{ '--cat-color': getCategoryColor(s.category) } as React.CSSProperties}
                        onClick={() => onOpenShop(s, gate.name, undefined, undefined, activeSection === 'inside' ? '校内' : '校外')}>
                        <span className="sc-name">{s.name}</span>
                        <span className="sc-cat"><span className="cat-dot" style={{ '--cat-dot-color': getCategoryColor(s.category) } as React.CSSProperties} /> {getCategoryName(s.category)}</span>
                        <VerifyBadge date={s.lastVerifiedAt} />
                      </motion.button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <footer className="page-footer"><p>燕山大学周边生活指南 · {gate.name}</p></footer>
    </div>
  );
}

/* ========== MANUAL VIEW（指南：校门导览 / 探索周边 / 薅羊毛） ========== */
function ManualView({ tab, onTabChange, onSelectGate, onOpenShop, onViewList, onOpenFeedback, exploreGate, exploreBuilding }: {
  tab: 'gates' | 'explore' | 'promotions';
  onTabChange: (t: 'gates' | 'explore' | 'promotions') => void;
  onSelectGate: (g: Gate) => void;
  onOpenShop: (s: Shop, gn: string, b?: string, f?: string, l?: string) => void;
  onViewList: (g: Gate) => void;
  onOpenFeedback?: () => void;
  exploreGate: Gate | null;
  exploreBuilding: Building | null;
}) {
  return (
    <div className="manual-page">
      <div className="manual-tabs detail-section-tabs">
        <button className={`detail-section-tab ${tab === 'gates' ? 'active' : ''}`} onClick={() => onTabChange('gates')}>校门导览</button>
        <button className={`detail-section-tab ${tab === 'explore' ? 'active' : ''}`} onClick={() => onTabChange('explore')}>探索周边</button>
        <button className={`detail-section-tab ${tab === 'promotions' ? 'active' : ''}`} onClick={() => onTabChange('promotions')}>薅羊毛</button>
      </div>
      {tab === 'gates' && <GatesView onSelectGate={onSelectGate} />}
      {tab === 'explore' && (
        <ExploreView
          key={`${exploreGate?.id ?? 'all'}-${exploreBuilding?.id ?? ''}`}
          onOpenShop={onOpenShop}
          onViewList={onViewList}
          initialGate={exploreGate}
          initialBuilding={exploreBuilding}
        />
      )}
      {tab === 'promotions' && <PromotionsView onOpenFeedback={onOpenFeedback} />}
    </div>
  );
}

/* ========== XIAOSHI VIEW（燕小食 · 本地 AI 助手，筹备中） ========== */
function XiaoshiView({ onOpenManual }: { onOpenManual: () => void }) {
  return (
    <div className="xiaoshi-page">
      <motion.div className="xiaoshi-card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="masthead-kicker">燕小食 · 本地 AI 助手</div>
        <div className="xiaoshi-seal">食</div>
        <h1 className="xiaoshi-title">燕小食</h1>
        <p className="xiaoshi-sub">
          一只正在长大的本地 AI。<br />
          以后「今天吃什么」「哪家店还开着」「优惠怎么用」，<br />
          都可以直接问它。
        </p>
        <div className="xiaoshi-input-mock">
          <span>问问燕小食，比如「东门有什么宵夜」…</span>
          <span className="xiaoshi-soon">筹备中</span>
        </div>
        <p className="xiaoshi-note">将在后续版本接入本地模型 · 无需联网也能使用</p>
        <button className="btn-ghost" style={{ marginTop: 22 }} onClick={onOpenManual}>先打开指南 →</button>
      </motion.div>
      <footer className="page-footer"><p>燕山大学周边生活指南 · 燕小食</p></footer>
    </div>
  );
}

/* ========== APP WITH THEME ========== */
export function AppWithTheme({ forceTheme }: { forceTheme?: 'classic' | 'glass' }) {
  return (
    <ThemeProvider forceTheme={forceTheme}>
      <App />
    </ThemeProvider>
  );
}

/* ========== SHOP MODAL ========== */
function ShopModal({ data, onClose, onOpenFeedback }: { data: { shop: Shop; gateName: string; building?: string; floor?: string; location: string }; onClose: () => void; onOpenFeedback?: () => void }) {
  const { shop, gateName, building, floor, location } = data;
  const color = getCategoryColor(shop.category);
  const verify = relativeVerified(shop.lastVerifiedAt);
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // 收藏状态（仅 API 数据 + 已登录时可用）
  const { data: favoriteIds } = useQuery({
    queryKey: ['favorites'],
    queryFn: apiFetchMyFavorites,
    enabled: Boolean(user && shop.id),
  });
  const isFavorite = Boolean(shop.id && favoriteIds?.includes(shop.id));

  const favoriteMutation = useMutation({
    mutationFn: (poiId: string) => apiToggleFavorite(poiId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['favorites'] }),
  });

  // 评论
  const { data: comments, isLoading: commentsLoading } = useQuery({
    queryKey: ['comments', shop.id],
    queryFn: () => apiFetchComments(shop.id!),
    enabled: Boolean(shop.id),
  });

  const [commentText, setCommentText] = useState('');
  const [commentRating, setCommentRating] = useState(5);
  const commentMutation = useMutation({
    mutationFn: () => apiPostComment(shop.id!, commentText.trim(), commentRating),
    onSuccess: () => {
      setCommentText('');
      queryClient.invalidateQueries({ queryKey: ['comments', shop.id] });
    },
  });

  // Esc 关闭弹窗
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <motion.div className="modal-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div className="modal-content" role="dialog" aria-modal="true" aria-label={shop.name} initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 28, stiffness: 300 }} onClick={e => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="关闭详情">✕</button>

        <div className={`modal-hero${shop.photo ? ' has-photo' : ''}`} style={shop.photo
          ? { backgroundImage: `linear-gradient(rgba(0,0,0,0.05), rgba(0,0,0,0.45)), url(${shop.photo})` }
          : { background: `linear-gradient(135deg, ${color}, ${color}dd)` }}>
          <h2>{shop.name}</h2>
          <span className="modal-cat">{getCategoryName(shop.category)}</span>
          {shop.id && (
            <button
              className={`modal-fav-btn ${isFavorite ? 'active' : ''}`}
              onClick={() => user ? favoriteMutation.mutate(shop.id!) : undefined}
              title={user ? (isFavorite ? '取消收藏' : '收藏') : '登录后可收藏'}
            >
              {isFavorite ? '♥ 已收藏' : '♡ 收藏'}
            </button>
          )}
        </div>

        <div className="modal-body">
          {shop.tags && shop.tags.length > 0 && (
            <div className="modal-tags">{shop.tags.map((t, i) => <span key={i} className="modal-tag">{t}</span>)}</div>
          )}

          <div className="modal-loc-grid">
            <div className="loc-cell"><div><label>校门</label><p>{gateName}</p></div></div>
            {building && <div className="loc-cell"><div><label>建筑</label><p>{building}</p></div></div>}
            {floor && <div className="loc-cell"><div><label>楼层</label><p>{floor}</p></div></div>}
            <div className="loc-cell"><div><label>位置</label><p>{location}</p></div></div>
            {shop.price && <div className="loc-cell"><div><label>人均</label><p>{shop.price}</p></div></div>}
            {shop.source && <div className="loc-cell"><div><label>信息来源</label><p>{shop.source}</p></div></div>}
            <div className="loc-cell"><div><label>最近核实</label><p className={verify.stale ? 'verify-stale' : ''}>{verify.unknown ? '待核实' : `${verify.text}（${fmtMD(shop.lastVerifiedAt!)}）`}</p></div></div>
          </div>

          <div className="modal-card">
            <h4>简介</h4>
            <p>{shop.description?.trim() ? shop.description : '这家店还没有简介——知道它的故事，欢迎来补充'}</p>
          </div>

          <div className="modal-card recommend" style={{ '--cat-color': color } as React.CSSProperties}>
            <h4>推荐理由</h4>
            <p>{shop.recommend?.trim() ? shop.recommend : '还没有推荐理由，吃过觉得好就来写一条'}</p>
          </div>

          {onOpenFeedback && (
            <button className="modal-feedback-link" onClick={onOpenFeedback}>这家店的信息有误？我要纠错 / 提交新店 →</button>
          )}

          {/* 评论与收藏（需要 API 数据） */}
          {shop.id ? (
            <div className="modal-card modal-comments">
              <h4>同学评论 {comments ? `(${comments.length})` : ''}</h4>
              {user ? (
                <div className="comment-composer">
                  <div className="comment-rating">
                    {[1, 2, 3, 4, 5].map(n => (
                      <button key={n} className={n <= commentRating ? 'on' : ''} onClick={() => setCommentRating(n)}>{n <= commentRating ? '★' : '☆'}</button>
                    ))}
                  </div>
                  <textarea
                    value={commentText}
                    placeholder="说说你的真实体验…"
                    rows={2}
                    onChange={e => setCommentText(e.target.value)}
                  />
                  <button
                    className="comment-submit"
                    disabled={!commentText.trim() || commentMutation.isPending}
                    onClick={() => commentMutation.mutate()}
                  >
                    {commentMutation.isPending ? '发布中…' : '发布'}
                  </button>
                  {commentMutation.isError && <p className="comment-error">发布失败：{(commentMutation.error as Error).message}</p>}
                </div>
              ) : (
                <p className="comment-login-hint">登录后可以评论和收藏这家店（见右下角设置面板）</p>
              )}
              {commentsLoading && <p className="comment-login-hint">评论加载中…</p>}
              {comments && comments.length === 0 && !commentsLoading && <p className="comment-login-hint">还没有评论，来抢第一楼</p>}
              {comments && comments.length > 0 && (
                <ul className="comment-list">
                  {comments.map(c => (
                    <li key={c.id} className="comment-item">
                      <div className="comment-head">
                        <span className="comment-author">{c.user.name || '匿名同学'}</span>
                        {c.rating != null && <span className="comment-stars">{'★'.repeat(c.rating)}{'☆'.repeat(5 - c.rating)}</span>}
                      </div>
                      <p className="comment-content">{c.content}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <div className="modal-card">
              <h4>💬 同学评论</h4>
              <p className="comment-login-hint">当前为离线数据，连接后端后可查看评论与收藏</p>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
