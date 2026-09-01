import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../hooks/useTheme';
import { useAuth } from '../contexts/AuthContext';
import { login as apiLogin, register as apiRegister } from '../api';

export default function SettingsPanel() {
  const [open, setOpen] = useState(false);
  const { theme, setTheme, isGlass } = useTheme();

  return (
    <>
      {/* Floating Toggle Button */}
      <motion.button
        className="settings-fab"
        onClick={() => setOpen(v => !v)}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.92 }}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.5, type: 'spring', stiffness: 260, damping: 20 }}
        aria-label="设置"
      >
        <motion.span
          animate={{ rotate: open ? 90 : 0 }}
          transition={{ duration: 0.3 }}
          style={{ display: 'inline-block', fontSize: 20 }}
        >
          {open ? '✕' : '⚙️'}
        </motion.span>
      </motion.button>

      {/* Backdrop */}
      <AnimatePresence>
        {open && (
          <motion.div
            className="settings-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Settings Panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            className="settings-panel"
            initial={{ x: 320, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 320, opacity: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
          >
            <div className="settings-header">
              <h3>⚙️ 设置</h3>
              <p>个性化你的体验</p>
            </div>

            <div className="settings-body">
              {/* Account */}
              <AccountSection />

              {/* Theme Toggle */}
              <div className="settings-section">
                <label className="settings-label">🎨 主题风格</label>
                <div className="theme-options">
                  <button
                    className={`theme-card ${theme === 'classic' ? 'active' : ''}`}
                    onClick={() => setTheme('classic')}
                  >
                    <div className="theme-preview classic-preview">
                      <div className="tp-bar" />
                      <div className="tp-card" />
                      <div className="tp-card-sm" />
                    </div>
                    <span className="theme-name">☀️ 经典明亮</span>
                    <span className="theme-desc">简洁清新，适合白天</span>
                    {theme === 'classic' && <span className="theme-check">✓</span>}
                  </button>

                  <button
                    className={`theme-card ${theme === 'glass' ? 'active' : ''}`}
                    onClick={() => setTheme('glass')}
                  >
                    <div className="theme-preview glass-preview">
                      <div className="tp-bar" />
                      <div className="tp-card" />
                      <div className="tp-card-sm" />
                    </div>
                    <span className="theme-name">🌙 液态玻璃</span>
                    <span className="theme-desc">深邃沉浸，暗色模式</span>
                    {theme === 'glass' && <span className="theme-check">✓</span>}
                  </button>
                </div>

                {/* Quick Toggle Switch */}
                <div className="theme-quick-toggle" onClick={() => setTheme(isGlass ? 'classic' : 'glass')}>
                  <span>{isGlass ? '🌙' : '☀️'}</span>
                  <span className="tqt-label">{isGlass ? '暗色模式' : '明亮模式'}</span>
                  <div className={`tqt-switch ${isGlass ? 'on' : ''}`}>
                    <div className="tqt-knob" />
                  </div>
                </div>
              </div>

              {/* About */}
              <div className="settings-section">
                <label className="settings-label">📱 关于</label>
                <div className="settings-about">
                  <p>🎓 燕山大学生活指南</p>
                  <p>7个校门 · 200+真实店铺</p>
                  <p style={{ opacity: 0.5, fontSize: 12, marginTop: 8 }}>全栈版 · 数据实时同步</p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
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
      <label className="settings-label">👤 账号</label>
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
