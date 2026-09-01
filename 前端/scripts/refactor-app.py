# -*- coding: utf-8 -*-
"""一次性重构脚本：App.tsx 接入侧边栏导航 + 简化首页 + 独立优惠页。"""
import io, re

p = 'src/App.tsx'
s = io.open(p, encoding='utf-8').read()

# ============ Block A: 主 App 函数重写 ============
start = s.index('/* ===== MAIN APP ===== */')
end = s.index('/* ========== WELCOME VIEW ========== */')
new_app = '''/* ===== MAIN APP ===== */
export default function App() {
  const isMobile = useIsMobile();
  const { gates, loading } = useAppData();
  const [page, setPage] = useState<Page>('home');
  const [selectedGate, setSelectedGate] = useState<Gate | null>(null);
  const [selectedShop, setSelectedShop] = useState<{ shop: Shop; gateName: string; building?: string; floor?: string; location: string } | null>(null);
  const [exploreGate, setExploreGate] = useState<Gate | null>(null);
  const [exploreBuilding, setExploreBuilding] = useState<Building | null>(null);

  const goTo = useCallback((p: Page) => { setPage(p); window.scrollTo(0, 0); }, []);
  const goToGate = useCallback((gate: Gate) => { setSelectedGate(gate); setPage('gateDetail'); window.scrollTo(0, 0); }, []);
  const openShop = useCallback((shop: Shop, gateName: string, building?: string, floor?: string, location = '校内') => {
    setSelectedShop({ shop, gateName, building, floor, location });
  }, []);
  const locateOnSchema = useCallback((gate: Gate, building?: Building) => {
    setExploreGate(gate);
    setExploreBuilding(building ?? null);
    setPage('explore');
    window.scrollTo(0, 0);
  }, []);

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
      <div className="app-shell">
        <Sidebar page={page} onNavigate={goTo} />
        <main className="app">
          <AnimatePresence mode="wait">
            {page === 'home' && (
              <motion.div key="home" {...pageTransition}>
                <WelcomeView onBrowse={() => goTo('gates')} onExplore={() => goTo('explore')} onPromotions={() => goTo('promotions')} />
              </motion.div>
            )}
            {page === 'gates' && (
              <motion.div key="gates" {...pageTransition}>
                <GatesView onSelectGate={goToGate} />
              </motion.div>
            )}
            {page === 'gateDetail' && activeGate && (
              <motion.div key={'gateDetail-' + activeGate.id} {...pageTransition}>
                <GateDetailView gate={activeGate} onBack={() => goTo('gates')} onOpenShop={openShop} onLocate={(b) => locateOnSchema(activeGate, b)} />
              </motion.div>
            )}
            {page === 'explore' && (
              <motion.div key="explore" {...pageTransition}>
                <ExploreView onOpenShop={openShop} onViewList={goToGate} initialGate={exploreGate} initialBuilding={exploreBuilding} />
              </motion.div>
            )}
            {page === 'promotions' && (
              <motion.div key="promotions" {...pageTransition}>
                <PromotionsView />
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
        </main>
      </div>
    </MotionConfig>
  );
}

'''
s = s[:start] + new_app + s[end:]

