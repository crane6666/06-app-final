import { useState, useEffect } from 'react';
import { ThemeContext, type Theme, type ThemeContextValue } from './theme-context';

/**
 * 主题提供者：不做界面内切换。
 * 亮色入口（index.html）固定 classic（纸面），夜间入口（glass.html）强制 glass（夜印）。
 */
export function ThemeProvider({ children, forceTheme }: { children: React.ReactNode; forceTheme?: Theme }) {
  const [theme] = useState<Theme>(() => forceTheme ?? 'classic');

  useEffect(() => {
    // 同步到 document 属性供 CSS 选择器使用
    document.documentElement.setAttribute('data-theme', theme);
    if (theme === 'glass') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const value: ThemeContextValue = {
    theme,
    setTheme: () => {},
    toggleTheme: () => {},
    isGlass: theme === 'glass',
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
