'use client';

import React, { useEffect } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { PageHeader } from '@/components/common/page-header';
import { useJobStore } from '@/store/job-store';
import {
  JobSearchBar,
  JobFiltersBar,
  JobsTable,
  JobDetailsModal,
  JobsSkeleton,
  JobsEmptyState,
} from '@/features/job-discovery';
import { Button } from '@/components/ui/button';
import {
  RefreshCw,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
} from 'lucide-react';

export default function JobsPage() {
  const {
    jobs,
    total,
    page,
    totalPages,
    selectedJob,
    filters,
    loading,
    syncing,
    error,
    syncResult,
    fetchJobs,
    searchJobs,
    setFilters,
    resetFilters,
    selectJob,
    syncJobs,
    setPage,
    resetError,
  } = useJobStore();

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const handleSearch = (query: string) => {
    searchJobs({ query, page: 1 });
  };

  const handleFilterChange = (newFilters: Parameters<typeof setFilters>[0]) => {
    setFilters(newFilters);
    searchJobs(newFilters);
  };

  const handleSync = async () => {
    await syncJobs();
  };

  const hasActiveFilters = Boolean(
    filters.query ||
      filters.role ||
      filters.location ||
      filters.source ||
      filters.minSalary ||
      (filters.sortBy && filters.sortBy !== 'newest')
  );

  return (
    <AppShell>
      <PageHeader
        title="Job Discovery"
        description="Search and filter aggregated positions from RemoteOK, Greenhouse, Lever, and Wellfound."
        action={
          <Button
            onClick={handleSync}
            disabled={syncing || loading}
            size="sm"
            leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />}
          >
            {syncing ? 'Syncing…' : 'Sync Sources'}
          </Button>
        }
      />

      <div className="space-y-5">
        {syncResult && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2.5 rounded-lg border border-success/30 bg-success/10 px-4 py-3 text-[13px] text-success"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{syncResult.message}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-[13px] text-destructive"
          >
            <span className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </span>
            <Button variant="ghost" size="sm" onClick={resetError}>
              Dismiss
            </Button>
          </div>
        )}

        <JobSearchBar
          initialQuery={filters.query || ''}
          onSearch={handleSearch}
          loading={loading}
        />

        <JobFiltersBar
          filters={filters}
          onChange={handleFilterChange}
          onReset={resetFilters}
          loading={loading}
        />

        <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
          <span>
            Showing <strong className="font-medium text-foreground">{jobs.length}</strong> of{' '}
            {total.toLocaleString()} roles
          </span>
          {totalPages > 1 && (
            <span>
              Page {page} of {totalPages}
            </span>
          )}
        </div>

        {loading ? (
          <JobsSkeleton />
        ) : jobs.length > 0 ? (
          <div className="space-y-5">
            <JobsTable jobs={jobs} onSelectJob={(job) => selectJob(job)} />

            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-border pt-4">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage(page - 1)}
                  leftIcon={<ChevronLeft className="h-3.5 w-3.5" />}
                >
                  Previous
                </Button>
                <span className="text-xs text-muted-foreground tabular-nums">
                  Page {page} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages || loading}
                  onClick={() => setPage(page + 1)}
                  rightIcon={<ChevronRight className="h-3.5 w-3.5" />}
                >
                  Next
                </Button>
              </div>
            )}
          </div>
        ) : (
          <JobsEmptyState
            hasFilters={hasActiveFilters}
            onReset={resetFilters}
            onSync={handleSync}
            syncing={syncing}
          />
        )}
      </div>

      <JobDetailsModal
        job={selectedJob}
        isOpen={Boolean(selectedJob)}
        onClose={() => selectJob(null)}
      />
    </AppShell>
  );
}
