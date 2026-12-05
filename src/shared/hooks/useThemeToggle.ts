import { useThemeMode } from '../../app/providers/ThemeProvider';

export const useThemeToggle = () => {
  const { mode, toggleTheme } = useThemeMode();
  return { mode, toggleTheme };
};
