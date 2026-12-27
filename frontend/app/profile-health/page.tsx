'use client';

import * as React from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/layout/app-shell';
import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useDashboardStore } from '@/store/dashboard-store';
import { ArrowUpRight, CheckCircle2, RefreshCw } from 'lucide-react';

export default function ProfileHealthPage() {
  const { profileHealth, loading, fetchProfileHealth } = useDashboardStore();

  React.useEffect(() => {
    fetchProfileHealth();
  }, [fetchProfileHealth]);

  const safeNum = (v: number | undefined) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : 0);
  const overall = safeNum(profileHealth?.overallScore);
  const breakdown = profileHealth?.breakdown ?? {
    resumeCompleteness: 0,
    skillCoverage: 0,
    experienceCoverage: 0,
    educationCoverage: 0,
  };

  const pillars = [
    {
      title: 'Resume & header',
      weight: '25%',
      score: safeNum(breakdown.resumeCompleteness),
      description: 'Uploaded PDF/DOCX resume, target roles, location preferences, and summary.',
      actionHref: '/resume',
      actionLabel: 'Manage Resume',
    },
    {
      title: 'Skills coverage',
      weight: '25%',
      score: safeNum(breakdown.skillCoverage),
      description: 'Volume and category breadth of extracted technical and domain skills.',
      actionHref: '/resume/analysis',
      actionLabel: 'Review Skills',
    },
    {
      title: 'Experience depth',
      weight: '25%',
      score: safeNum(breakdown.experienceCoverage),
      description: 'Documented positions, tenure continuity, and role descriptions.',
      actionHref: '/profile',
      actionLabel: 'Open Profile',
    },
    {
      title: 'Education & credentials',
      weight: '25%',
      score: safeNum(breakdown.educationCoverage),
      description: 'Degree records, institutions, fields of study, and certifications.',
      actionHref: '/resume/analysis',
      actionLabel: 'View Credentials',
    },
  ];

  return (
    <AppShell>
      <PageHeader
        title="Profile Health Audit"
        description="Diagnostic completeness breakdown across the four equal-weight pillars feeding matching calibration."
        action={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchProfileHealth()}
              disabled={loading}
              leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />}
            >
              Re-evaluate
            </Button>
            <Link href="/dashboard">
              <Button variant="ghost" size="sm">Dashboard</Button>
            </Link>
          </>
        }
      />

      <div className="space-y-6">
        {/* Overall score band */}
        <Card>
          <CardContent className="p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                Overall score
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-[48px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-foreground">
                  {overall}
                </span>
                <span className="text-base text-muted-foreground tabular-nums">/ 100</span>
              </div>
              <p className="text-[13.5px] leading-relaxed text-muted-foreground">
                Computed evenly across resume completeness, skills, experience, and education.
              </p>
            </div>
            <div className="w-full sm:w-64 space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Completeness</span>
                <span className="tabular-nums font-medium text-foreground">{overall}%</span>
              </div>
              <Progress value={overall} className="h-2" />
            </div>
          </CardContent>
        </Card>

        {/* Four-pillar ledger */}
        <div className="grid grid-cols-1 md:grid-cols-2 border border-border rounded-lg bg-card divide-y md:divide-y-0 md:divide-x divide-border overflow-hidden">
          {pillars.map((p, idx) => (
            <div
              key={p.title}
              className={`p-5 flex flex-col justify-between gap-5 ${idx >= 2 ? 'md:border-t border-border' : ''}`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[14.5px] font-semibold text-foreground">{p.title}</h2>
                  <span className="text-sm font-semibold tabular-nums text-foreground">{p.score}%</span>
                </div>
                <p className="text-[12.5px] leading-relaxed text-muted-foreground">{p.description}</p>
              </div>
              <div className="space-y-3">
                <Progress value={p.score} />
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground tabular-nums">Weight {p.weight}</span>
                  <Link
                    href={p.actionHref}
                    className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                  >
                    <span>{p.actionLabel}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Strengths & Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader className="border-b border-border/70">
              <CardTitle>Verified Strengths</CardTitle>
              <CardDescription>Areas currently scored strongly</CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              {profileHealth?.strengths && profileHealth.strengths.length > 0 ? (
                <ul className="space-y-2.5 text-[13px]">
                  {profileHealth.strengths.map((str, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-foreground">
                      <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{str}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[13px] text-muted-foreground py-4">
                  Upload and analyze a resume to surface verified profile strengths.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-border/70">
              <CardTitle>Action Plan</CardTitle>
              <CardDescription>Concrete steps to improve calibration</CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              {profileHealth?.actionableRecommendations && profileHealth.actionableRecommendations.length > 0 ? (
                <ul className="space-y-2.5 text-[13px]">
                  {profileHealth.actionableRecommendations.map((rec, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-foreground">
                      <span className="text-xs font-mono tabular-nums text-muted-foreground mt-0.5 shrink-0">
                        {i + 1}.
                      </span>
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[13px] text-muted-foreground py-4">
                  No outstanding completeness recommendations.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
