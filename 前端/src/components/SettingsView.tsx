import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useAppData } from '../contexts/DataContext';
import { login as apiLogin, register as apiRegister } from '../api';

/* ============================================
   SettingsView · 设置（整页版）
   与「我的」页面同语言：居中报头 + 纸面分区卡
   ============================================ */
export default function SettingsView() {
  return (
    <div className="promo-page settings-view">
      <header className="promo-header">
        <div className="masthead-kicker">个性化你的体验</div>
        <h1 className="promo-title">设置</h1>
        <p className="promo-sub">账号登录 · 关于本指南</p>
      </header>

      <main className="promo-body settings-view-body">
        <AccountSection />
        <AboutSection />
      </main>

      <footer className="page-footer">
        <p>燕山大学周边生活指南 · 设置</p>
      </footer>
    </div>
  );
}

/** 关于：统计与数据源状态均为真实数据 */
function AboutSection() {
  const { gates, source } = useAppData();
  const shopCount = gates.reduce((sum, g) =>
    sum
    + g.insideBuildings.reduce((s, b) => s + b.floors.reduce((fs, f) => fs + f.shops.length, 0), 0)
    + g.outsideBuildings.reduce((s, b) => s + b.floors.reduce((fs, f) => fs + f.shops.length, 0), 0)
    + g.insideSpots.length + g.outsideSpots.length, 0);
  return (
    <div className="settings-section">
      <label className="settings-label">关于</label>
      <div className="settings-about">
        <p>燕山大学生活指南</p>
        <p>{gates.length} 个校门 · {shopCount} 家店铺</p>
        <p style={{ opacity: 0.5, fontSize: 12, marginTop: 8 }}>
          {source === 'api' ? '已连接后端 · 实时数据' : '离线数据 · 内置名录'}
        </p>
      </div>
    </div>
  );
}

/** 登录 / 注册 / 当前账号 */
function AccountSection() {
  const { user, logout } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (!email.trim() || !password) return;
    setBusy(true);
    setError('');
    try {
      if (mode === 'login') await apiLogin(email.trim(), password);
      else await apiRegister(email.trim(), password, name.trim() || undefined);
      setPassword('');
    } catch (e) {
      setError((e as Error).message || '操作失败');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="settings-section">
      <label className="settings-label">账号</label>
      {user ? (
        <div className="settings-about">
          <p>你好，{user.name || user.email}</p>
          <button className="auth-submit" onClick={logout} style={{ marginTop: 8 }}>退出登录</button>
        </div>
      ) : (
        <div className="auth-form">
          <div className="auth-tabs">
            <button className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>登录</button>
            <button className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>注册</button>
          </div>
          {mode === 'register' && (
            <input type="text" placeholder="昵称（可选）" value={name} onChange={e => setName(e.target.value)} />
          )}
          <input type="email" placeholder="邮箱" value={email} onChange={e => setEmail(e.target.value)} />
          <input type="password" placeholder="密码（至少6位）" value={password}
            onChange={e => setPassword(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') submit(); }} />
          <button className="auth-submit" disabled={busy || !email.trim() || !password} onClick={submit}>
            {busy ? '请稍候…' : mode === 'login' ? '登录' : '注册并登录'}
          </button>
          {error && <p className="auth-error">{error}</p>}
        </div>
      )}
    </div>
  );
}
