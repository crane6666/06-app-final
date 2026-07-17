import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../hooks/useTheme';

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
                  <p>7个校门 · 100+真实店铺</p>
                  <p style={{ opacity: 0.5, fontSize: 12, marginTop: 8 }}>v2.0 双主题版</p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
