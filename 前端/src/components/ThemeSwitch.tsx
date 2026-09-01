import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

/**
 * 昼夜主题动画开关：
 * 白昼 = 暖纸色轨道 + 金色太阳（右侧，缓慢自转）
 * 夜印 = 墨色轨道 + 米白月亮（左侧，轻轻摇摆）
 */
export default function ThemeSwitch() {
  const { isGlass, toggleTheme } = useTheme();

  return (
    <label className="switch" title="切换昼夜主题">
      <input
        type="checkbox"
        className="input"
        checked={isGlass}
        onChange={toggleTheme}
        aria-label="切换昼夜主题"
      />
      <span className="slider" />
      <span className="sun"><Sun size={21} strokeWidth={1.7} /></span>
      <span className="moon"><Moon size={21} strokeWidth={1.7} /></span>
    </label>
  );
}
