'use client';

import * as React from 'react';
import { DashboardOverview } from '@/types';
import { cn } from '@/lib/utils';

interface DashboardKpiCardsProps {
  metrics: DashboardOverview | null;
  loading?: boolean;
}

export function DashboardKpiCards({ metrics, loading }: DashboardKpiCardsProps) {
  if (loading || !metrics) {
    return (
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 divide-y sm:divide-y-0 sm:divide-x divide-border">
          {[...Array(7)].map((_, i) => (
            <div key={i} className="p-4 space-y-2.5 animate-pulse">
              <div className="h-3 w-16 bg-muted rounded" />
              <div className="h-7 w-12 bg-muted rounded" />
              <div className="h-2.5 w-20 bg-muted rounded" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const safeNum = (v: number | undefined | null) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
  const { trends } = metrics;

  const items = [
    {
      label: 'Roles indexed',
      value: safeNum(metrics.totalJobs).toLocaleString(),
      sub: 'Discovery pool',
      delta: null as number | null,
      suffix: '',
    },
    {
      label: 'Matched',
      value: safeNum(metrics.jobsMatched).toLocaleString(),
      sub: 'Evaluated',
      delta: safeNum(trends?.jobsMatchedDelta),
      suffix: '',
    },
    {
      label: 'Avg score',
      value: `${safeNum(metrics.averageMatchScore)}%`,
      sub: 'Compatibility',
      delta: safeNum(trends?.matchScoreDelta),
      suffix: '%',
    },
    {
      label: 'Excellent',
      value: safeNum(metrics.excellentMatches).toLocaleString(),
      sub: '85%+ fit',
      accent: 'text-success',
    },
    {
      label: 'Strong',
      value: safeNum(metrics.strongMatches).toLocaleString(),
      sub: '70–84% fit',
    },
    {
      label: 'Moderate',
      value: safeNum(metrics.moderateMatches).toLocaleString(),
      sub: '50–69% fit',
    },
    {
      label: 'Weak',
      value: safeNum(metrics.weakMatches).toLocaleString(),
      sub: 'Under 50%',
      accent: 'text-muted-foreground',
    },
  ];

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 divide-y sm:divide-y-0 sm:divide-x divide-border">
        {items.map((item) => {
          const hasDelta = typeof item.delta === 'number' && item.delta !== 0;
          const positive = hasDelta && item.delta! > 0;
          return (
            <div key={item.label} className="px-4 py-4 flex flex-col justify-between gap-2 min-w-0">
              <span className="text-[11px] font-medium text-muted-foreground truncate">
                {item.label}
              </span>
              <div className="flex items-baseline gap-2 min-w-0">
                <span
                  className={cn(
                    'text-[22px] font-semibold tracking-[-0.02em] tabular-nums leading-none text-foreground',
                    item.accent
                  )}
                >
                  {item.value}
                </span>
                {hasDelta && (
                  <span
                    className={cn(
                      'text-[11px] font-medium tabular-nums shrink-0',
                      positive ? 'text-success' : 'text-destructive'
                    )}
                  >
                    {positive ? `+${item.delta}` : item.delta}
                    {item.suffix}
                  </span>
                )}
              </div>
              <span className="text-[11px] text-muted-foreground/80 truncate">
                {item.sub}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
