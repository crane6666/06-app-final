import { CloudOff, RefreshCw } from 'lucide-react';

/** 全站数据加载失败（断网 / API 与静态数据都不可用）：明确提示 + 重试，不白屏 */
export default function ErrorView({ onRetry, isRetrying }: { onRetry: () => void; isRetrying: boolean }) {
  return (
    <div className="error-page" role="alert">
      <div className="notfound-icon" aria-hidden="true"><CloudOff size={40} strokeWidth={1.5} /></div>
      <h1 className="notfound-title">数据暂时加载不出来</h1>
      <p className="notfound-sub">
        可能是网络断了，或者服务器正在开小差。<br />
        你的收藏和清单都还在本机，不用担心。
      </p>
      <button className="btn-primary" onClick={onRetry} disabled={isRetrying}>
        <RefreshCw size={15} strokeWidth={1.8} className={isRetrying ? 'spin' : undefined} />
        {isRetrying ? '正在重试…' : '重试一下'}
      </button>
    </div>
  );
}
