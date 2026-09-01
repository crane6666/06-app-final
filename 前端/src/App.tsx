import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { AnimatePresence, MotionConfig, motion, useAnimation, type PanInfo } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, List, Map as MapIcon } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  CATEGORIES, getCategoryColor, getCategoryName, getTotalShopCount,
} from './data';
import type { Gate, Shop, Building, Floor } from './data';
import { ThemeProvider } from './contexts/ThemeContext';
import { useTheme } from './hooks/useTheme';
import { useIsMobile } from './hooks/useIsMobile';
import { useAppData } from './contexts/DataContext';
import { useAuth } from './contexts/AuthContext';
import {
  fetchComments as apiFetchComments,
  toggleFavorite as apiToggleFavorite,
  fetchMyFavorites as apiFetchMyFavorites,
  postComment as apiPostComment,
} from './api';
import SettingsPanel from './components/SettingsPanel';
import './App.css';

import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
const DefaultIcon = L.icon({ iconUrl: markerIcon, shadowUrl: markerShadow, iconSize: [25, 41], iconAnchor: [12, 41] });
L.Marker.prototype.options.icon = DefaultIcon;

const GATE_COLORS = ['#4f46e5', '#e11d48', '#0d9488', '#7c3aed', '#d97706', '#dc2626', '#16a34a'];

/* ===== TYPES ===== */
type Page = 'welcome' | 'gates' | 'gateDetail';
type ViewMode = 'list' | 'map';

/* ===== 数据工具（替代 data.ts 中绑定静态 GATES 的函数） ===== */
function grandTotalShops(gates: Gate[]): number {
  return gates.reduce((sum, g) => sum + getTotalShopCount(g), 0);
}

/** 所有带坐标的店铺（用于地图店铺级打点），与 data.ts 的 getAllShopMarkers 逻辑一致 */
function shopMarkersOf(gates: Gate[]) {
  const markers: { lat: number; lng: number; shop: Shop; gate: Gate; building: Building }[] = [];
  gates.forEach((g) => {
    [...g.insideBuildings, ...g.outsideBuildings].forEach((b) => {
      b.floors.forEach((f) => f.shops.forEach((s) => {
        if (s.lat !== undefined && s.lng !== undefined) markers.push({ lat: s.lat, lng: s.lng, shop: s, gate: g, building: b });
      }));
    });
  });
  return markers;
}

/* ===== PAGE TRANSITION ===== */
const pageTransition = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -20 }, transition: { duration: 0.35, ease: 'easeInOut' as const } };

