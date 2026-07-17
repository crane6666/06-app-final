import { createContext } from 'react';

export type Theme = 'classic' | 'glass';

export interface ThemeContextValue {
  theme: Theme;
  setTheme: (t: Theme) => void;
  toggleTheme: () => void;
  isGlass: boolean;
}

export const ThemeContext = createContext<ThemeContextValue>({
  theme: 'classic',
  setTheme: () => {},
  toggleTheme: () => {},
  isGlass: false,
});
