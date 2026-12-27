'use client';

import * as React from 'react';
import { CareerReadinessData } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface CareerReadinessCardProps {
  data: CareerReadinessData | null;
  loading?: boolean;
}

export function CareerReadinessCard({ data, loading }: CareerReadinessCardProps) {
  if (loading || !data) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle>Career Readiness</CardTitle>
          <CardDescription>Standing against active market requirements</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="h-10 w-24 bg-muted rounded animate-pulse" />
          <div className="grid grid-cols-2 gap-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-16 bg-muted rounded animate-pulse" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const safePct = (n: number | undefined) => (typeof n === 'number' && Number.isFinite(n) ? Math.round(n) : 0);
  const { tier, factors, explanation, keyCompetencies } = data;
  const score = safePct(data.careerReadinessScore);

  const metrics = [
    { label: 'Resume quality', value: safePct(factors?.resumeQuality) },
    { label: 'Skills alignment', value: safePct(factors?.skillsAlignment) },
    { label: 'Experience depth', value: safePct(factors?.experienceDepth) },
    { label: 'High-fit rate', value: safePct(factors?.marketMatchRate) },
  ];

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-4 flex-row items-start justify-between space-y-0 border-b border-border/70">
        <div className="space-y-1">
          <CardTitle>Career Readiness</CardTitle>
          <CardDescription>Evaluated from skills, experience, and match rates</CardDescription>
        </div>
        {tier && (
          <Badge variant={tier === 'Market Leader' ? 'success' : 'secondary'}>
            {tier}
          </Badge>
        )}
      </CardHeader>

      <CardContent className="pt-5 flex-1 flex flex-col justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[40px] font-semibold tracking-[-0.03em] leading-none tabular-nums text-foreground">
              {score}
            </span>
            <span className="text-sm text-muted-foreground tabular-nums">/ 100</span>
          </div>
          {explanation && (
            <p className="text-[13px] leading-relaxed text-muted-foreground">{explanation}</p>
          )}
        </div>

        <div className="grid grid-cols-2 border border-border rounded-md overflow-hidden divide-x divide-y divide-border/80 bg-surface-subtle/30">
          {metrics.map((m) => (
            <div key={m.label} className="px-4 py-3">
              <div className="text-[11px] text-muted-foreground">{m.label}</div>
              <div className="mt-1 text-lg font-semibold tabular-nums text-foreground">
                {m.value}%
              </div>
            </div>
          ))}
        </div>

        {keyCompetencies && keyCompetencies.length > 0 && (
          <div className="pt-4 border-t border-border/70 space-y-2">
            <div className="text-[11px] font-medium text-muted-foreground">
              Verified competencies
            </div>
            <div className="flex flex-wrap gap-1.5">
              {keyCompetencies.map((skill) => (
                <Badge key={skill} variant="outline" className="text-foreground/85">
                  {skill}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
