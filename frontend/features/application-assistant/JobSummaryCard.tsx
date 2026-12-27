'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ApplicationDraftJob } from '@/types';
import { Building2, MapPin, DollarSign, ExternalLink, ChevronDown, ChevronUp, Briefcase } from 'lucide-react';

interface JobSummaryCardProps {
  job?: ApplicationDraftJob | null;
  status?: string;
}

export const JobSummaryCard: React.FC<JobSummaryCardProps> = ({ job, status = 'Draft' }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!job) {
    return (
      <Card className="border border-border bg-card shadow-sm">
        <CardContent className="p-6 text-center text-muted-foreground">
          <Briefcase className="w-8 h-8 mx-auto mb-2 text-muted-foreground/80 opacity-60" />
          <p className="text-sm font-medium">Select a target job posting to start preparing your application.</p>
        </CardContent>
      </Card>
    );
  }

  const getStatusBadge = (st: string) => {
    switch (st) {
      case 'SubmittedByUser':
        return <Badge variant="success">Submitted by Candidate</Badge>;
      case 'ReadyForReview':
        return <Badge variant="warning">Ready for Review</Badge>;
      case 'Cancelled':
        return <Badge variant="destructive">Cancelled</Badge>;
      default:
        return <Badge variant="secondary">Draft Mode</Badge>;
    }
  };

  return (
    <Card className="border border-border bg-card shadow-sm overflow-hidden mb-6">
      <CardHeader className="p-5 pb-3 border-b border-border/70 border-border/80">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-primary/10 dark:bg-blue-950/70 text-primary dark:text-info border border-blue-200 dark:border-blue-800">
                Target Role
              </span>
              {getStatusBadge(status)}
            </div>
            <CardTitle className="text-xl font-bold text-foreground">
              {job.title}
            </CardTitle>
            <CardDescription className="flex items-center gap-4 text-xs text-muted-foreground mt-1.5 flex-wrap">
              <span className="flex items-center gap-1 font-medium text-foreground/85 text-foreground/90">
                <Building2 className="w-3.5 h-3.5 text-muted-foreground/80" />
                {job.company}
              </span>
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-muted-foreground/80" />
                {job.location}
              </span>
              {job.salary && (
                <span className="flex items-center gap-1 text-success dark:text-success font-medium">
                  <DollarSign className="w-3.5 h-3.5" />
                  {job.salary}
                </span>
              )}
            </CardDescription>
          </div>

          {job.applyUrl && (
            <a
              href={job.applyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-secondary bg-secondary text-foreground/85 text-foreground/90 hover:bg-muted dark:hover:bg-slate-700 transition-colors shrink-0"
            >
              <span>View Original Job Posting</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-5 pt-4">
        {job.requirements && job.requirements.length > 0 && (
          <div className="mb-4">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Key Requirements & Focus Skills
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {job.requirements.map((req, idx) => (
                <span
                  key={idx}
                  className="text-xs px-2.5 py-1 rounded-md bg-secondary bg-secondary text-foreground/85 text-foreground/90 border border-border/60 border-border/60"
                >
                  {req}
                </span>
              ))}
            </div>
          </div>
        )}

        {job.description && (
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Job Overview
              </h4>
              <button
                type="button"
                onClick={() => setIsExpanded(!isExpanded)}
                className="text-xs font-medium text-primary dark:text-info hover:underline flex items-center gap-1"
              >
                {isExpanded ? (
                  <>
                    <span>Show Less</span>
                    <ChevronUp className="w-3.5 h-3.5" />
                  </>
                ) : (
                  <>
                    <span>Expand Description</span>
                    <ChevronDown className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
            <p className={`text-xs text-muted-foreground leading-relaxed ${
              isExpanded ? '' : 'line-clamp-2'
            }`}>
              {job.description}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
