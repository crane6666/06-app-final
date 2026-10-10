import { MapPinOff, Home, Map, Tag } from 'lucide-react';

/** 404：页面不存在（未知路由 / 不存在的校门） */
export default function NotFoundView({ onHome, onManual, onPromotions }: {
  onHome: () => void;
  onManual: () => void;
  onPromotions: () => void;
}) {
  return (
    <div className="notfound-page">
      <div className="notfound-icon" aria-hidden="true"><MapPinOff size={40} strokeWidth={1.5} /></div>
      <h1 className="notfound-title">这一页迷路了</h1>
      <p className="notfound-sub">
        你要找的页面不存在，或者链接里的内容已经被搬走了。<br />
        别担心，好店都在，换个入口继续逛。
      </p>
      <div className="notfound-actions">
        <button className="btn-primary" onClick={onHome}><Home size={15} strokeWidth={1.8} /> 回首页</button>
        <button className="btn-ghost" onClick={onManual}><Map size={15} strokeWidth={1.8} /> 去校门导览</button>
        <button className="btn-ghost" onClick={onPromotions}><Tag size={15} strokeWidth={1.8} /> 看看今日优惠</button>
      </div>
    </div>
  );
}
