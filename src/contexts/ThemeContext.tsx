import { useState, useEffect, useCallback } from 'react';
import { ThemeContext, type Theme, type ThemeContextValue } from './theme-context';

const STORAGE_KEY = 'ysu-map-theme';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === 'glass' || stored === 'classic') return stored;
    } catch {
      // localStorage 不可用（如隐私模式），忽略
    }
    // 默认跟随系统暗色模式
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'glass';
    }
    return 'classic';
  });

  useEffect(() => {
    // 同步到 document 属性供 CSS 选择器使用
    document.documentElement.setAttribute('data-theme', theme);
    // 同步 body 背景
    if (theme === 'glass') {
      document.body.style.background = '#0c1222';
    } else {
      document.body.style.background = '#f5f5f7';
    }
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // localStorage 不可用（如隐私模式），忽略
    }
  }, [theme]);

  const setTheme = useCallback((t: Theme) => setThemeState(t), []);

  const toggleTheme = useCallback(() => {
    setThemeState(prev => prev === 'classic' ? 'glass' : 'classic');
  }, []);

  const value: ThemeContextValue = {
    theme,
    setTheme,
    toggleTheme,
    isGlass: theme === 'glass',
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
