'use client';

import * as React from 'react';
import { Moon, Sun, Monitor } from 'lucide-react';
import { useTheme } from '@/hooks/use-theme';
import { useMounted } from '@/hooks/use-mounted';

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();

  if (!mounted) {
    return <div className="h-8 w-8 rounded-md border border-border bg-card" aria-hidden="true" />;
  }

  const cycleTheme = () => {
    if (theme === 'dark') setTheme('light');
    else if (theme === 'light') setTheme('system');
    else setTheme('dark');
  };

  return (
    <button
      type="button"
      onClick={cycleTheme}
      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition-[color,background-color,border-color,transform] duration-150 hover:bg-accent hover:text-foreground active:scale-[0.96] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      aria-label={`Color theme: ${theme}. Activate to switch theme.`}
      title={`Theme: ${theme}`}
    >
      {theme === 'dark' && <Moon className="h-3.5 w-3.5" aria-hidden="true" />}
      {theme === 'light' && <Sun className="h-3.5 w-3.5" aria-hidden="true" />}
      {theme === 'system' && <Monitor className="h-3.5 w-3.5" aria-hidden="true" />}
    </button>
  );
}
