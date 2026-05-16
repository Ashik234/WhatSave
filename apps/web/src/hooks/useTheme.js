import { useState, useEffect } from 'react';
import { THEME_SCHEMES, DEFAULT_SCHEME, STORAGE_KEY } from '../config/themeConfig';

const MODE_STORAGE_KEY = 'theme-mode';

/**
 * Custom hook for managing theme state and applying CSS variables
 * @returns {Object} Theme state and control functions
 */
export function useTheme() {
  // Initialize state from localStorage or defaults
  const [scheme, setSchemeState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      // Validate that the saved scheme exists in configuration
      if (saved && THEME_SCHEMES[saved]) {
        return saved;
      }
    } catch (error) {
      console.warn('Failed to read theme scheme from localStorage:', error);
    }
    return DEFAULT_SCHEME;
  });

  const [mode, setModeState] = useState(() => {
    try {
      const saved = localStorage.getItem(MODE_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') {
        return saved;
      }
    } catch (error) {
      console.warn('Failed to read theme mode from localStorage:', error);
    }
    return 'dark';
  });

  // Apply CSS variables when scheme or mode changes
  useEffect(() => {
    try {
      const themeConfig = THEME_SCHEMES[scheme];
      if (!themeConfig) {
        console.error(`Theme scheme "${scheme}" not found, falling back to default`);
        setSchemeState(DEFAULT_SCHEME);
        return;
      }

      const colors = themeConfig[mode];
      if (!colors) {
        console.error(`Mode "${mode}" not found for scheme "${scheme}"`);
        return;
      }

      // Apply all color values to CSS variables
      const root = document.documentElement;
      root.style.setProperty('--color-bg-main', colors.bgMain);
      root.style.setProperty('--color-bg-sidebar', colors.bgSidebar);
      root.style.setProperty('--color-bg-header', colors.bgHeader);
      root.style.setProperty('--color-bg-input', colors.bgInput);
      root.style.setProperty('--color-msg-in', colors.msgIn);
      root.style.setProperty('--color-msg-out', colors.msgOut);
      root.style.setProperty('--color-system-msg', colors.systemMsg);
      root.style.setProperty('--color-text-primary', colors.textPrimary);
      root.style.setProperty('--color-text-secondary', colors.textSecondary);
      root.style.setProperty('--color-border', colors.border);
      root.style.setProperty('--color-primary', themeConfig.primary);
    } catch (error) {
      console.error('Failed to apply CSS variables:', error);
    }
  }, [scheme, mode]);

  // Add transition class after mount to prevent FOUC
  // Respect prefers-reduced-motion preference
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    
    if (!prefersReducedMotion) {
      const timer = setTimeout(() => {
        document.documentElement.classList.add('theme-transition');
      }, 100);

      return () => clearTimeout(timer);
    }
  }, []);

  // Persist scheme to localStorage
  const setScheme = (newScheme) => {
    try {
      // Validate scheme exists
      if (!THEME_SCHEMES[newScheme]) {
        console.warn(`Invalid scheme "${newScheme}", using default`);
        newScheme = DEFAULT_SCHEME;
      }
      localStorage.setItem(STORAGE_KEY, newScheme);
      setSchemeState(newScheme);
    } catch (error) {
      console.error('Failed to save theme scheme to localStorage:', error);
      // Still update state even if localStorage fails
      setSchemeState(newScheme);
    }
  };

  // Persist mode to localStorage
  const setMode = (newMode) => {
    try {
      if (newMode !== 'dark' && newMode !== 'light') {
        console.warn(`Invalid mode "${newMode}", using dark`);
        newMode = 'dark';
      }
      localStorage.setItem(MODE_STORAGE_KEY, newMode);
      setModeState(newMode);
    } catch (error) {
      console.error('Failed to save theme mode to localStorage:', error);
      // Still update state even if localStorage fails
      setModeState(newMode);
    }
  };

  // Toggle between dark and light modes
  const toggleMode = () => {
    setMode(mode === 'dark' ? 'light' : 'dark');
  };

  // Get available schemes for UI
  const availableSchemes = Object.keys(THEME_SCHEMES).map(key => ({
    key,
    name: THEME_SCHEMES[key].name,
    primary: THEME_SCHEMES[key].primary
  }));

  return {
    scheme,
    mode,
    setScheme,
    setMode,
    toggleMode,
    availableSchemes
  };
}
