'use client';

import React, { useEffect, useState } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { PageHeader } from '@/components/common/page-header';
import { useApplicationAssistantStore } from '@/store/application-assistant-store';
import {
  AssistantAnalyticsHeader,
  JobSummaryCard,
  ResumeSelector,
  QuestionAnswerList,
  ChecklistProgress,
  ReviewScreen,
} from '@/features/application-assistant';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { apiClient } from '@/services/api-client';
import { Job } from '@/types';
import { ArrowRight, ArrowLeft, Save, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function ApplicationAssistantPage() {
  const {
    draft,
    drafts,
    answers,
    checklist,
    analytics,
    isGenerating,
    isSaving,
    isSubmitting,
    activeStep,
    accuracyConfirmed,
    fetchDrafts,
    fetchDraft,
    createDraft,
    generateAnswers,
    updateAnswer,
    selectResume,
    saveReviewDraft,
    validateChecklist,
    submitDraft,
    fetchAnalytics,
    setActiveStep,
    setAccuracyConfirmed,
  } = useApplicationAssistantStore();

  const [availableJobs, setAvailableJobs] = useState<Job[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string>('');
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null);

  useEffect(() => {
    fetchDrafts();
    fetchAnalytics();

    const loadJobs = async () => {
      try {
        const res = await apiClient.getJobs({ pageSize: 20 });
        const list = res.data?.items || [];
        setAvailableJobs(list);
        if (list.length > 0 && !selectedJobId) {
          setSelectedJobId(list[0].id);
        }
      } catch (err) {
        console.warn('Could not load jobs:', err);
      }
    };
    loadJobs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (drafts.length > 0 && !draft) {
      fetchDraft(drafts[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drafts]);

  const handleSelectJob = async (jobId: string) => {
    setSelectedJobId(jobId);
    const existing = drafts.find((d) => d.jobId === jobId);
    if (existing) {
      await fetchDraft(existing.id);
    } else {
      await createDraft({ jobId });
    }
  };

  const handleAnswerUpdate = (questionId: string, answer: string, isReviewed = true) => {
    updateAnswer(questionId, answer, isReviewed);
    setLastSavedTime('Saving…');

    const timer = setTimeout(async () => {
      await saveReviewDraft();
      setLastSavedTime(
        new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' }).format(new Date())
      );
    }, 1200);

    return () => clearTimeout(timer);
  };

  const currentScore = draft?.readinessScore ?? checklist?.readinessScore ?? 0;

  const steps = [
    { num: 1, label: 'Role & Resume' },
    { num: 2, label: 'Questions & Answers' },
    { num: 3, label: 'Readiness Audit' },
    { num: 4, label: 'Review & Confirm' },
  ];

  return (
    <AppShell>
      <PageHeader
        title="Application Assistant"
        description="Draft grounded application responses, attach a tailored resume, and audit readiness before confirming submission."
        action={
          drafts.length > 0 ? (
            <select
              aria-label="Switch application draft"
              value={draft?.id || ''}
              onChange={(e) => fetchDraft(e.target.value)}
              className="h-9 rounded-md border border-input bg-card px-3 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {drafts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.job?.title ? `${d.job.title} (${d.job.company})` : `Draft ${d.id.slice(0, 8)}`} [{d.status}]
                </option>
              ))}
            </select>
          ) : undefined
        }
      />

      <div className="space-y-6">
        <AssistantAnalyticsHeader analytics={analytics} currentScore={currentScore} />

        {/* Stepper */}
        <Card>
          <CardContent className="p-3 sm:p-4 space-y-3">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {steps.map((s) => {
                const isActive = activeStep === s.num;
                const isPassed = activeStep > s.num;
                return (
                  <button
                    key={s.num}
                    type="button"
                    onClick={() => setActiveStep(s.num)}
                    className={cn(
                      'flex items-center gap-2.5 p-2.5 rounded-md border text-left transition-colors cursor-pointer',
                      isActive
                        ? 'border-primary bg-primary/10 text-foreground'
                        : isPassed
                        ? 'border-success/30 bg-success/5 text-foreground'
                        : 'border-border bg-surface-subtle/35 text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-6 w-6 shrink-0 items-center justify-center rounded text-[11px] font-semibold tabular-nums',
                        isActive
                          ? 'bg-primary text-primary-foreground'
                          : isPassed
                          ? 'bg-success text-success-foreground'
                          : 'bg-secondary text-secondary-foreground'
                      )}
                    >
                      {isPassed ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : s.num}
                    </span>
                    <span className="truncate text-xs font-medium">{s.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between border-t border-border/70 pt-2.5 px-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {isSaving ? 'Saving changes…' : lastSavedTime ? `Saved at ${lastSavedTime}` : 'Autosave enabled'}
                </span>
              </span>
              <span className="tabular-nums">
                Readiness <strong className="font-medium text-foreground">{currentScore}%</strong>
              </span>
            </div>
          </CardContent>
        </Card>

        {activeStep === 1 && (
          <div className="space-y-5">
            {!draft && availableJobs.length > 0 && (
              <Card className="p-5 space-y-3">
                <h2 className="text-[14px] font-semibold text-foreground">Select a target role</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {availableJobs.map((j) => (
                    <button
                      key={j.id}
                      type="button"
                      onClick={() => handleSelectJob(j.id)}
                      className={cn(
                        'p-3.5 rounded-md border text-left transition-colors cursor-pointer',
                        selectedJobId === j.id
                          ? 'border-primary bg-primary/8'
                          : 'border-border hover:bg-surface-subtle/50'
                      )}
                    >
                      <p className="text-[13px] font-semibold text-foreground">{j.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {j.company} · {j.location}
                      </p>
                    </button>
                  ))}
                </div>
              </Card>
            )}

            <JobSummaryCard job={draft?.job} status={draft?.status} />

            <ResumeSelector
              selectedResumeId={draft?.selectedResumeId}
              onSelectResume={selectResume}
              jobId={draft?.jobId}
            />

            <div className="flex justify-end">
              <Button onClick={() => setActiveStep(2)} rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                Continue to Questions
              </Button>
            </div>
          </div>
        )}

        {activeStep === 2 && (
          <div className="space-y-5">
            <JobSummaryCard job={draft?.job} status={draft?.status} />

            <QuestionAnswerList
              questions={draft?.questions || []}
              answers={answers}
              onUpdateAnswer={handleAnswerUpdate}
              onRegenerateAnswers={() => generateAnswers({ regenerateAll: true })}
              isGenerating={isGenerating}
            />

            <div className="flex items-center justify-between gap-3">
              <Button variant="outline" size="sm" onClick={() => setActiveStep(1)} leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}>
                Back
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  validateChecklist();
                  setActiveStep(3);
                }}
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              >
                Readiness Audit
              </Button>
            </div>
          </div>
        )}

        {activeStep === 3 && (
          <div className="space-y-5">
            <JobSummaryCard job={draft?.job} status={draft?.status} />

            <ChecklistProgress
              checklist={checklist || (draft?.checklist as never) || null}
              onNavigateToStep={setActiveStep}
            />

            <div className="flex items-center justify-between gap-3">
              <Button variant="outline" size="sm" onClick={() => setActiveStep(2)} leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}>
                Back to Questions
              </Button>
              <Button size="sm" onClick={() => setActiveStep(4)} rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                Review & Confirm
              </Button>
            </div>
          </div>
        )}

        {activeStep === 4 && (
          <ReviewScreen
            draft={draft}
            accuracyConfirmed={accuracyConfirmed}
            onConfirmAccuracyChange={setAccuracyConfirmed}
            onSubmitDraft={async () => {
              await submitDraft();
            }}
            onBackToQuestions={() => setActiveStep(2)}
            isSubmitting={isSubmitting}
          />
        )}
      </div>
    </AppShell>
  );
}