# ============ Block B: WelcomeView 整体重写 ============
start = s.index('/* ========== WELCOME VIEW ========== */')
end = s.index('/* ========== GATES VIEW ========== */')
new_welcome = '''/* ========== WELCOME VIEW ========== */
function WelcomeView({ onBrowse, onExplore, onPromotions }: { onBrowse: () => void; onExplore: () => void; onPromotions: () => void }) {
  const { gates: GATES, promotions: PROMOTIONS, promoDayOrder: PROMO_DAY_ORDER } = useAppData();

  // 今天是哪个优惠组（周日归入周末）
  const todayGroup = (() => {
    const d = new Date().getDay();
    return d === 0 || d === 6 ? '周末' : PROMO_DAY_ORDER[d - 1];
  })();
  const todayDeals = PROMOTIONS.filter(p => p.dayGroup === todayGroup).slice(0, 3);

  return (
    <div className="welcome-page">
      <div className="welcome-content">
        {/* Masthead · 画册扉页 */}
        <motion.div className="masthead" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.4 }}>
          <div className="masthead-kicker">燕山大学 · 校园生活指南</div>
          <h1 className="masthead-title">七座校门，<br />两百<em>{grandTotalShops(GATES)}</em>家店。</h1>
          <p className="masthead-sub">从食堂档口到商圈美食，<br />一份由同学们一步一步走出来的名单。</p>
          <div className="masthead-stats">
            <div className="ms-item"><span className="ms-num">07</span><span className="ms-label">校门</span></div>
            <div className="ms-item"><span className="ms-num">{grandTotalShops(GATES)}<sup>家</sup></span><span className="ms-label">店铺</span></div>
            <div className="ms-item"><span className="ms-num">{PROMOTIONS.length}<sup>条</sup></span><span className="ms-label">优惠</span></div>
          </div>
        </motion.div>

        {/* CTA */}
        <motion.div className="welcome-cta" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.35 }}>
          <button className="btn-primary" onClick={onBrowse}>开始探索 <span>→</span></button>
          <button className="btn-ghost" onClick={onExplore}>打开探索地图</button>
        </motion.div>

        {/* 今日薅羊毛 teaser */}
        <motion.div className="today-promo" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4, duration: 0.35 }}>
          <div className="tp-head">
            <h3 className="section-title">今日薅羊毛 · {todayGroup}</h3>
          </div>
          {todayDeals.length === 0 ? (
            <p className="tp-empty">今天暂无收录的优惠，去日历里翻翻其他日子</p>
          ) : (
            <div className="tp-list">
              {todayDeals.map((p, i) => (
                <div key={i} className="tp-item">
                  <span className="tp-brand">{p.brand}<em>{p.type}</em></span>
                  <span className="tp-deal">{p.deal}</span>
                </div>
              ))}
            </div>
          )}
          <button className="tp-more" onClick={onPromotions}>查看全部 {PROMOTIONS.length} 条优惠 →</button>
        </motion.div>

        <footer className="page-footer">
          <p>燕山大学周边生活指南 · 探索校园美食与生活</p>
        </footer>
      </div>
    </div>
  );
}

'''
s = s[:start] + new_welcome + s[end:]

# ============ Block C: GatesView 重写 ============
start = s.index('/* ========== GATES VIEW ========== */')
end = s.index('/* ========== GATE DETAIL VIEW ========== */')
new_gates = '''/* ========== GATES VIEW ========== */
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
            <div className="gate-card-img" style={{ backgroundImage: `url(/images/gate${i + 1}.jpg)` }}>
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

'''
s = s[:start] + new_gates + s[end:]

# ============ Block D: GateDetailView 改造 ============
s = s.replace(
  "function GateDetailView({ gate, onBack, onOpenShop, viewMode, onToggleView, onLocateOnMap, mapFocusBuilding }: { gate: Gate; onBack: () => void; onOpenShop: (s: Shop, gn: string, b?: string, f?: string, l?: string) => void; viewMode: ViewMode; onToggleView: () => void; onLocateOnMap?: (b?: Building) => void; mapFocusBuilding?: Building | null; }) {",
  "function GateDetailView({ gate, onBack, onOpenShop, onLocate }: { gate: Gate; onBack: () => void; onOpenShop: (s: Shop, gn: string, b?: string, f?: string, l?: string) => void; onLocate?: (b: Building) => void }) {"
)
s = re.sub(r"\n  if \(viewMode === 'map'\) return <ExploreView[^;]+;\n", "\n", s)
s = re.sub(r"        \{/\* Mode Switcher \*/\}\n        <div className=\"mode-bar compact\">\n(?:.*?\n)*?        </div>\n\n        \{/\* Section Tabs \*/\}",
           "        {/* Section Tabs */}", s)
s = s.replace("onClick={e => { e.stopPropagation(); onLocateOnMap(b); }}",
              "onClick={e => { e.stopPropagation(); onLocate && onLocate(b); }}")

# ============ imports ============
s = s.replace("import { Search, List, Compass } from 'lucide-react';", "import { Search } from 'lucide-react';")
s = s.replace("""import {
  CATEGORIES, getCategoryColor, getCategoryName, getTotalShopCount, CAT_EMOJI,
} from './data';""",
"""import { CATEGORIES, getCategoryColor, getCategoryName } from './data';""")
s = s.replace("import { GATE_COLORS } from './theme';\n", "")
s = s.replace("import SettingsPanel from './components/SettingsPanel';",
"""import SettingsPanel from './components/SettingsPanel';
import PromotionsView from './components/PromotionsView';
import Sidebar from './components/Sidebar';
import type { Page } from './nav';""")
s = s.replace("type Page = 'welcome' | 'gates' | 'gateDetail';\ntype ViewMode = 'list' | 'map';\n", "")

io.open(p, 'w', encoding='utf-8').write(s)
print('App.tsx | viewMode:', 'viewMode' in s, '| Page(redefined):', "type Page = 'welcome'" in s)