/* ===== MAIN APP ===== */
export default function App() {
  const isMobile = useIsMobile();
  const { gates, loading } = useAppData();
  const [page, setPage] = useState<Page>('welcome');
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [selectedGate, setSelectedGate] = useState<Gate | null>(null);
  const [selectedShop, setSelectedShop] = useState<{ shop: Shop; gateName: string; building?: string; floor?: string; location: string } | null>(null);
  const [focusBuilding, setFocusBuilding] = useState<Building | null>(null);

  // Navigation helpers
  const goToGates = () => { setPage('gates'); setViewMode('list'); };
  const goToGate = (gate: Gate) => { setSelectedGate(gate); setPage('gateDetail'); setViewMode('list'); window.scrollTo(0, 0); };
  const goBack = () => { if (page === 'gateDetail') { setPage('gates'); setSelectedGate(null); } else if (page === 'gates') { setPage('welcome'); } };
  const openShop = (shop: Shop, gateName: string, building?: string, floor?: string, location = '校内') => { setSelectedShop({ shop, gateName, building, floor, location }); };

  // selectedGate 在 API 数据加载后可能失效（静态 → API 切换），按 id 重新对齐
  const activeGate = useMemo(
    () => gates.find(g => g.id === selectedGate?.id) ?? null,
    [gates, selectedGate]
  );

  if (loading && gates.length === 0) {
    return (
      <div className="app-loading">
        <div className="app-loading-spinner" />
        <p>正在加载燕大生活指南…</p>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion={isMobile ? 'always' : 'never'}>
      <div className="app">
        <AnimatePresence mode="wait">
          {page === 'welcome' && (
            <motion.div key="welcome" {...pageTransition}>
              <WelcomeView onStart={goToGates} onSelectGate={goToGate} viewMode={viewMode} onToggleView={() => setViewMode(vm => vm === 'list' ? 'map' : 'list')} onOpenShop={openShop} />
            </motion.div>
          )}
          {page === 'gates' && (
            <motion.div key="gates" {...pageTransition}>
              <GatesView onBack={goBack} onSelectGate={goToGate} viewMode={viewMode} onToggleView={() => setViewMode(vm => vm === 'list' ? 'map' : 'list')} onOpenShop={openShop} />
            </motion.div>
          )}
          {page === 'gateDetail' && activeGate && (
            <motion.div key="gateDetail" {...pageTransition}>
              <GateDetailView gate={activeGate} onBack={goBack} onOpenShop={openShop} viewMode={viewMode}
                onToggleView={() => { setFocusBuilding(null); setViewMode(vm => vm === 'list' ? 'map' : 'list'); }}
                onLocateOnMap={(b) => { setFocusBuilding(b ?? null); setViewMode('map'); }}
                mapFocusBuilding={focusBuilding} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Shop Detail Modal - Global */}
        <AnimatePresence>
          {selectedShop && (
            <ShopModal data={selectedShop} onClose={() => setSelectedShop(null)} />
          )}
        </AnimatePresence>

        {/* Settings Panel - Global */}
        <SettingsPanel />
      </div>
    </MotionConfig>
  );
}

/* ========== WELCOME VIEW ========== */
function WelcomeView({ onStart, onSelectGate, viewMode, onToggleView, onOpenShop }: { onStart: () => void; onSelectGate: (g: Gate) => void; viewMode: ViewMode; onToggleView: () => void; onOpenShop: (s: Shop, gn: string, b?: string, f?: string, l?: string) => void }) {
  const { gates: GATES, promotions: PROMOTIONS, promoDayOrder: PROMO_DAY_ORDER, source } = useAppData();
  if (viewMode === 'map') return <MapView onToggleView={onToggleView} onOpenShop={onOpenShop} onViewList={onSelectGate} />;

  const stats = [
    { emoji: '🚪', value: GATES.length, label: '校门' },
    { emoji: '🏪', value: grandTotalShops(GATES), label: '店铺' },
    { emoji: '📋', value: 5, label: '分类' },
  ];

  return (
    <div className="welcome-page">
      <div className="welcome-bg-gradient" />
      <div className="welcome-bg-pattern" />

      <div className="welcome-content">
        {/* Mode Switcher */}
        <div className="mode-bar">
          <button className="mode-btn active"><List size={14} style={{ verticalAlign: -2, marginRight: 6 }} />列表</button>
          <button className="mode-btn" onClick={onToggleView}><MapIcon size={14} style={{ verticalAlign: -2, marginRight: 6 }} />地图</button>
        </div>

        {/* Hero */}
        <motion.div className="welcome-hero" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.5 }}>
          <div className="welcome-badge">燕山大学 · 生活指南</div>
          <h1 className="welcome-title">
            探索校园周边的<br /><span className="gradient-text">每一个角落</span>
          </h1>
          <p className="welcome-subtitle">7个校门 · {grandTotalShops(GATES)}家真实店铺推荐 · 从食堂档口到商圈美食{source === 'api' ? '' : '（离线数据）'}</p>
        </motion.div>

        {/* Stats */}
        <motion.div className="welcome-stats" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.4 }}>
          {stats.map((s, i) => (
            <div key={i} className="stat-card">
              <span className="stat-value">{s.value}</span>
              <span className="stat-label">{s.label}</span>
            </div>
          ))}
        </motion.div>

        {/* Gate Chips */}
        <motion.div className="welcome-gates-section" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45, duration: 0.4 }}>
          <h3 className="section-title">7个校门全覆盖</h3>
          <div className="gate-chips">
            {GATES.map((gate, i) => (
              <button key={gate.id} className="gate-chip" onClick={() => onSelectGate(gate)}>
                <span className="chip-num" style={{ background: GATE_COLORS[i] }}>{gate.number}</span>
                <span className="chip-name">{gate.shortName}</span>
              </button>
            ))}
          </div>
        </motion.div>

        {/* CTA */}
        <motion.div className="welcome-cta" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8, duration: 0.4 }}>
          <motion.button className="btn-primary" whileTap={{ scale: 0.98 }} onClick={onStart}>
            开始探索 <span>→</span>
          </motion.button>
          <p className="hint">点击按钮浏览全校门生活指南</p>
        </motion.div>

        {/* 薅羊毛日历（调研数据 65-127） */}
        <motion.div className="welcome-gates-section" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1, duration: 0.4 }}>
          <h3 className="section-title">薅羊毛日历</h3>
          <p style={{ fontSize: 13, color: '#888', marginTop: -4, marginBottom: 12 }}>按星期整理的品牌优惠活动，照着日子吃更划算</p>
          <div className="promo-grid">
            {PROMO_DAY_ORDER.map(day => (
              <div key={day} className="promo-day-card">
                <div className="promo-day-title">{day}</div>
                {PROMOTIONS.filter(p => p.dayGroup === day).map((p, i) => (
                  <div key={`${p.brand}-${i}`} className="promo-item">
                    <div className="promo-text">
                      <span className="promo-brand">{p.brand}<em>{p.type}</em></span>
                      <span className="promo-deal">{p.deal}</span>
                      {p.note && <span className="promo-note">{p.note}</span>}
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </motion.div>

        <footer className="page-footer">
          <p>燕山大学周边生活指南 · 探索校园美食与生活</p>
        </footer>
      </div>
    </div>
  );
}

/* ========== GATES VIEW ========== */
function GatesView({ onBack, onSelectGate, viewMode, onToggleView, onOpenShop }: { onBack: () => void; onSelectGate: (g: Gate) => void; viewMode: ViewMode; onToggleView: () => void; onOpenShop: (s: Shop, gn: string, b?: string, f?: string, l?: string) => void }) {
  const { gates: GATES } = useAppData();
  if (viewMode === 'map') return <MapView onToggleView={onToggleView} onOpenShop={onOpenShop} onViewList={onSelectGate} />;

  return (
    <div className="gates-page">
      {/* Header */}
      <header className="gates-header">
        <button className="btn-back" onClick={onBack}>← 返回</button>
        <h1 className="gates-title">选择校门</h1>
        <p className="gates-subtitle">7个校门 · 点击探索每一个角落</p>
        {/* Mode Switcher */}
        <div className="mode-bar compact">
          <button className="mode-btn active"><List size={14} style={{ verticalAlign: -2, marginRight: 6 }} />列表</button>
          <button className="mode-btn" onClick={onToggleView}><MapIcon size={14} style={{ verticalAlign: -2, marginRight: 6 }} />地图</button>
        </div>
      </header>

      {/* Gate Cards */}
      <main className="gates-grid">
        {GATES.map((gate, i) => (
          <motion.button key={gate.id} className="gate-card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05, duration: 0.3 }} whileTap={{ scale: 0.99 }} onClick={() => onSelectGate(gate)}>
            <div className="gate-card-img" style={{ backgroundImage: `url(/images/gate${i === 0 ? '1' : i === 1 ? '2' : i === 2 ? '3' : i === 3 ? '4' : i === 4 ? '5' : i === 5 ? '6' : '7'}.jpg)` }}>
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
                <span>{gate.insideBuildings.length}个建筑</span>
                <span>{gate.outsideBuildings.length}个商圈</span>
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
function GateDetailView({ gate, onBack, onOpenShop, viewMode, onToggleView, onLocateOnMap, mapFocusBuilding }: { gate: Gate; onBack: () => void; onOpenShop: (s: Shop, gn: string, b?: string, f?: string, l?: string) => void; viewMode: ViewMode; onToggleView: () => void; onLocateOnMap?: (b?: Building) => void; mapFocusBuilding?: Building | null; }) {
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

  // Get hero image index
  const gateIdx = GATES.findIndex(g => g.id === gate.id);
  const heroImg = ['/images/gate1.jpg', '/images/gate2.jpg', '/images/gate3.jpg', '/images/gate4.jpg', '/images/gate5.jpg', '/images/gate6.jpg', '/images/gate7.jpg'][gateIdx] || '/images/gate1.jpg';

  if (viewMode === 'map') return <MapView onToggleView={onToggleView} highlightGate={gate} highlightBuilding={mapFocusBuilding} onOpenShop={onOpenShop} onViewList={() => onToggleView()} />;

  return (
    <div className="gate-detail-page">
      {/* Hero */}
      <div className="detail-hero" style={{ backgroundImage: `url(${heroImg})` }}>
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
        {/* Mode Switcher */}
        <div className="mode-bar compact">
          <button className="mode-btn active"><List size={14} style={{ verticalAlign: -2, marginRight: 6 }} />列表</button>
          <button className="mode-btn" onClick={onToggleView}><MapIcon size={14} style={{ verticalAlign: -2, marginRight: 6 }} />地图</button>
        </div>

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
          {searchQuery && <button className="ds-clear" onClick={() => setSearchQuery('')}>✕</button>}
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
            {searchResults.length === 0 ? <div className="empty">未找到相关店铺</div> : (
              <div className="shop-grid">
                {searchResults.map((r, i) => (
                  <motion.button key={i} className="shop-card" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.02 }}
                    style={{ '--cat-color': getCategoryColor(r.shop.category) } as React.CSSProperties}
                    onClick={() => onOpenShop(r.shop, gate.name, r.building, r.floor, r.direction)}>
                    <span className="sc-name">{r.shop.name}</span>
                    <span className="sc-cat"><span className="cat-dot" style={{ '--cat-dot-color': getCategoryColor(r.shop.category) } as React.CSSProperties} /> {getCategoryName(r.shop.category)}</span>
                    {r.building && <span className="sc-loc">{r.building}</span>}
                  </motion.button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="detail-section-label">
              <h3>{activeSection === 'inside' ? '校内方向' : '校外方向'}</h3>
              <span>{currentBuildings.reduce((s, b) => s + b.floors.reduce((fs, f) => fs + filterShops(f.shops).length, 0), 0) + filterShops(currentSpots).length} 家</span>
            </div>

            {currentBuildings.map(b => {
              const expanded = expandedBuildings[b.id] !== false;
              const hasVisible = b.floors.some(f => filterShops(f.shops).length > 0);
              if (!hasVisible) return null;
              return (
                <div key={b.id} className="detail-building" style={{ '--accent': b.accentColor } as React.CSSProperties}>
                  <div className="db-header" onClick={() => toggleBuilding(b.id)}>
                    <div className="db-info"><h3>{b.name}</h3><p>{b.description}</p></div>
                    {onLocateOnMap && (
                      <button className="db-locate" title="在地图上查看" onClick={e => { e.stopPropagation(); onLocateOnMap(b); }}>地图</button>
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

/* ========== MAP VIEW ========== */
function MapView({ onToggleView, highlightGate, highlightBuilding, onOpenShop, onViewList }: { onToggleView: () => void; highlightGate?: Gate | null; highlightBuilding?: Building | null; onOpenShop?: (s: Shop, gn: string, b?: string, f?: string, l?: string) => void; onViewList?: (gate: Gate) => void }) {
  const { gates: GATES } = useAppData();
  const { isGlass } = useTheme();
  const mapRef = useRef<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<L.Marker[]>([]);
  const timeoutsRef = useRef<number[]>([]);
  const [ready, setReady] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<{
    type: 'gate' | 'building';
    gate: Gate;
    building?: Building;
  } | null>(highlightGate ? (highlightBuilding ? { type: 'building', gate: highlightGate, building: highlightBuilding } : { type: 'gate', gate: highlightGate }) : null);
  const panelAnim = useAnimation();
  const isExpandedRef = useRef(false);
  const [vh, setVh] = useState(typeof window !== 'undefined' ? window.innerHeight : 800);

  const SNAP_EXPAND = useMemo(() => -Math.min(vh * 0.40, 340), [vh]);
  const SNAP_COLLAPSE = 0;

  useEffect(() => {
    const handleResize = () => setVh(window.innerHeight);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const snapPanel = useCallback((expand: boolean) => {
    isExpandedRef.current = expand;
    panelAnim.start({
      y: expand ? SNAP_EXPAND : SNAP_COLLAPSE,
      transition: { type: 'spring', damping: 24, stiffness: 320, mass: 0.8 }
    });
  }, [panelAnim, SNAP_EXPAND]);

  const onPanelDragEnd = useCallback((_event: unknown, info: PanInfo) => {
    const threshold = Math.abs(SNAP_EXPAND) * 0.25;
    const vThreshold = 300;
    const currentY = isExpandedRef.current ? SNAP_EXPAND : SNAP_COLLAPSE;
    const projected = currentY + info.offset.y;
    if (info.velocity.y < -vThreshold) {
      snapPanel(true);
    } else if (info.velocity.y > vThreshold) {
      snapPanel(false);
    } else if (projected < -threshold) {
      snapPanel(true);
    } else {
      snapPanel(false);
    }
  }, [snapPanel, SNAP_EXPAND]);

  const selectedLocationId = selectedLocation?.type === 'gate' ? selectedLocation.gate.id : selectedLocation?.building?.id;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const center: L.LatLngExpression = highlightGate ? [highlightGate.lat, highlightGate.lng] : [39.9065, 119.5320];
    const map = L.map(containerRef.current, { zoomControl: false }).setView(center, highlightGate ? 16 : 14);
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    // CARTO 瓦片（WGS84，数据坐标直接可用）：亮色主题 light / 暗色主题 dark
    L.tileLayer(`https://{s}.basemaps.cartocdn.com/${isGlass ? 'dark_all' : 'light_all'}/{z}/{x}/{y}{r}.png`, {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>',
      maxZoom: 19, subdomains: 'abcd',
    }).addTo(map);
    GATES.forEach((gate, i) => {
      const color = GATE_COLORS[i % GATE_COLORS.length];
      const icon = L.divIcon({
        html: `<div class="map-marker-gate" style="--m-color:${color};" data-gate="${gate.id}"><div class="marker-pulse"></div><div class="marker-core">${gate.number}</div></div>`,
        className: 'gate-marker-wrap', iconSize: [48, 48], iconAnchor: [24, 24],
      });
      const marker = L.marker([gate.lat, gate.lng], { icon, opacity: 0 }).addTo(map);
      marker.on('click', () => setSelectedLocation({ type: 'gate', gate }));
      const t = window.setTimeout(() => marker.setOpacity(1), 300 + i * 120);
      timeoutsRef.current.push(t);
      markersRef.current.push(marker);
    });
    GATES.forEach((gate, gi) => {
      const color = GATE_COLORS[gi % GATE_COLORS.length];
      [...gate.insideBuildings, ...gate.outsideBuildings].forEach((b, bi) => {
        const bIcon = L.divIcon({
          html: `<div class="map-marker-building" style="--m-color:${color};"><div class="marker-b-core"></div></div>`,
          className: 'building-marker-wrap', iconSize: [36, 36], iconAnchor: [18, 18],
        });
        const m = L.marker([b.lat, b.lng], { icon: bIcon, opacity: 0 }).addTo(map);
        m.on('click', () => setSelectedLocation({ type: 'building', gate, building: b }));
        const t = window.setTimeout(() => m.setOpacity(1), 600 + gi * 80 + bi * 60);
        timeoutsRef.current.push(t);
        markersRef.current.push(m);
      });
    });
    const readyT = window.setTimeout(() => setReady(true), 1200);
    timeoutsRef.current.push(readyT);

    // 店铺级打点：带真实坐标的店（校外美食街、城市周边等）
    shopMarkersOf(GATES).forEach(({ lat, lng, shop, gate, building }, i) => {
      const cm = L.circleMarker([lat, lng], {
        radius: 6,
        color: '#ffffff',
        weight: 1.5,
        fillColor: getCategoryColor(shop.category),
        fillOpacity: 0.9,
      }).addTo(map);
      cm.bindTooltip(shop.name, { direction: 'top', offset: [0, -8] });
      cm.on('click', () => {
        const inside = gate.insideBuildings.includes(building);
        const floor = building.floors.find(f => f.shops.some(s => s.name === shop.name));
        onOpenShop?.(shop, gate.name, building.name, floor?.floorName, inside ? '校内' : '校外');
      });
      markersRef.current.push(cm as unknown as L.Marker);
      void i;
    });
    mapRef.current = map;

    return () => {
      timeoutsRef.current.forEach(id => clearTimeout(id));
      timeoutsRef.current = [];
      markersRef.current.forEach(m => {
        try { m.remove(); } catch { /* marker 可能已被移除 */ }
      });
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, [highlightGate, isGlass, GATES]);

  useEffect(() => {
    if (mapRef.current && selectedLocation) {
      const target = selectedLocation.type === 'gate' ? selectedLocation.gate : selectedLocation.building!;
      mapRef.current.flyTo([target.lat, target.lng], 17, { duration: 0.8, easeLinearity: 0.25 });
    }
  }, [selectedLocation]);

  useEffect(() => {
    if (selectedLocation) snapPanel(true);
  }, [selectedLocationId, snapPanel, selectedLocation]);

  const locationShops = useMemo(() => {
    if (!selectedLocation) return [];
    if (selectedLocation.type === 'gate') {
      const g = selectedLocation.gate;
      const shops: { shop: Shop; building?: string; floor?: string; dir: string }[] = [];
      g.insideBuildings.forEach(b => b.floors.forEach(f => f.shops.forEach(s => shops.push({ shop: s, building: b.name, floor: f.floorName, dir: '校内' }))));
      g.outsideBuildings.forEach(b => b.floors.forEach(f => f.shops.forEach(s => shops.push({ shop: s, building: b.name, floor: f.floorName, dir: '校外' }))));
      g.insideSpots.forEach(s => shops.push({ shop: s, dir: '校内' }));
      g.outsideSpots.forEach(s => shops.push({ shop: s, dir: '校外' }));
      return shops;
    }
    const b = selectedLocation.building!;
    return b.floors.flatMap((f: Floor) => f.shops.map((s: Shop) => ({ shop: s, floor: f.floorName, dir: b.id.includes('in') || selectedLocation.gate.insideBuildings.includes(b) ? '校内' : '校外' })));
  }, [selectedLocation]);

  const locName = selectedLocation?.type === 'gate' ? selectedLocation.gate.name : selectedLocation?.building?.name;
  const locDesc = selectedLocation?.type === 'gate' ? selectedLocation.gate.description : selectedLocation?.building?.description;
  const locCount = selectedLocation?.type === 'gate' ? getTotalShopCount(selectedLocation.gate) : selectedLocation?.building?.floors.reduce((s, f) => s + f.shops.length, 0) ?? 0;
  const gateColor = selectedLocation ? GATE_COLORS[GATES.findIndex(g => g.id === selectedLocation.gate.id) % GATE_COLORS.length] : '#0071e3';

  const pd = { gateColor, locName: locName ?? '', locDesc: locDesc ?? '', locCount, locationShops, selectedLocation: selectedLocation!, onOpenShop, onViewList };

  return (
    <motion.div className="map-page" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5, ease: 'easeOut' }}>
      <AnimatePresence>
        {!ready && (
          <motion.div className="map-loading" exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
            <motion.div className="map-loading-spinner" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }} />
            <p>正在加载地图...</p>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="map-topbar">
        <div className="map-topbar-inner">
          <motion.button className="btn-back" onClick={onToggleView}>← 返回列表</motion.button>
          <div className="map-title-wrap">
            <h3 className="map-title">燕大生活地图</h3>
            <span className="map-subtitle">{selectedLocation ? locName : '点击标记探索'}</span>
          </div>
          <div className="map-count-badge" style={{ background: gateColor + '18', color: gateColor }}>{selectedLocation ? locCount : grandTotalShops(GATES)}家</div>
        </div>
      </div>
      <div className="map-main">
        <div ref={containerRef} className="map-container" />
        <AnimatePresence>
          {selectedLocation && (
            <>
              <motion.div className="map-detail-panel-desktop" initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 60, opacity: 0 }} transition={{ type: 'spring', damping: 26, stiffness: 300 }}>
                <PanelContent {...pd} onClose={() => setSelectedLocation(null)} />
              </motion.div>
              <motion.div className="map-detail-panel-mobile" initial={{ y: '100%' }} animate={panelAnim} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 26, stiffness: 300 }} style={{ willChange: 'transform' }}>
                <motion.div className="mdp-drag-surface" drag="y" dragConstraints={{ top: SNAP_EXPAND, bottom: 0 }} dragElastic={0.12} dragMomentum={false} onDragEnd={onPanelDragEnd}>
                  <div className="mdp-drag-bar-wrapper" onClick={() => snapPanel(!isExpandedRef.current)}><div className="mdp-drag-bar" /></div>
                  <PanelContent {...pd} onClose={() => { snapPanel(false); setSelectedLocation(null); }} />
                </motion.div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
      <motion.div className="map-bottomsheet" initial={{ y: 100 }} animate={{ y: 0 }} transition={{ delay: 0.8, type: 'spring', damping: 22, stiffness: 200 }}>
        <div className="map-sheet-handle" />
        <div className="map-gate-list">
          {GATES.map((gate, i) => (
            <motion.button key={gate.id} className={`map-gate-chip ${selectedLocation?.type === 'gate' && selectedLocation.gate.id === gate.id ? 'active' : ''}`} onClick={() => setSelectedLocation({ type: 'gate', gate })} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.0 + i * 0.05 }}>
              <span className="mgc-emoji" style={{ background: GATE_COLORS[i] + '18', color: GATE_COLORS[i] }}>{gate.number}</span>
              <span className="mgc-name">{gate.shortName}</span>
              <span className="mgc-count">{getTotalShopCount(gate)}</span>
            </motion.button>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ========== PANEL CONTENT (shared) ========== */
function PanelContent({ gateColor, locName, locDesc, locCount, locationShops, selectedLocation, onOpenShop, onViewList, onClose }: {
  gateColor: string; locName: string; locDesc: string; locCount: number;
  locationShops: { shop: Shop; building?: string; floor?: string; dir: string }[];
  selectedLocation: { type: 'gate' | 'building'; gate: Gate; building?: Building };
  onOpenShop?: (s: Shop, gn: string, b?: string, f?: string, l?: string) => void;
  onViewList?: (gate: Gate) => void;
  onClose: () => void;
}) {
  return (
    <>
      <div className="mdp-hero" style={{ background: `linear-gradient(135deg, ${gateColor}, ${gateColor}dd)` }}>
        <button className="mdp-hero-close" onClick={onClose}>✕</button>
        <h3>{locName}</h3>
        <p>{locDesc}</p>
        <div className="mdp-hero-count">{locCount}家店铺</div>
        {onViewList && (
          <button className="mdp-view-list" onClick={() => onViewList(selectedLocation.gate)}>查看「{selectedLocation.gate.name}」完整攻略 →</button>
        )}
      </div>
      <div className="mdp-shops">
        {locationShops.map((item, i) => (
          <motion.div key={`${item.shop.name}-${i}`} className="mdp-shop-card" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03, duration: 0.2 }} style={{ '--cat-color': getCategoryColor(item.shop.category) } as React.CSSProperties} onClick={() => onOpenShop?.(item.shop, selectedLocation.gate.name, item.building, item.floor, item.dir)}>
            <div className="mdp-shop-header">
              <div className="mdp-s-info">
                <span className="mdp-s-name">{item.shop.name}</span>
                <span className="mdp-s-meta">
                  <span className="cat-dot" style={{ '--cat-dot-color': getCategoryColor(item.shop.category) } as React.CSSProperties} /> {getCategoryName(item.shop.category)}
                  {item.building && ` · ${item.building}`}
                  {item.floor && ` · ${item.floor}`}
                  <span className={`mdp-s-dir ${item.dir === '校内' ? 'in' : 'out'}`}>{item.dir}</span>
                </span>
              </div>
              <span className="mdp-s-arrow">→</span>
            </div>
            <div className="mdp-recommend">
              <span className="mdp-star">★</span>
              <p>{item.shop.recommend}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </>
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
function ShopModal({ data, onClose }: { data: { shop: Shop; gateName: string; building?: string; floor?: string; location: string }; onClose: () => void }) {
  const { shop, gateName, building, floor, location } = data;
  const color = getCategoryColor(shop.category);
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

  return (
    <motion.div className="modal-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div className="modal-content" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 28, stiffness: 300 }} onClick={e => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>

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
          </div>

          <div className="modal-card">
            <h4>简介</h4>
            <p>{shop.description}</p>
          </div>

          <div className="modal-card recommend" style={{ '--cat-color': color } as React.CSSProperties}>
            <h4>推荐理由</h4>
            <p>{shop.recommend}</p>
          </div>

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
