import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Search, Heart, Megaphone, ListChecks, Settings, ChevronRight, X, SearchX } from 'lucide-react';
import EmptyState from './EmptyState';
import { useAppData } from '../contexts/DataContext';
import { useAuth } from '../contexts/AuthContext';
import { fetchMyFavorites, toggleFavorite } from '../api';
import { CATEGORIES, getCategoryColor, getCategoryName } from '../data';
import type { Gate, Shop } from '../data';
import { MINE_ITEMS } from '../nav';

/* ===== 通用类型 ===== */
export type OpenShopFn = (shop: Shop, gateName: string, building?: string, floor?: string, location?: string) => void;

interface ShopRef { shop: Shop; gateName: string; building?: string; floor?: string; location: string }

/** 扫描全部门数据，建立 poiId → 店铺及其位置信息的索引 */
function buildShopIndex(gates: Gate[]): Map<string, ShopRef> {
  const map = new Map<string, ShopRef>();
  gates.forEach((g) => {
    g.insideBuildings.forEach((b) => b.floors.forEach((f) => f.shops.forEach((s) => {
      if (s.id) map.set(s.id, { shop: s, gateName: g.name, building: b.name, floor: f.floorName, location: '校内' });
    })));
    g.outsideBuildings.forEach((b) => b.floors.forEach((f) => f.shops.forEach((s) => {
      if (s.id) map.set(s.id, { shop: s, gateName: g.name, building: b.name, floor: f.floorName, location: '校外' });
    })));
    g.insideSpots.forEach((s) => { if (s.id) map.set(s.id, { shop: s, gateName: g.name, location: '校内' }); });
    g.outsideSpots.forEach((s) => { if (s.id) map.set(s.id, { shop: s, gateName: g.name, location: '校外' }); });
  });
  return map;
}

