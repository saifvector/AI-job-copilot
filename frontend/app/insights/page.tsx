'use client';

import * as React from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/layout/app-shell';
import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/ui/button';
import { useDashboardStore } from '@/store/dashboard-store';
import { useAnalyticsStore } from '@/store/analytics-store';
import { MatchInsightsTable, SkillGapWidget } from '@/features/dashboard';
import { Bookmark, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function InsightsPage() {
  const {
    insights,
    savedJobIds,
    loading,
    error,
    fetchDashboard,
    toggleSaveJob,
  } = useDashboardStore();

  const { skillGaps, fetchSkillGaps } = useAnalyticsStore();
  const [filterMode, setFilterMode] = React.useState<'all' | 'saved'>('all');

  React.useEffect(() => {
    fetchDashboard();
    fetchSkillGaps();
  }, [fetchDashboard, fetchSkillGaps]);

  const displayedMatches =
    filterMode === 'saved'
      ? insights.filter((item) => savedJobIds.includes(item.jobId))
      : insights;

  return (
    <AppShell>
      <PageHeader
        title="Match Insights"
        description="Inspect top-ranked opportunities, missing qualifications, and your saved bookmarks."
        action={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                fetchDashboard();
                fetchSkillGaps();
              }}
              disabled={loading}
              leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />}
            >
              Refresh
            </Button>
            <Link href="/dashboard">
              <Button variant="ghost" size="sm">Dashboard</Button>
            </Link>
          </>
        }
      />

      <div className="space-y-6">
        {error && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-[13px] text-destructive"
          >
            <span>{error}</span>
            <Button variant="ghost" size="sm" onClick={() => fetchDashboard()}>
              Retry
            </Button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex h-9 items-center gap-0.5 rounded-md border border-border bg-surface-subtle p-0.5">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={cn(
                'h-full rounded-[5px] px-3 text-xs font-medium transition-colors cursor-pointer',
                filterMode === 'all'
                  ? 'bg-card text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              All matches ({insights.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('saved')}
              className={cn(
                'inline-flex items-center gap-1.5 h-full rounded-[5px] px-3 text-xs font-medium transition-colors cursor-pointer',
                filterMode === 'saved'
                  ? 'bg-card text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Bookmark className="h-3 w-3" aria-hidden="true" />
              <span>Saved ({savedJobIds.length})</span>
            </button>
          </div>

          <span className="text-xs text-muted-foreground tabular-nums">
            {displayedMatches.length} results
          </span>
        </div>

        <MatchInsightsTable
          matches={displayedMatches}
          savedJobIds={savedJobIds}
          onToggleSave={toggleSaveJob}
          loading={loading}
        />

        <SkillGapWidget data={skillGaps} loading={loading} />
      </div>
    </AppShell>
  );
}
