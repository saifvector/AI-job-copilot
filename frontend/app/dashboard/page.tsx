'use client';

import * as React from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/layout/app-shell';
import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/ui/button';
import { useDashboardStore } from '@/store/dashboard-store';
import { useAnalyticsStore } from '@/store/analytics-store';
import {
  DashboardKpiCards,
  MatchInsightsTable,
  ProfileHealthCard,
  CareerReadinessCard,
  SkillGapWidget,
} from '@/features/dashboard';
import { MatchDistributionChart } from '@/features/analytics';
import { ArrowUpRight, RefreshCw } from 'lucide-react';

export default function DashboardPage() {
  const {
    metrics,
    insights,
    profileHealth,
    careerReadiness,
    savedJobIds,
    loading,
    error,
    fetchDashboard,
    fetchProfileHealth,
    fetchCareerReadiness,
    toggleSaveJob,
  } = useDashboardStore();

  const { charts, skillGaps, fetchAnalytics, fetchSkillGaps } = useAnalyticsStore();

  React.useEffect(() => {
    fetchDashboard();
    fetchProfileHealth();
    fetchCareerReadiness();
    fetchAnalytics();
    fetchSkillGaps();
  }, [fetchDashboard, fetchProfileHealth, fetchCareerReadiness, fetchAnalytics, fetchSkillGaps]);

  const handleRefresh = async () => {
    await Promise.all([
      fetchDashboard(),
      fetchProfileHealth(),
      fetchCareerReadiness(),
      fetchAnalytics(),
      fetchSkillGaps(),
    ]);
  };

  return (
    <AppShell>
      <PageHeader
        title="Overview"
        description="Live career telemetry, role match quality, profile health, and identified market skill gaps."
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
            <Link href="/analytics">
              <Button size="sm" rightIcon={<ArrowUpRight className="h-3.5 w-3.5" />}>
                Analytics
              </Button>
            </Link>
          </>
        }
      />

      <div className="space-y-6">
        {error && (
          <div
            role="alert"
            className="flex items-center justify-between gap-4 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-[13px] text-destructive"
          >
            <span>{error}</span>
            <Button variant="ghost" size="sm" onClick={handleRefresh}>
              Retry
            </Button>
          </div>
        )}

        {/* Unified KPI Ledger */}
        <DashboardKpiCards metrics={metrics} loading={loading} />

        {/* Health & Readiness */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ProfileHealthCard data={profileHealth} loading={loading} />
          <CareerReadinessCard data={careerReadiness} loading={loading} />
        </div>

        {/* Top Match Insights */}
        <MatchInsightsTable
          matches={insights}
          savedJobIds={savedJobIds}
          onToggleSave={toggleSaveJob}
          loading={loading}
        />

        {/* Distribution + Skill Gaps */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4">
            <MatchDistributionChart data={charts?.matchDistribution || null} loading={loading} />
          </div>
          <div className="lg:col-span-8">
            <SkillGapWidget data={skillGaps} loading={loading} />
          </div>
        </div>

        {/* Quiet next-step navigation row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 border border-border rounded-lg bg-card divide-y sm:divide-y-0 sm:divide-x divide-border overflow-hidden">
          {[
            {
              href: '/matching',
              title: 'Run AI Matching',
              desc: 'Evaluate synced openings against your resume and filter by fit.',
            },
            {
              href: '/resume/tailor',
              title: 'Tailor Resume',
              desc: 'Build role-specific ATS and recruiter versions with diff view.',
            },
            {
              href: '/intelligence',
              title: 'Outcome Intelligence',
              desc: 'Record interviews, rejections, and offers to track conversion.',
            },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group flex items-start justify-between gap-4 p-5 transition-colors hover:bg-surface-subtle/50"
            >
              <div className="space-y-1">
                <div className="text-[13.5px] font-semibold text-foreground">{item.title}</div>
                <p className="text-xs leading-relaxed text-muted-foreground">{item.desc}</p>
              </div>
              <ArrowUpRight
                className="h-4 w-4 text-muted-foreground shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
