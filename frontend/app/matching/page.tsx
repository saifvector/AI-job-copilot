'use client';

import React, { useEffect } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { PageHeader } from '@/components/common/page-header';
import { useMatchingStore } from '@/store/matching-store';
import {
  MatchFiltersBar,
  TopMatchesShowcase,
  MatchResultsTable,
  MatchAnalysisModal,
  MatchingSkeleton,
  MatchingEmptyState,
} from '@/features/matching';
import { Button } from '@/components/ui/button';

export default function MatchingPage() {
  const {
    results,
    topMatches,
    selectedResult,
    loading,
    runningMatch,
    error,
    total,
    page,
    totalPages,
    lastRunResult,
    fetchResults,
    fetchTopMatches,
    runMatching,
    selectResult,
    setPage,
    clearError,
    filters,
  } = useMatchingStore();

  useEffect(() => {
    fetchResults();
    fetchTopMatches(5);
  }, [fetchResults, fetchTopMatches]);

  const hasActiveFilters = Boolean(
    filters.minScore || filters.role || filters.location || filters.company
  );

  return (
    <AppShell>
      <PageHeader
        title="AI Matches"
        description="Weighted multi-factor scoring comparing your profile against indexed job listings."
        action={
          <>
            {lastRunResult && (
              <span className="hidden lg:inline text-xs text-muted-foreground tabular-nums mr-1">
                Scored {lastRunResult.totalEvaluated} roles in {lastRunResult.durationMs}ms
              </span>
            )}
            <Button
              size="sm"
              onClick={() => runMatching({ limit: 500 })}
              disabled={runningMatch}
              leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${runningMatch ? 'animate-spin' : ''}`} />}
            >
              {runningMatch ? 'Scoring…' : 'Run Matching'}
            </Button>
          </>
        }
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
            <Button variant="ghost" size="sm" onClick={clearError}>
              Dismiss
            </Button>
          </div>
        )}

        {loading && results.length === 0 ? (
          <MatchingSkeleton />
        ) : (
          <div className="space-y-6">
            {topMatches.length > 0 && !hasActiveFilters && (
              <TopMatchesShowcase matches={topMatches} />
            )}

            <MatchFiltersBar />

            {results.length > 0 ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
                  <span>
                    Showing <strong className="font-medium text-foreground">{results.length}</strong> of{' '}
                    {total} evaluated matches
                  </span>
                  <span>Sorted by fit score</span>
                </div>

                <MatchResultsTable matches={results} />

                {totalPages > 1 && (
                  <div className="flex items-center justify-between border-t border-border pt-4">
                    <span className="text-xs text-muted-foreground tabular-nums">
                      Page {page} of {totalPages}
                    </span>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage(page - 1)}
                        disabled={page <= 1 || loading}
                        leftIcon={<ChevronLeft className="h-3.5 w-3.5" />}
                      >
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage(page + 1)}
                        disabled={page >= totalPages || loading}
                        rightIcon={<ChevronRight className="h-3.5 w-3.5" />}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <MatchingEmptyState isFiltered={hasActiveFilters} />
            )}
          </div>
        )}
      </div>

      <MatchAnalysisModal
        match={selectedResult}
        isOpen={Boolean(selectedResult)}
        onClose={() => selectResult(null)}
      />
    </AppShell>
  );
}
