'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Play,
  ListFilter,
  Plus,
  RefreshCw,
  History,
  Sparkles,
  Flame,
} from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { PageHeader } from '@/components/common/page-header';
import { useInterviewStore } from '@/store';
import {
  InterviewAnalyticsHeader,
  QuestionCard,
  PracticeModal,
  GenerateQuestionsModal,
  CoachingRoadmap,
} from '@/features/interview';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { InterviewQuestion } from '@/types';

export default function InterviewDashboardPage() {
  const {
    questions,
    sessions,
    analytics,
    coaching,
    loading,
    fetchQuestions,
    fetchAnalytics,
    fetchCoaching,
    fetchSessions,
  } = useInterviewStore();

  const [activeQuestion, setActiveQuestion] = useState<InterviewQuestion | null>(null);
  const [isPracticeModalOpen, setIsPracticeModalOpen] = useState(false);
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);

  useEffect(() => {
    fetchQuestions();
    fetchAnalytics();
    fetchCoaching('Senior Full-Stack Engineer');
    fetchSessions();
  }, [fetchQuestions, fetchAnalytics, fetchCoaching, fetchSessions]);

  const handlePractice = (q: InterviewQuestion) => {
    setActiveQuestion(q);
    setIsPracticeModalOpen(true);
  };

  const handleRefresh = () => {
    fetchQuestions();
    fetchAnalytics();
    fetchCoaching();
    fetchSessions();
  };

  const featuredQuestions = questions.slice(0, 6);

  return (
    <AppShell>
      <PageHeader
        title="Interview Prep"
        description="Practice technical, behavioral, and system design questions with structured evaluation and timed mock loops."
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
            <Link href="/interview/practice">
              <Button variant="outline" size="sm" leftIcon={<ListFilter className="h-3.5 w-3.5" />}>
                Question Bank
              </Button>
            </Link>
            <Link href="/interview/mock">
              <Button variant="outline" size="sm" leftIcon={<Flame className="h-3.5 w-3.5" />}>
                Mock Simulation
              </Button>
            </Link>
            <Button
              size="sm"
              onClick={() => setIsGenerateModalOpen(true)}
              leftIcon={<Plus className="h-3.5 w-3.5" />}
            >
              Generate Pack
            </Button>
          </>
        }
      />

      <div className="space-y-6">
        <InterviewAnalyticsHeader
          analytics={analytics}
          coaching={coaching}
          loading={loading && !analytics}
        />

        <Tabs defaultValue="practice" className="space-y-4">
          <TabsList>
            <TabsTrigger value="practice" className="gap-1.5">
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Practice ({questions.length})</span>
            </TabsTrigger>
            <TabsTrigger value="roadmap" className="gap-1.5">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Coaching Roadmap</span>
            </TabsTrigger>
            <TabsTrigger value="history" className="gap-1.5">
              <History className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Mock History ({sessions.length})</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="practice" className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold text-foreground">Featured questions</h2>
              <Link
                href="/interview/practice"
                className="text-xs font-medium text-primary hover:underline"
              >
                View all ({questions.length})
              </Link>
            </div>

            {questions.length === 0 && !loading ? (
              <EmptyState
                title="No interview questions generated yet"
                description="Generate role-specific technical, behavioral, and system design prompts grounded in your resume."
                action={
                  <Button
                    size="sm"
                    onClick={() => setIsGenerateModalOpen(true)}
                    leftIcon={<Plus className="h-3.5 w-3.5" />}
                  >
                    Generate Question Pack
                  </Button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {featuredQuestions.map((q) => (
                  <QuestionCard key={q.id} question={q} onPractice={handlePractice} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="roadmap">
            <CoachingRoadmap coaching={coaching} loading={loading && !coaching} />
          </TabsContent>

          <TabsContent value="history" className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold text-foreground">Mock interview history</h2>
              <Link href="/interview/mock">
                <Button size="sm" leftIcon={<Play className="h-3.5 w-3.5" />}>
                  Start Mock Interview
                </Button>
              </Link>
            </div>

            {sessions.length === 0 ? (
              <EmptyState
                icon={<Flame className="h-5 w-5" />}
                title="No mock interviews completed yet"
                description="Run a timed multi-question simulation to evaluate accuracy, pacing, and communication."
                action={
                  <Link href="/interview/mock">
                    <Button size="sm">Launch Mock Simulation</Button>
                  </Link>
                }
              />
            ) : (
              <div className="space-y-3">
                {sessions.map((session) => (
                  <Card
                    key={session.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[14px] font-semibold text-foreground">
                          {session.role}
                        </span>
                        <Badge variant="outline" className="tabular-nums">
                          {new Intl.DateTimeFormat(undefined).format(new Date(session.createdAt))}
                        </Badge>
                      </div>
                      {session.feedback && (
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {typeof session.feedback === 'string'
                            ? session.feedback
                            : session.feedback.summary || 'Completed session.'}
                        </p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[11px] text-muted-foreground">Score</div>
                      <div className="text-xl font-semibold tabular-nums text-success">
                        {Math.round(session.score)}%
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      <PracticeModal
        question={activeQuestion}
        isOpen={isPracticeModalOpen}
        onClose={() => {
          setIsPracticeModalOpen(false);
          setActiveQuestion(null);
        }}
      />

      <GenerateQuestionsModal
        isOpen={isGenerateModalOpen}
        onClose={() => setIsGenerateModalOpen(false)}
        onSuccess={() => {
          fetchQuestions();
          fetchAnalytics();
        }}
      />
    </AppShell>
  );
}
