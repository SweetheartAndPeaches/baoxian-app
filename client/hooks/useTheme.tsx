import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/useColorScheme';
import AsyncStorage from '@react-native-async-storage/async-storage';

enum COLOR_SCHEME_CHOICE {
  FOLLOW_SYSTEM = 'follow-system',
  DARK = 'dark',
  LIGHT = 'light',
}

const THEME_STORAGE_KEY = '@app_theme_preference';

type ThemeContextType = {
  theme: typeof Colors.light | typeof Colors.dark;
  isDark: boolean;
  toggleTheme: () => void;
  setTheme: (scheme: COLOR_SCHEME_CHOICE) => void;
  themePreference: COLOR_SCHEME_CHOICE;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemColorScheme = useColorScheme();
  const [themePreference, setThemePreferenceState] = useState<COLOR_SCHEME_CHOICE>(COLOR_SCHEME_CHOICE.FOLLOW_SYSTEM);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadThemePreference();
  }, []);

  const loadThemePreference = async () => {
    try {
      const savedPreference = await AsyncStorage.getItem(THEME_STORAGE_KEY);
      if (savedPreference && Object.values(COLOR_SCHEME_CHOICE).includes(savedPreference as COLOR_SCHEME_CHOICE)) {
        setThemePreferenceState(savedPreference as COLOR_SCHEME_CHOICE);
      }
    } catch (error) {
      console.error('Failed to load theme preference:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const setTheme = async (scheme: COLOR_SCHEME_CHOICE) => {
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, scheme);
      setThemePreferenceState(scheme);
    } catch (error) {
      console.error('Failed to save theme preference:', error);
    }
  };

  const toggleTheme = () => {
    const currentColorScheme = themePreference === COLOR_SCHEME_CHOICE.FOLLOW_SYSTEM
      ? systemColorScheme
      : themePreference;

    if (currentColorScheme === 'dark') {
      setTheme(COLOR_SCHEME_CHOICE.LIGHT);
    } else {
      setTheme(COLOR_SCHEME_CHOICE.DARK);
    }
  };

  const getTheme = () => {
    const colorScheme = themePreference === COLOR_SCHEME_CHOICE.FOLLOW_SYSTEM
      ? systemColorScheme
      : themePreference;

    const isDark = colorScheme === 'dark';
    const theme = Colors[colorScheme ?? 'light'];

    return { theme, isDark };
  };

  if (isLoading) {
    return null;
  }

  return (
    <ThemeContext.Provider value={{ ...getTheme(), toggleTheme, setTheme, themePreference }}>
      {children}
    </ThemeContext.Provider>
  );
}

function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

export {
  useTheme,
  COLOR_SCHEME_CHOICE,
};
