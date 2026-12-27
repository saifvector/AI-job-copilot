'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { Search, Plus, ArrowLeft, RefreshCw } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { PageHeader } from '@/components/common/page-header';
import { useInterviewStore } from '@/store';
import {
  QuestionCard,
  PracticeModal,
  GenerateQuestionsModal,
} from '@/features/interview';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/ui/empty-state';
import { InterviewQuestion } from '@/types';
import { cn } from '@/lib/utils';

export default function InterviewPracticePage() {
  const {
    questions,
    loading,
    fetchQuestions,
    selectedCategory,
    selectedDifficulty,
    searchQuery,
    setSelectedCategory,
    setSelectedDifficulty,
    setSearchQuery,
  } = useInterviewStore();

  const [activeQuestion, setActiveQuestion] = useState<InterviewQuestion | null>(null);
  const [isPracticeModalOpen, setIsPracticeModalOpen] = useState(false);
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'unanswered'>('all');

  useEffect(() => {
    fetchQuestions();
  }, [fetchQuestions]);

  const categories = ['All', 'Technical', 'Behavioral', 'System Design', 'Project-Based', 'Resume-Based', 'HR'];
  const difficulties = ['All', 'Easy', 'Medium', 'Hard'];

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (selectedCategory && selectedCategory !== 'All' && q.category !== selectedCategory) return false;
      if (selectedDifficulty && selectedDifficulty !== 'All' && q.difficulty.toLowerCase() !== selectedDifficulty.toLowerCase()) return false;
      if (statusFilter === 'completed' && !q.isCompleted) return false;
      if (statusFilter === 'unanswered' && q.isCompleted) return false;
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        return (
          q.question.toLowerCase().includes(query) ||
          (q.explanation ? q.explanation.toLowerCase().includes(query) : false) ||
          q.category.toLowerCase().includes(query)
        );
      }
      return true;
    });
  }, [questions, selectedCategory, selectedDifficulty, statusFilter, searchQuery]);

  return (
    <AppShell>
      <div className="mb-3">
        <Link
          href="/interview"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Interview Prep</span>
        </Link>
      </div>

      <PageHeader
        title="Question Bank"
        description="Filter and practice prompts across technical, behavioral, architecture, and resume-based topics."
        action={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchQuestions()}
              disabled={loading}
              leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />}
            >
              Refresh
            </Button>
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

      <div className="space-y-5">
        <div className="rounded-lg border border-border bg-card p-4 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex-1 max-w-md">
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search topics, keywords, frameworks…"
                leftIcon={<Search className="h-3.5 w-3.5" />}
                aria-label="Search questions"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex h-8 items-center gap-0.5 rounded-md border border-border bg-surface-subtle p-0.5">
                {difficulties.map((diff) => {
                  const active = selectedDifficulty === diff || (!selectedDifficulty && diff === 'All');
                  return (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => setSelectedDifficulty(diff === 'All' ? null : diff)}
                      className={cn(
                        'h-full rounded-[4px] px-2.5 text-[11px] font-medium transition-colors cursor-pointer',
                        active ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {diff}
                    </button>
                  );
                })}
              </div>

              <div className="inline-flex h-8 items-center gap-0.5 rounded-md border border-border bg-surface-subtle p-0.5">
                {(['all', 'unanswered', 'completed'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={cn(
                      'h-full rounded-[4px] px-2.5 text-[11px] font-medium capitalize transition-colors cursor-pointer',
                      statusFilter === st ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pt-1 scrollbar-none">
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat || (!selectedCategory && cat === 'All');
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat === 'All' ? null : cat)}
                  className={cn(
                    'rounded-full border px-3 py-1 text-xs font-medium shrink-0 transition-colors cursor-pointer',
                    isSelected
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-transparent text-muted-foreground hover:text-foreground'
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
          <span>
            Showing <strong className="font-medium text-foreground">{filteredQuestions.length}</strong> of{' '}
            {questions.length} questions
          </span>
          {filteredQuestions.length > 0 && (
            <span>{filteredQuestions.filter((q) => q.isCompleted).length} completed</span>
          )}
        </div>

        {filteredQuestions.length === 0 ? (
          <EmptyState
            title="No matching questions found"
            description="Adjust your filters or generate a new question pack for your target role."
            action={
              <Button size="sm" onClick={() => setIsGenerateModalOpen(true)} leftIcon={<Plus className="h-3.5 w-3.5" />}>
                Generate Questions
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredQuestions.map((q) => (
              <QuestionCard
                key={q.id}
                question={q}
                onPractice={(question) => {
                  setActiveQuestion(question);
                  setIsPracticeModalOpen(true);
                }}
              />
            ))}
          </div>
        )}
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
        onSuccess={() => fetchQuestions()}
      />
    </AppShell>
  );
}
