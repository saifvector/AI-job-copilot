'use client';

import * as React from 'react';
import Link from 'next/link';
import { ProfileHealthData } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { ArrowUpRight } from 'lucide-react';

interface ProfileHealthCardProps {
  data: ProfileHealthData | null;
  loading?: boolean;
}

export function ProfileHealthCard({ data, loading }: ProfileHealthCardProps) {
  if (loading || !data) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle>Profile Health</CardTitle>
          <CardDescription>Completeness across core candidate pillars</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="h-10 w-24 bg-muted rounded animate-pulse" />
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-5 w-full bg-muted rounded animate-pulse" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const safePct = (n: number | undefined) => (typeof n === 'number' && Number.isFinite(n) ? Math.round(n) : 0);
  const overall = safePct(data.overallScore);
  const { breakdown } = data;

  const pillars = [
    { name: 'Resume completeness', score: safePct(breakdown?.resumeCompleteness) },
    { name: 'Skill coverage', score: safePct(breakdown?.skillCoverage) },
    { name: 'Experience depth', score: safePct(breakdown?.experienceCoverage) },
    { name: 'Education & credentials', score: safePct(breakdown?.educationCoverage) },
  ];

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-4 flex-row items-start justify-between space-y-0 border-b border-border/70">
        <div className="space-y-1">
          <CardTitle>Profile Health</CardTitle>
          <CardDescription>Completeness index across four foundational pillars</CardDescription>
        </div>
        <Link
          href="/profile-health"
          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline shrink-0"
        >
          <span>Full audit</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </CardHeader>

      <CardContent className="pt-5 flex-1 flex flex-col justify-between gap-6">
        <div className="flex items-baseline justify-between gap-4">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[40px] font-semibold tracking-[-0.03em] leading-none tabular-nums text-foreground">
              {overall}
            </span>
            <span className="text-sm text-muted-foreground tabular-nums">/ 100</span>
          </div>
          <span className="text-xs font-medium text-muted-foreground">
            {overall >= 80 ? 'Well-calibrated' : overall >= 50 ? 'Needs enrichment' : 'Incomplete'}
          </span>
        </div>

        <div className="space-y-3.5">
          {pillars.map((pillar) => (
            <div key={pillar.name} className="space-y-1.5">
              <div className="flex items-center justify-between text-[12.5px]">
                <span className="text-muted-foreground">{pillar.name}</span>
                <span className="font-medium tabular-nums text-foreground">{pillar.score}%</span>
              </div>
              <Progress value={pillar.score} />
            </div>
          ))}
        </div>

        {data.actionableRecommendations && data.actionableRecommendations.length > 0 && (
          <div className="pt-4 border-t border-border/70 text-[12.5px] leading-relaxed text-muted-foreground">
            <span className="font-medium text-foreground">Recommended next step: </span>
            {data.actionableRecommendations[0]}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
