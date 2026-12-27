'use client';

import * as React from 'react';
import { SkillGapAnalysisData } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Check, Minus } from 'lucide-react';

interface SkillGapWidgetProps {
  data: SkillGapAnalysisData | null;
  loading?: boolean;
}

export function SkillGapWidget({ data, loading }: SkillGapWidgetProps) {
  if (loading || !data) {
    return (
      <Card className="h-full">
        <CardHeader className="border-b border-border/70">
          <CardTitle>Skill Gap Intelligence</CardTitle>
          <CardDescription>Market demand compared with your current profile</CardDescription>
        </CardHeader>
        <CardContent className="p-5">
          <div className="h-48 bg-muted rounded animate-pulse" />
        </CardContent>
      </Card>
    );
  }

  const { mostRequestedSkills, missingSkills, emergingSkills, recommendations } = data;
  const hasAny =
    mostRequestedSkills.length > 0 || missingSkills.length > 0 || emergingSkills.length > 0;

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="flex-row items-start justify-between space-y-0 border-b border-border/70">
        <div className="space-y-1">
          <CardTitle>Skill Gap Intelligence</CardTitle>
          <CardDescription>Employer requirements compared against your profile</CardDescription>
        </div>
        <span className="text-xs text-muted-foreground tabular-nums shrink-0">
          {data.totalAnalyzedJobs} roles analyzed
        </span>
      </CardHeader>

      <CardContent className="p-0 flex-1 flex flex-col justify-between">
        {!hasAny ? (
          <div className="p-8 text-center text-[13px] text-muted-foreground">
            Upload and parse a resume alongside synced jobs to compute skill demand and gaps.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-border flex-1">
            {/* Most Requested */}
            <div className="p-5 space-y-3">
              <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
                Most requested
              </div>
              <div className="space-y-2.5">
                {mostRequestedSkills.slice(0, 6).map((skill) => (
                  <div key={skill.name} className="flex items-center justify-between gap-2 text-[13px]">
                    <span className="flex items-center gap-2 min-w-0">
                      {skill.inCandidateProfile ? (
                        <Check className="h-3.5 w-3.5 text-success shrink-0" aria-hidden="true" />
                      ) : (
                        <Minus className="h-3.5 w-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
                      )}
                      <span className="truncate text-foreground">{skill.name}</span>
                    </span>
                    <span className="text-xs tabular-nums text-muted-foreground shrink-0">
                      {skill.percentage}%
                    </span>
                  </div>
                ))}
                {mostRequestedSkills.length === 0 && (
                  <p className="text-xs text-muted-foreground">No skill demand data yet.</p>
                )}
              </div>
            </div>

            {/* Missing Qualifications */}
            <div className="p-5 space-y-3">
              <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-destructive">
                Missing skills
              </div>
              <div className="space-y-2.5">
                {missingSkills.slice(0, 6).map((skill) => (
                  <div key={skill.name} className="flex items-center justify-between gap-2 text-[13px]">
                    <span className="truncate text-foreground">{skill.name}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                        {skill.priority}
                      </Badge>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {skill.percentage}%
                      </span>
                    </div>
                  </div>
                ))}
                {missingSkills.length === 0 && (
                  <p className="text-xs text-muted-foreground">No critical gaps flagged.</p>
                )}
              </div>
            </div>

            {/* Emerging */}
            <div className="p-5 space-y-3">
              <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-primary">
                Emerging signals
              </div>
              <div className="space-y-2.5">
                {emergingSkills.slice(0, 6).map((skill) => (
                  <div key={skill.name} className="flex items-center justify-between gap-2 text-[13px]">
                    <span className="truncate text-foreground">{skill.name}</span>
                    <span className="text-[11px] text-muted-foreground shrink-0">
                      {skill.category || 'Rising'}
                    </span>
                  </div>
                ))}
                {emergingSkills.length === 0 && (
                  <p className="text-xs text-muted-foreground">No emerging skills detected yet.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {recommendations && recommendations.length > 0 && (
          <div className="border-t border-border/70 bg-surface-subtle/35 px-5 py-3.5 text-[12.5px] leading-relaxed text-muted-foreground">
            <span className="font-medium text-foreground">Actionable note: </span>
            {recommendations[0]}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