/* ========== 爱吃：我收藏的店铺 ========== */
export function FavoritesView({ onOpenShop, onOpenSettings, onBrowse }: { onOpenShop: OpenShopFn; onOpenSettings: () => void; onBrowse?: () => void }) {
  const { user } = useAuth();
  const { gates } = useAppData();
  const queryClient = useQueryClient();

  const { data: favoriteIds, isLoading } = useQuery({
    queryKey: ['favorites'],
    queryFn: fetchMyFavorites,
    enabled: Boolean(user),
    retry: false,
  });

  const unfavorite = useMutation({
    mutationFn: (poiId: string) => toggleFavorite(poiId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['favorites'] }),
  });

  const index = buildShopIndex(gates);
  const items = (favoriteIds ?? []).map(id => index.get(id)).filter((x): x is ShopRef => Boolean(x));
  const missing = (favoriteIds ?? []).length - items.length;

  return (
    <div className="promo-page">
      <header className="promo-header">
        <div className="masthead-kicker">我的 · 爱吃</div>
        <h1 className="promo-title">我爱吃的店</h1>
        <p className="promo-sub">在店铺详情里点「♥ 收藏」，就会出现在这里</p>
      </header>

      <main className="promo-body">
        {!user ? (
          <EmptyState
            icon={<Heart size={22} strokeWidth={1.6} />}
            title="登录后就能收藏你的「爱吃」清单"
            hint="云端同步，换手机也不丢"
            action={{ label: '去登录', onClick: onOpenSettings }}
          />
        ) : isLoading ? (
          <EmptyState title="正在加载你的收藏…" />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Heart size={22} strokeWidth={1.6} />}
            title="还没有收藏任何店铺"
            hint="在店铺详情里点「♡ 收藏」，好店就不会丢了"
            action={onBrowse ? { label: '去指南逛逛', onClick: onBrowse } : undefined}
          />
        ) : (
          <>
            {missing > 0 && <p className="mine-hint">{missing} 家收藏暂时没有在名录中匹配到，可能已下线</p>}
            <div className="shop-grid">
              {items.map((it, i) => (
                <motion.div key={it.shop.id} className="shop-card mine-shop-card"
                  style={{ '--cat-color': getCategoryColor(it.shop.category) } as React.CSSProperties}
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                  <button className="msc-main" onClick={() => onOpenShop(it.shop, it.gateName, it.building, it.floor, it.location)}>
                    <span className="sc-name">{it.shop.name}</span>
                    <span className="sc-cat"><span className="cat-dot" style={{ '--cat-dot-color': getCategoryColor(it.shop.category) } as React.CSSProperties} /> {getCategoryName(it.shop.category)}</span>
                    <span className="sc-loc">{it.gateName}{it.building ? ` · ${it.building}` : ''}</span>
                  </button>
                  <button className="msc-remove" title="取消收藏" onClick={() => it.shop.id && unfavorite.mutate(it.shop.id)}>
                    <Heart size={12} strokeWidth={2} fill="currentColor" /> 移除
                  </button>
                </motion.div>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

/* ========== 我来推荐：向名录投稿 ========== */
interface Recommendation { name: string; gateName: string; category: string; reason: string; author: string; date: string }
const REC_KEY = 'ysu-recommendations';

function loadRecs(): Recommendation[] {
  try { return JSON.parse(localStorage.getItem(REC_KEY) ?? '[]'); } catch { return []; }
}

export function RecommendView() {
  const { gates } = useAppData();
  const [name, setName] = useState('');
  const [gateName, setGateName] = useState(gates[0]?.name ?? '');
  const [category, setCategory] = useState<string>(CATEGORIES[0].id);
  const [reason, setReason] = useState('');
  const [author, setAuthor] = useState('');
  const [recs, setRecs] = useState<Recommendation[]>(loadRecs);
  const [justSent, setJustSent] = useState(false);

  const submit = () => {
    if (!name.trim() || !reason.trim()) return;
    const rec: Recommendation = {
      name: name.trim(), gateName, category,
      reason: reason.trim(), author: author.trim(),
      date: new Date().toLocaleDateString('zh-CN'),
    };
    const next = [rec, ...recs];
    setRecs(next);
    localStorage.setItem(REC_KEY, JSON.stringify(next));
    setName(''); setReason(''); setAuthor('');
    setJustSent(true);
    window.setTimeout(() => setJustSent(false), 2500);
  };

  return (
    <div className="promo-page">
      <header className="promo-header">
        <div className="masthead-kicker">我的 · 我来推荐</div>
        <h1 className="promo-title">把好店分享给大家</h1>
        <p className="promo-sub">推荐会先在本地保存，待接入后端后统一审核收录</p>
      </header>

      <main className="promo-body">
        <div className="detail-building" style={{ '--accent': 'var(--accent)' } as React.CSSProperties}>
          <div className="db-header no-toggle"><div className="db-info"><h3>推荐一家店</h3><p>带 * 为必填</p></div></div>
          <div className="db-body">
            <div className="auth-form">
              <input type="text" placeholder="店名 *" value={name} onChange={e => setName(e.target.value)} />
              <div className="rec-twocol">
                <select value={gateName} onChange={e => setGateName(e.target.value)} aria-label="所在校门">
                  {gates.map(g => <option key={g.id} value={g.name}>{g.name}</option>)}
                </select>
                <select value={category} onChange={e => setCategory(e.target.value)} aria-label="分类">
                  {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <textarea placeholder="一句话推荐 *（为什么值得去）" value={reason} rows={3} onChange={e => setReason(e.target.value)} />
              <input type="text" placeholder="你的昵称（可选）" value={author} onChange={e => setAuthor(e.target.value)} />
              <button className="auth-submit" disabled={!name.trim() || !reason.trim()} onClick={submit}>
                {justSent ? '已收到，感谢推荐 ❦' : '提交推荐'}
              </button>
            </div>
          </div>
        </div>

        {recs.length > 0 && (
          <div className="detail-building" style={{ marginTop: 14 } as React.CSSProperties}>
            <div className="db-header no-toggle"><div className="db-info"><h3>我的推荐（{recs.length}）</h3><p>保存在本机，接入后端后同步</p></div></div>
            <div className="db-body">
              {recs.map((r, i) => (
                <div key={i} className="rec-item">
                  <div className="rec-head">
                    <span className="cat-dot" style={{ '--cat-dot-color': getCategoryColor(r.category) } as React.CSSProperties} />
                    <strong>{r.name}</strong>
                    <span className="rec-meta">{r.gateName} · {r.date}{r.author ? ` · ${r.author}` : ''}</span>
                  </div>
                  <p>{r.reason}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

/* ========== 想去清单：记下来，慢慢去逛 ========== */
interface WishItem extends ShopRef { key: string }
const WISH_KEY = 'ysu-wishlist';

function loadWishlist(): WishItem[] {
  try { return JSON.parse(localStorage.getItem(WISH_KEY) ?? '[]'); } catch { return []; }
}

export function WishlistView({ onOpenShop }: { onOpenShop: OpenShopFn }) {
  const { searchAllShops } = useAppData();
  const [items, setItems] = useState<WishItem[]>(loadWishlist);
  const [query, setQuery] = useState('');

  const save = (next: WishItem[]) => { setItems(next); localStorage.setItem(WISH_KEY, JSON.stringify(next)); };

  const results = query.trim() ? searchAllShops(query.trim()).slice(0, 12) : [];
  const keys = new Set(items.map(i => i.key));

  const add = (r: { shop: Shop; gate: Gate; building?: string; floor?: string; direction: string }) => {
    const key = `${r.gate.id}:${r.building ?? ''}:${r.floor ?? ''}:${r.shop.name}`;
    if (keys.has(key)) return;
    save([...items, { key, shop: r.shop, gateName: r.gate.name, building: r.building, floor: r.floor, location: r.direction }]);
  };

  return (
    <div className="promo-page">
      <header className="promo-header">
        <div className="masthead-kicker">我的 · 想去清单</div>
        <h1 className="promo-title">想去的地方</h1>
        <p className="promo-sub">搜索店铺加入清单，逛完一家勾一家</p>
      </header>

      <main className="promo-body">
        <div className="detail-search">
          <span className="ds-icon"><Search size={15} /></span>
          <input type="text" placeholder="搜索全部门店，加入清单…" value={query} onChange={e => setQuery(e.target.value)} />
          {query && <button className="ds-clear" aria-label="清除搜索" onClick={() => setQuery('')}>✕</button>}
        </div>

        {query.trim() && (
          <div className="mine-search-results">
            {results.length === 0 ? (
              <EmptyState
                icon={<SearchX size={20} strokeWidth={1.6} />}
                title={`没找到和「${query.trim()}」相关的店`}
                hint="换个关键词试试"
                action={{ label: '清除搜索', onClick: () => setQuery('') }}
              />
            ) : results.map((r, i) => {
              const key = `${r.gate.id}:${r.building ?? ''}:${r.floor ?? ''}:${r.shop.name}`;
              const added = keys.has(key);
              return (
                <div key={i} className="mine-result-row">
                  <div className="mrr-text">
                    <strong>{r.shop.name}</strong>
                    <span>{r.gate.name}{r.building ? ` · ${r.building}` : ''} · {r.direction}</span>
                  </div>
                  <button className={`eis-btn ${added ? 'added' : ''}`} disabled={added} onClick={() => add(r)}>
                    {added ? '已在清单' : '+ 加入'}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {items.length === 0 ? (
          <EmptyState
            icon={<ListChecks size={22} strokeWidth={1.6} />}
            title="清单还是空的"
            hint="在上面搜一家想去的店，点「+ 加入」记下来，逛完一家勾一家"
          />
        ) : (
          <div className="shop-grid" style={{ marginTop: 14 }}>
            {items.map((it, i) => (
              <motion.div key={it.key} className="shop-card mine-shop-card"
                style={{ '--cat-color': getCategoryColor(it.shop.category) } as React.CSSProperties}
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                <button className="msc-main" onClick={() => onOpenShop(it.shop, it.gateName, it.building, it.floor, it.location)}>
                  <span className="sc-name">{it.shop.name}</span>
                  <span className="sc-cat"><span className="cat-dot" style={{ '--cat-dot-color': getCategoryColor(it.shop.category) } as React.CSSProperties} /> {getCategoryName(it.shop.category)}</span>
                  <span className="sc-loc">{it.gateName}{it.building ? ` · ${it.building}` : ''} · {it.location}</span>
                </button>
                <button className="msc-remove" title="从清单移除" onClick={() => save(items.filter(x => x.key !== it.key))}>
                  <X size={12} strokeWidth={2} /> 移除
                </button>
              </motion.div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

/* ========== 我的（移动端聚合页） ========== */
const MINE_ICONS = { favorites: Heart, recommend: Megaphone, wishlist: ListChecks } as const;

export function MineView({ onNavigate, onOpenSettings }: { onNavigate: (p: 'favorites' | 'recommend' | 'wishlist') => void; onOpenSettings: () => void }) {
  return (
    <div className="promo-page">
      <header className="promo-header">
        <div className="masthead-kicker">第肆编 · 我的</div>
        <h1 className="promo-title">我的</h1>
        <p className="promo-sub">收藏、推荐与想去的地方</p>
      </header>

      <main className="promo-body">
        <div className="mine-list">
          {MINE_ITEMS.map((item) => {
            const Icon = MINE_ICONS[item.id as keyof typeof MINE_ICONS];
            return (
              <button key={item.id} className="mine-row" onClick={() => onNavigate(item.id)}>
                <span className="mine-row-icon"><Icon size={17} strokeWidth={1.8} /></span>
                <span className="mine-row-text">
                  <strong>{item.label}</strong>
                  <span>{item.desc}</span>
                </span>
                <ChevronRight size={16} strokeWidth={1.8} className="mine-row-chevron" />
              </button>
            );
          })}
          <button className="mine-row" onClick={onOpenSettings}>
            <span className="mine-row-icon"><Settings size={17} strokeWidth={1.8} /></span>
            <span className="mine-row-text">
              <strong>设置</strong>
              <span>账号、主题与关于</span>
            </span>
            <ChevronRight size={16} strokeWidth={1.8} className="mine-row-chevron" />
          </button>
        </div>
      </main>
    </div>
  );
}
