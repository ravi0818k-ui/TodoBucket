import React, { createContext, useContext, useMemo, ReactNode } from 'react';
import { useApp } from './AppContext';
import { THEMES, AppColors, ThemeName, priorityColorsForTheme } from '../constants/themes';

interface ThemeContextValue {
  colors: AppColors;
  themeName: ThemeName;
  isDark: boolean;
  priorityColors: Record<number, { bg: string; text: string }>;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { state } = useApp();
  const themeName = (state.settings.theme ?? 'pebble') as ThemeName;

  const value = useMemo<ThemeContextValue>(() => {
    const colors = THEMES[themeName] ?? THEMES.pebble;
    return {
      colors,
      themeName,
      isDark: colors.isDark,
      priorityColors: priorityColorsForTheme(colors.isDark),
    };
  }, [themeName]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
