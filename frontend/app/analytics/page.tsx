'use client';

import * as React from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/layout/app-shell';
import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/ui/button';
import { useAnalyticsStore } from '@/store/analytics-store';
import {
  MatchDistributionChart,
  SkillDemandChart,
  MissingSkillsChart,
  LocationDistributionChart,
  ProfileProgressChart,
} from '@/features/analytics';
import { RefreshCw } from 'lucide-react';

export default function AnalyticsPage() {
  const {
    charts,
    snapshots,
    loading,
    creatingSnapshot,
    error,
    fetchAnalytics,
    fetchSkillGaps,
    createSnapshot,
  } = useAnalyticsStore();

  React.useEffect(() => {
    fetchAnalytics();
    fetchSkillGaps();
  }, [fetchAnalytics, fetchSkillGaps]);

  const handleRefresh = async () => {
    await Promise.all([fetchAnalytics(), fetchSkillGaps()]);
  };

  return (
    <AppShell>
      <PageHeader
        title="Analytics"
        description="Match distributions, employer skill demand, missing-skill hotspots, location spread, and profile progress."
        action={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={loading}
              leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />}
            >
              Refresh
            </Button>
            <Link href="/dashboard">
              <Button variant="ghost" size="sm">Overview</Button>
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
            <Button variant="ghost" size="sm" onClick={handleRefresh}>
              Retry
            </Button>
          </div>
        )}

        {(charts?.latencyMs !== undefined || charts?.generatedAt) && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface-subtle/40 px-4 py-2.5 text-xs text-muted-foreground tabular-nums">
            <span>Aggregated from your live role inventory and candidate profile</span>
            <div className="flex items-center gap-4">
              {charts?.latencyMs !== undefined && <span>Query {charts.latencyMs}ms</span>}
              {charts?.generatedAt && (
                <span>
                  Updated {new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' }).format(new Date(charts.generatedAt))}
                </span>
              )}
            </div>
          </div>
        )}

        <ProfileProgressChart
          data={snapshots}
          loading={loading}
          onRecordSnapshot={createSnapshot}
          recordingSnapshot={creatingSnapshot}
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <MatchDistributionChart data={charts?.matchDistribution || null} loading={loading} />
          <LocationDistributionChart data={charts?.locationDistribution || []} loading={loading} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <SkillDemandChart data={charts?.topSkills || []} loading={loading} />
          <MissingSkillsChart data={charts?.missingSkills || []} loading={loading} />
        </div>
      </div>
    </AppShell>
  );
}
