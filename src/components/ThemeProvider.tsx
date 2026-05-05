import React, { useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { LIGHT_THEME, DARK_THEME, type AppTheme } from '../constants/theme';
import { useSettingsStore } from '../features/settings/store/settingsStore';

const ThemeContext = React.createContext<AppTheme>(LIGHT_THEME as AppTheme);

export const useTheme = () => React.useContext(ThemeContext);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const systemScheme = useColorScheme();
  const isDarkMode = useSettingsStore(s => s.isDarkMode);
  const theme: AppTheme = useMemo(
    () => (isDarkMode || systemScheme === 'dark' ? DARK_THEME : LIGHT_THEME),
    [isDarkMode, systemScheme],
  );

  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
};
