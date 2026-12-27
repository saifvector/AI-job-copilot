'use client';

import * as React from 'react';
import Link from 'next/link';
import { MatchInsightItem } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { EmptyState } from '@/components/ui/empty-state';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  ArrowUpRight,
  Target,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface MatchInsightsTableProps {
  matches: MatchInsightItem[];
  savedJobIds: string[];
  onToggleSave: (jobId: string) => void;
  loading?: boolean;
}

export function MatchInsightsTable({
  matches,
  savedJobIds,
  onToggleSave,
  loading,
}: MatchInsightsTableProps) {
  const [selectedJob, setSelectedJob] = React.useState<MatchInsightItem | null>(null);

  if (loading) {
    return (
      <Card>
        <CardHeader className="border-b border-border/70">
          <CardTitle>Top Match Insights</CardTitle>
          <CardDescription>Highest-scoring opportunities evaluated against your profile</CardDescription>
        </CardHeader>
        <CardContent className="p-5 space-y-2.5">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-10 bg-muted rounded animate-pulse" />
          ))}
        </CardContent>
      </Card>
    );
  }

  const getScoreVariant = (score: number): 'success' | 'default' | 'warning' | 'destructive' => {
    if (score >= 85) return 'success';
    if (score >= 70) return 'default';
    if (score >= 50) return 'warning';
    return 'destructive';
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'Recent';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return 'Recent';
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(d);
  };

  const formatComp = (job: MatchInsightItem) => {
    if (!job.salaryMin && !job.salaryMax) return null;
    const c = job.currency || '$';
    if (job.salaryMin && job.salaryMax) {
      return `${c}${job.salaryMin.toLocaleString()}–${c}${job.salaryMax.toLocaleString()}`;
    }
    return `${c}${(job.salaryMin || job.salaryMax)?.toLocaleString()}`;
  };

  return (
    <>
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border/70">
          <div className="space-y-1">
            <CardTitle>Top Match Insights</CardTitle>
            <CardDescription>
              Ranked by multi-factor compatibility across skills, experience, and role alignment
            </CardDescription>
          </div>
          <Link
            href="/matching"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline shrink-0"
          >
            <span>All matches</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </CardHeader>

        <CardContent className="p-0">
          {matches.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={<Target className="h-5 w-5" />}
                title="No match insights yet"
                description="Sync job listings and run the matching engine to score opportunities against your resume and preferences."
                action={
                  <Link href="/matching">
                    <Button size="sm">Open AI Matches</Button>
                  </Link>
                }
                secondaryAction={
                  <Link href="/jobs">
                    <Button variant="outline" size="sm">Sync Jobs</Button>
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-[13px]">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-[30%]">Role</TableHead>
                    <TableHead>Company</TableHead>
                    <TableHead>Score</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead>Posted</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {matches.map((job) => {
                    const isSaved = savedJobIds.includes(job.jobId);
                    const comp = formatComp(job);
                    const safeScore = Number.isFinite(job.matchScore) ? Math.round(job.matchScore) : 0;

                    return (
                      <TableRow key={job.jobId}>
                        <TableCell>
                          <div className="flex flex-col min-w-0">
                            <Link
                              href={`/jobs/${encodeURIComponent(job.jobId)}`}
                              className="font-medium text-foreground hover:text-primary transition-colors truncate"
                            >
                              {job.jobTitle}
                            </Link>
                            {comp && (
                              <span className="text-[11px] text-muted-foreground tabular-nums">
                                {comp}
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-foreground/90 whitespace-nowrap">
                          {job.company}
                        </TableCell>
                        <TableCell>
                          <Badge variant={getScoreVariant(safeScore)} className="tabular-nums">
                            {safeScore}%
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground whitespace-nowrap">
                          {job.location}
                        </TableCell>
                        <TableCell>
                          <span className="text-xs text-muted-foreground capitalize">
                            {job.source}
                          </span>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap tabular-nums">
                          {formatDate(job.postedDate)}
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setSelectedJob(job)}
                              className="h-7 px-2.5 text-xs"
                            >
                              Inspect
                            </Button>
                            <button
                              type="button"
                              onClick={() => onToggleSave(job.jobId)}
                              aria-label={isSaved ? 'Remove saved role' : 'Save role'}
                              className={cn(
                                'inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors hover:bg-accent cursor-pointer',
                                isSaved ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
                              )}
                            >
                              {isSaved ? (
                                <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : (
                                <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                            </button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {selectedJob && (
        <Modal
          isOpen={!!selectedJob}
          onClose={() => setSelectedJob(null)}
          title={selectedJob.jobTitle}
          description={`${selectedJob.company} · ${selectedJob.location}`}
          size="lg"
          footer={
            <div className="flex items-center justify-between w-full gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onToggleSave(selectedJob.jobId)}
                leftIcon={
                  savedJobIds.includes(selectedJob.jobId) ? (
                    <BookmarkCheck className="h-3.5 w-3.5 text-primary" />
                  ) : (
                    <Bookmark className="h-3.5 w-3.5" />
                  )
                }
              >
                {savedJobIds.includes(selectedJob.jobId) ? 'Saved' : 'Save Role'}
              </Button>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={() => setSelectedJob(null)}>
                  Close
                </Button>
                {selectedJob.applyUrl && (
                  <a
                    href={selectedJob.applyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:opacity-92 transition-opacity"
                  >
                    <span>Apply externally</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          }
        >
          <div className="space-y-5 text-[13px]">
            <div className="grid grid-cols-2 sm:grid-cols-4 border border-border rounded-md divide-y sm:divide-y-0 sm:divide-x divide-border bg-surface-subtle/30">
              <div className="p-3">
                <div className="text-[11px] text-muted-foreground">Match score</div>
                <div className="mt-0.5 text-base font-semibold tabular-nums text-foreground">
                  {Math.round(selectedJob.matchScore)}%
                </div>
              </div>
              <div className="p-3">
                <div className="text-[11px] text-muted-foreground">Source</div>
                <div className="mt-0.5 font-medium capitalize text-foreground">{selectedJob.source}</div>
              </div>
              <div className="p-3">
                <div className="text-[11px] text-muted-foreground">Location</div>
                <div className="mt-0.5 font-medium text-foreground truncate">{selectedJob.location}</div>
              </div>
              <div className="p-3">
                <div className="text-[11px] text-muted-foreground">Posted</div>
                <div className="mt-0.5 font-medium tabular-nums text-foreground">
                  {formatDate(selectedJob.postedDate)}
                </div>
              </div>
            </div>

            {selectedJob.missingSkills && selectedJob.missingSkills.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-medium text-foreground">Missing skills for this role</div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedJob.missingSkills.map((skill) => (
                    <Badge key={skill} variant="warning">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <p className="text-xs leading-relaxed text-muted-foreground">
              Open the <Link href="/matching" className="text-primary hover:underline">AI Matches</Link> page for dimensional scoring breakdowns and detailed AI commentary.
            </p>
          </div>
        </Modal>
      )}
    </>
  );
}
