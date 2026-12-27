'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/app-shell';
import { apiClient, ApiClientError } from '@/services/api-client';
import { Job } from '@/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/loader';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import {
  ArrowLeft,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';

function formatSalary(min?: number | null, max?: number | null, currency: string = 'USD'): string {
  if (!min && !max) return 'Not disclosed';
  const symbol = currency === 'USD' ? '$' : `${currency} `;
  if (min && max) return `${symbol}${min.toLocaleString()} – ${symbol}${max.toLocaleString()} / yr`;
  if (min) return `${symbol}${min.toLocaleString()}+ / yr`;
  if (max) return `Up to ${symbol}${max.toLocaleString()} / yr`;
  return 'Not disclosed';
}

export default function JobDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadJob() {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const response = await apiClient.getJobById(id);
        setJob(response.data);
      } catch (err: unknown) {
        const msg = err instanceof ApiClientError ? err.message : 'Job posting not found';
        setError(msg);
      } finally {
        setLoading(false);
      }
    }
    loadJob();
  }, [id]);

  return (
    <AppShell>
      <div className="max-w-4xl space-y-6">
        <button
          type="button"
          onClick={() => router.push('/jobs')}
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Job Discovery</span>
        </button>

        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-10 w-2/3" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        ) : error || !job ? (
          <EmptyState
            icon={<AlertCircle className="h-5 w-5" />}
            title="Job posting not found"
            description={error || 'This listing may have expired or been removed.'}
            action={
              <Button variant="outline" size="sm" onClick={() => router.push('/jobs')}>
                Return to Jobs
              </Button>
            }
          />
        ) : (
          <Card>
            <div className="p-6 sm:p-8 border-b border-border/70 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                    {job.title}
                  </h1>
                  <Badge variant="outline" className="capitalize">
                    {job.source}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">{job.company}</span>
                  {' · '}
                  <span>{job.location}</span>
                  {job.employmentType ? ` · ${job.employmentType}` : ''}
                </p>
              </div>

              <Button
                onClick={() => window.open(job.applyUrl, '_blank', 'noopener,noreferrer')}
                rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
              >
                Apply Externally
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-border border-b border-border/70 bg-surface-subtle/30">
              <div className="px-6 py-4">
                <div className="text-[11px] text-muted-foreground">Compensation</div>
                <div className="mt-0.5 text-[13.5px] font-medium tabular-nums text-foreground">
                  {formatSalary(job.salaryMin, job.salaryMax, job.currency || 'USD')}
                </div>
              </div>
              <div className="px-6 py-4">
                <div className="text-[11px] text-muted-foreground">Posted</div>
                <div className="mt-0.5 text-[13.5px] font-medium tabular-nums text-foreground">
                  {job.postedAt
                    ? new Intl.DateTimeFormat(undefined, {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      }).format(new Date(job.postedAt))
                    : 'Recently'}
                </div>
              </div>
            </div>

            <CardContent className="p-6 sm:p-8 space-y-6">
              {job.skills && job.skills.length > 0 && (
                <div className="space-y-2.5">
                  <h2 className="text-xs font-medium uppercase tracking-[0.06em] text-muted-foreground">
                    Extracted skills
                  </h2>
                  <div className="flex flex-wrap gap-1.5">
                    {job.skills.map((skill) => (
                      <Badge key={skill} variant="secondary">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {job.requirements && (
                <div className="space-y-2.5 pt-4 border-t border-border/70">
                  <h2 className="text-xs font-medium uppercase tracking-[0.06em] text-muted-foreground">
                    Requirements
                  </h2>
                  <div className="text-[13.5px] text-foreground/90 whitespace-pre-line leading-relaxed max-w-[70ch]">
                    {job.requirements}
                  </div>
                </div>
              )}

              <div className="space-y-2.5 pt-4 border-t border-border/70">
                <h2 className="text-xs font-medium uppercase tracking-[0.06em] text-muted-foreground">
                  Description
                </h2>
                <div className="text-[13.5px] text-foreground/90 whitespace-pre-line leading-relaxed max-w-[70ch]">
                  {job.description}
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
