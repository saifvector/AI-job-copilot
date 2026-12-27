'use client';

import React, { useEffect } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { PageHeader } from '@/components/common/page-header';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { useTailoredResumeStore, useProfileStore } from '@/store';
import {
  ATSScoreCard,
  KeywordCoverageWidget,
  VersionComparisonView,
  ExportButtons,
  JobSelector,
} from '@/features/resume-tailoring';
import { FileText, History, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function ResumeTailoringPage() {
  const {
    resumes,
    selectedResume,
    selectedVersion,
    loading,
    error,
    fetchResumes,
    selectResumeById,
    selectVersion,
    tailorResume,
    clearError,
  } = useTailoredResumeStore();

  const { fetchProfile } = useProfileStore();

  useEffect(() => {
    fetchResumes();
    fetchProfile();
  }, [fetchResumes, fetchProfile]);

  const handleTailor = async (
    jobId: string,
    targetVersion: 'ats' | 'recruiter' | 'balanced',
    customInstructions?: string
  ) => {
    await tailorResume({
      jobId,
      targetVersion,
      customInstructions,
    });
  };

  return (
    <AppShell>
      <PageHeader
        title="Resume Tailoring"
        description="Generate ATS-aligned, recruiter-focused, and balanced resume versions grounded in your actual experience."
        action={selectedResume ? <ExportButtons version={selectedVersion} /> : undefined}
      />

      <div className="space-y-6">
        {error && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-[13px] text-destructive"
          >
            <span className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </span>
            <button
              type="button"
              onClick={clearError}
              className="text-xs font-medium hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-4">
            <JobSelector onTailor={handleTailor} loading={loading} />

            {resumes.length > 0 && (
              <Card>
                <div className="px-4 py-3 border-b border-border/70 flex items-center justify-between">
                  <span className="text-xs font-medium flex items-center gap-1.5 text-muted-foreground">
                    <History className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Tailored versions ({resumes.length})</span>
                  </span>
                </div>
                <div className="p-2 space-y-1 max-h-56 overflow-y-auto">
                  {resumes.map((item) => {
                    const isSelected = selectedResume?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => selectResumeById(item.id)}
                        className={cn(
                          'w-full text-left px-3 py-2.5 rounded-md border text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer',
                          isSelected
                            ? 'border-primary/40 bg-primary/10 text-foreground'
                            : 'border-transparent hover:bg-surface-subtle text-foreground'
                        )}
                      >
                        <div className="min-w-0">
                          <div className="truncate font-medium">{item.title}</div>
                          <div className="text-[11px] text-muted-foreground truncate">
                            {item.jobCompany}
                          </div>
                        </div>
                        <Badge variant="outline" className="shrink-0 tabular-nums">
                          ATS {Math.round(item.atsScore)}%
                        </Badge>
                      </button>
                    );
                  })}
                </div>
              </Card>
            )}
          </div>

          <div className="lg:col-span-7">
            {selectedResume ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <ATSScoreCard
                  score={selectedResume.atsScore}
                  breakdown={selectedResume.atsBreakdown}
                />
                <KeywordCoverageWidget analysis={selectedResume.keywordAnalysis} />
              </div>
            ) : (
              <Card className="border-dashed min-h-[300px] flex items-center justify-center p-8 text-center bg-surface-subtle/25">
                <CardContent className="space-y-3 max-w-md p-0">
                  <div className="w-11 h-11 rounded-md border border-border bg-card text-muted-foreground flex items-center justify-center mx-auto">
                    <FileText className="w-5 h-5 stroke-[1.5]" aria-hidden="true" />
                  </div>
                  <h2 className="text-[15px] font-semibold text-foreground">
                    Select a target role
                  </h2>
                  <p className="text-[13px] text-muted-foreground leading-relaxed">
                    Choose a synced opportunity on the left to compute ATS compatibility and generate tailored drafts for comparison and export.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {selectedResume && (
          <div className="pt-2 space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border/70 pb-3">
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Version Comparison
                </h2>
                <p className="text-xs text-muted-foreground">
                  Inspect bullet refinements and keyword alignment across generated drafts.
                </p>
              </div>
              <ExportButtons version={selectedVersion} />
            </div>

            <VersionComparisonView
              tailoredResume={selectedResume}
              activeVersionKey={selectedVersion}
              onSelectVersion={selectVersion}
            />
          </div>
        )}
      </div>
    </AppShell>
  );
}
