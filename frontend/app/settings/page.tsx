'use client';

import * as React from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { PageHeader } from '@/components/common/page-header';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { SITE_CONFIG } from '@/lib/constants';
import { useTheme } from '@/hooks/use-theme';
import { cn } from '@/lib/utils';

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();

  const themeOptions: { value: 'dark' | 'light' | 'system'; label: string; desc: string }[] = [
    { value: 'dark', label: 'Carbon Dark', desc: 'Warm obsidian surfaces with verdigris accent' },
    { value: 'light', label: 'Editorial Light', desc: 'Alabaster paper surfaces with mineral pine accent' },
    { value: 'system', label: 'System', desc: 'Follow your operating system appearance' },
  ];

  return (
    <AppShell>
      <PageHeader
        title="Settings"
        description="Appearance preferences and connected backend environment details."
      />

      <div className="max-w-3xl space-y-6">
        <Card>
          <CardHeader className="border-b border-border/70">
            <CardTitle>Appearance</CardTitle>
            <CardDescription>Choose an independently calibrated theme for this device</CardDescription>
          </CardHeader>
          <CardContent className="pt-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {themeOptions.map((opt) => {
                const active = theme === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setTheme(opt.value)}
                    aria-pressed={active}
                    className={cn(
                      'rounded-md border p-4 text-left transition-[border-color,background-color] duration-150 cursor-pointer',
                      active
                        ? 'border-primary bg-primary/8 text-foreground'
                        : 'border-border bg-card hover:bg-surface-subtle text-foreground'
                    )}
                  >
                    <div className="text-[13px] font-semibold">{opt.label}</div>
                    <div className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-border/70">
            <CardTitle>Environment</CardTitle>
            <CardDescription>Read-only runtime endpoints configured for this frontend</CardDescription>
          </CardHeader>
          <CardContent className="pt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Backend API base URL"
              defaultValue={SITE_CONFIG.apiBaseUrl}
              disabled
              helperText="Set via NEXT_PUBLIC_API_URL"
            />
            <Input
              label="Environment"
              defaultValue={process.env.NEXT_PUBLIC_APP_ENV || 'development'}
              disabled
              helperText="Set via NEXT_PUBLIC_APP_ENV"
            />
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
