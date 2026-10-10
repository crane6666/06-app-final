import { useMemo, useState } from 'react';
import { Compass, X, ArrowRight, MapPinOff } from 'lucide-react';
import { CATEGORIES, getCategoryColor, getTotalShopCount } from '../data';
import type { Gate, Building, Shop } from '../data';
import { useAppData } from '../contexts/DataContext';
import VerifyBadge from './VerifyBadge';
import EmptyState from './EmptyState';
import { GATE_COLORS } from '../theme';

/**
 * 探索页：自绘校园 SVG 示意图 + 场景快捷筛选。
 * 替代原 Leaflet 瓦片地图——无瓦片加载、双主题原生适配、按真实坐标投影。
 */

type Scenario = 'all' | 'night' | string; // CATEGORIES id 之一，或 'night'

const NIGHT_KEYWORDS = ['夜市', '烧烤', '烤', '串', '麻辣烫', '炒饭', '宵夜', '锅'];

interface ShopEntry {
  shop: Shop;
  gate: Gate;
  building?: string;
  floor?: string;
  dir: string;
}

export default function ExploreView({ onOpenShop, onViewList, initialGate, initialBuilding }: {
  onOpenShop: (s: Shop, gn: string, b?: string, f?: string, l?: string) => void;
  onViewList?: (gate: Gate) => void;
  initialGate?: Gate | null;
  initialBuilding?: Building | null;
}) {
  const { gates } = useAppData();
  const [scenario, setScenario] = useState<Scenario>('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<{ type: 'gate' | 'building'; gate: Gate; building?: Building } | null>(() => {
    if (initialGate && initialBuilding) return { type: 'building', gate: initialGate, building: initialBuilding };
    if (initialGate) return { type: 'gate', gate: initialGate };
    return null;
  });

  // 全量店铺索引（带归属信息）
  const allShops = useMemo<ShopEntry[]>(() => {
    const list: ShopEntry[] = [];
    gates.forEach((g) => {
      g.insideBuildings.forEach((b) => b.floors.forEach((f) => f.shops.forEach((s) => list.push({ shop: s, gate: g, building: b.name, floor: f.floorName, dir: '校内' }))));
      g.outsideBuildings.forEach((b) => b.floors.forEach((f) => f.shops.forEach((s) => list.push({ shop: s, gate: g, building: b.name, floor: f.floorName, dir: '校外' }))));
      g.insideSpots.forEach((s) => list.push({ shop: s, gate: g, dir: '校内' }));
      g.outsideSpots.forEach((s) => list.push({ shop: s, gate: g, dir: '校外' }));
    });
    return list;
  }, [gates]);

  // ===== SVG 投影 =====
  const geo = useMemo(() => {
    const points = gates.flatMap((g) => [
      { lat: g.lat, lng: g.lng },
      ...[...g.insideBuildings, ...g.outsideBuildings].map((b) => ({ lat: b.lat, lng: b.lng })),
    ]);
    const lats = points.map((p) => p.lat);
    const lngs = points.map((p) => p.lng);
    const latMin = Math.min(...lats), latMax = Math.max(...lats);
    const lngMin = Math.min(...lngs), lngMax = Math.max(...lngs);
    const padLat = (latMax - latMin) * 0.12, padLng = (lngMax - lngMin) * 0.08;
    const bLatMin = latMin - padLat, bLatMax = latMax + padLat;
    const bLngMin = lngMin - padLng, bLngMax = lngMax + padLng;
    const W = 760;
    // 纬度方向按 cos(39.9°) 做纵横比校正
    const H = Math.round(W * ((bLatMax - bLatMin) / ((bLngMax - bLngMin) * Math.cos((39.9 * Math.PI) / 180))));
    const project = (lat: number, lng: number): [number, number] => [
      ((lng - bLngMin) / (bLngMax - bLngMin)) * W,
      ((bLatMax - lat) / (bLatMax - bLatMin)) * H,
    ];
    const inBounds = (lat: number, lng: number) => lat >= bLatMin && lat <= bLatMax && lng >= bLngMin && lng <= bLngMax;
    return { W, H, project, inBounds };
  }, [gates]);

  const gateIndexById = useMemo(() => new Map(gates.map((g, i) => [g.id, i])), [gates]);

  // ===== 筛选 =====
  const matchScenario = (s: Shop) => {
    if (scenario === 'all') return true;
    if (scenario === 'night') return NIGHT_KEYWORDS.some((k) => `${s.name}${s.description}${(s.tags || []).join()}`.includes(k));
    return s.category === scenario;
  };
  const matchQuery = (s: Shop) => !query || s.name.toLowerCase().includes(query.toLowerCase());

  const results = useMemo(() => {
    let list: ShopEntry[];
    if (selected?.type === 'building') {
      const b = selected.building!;
      list = b.floors.flatMap((f) => f.shops.map((s) => ({ shop: s, gate: selected.gate, building: b.name, floor: f.floorName, dir: selected.gate.insideBuildings.includes(b) ? '校内' : '校外' })));
    } else if (selected?.type === 'gate') {
      const g = selected.gate;
      list = allShops.filter((e) => e.gate.id === g.id);
    } else {
      list = allShops;
    }
    return list.filter((e) => matchScenario(e.shop) && matchQuery(e.shop));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, scenario, query, allShops]);

  const [limit, setLimit] = useState(36);
  // 切换筛选/搜索/选中项时重置分页
  const resetKey = `${selected?.type ?? ''}-${selected?.gate.id ?? ''}-${selected?.building?.id ?? ''}-${scenario}-${query}`;
  const [lastKey, setLastKey] = useState(resetKey);
  if (resetKey !== lastKey) { setLastKey(resetKey); setLimit(36); }
  const shown = results.slice(0, limit);

  const selectedName = selected?.type === 'gate' ? selected.gate.name : selected?.building?.name ?? '';
  const selectedDesc = selected?.type === 'gate' ? selected.gate.description : selected?.building?.description ?? '';
  const selectedColor = selected ? GATE_COLORS[gateIndexById.get(selected.gate.id) ?? 0 % GATE_COLORS.length] : 'var(--accent)';

  return (
    <div className="explore-page">
      {/* 顶栏 */}
      <header className="explore-topbar">
        <h1 className="explore-title"><Compass size={16} style={{ verticalAlign: -3, marginRight: 6 }} />探索周边</h1>
        <span className="explore-count">{results.length} 家</span>
      </header>

      {/* 搜索 + 场景 */}
      <div className="explore-toolbar">
        <div className="detail-search">
          <input type="text" placeholder="搜索店铺名称…" value={query} onChange={e => setQuery(e.target.value)} />
          {query && <button className="ds-clear" aria-label="清除搜索" onClick={() => setQuery('')}>✕</button>}
        </div>
        <div className="detail-filters">
          <button className={`df-btn ${scenario === 'all' ? 'active' : ''}`} onClick={() => setScenario('all')}>全部</button>
          {CATEGORIES.map(c => (
            <button key={c.id} className={`df-btn ${scenario === c.id ? 'active' : ''}`}
              style={scenario === c.id ? { background: c.color, color: '#fff', borderColor: c.color } : {}}
              onClick={() => setScenario(c.id)}>
              <span className="cat-dot" style={{ '--cat-dot-color': scenario === c.id ? '#fff' : c.color } as React.CSSProperties} /> {c.name}
            </button>
          ))}
          <button className={`df-btn ${scenario === 'night' ? 'active' : ''}`} onClick={() => setScenario('night')}>宵夜</button>
        </div>
      </div>

      {/* 自绘校园示意图 */}
      <div className="schema-wrap">
        <svg
          className="schema-map"
          viewBox={`0 0 ${geo.W} ${geo.H}`}
          role="img"
          aria-label="校园示意图"
        >
          {/* 画框角标 */}
          {[[10, 10], [geo.W - 10, 10], [10, geo.H - 10], [geo.W - 10, geo.H - 10]].map(([cx, cy], i) => (
            <path key={i} className="schema-corner" d={`M ${cx - 5} ${cy} H ${cx + 5} M ${cx} ${cy - 5} V ${cy + 5}`} />
          ))}

          {/* 校区底色块 */}
          <rect className="schema-zone" x={geo.project(39.9180, 119.507)[0]} y={geo.project(39.9180, 119.507)[1]} width={geo.project(39.9000, 119.5282)[0] - geo.project(39.9180, 119.507)[0]} height={geo.project(39.9000, 119.5282)[1] - geo.project(39.9180, 119.507)[1]} />
          <rect className="schema-zone" x={geo.project(39.9130, 119.5282)[0]} y={geo.project(39.9130, 119.5282)[1]} width={geo.project(39.8995, 119.5425)[0] - geo.project(39.9130, 119.5282)[0]} height={geo.project(39.8995, 119.5425)[1] - geo.project(39.9130, 119.5282)[1]} />

          {/* 燕鸣湖水域 */}
          <g className="schema-water">
            <ellipse cx={geo.project(39.90191, 119.53093)[0]} cy={geo.project(39.90191, 119.53093)[1]} rx={26} ry={11} transform={`rotate(-18 ${geo.project(39.90191, 119.53093)[0]} ${geo.project(39.90191, 119.53093)[1]})`} />
            <text x={geo.project(39.90191, 119.53093)[0]} y={geo.project(39.90191, 119.53093)[1] + 3} textAnchor="middle">燕鸣湖</text>
          </g>

          {/* 指北针 */}
          <g className="schema-compass" transform={`translate(${geo.W - 34}, 34)`}>
            <circle r={13} />
            <path d="M 0 -8 L 3.5 4 L 0 1.5 L -3.5 4 Z" />
            <text y={-17} textAnchor="middle">N</text>
          </g>

          {/* 朱红印章 */}
          <g className="schema-stamp" transform={`translate(46, ${geo.H - 44}) rotate(-8)`}>
            <circle r={19} />
            <circle r={15.5} />
            <text y={-2} textAnchor="middle">燕大</text>
            <text y={10} textAnchor="middle">手绘</text>
          </g>

          {/* 背景路网（位置按真实坐标投影） */}
          <line className="schema-road" x1={geo.project(39.9037, 119.508)[0]} y1={geo.project(39.9037, 119.508)[1]} x2={geo.project(39.9037, 119.542)[0]} y2={geo.project(39.9037, 119.542)[1]} />
          <line className="schema-road" x1={geo.project(39.9135, 119.508)[0]} y1={geo.project(39.9135, 119.508)[1]} x2={geo.project(39.9135, 119.535)[0]} y2={geo.project(39.9135, 119.535)[1]} />
          <line className="schema-road" x1={geo.project(39.9005, 119.5315)[0]} y1={geo.project(39.9005, 119.5315)[1]} x2={geo.project(39.9170, 119.5315)[0]} y2={geo.project(39.9170, 119.5315)[1]} />
          <line className="schema-road" x1={geo.project(39.9005, 119.5495)[0]} y1={geo.project(39.9005, 119.5495)[1]} x2={geo.project(39.9150, 119.5495)[0]} y2={geo.project(39.9150, 119.5495)[1]} />
          <text className="schema-road-label" x={geo.project(39.9037, 119.5095)[0]} y={geo.project(39.9037, 119.5095)[1] - 5}>河北大街</text>
          <text className="schema-road-label" x={geo.project(39.9135, 119.5090)[0]} y={geo.project(39.9135, 119.5090)[1] - 5}>长江道</text>
          <text className="schema-road-label" x={geo.project(39.9162, 119.5315)[0] + 5} y={geo.project(39.9162, 119.5315)[1]}>西环路</text>
          <text className="schema-road-label" x={geo.project(39.9142, 119.5495)[0] + 5} y={geo.project(39.9142, 119.5495)[1]}>文昌路</text>

          {/* 校区标注 */}
          <text className="schema-zone-label" x={geo.project(39.9095, 119.5165)[0]} y={geo.project(39.9095, 119.5165)[1]}>西校区</text>
          <text className="schema-zone-label" x={geo.project(39.9090, 119.5435)[0]} y={geo.project(39.9090, 119.5435)[1]}>东校区</text>

          {/* 带坐标的店铺（校内范围） */}
          {gates.flatMap((g) =>
            [...g.insideBuildings, ...g.outsideBuildings].flatMap((b) =>
              b.floors.flatMap((f) =>
                f.shops.map((s) => {
                  if (s.lat === undefined || s.lng === undefined || !geo.inBounds(s.lat, s.lng)) return null;
                  const [x, y] = geo.project(s.lat, s.lng);
                  return (
                    <circle
                      key={`${b.id}-${s.name}`}
                      className="schema-shop-dot"
                      cx={x} cy={y} r={4}
                      fill={getCategoryColor(s.category)}
                      onClick={() => onOpenShop(s, g.name, b.name, f.floorName, g.insideBuildings.includes(b) ? '校内' : '校外')}
                    >
                      <title>{s.name}</title>
                    </circle>
                  );
                })
              )
            )
          )}

          {/* 建筑 */}
          {gates.flatMap((g, gi) =>
            [...g.insideBuildings, ...g.outsideBuildings].map((b) => {
              const [x, y] = geo.project(b.lat, b.lng);
              const isSel = selected?.type === 'building' && selected.building?.id === b.id;
              return (
                <g key={b.id} className={`schema-building ${isSel ? 'selected' : ''}`} style={{ '--m-color': GATE_COLORS[gi % GATE_COLORS.length] } as React.CSSProperties}
                  onClick={() => setSelected({ type: 'building', gate: g, building: b })}>
                  <rect x={x - 7} y={y - 7} width={14} height={14} rx={3} />
                  <title>{b.name}</title>
                </g>
              );
            })
          )}

          {/* 校门 */}
          {gates.map((g, i) => {
            const [x, y] = geo.project(g.lat, g.lng);
            const isSel = selected?.type === 'gate' && selected.gate.id === g.id;
            return (
              <g key={g.id} className={`schema-gate ${isSel ? 'selected' : ''}`} onClick={() => setSelected({ type: 'gate', gate: g })}>
                <circle cx={x} cy={y} r={13} fill={GATE_COLORS[i % GATE_COLORS.length]} />
                <text x={x} y={y + 4.5} textAnchor="middle">{g.number}</text>
                <text className="schema-gate-name" x={x} y={y + 26} textAnchor="middle">{g.shortName}</text>
                <title>{g.name} · {getTotalShopCount(g)}家店铺</title>
              </g>
            );
          })}
        </svg>
        <p className="schema-hint">点击圆点查看建筑或校门 · 彩色小点是有精确坐标的店铺</p>

        {/* 选中信息条 */}
        {selected && (
          <div className="explore-info-strip" style={{ borderLeftColor: selectedColor }}>
            <div className="eis-text">
              <strong>{selectedName}</strong>
              <p>{selectedDesc}</p>
            </div>
            <div className="eis-actions">
              {selected.type === 'gate' && onViewList && (
                <button className="eis-btn" onClick={() => onViewList(selected.gate)}>完整攻略 <ArrowRight size={13} style={{ verticalAlign: -2 }} /></button>
              )}
              <button className="eis-close" onClick={() => setSelected(null)}><X size={14} /></button>
            </div>
          </div>
        )}
      </div>

      {/* 结果网格 */}
      <main className="explore-results">
        {shown.length === 0 ? (
          <EmptyState
            icon={<MapPinOff size={22} strokeWidth={1.6} />}
            title="没有符合条件的店铺"
            hint="换个场景或关键词试试，好店总有一款适合你"
            action={{ label: '清除全部筛选', onClick: () => { setScenario('all'); setQuery(''); setSelected(null); } }}
          />
        ) : (
          <>
            {results.length > shown.length && (
              <>
                <p className="explore-more-hint">已显示 {shown.length} / {results.length} 家</p>
                <button className="btn-ghost explore-loadmore" onClick={() => setLimit(l => l + 36)}>
                  加载更多（剩余 {results.length - shown.length} 家）↓
                </button>
              </>
            )}
            <div className="shop-grid">
              {shown.map((e, i) => (
                <button key={`${e.gate.id}-${e.shop.id ?? i}`} className="shop-card"
                  style={{ '--cat-color': getCategoryColor(e.shop.category) } as React.CSSProperties}
                  onClick={() => onOpenShop(e.shop, e.gate.name, e.building, e.floor, e.dir)}>
                  <span className="sc-name">{e.shop.name}</span>
                  <span className="sc-cat"><span className="cat-dot" style={{ '--cat-dot-color': getCategoryColor(e.shop.category) } as React.CSSProperties} /> {e.gate.shortName}{e.building ? ` · ${e.building}` : ''}</span>
                  {e.shop.price && <span className="sc-loc">{e.shop.price}</span>}
                  <VerifyBadge date={e.shop.lastVerifiedAt} />
                </button>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
