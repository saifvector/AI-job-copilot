'use client';

import { useEffect } from 'react';
import { useUIStore } from '@/store/ui-store';

const STORAGE_KEY = 'meridian-theme';

/**
 * Manages dark/light/system theme with localStorage persistence.
 * Syncs with the inline head script in layout.tsx to eliminate hydration flicker.
 */
export function useTheme() {
  const { theme, setTheme } = useUIStore();

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'dark' || saved === 'system') {
        if (saved !== theme) {
          setTheme(saved);
        }
      }
    } catch {
      // Ignore storage access errors
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const root = window.document.documentElement;
    const apply = (mode: 'light' | 'dark' | 'system') => {
      root.classList.remove('light', 'dark');
      if (mode === 'system') {
        const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        root.classList.add(systemDark ? 'dark' : 'light');
      } else {
        root.classList.add(mode);
      }
    };

    apply(theme);
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Ignore storage access errors
    }

    if (theme === 'system') {
      const media = window.matchMedia('(prefers-color-scheme: dark)');
      const handler = () => apply('system');
      media.addEventListener('change', handler);
      return () => media.removeEventListener('change', handler);
    }
  }, [theme]);

  return { theme, setTheme };
}
