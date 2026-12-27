'use client';

import * as React from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/layout/app-shell';
import { PageHeader } from '@/components/common/page-header';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/loader';
import { useProfileStore } from '@/store/profile-store';
import { useResumeStore } from '@/store/resume-store';
import { ArrowUpRight, AlertCircle, RefreshCw } from 'lucide-react';

export default function ProfilePage() {
  const {
    profile,
    skills,
    experience,
    education,
    certifications,
    loading,
    error,
    fetchProfile,
  } = useProfileStore();
  const { resume, fetchResume } = useResumeStore();

  React.useEffect(() => {
    fetchProfile();
    fetchResume();
  }, [fetchProfile, fetchResume]);

  const contact = profile?.contact;
  const hasAnyData = Boolean(
    contact?.name ||
      contact?.email ||
      skills.length > 0 ||
      experience.length > 0 ||
      education.length > 0 ||
      resume
  );

  return (
    <AppShell>
      <PageHeader
        title="Profile"
        description="Persisted candidate identity, extracted experience, skills, and active resume status."
        action={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                fetchProfile();
                fetchResume();
              }}
              disabled={loading}
              leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />}
            >
              Refresh
            </Button>
            <Link href="/profile-health">
              <Button variant="outline" size="sm" rightIcon={<ArrowUpRight className="h-3.5 w-3.5" />}>
                Health Audit
              </Button>
            </Link>
          </>
        }
      />

      <div className="max-w-4xl space-y-6">
        {error && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-[13px] text-destructive"
          >
            <span className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </span>
            <Button variant="ghost" size="sm" onClick={() => fetchProfile()}>
              Retry
            </Button>
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-44 w-full" />
          </div>
        ) : !hasAnyData ? (
          <EmptyState
            title="No candidate profile populated yet"
            description="Upload a resume in the Resume Vault and run Resume Analysis to populate your real identity, skills, experience, and education."
            action={
              <Link href="/resume">
                <Button size="sm">Open Resume Vault</Button>
              </Link>
            }
          />
        ) : (
          <>
            <Card>
              <CardHeader className="border-b border-border/70">
                <CardTitle>Identity</CardTitle>
                <CardDescription>Loaded directly from your persisted candidate record</CardDescription>
              </CardHeader>
              <CardContent className="pt-5">
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 text-[13px]">
                  <div>
                    <dt className="text-xs text-muted-foreground">Full name</dt>
                    <dd className="mt-0.5 font-medium text-foreground">
                      {contact?.name || 'Not available'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Email address</dt>
                    <dd className="mt-0.5 font-medium text-foreground">
                      {contact?.email || 'Not available'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Phone</dt>
                    <dd className="mt-0.5 font-medium text-foreground">
                      {contact?.phone || 'Not available'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Active resume</dt>
                    <dd className="mt-0.5 font-medium text-foreground">
                      {resume ? resume.originalFilename : 'No resume uploaded'}
                    </dd>
                  </div>
                </dl>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="border-b border-border/70">
                <CardTitle>Extracted Intelligence</CardTitle>
                <CardDescription>Counts derived strictly from parsed resume entities</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-border">
                  <div className="p-4">
                    <div className="text-[11px] text-muted-foreground">Skills</div>
                    <div className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
                      {skills.length}
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="text-[11px] text-muted-foreground">Experience</div>
                    <div className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
                      {experience.length}
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="text-[11px] text-muted-foreground">Education</div>
                    <div className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
                      {education.length}
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="text-[11px] text-muted-foreground">Certifications</div>
                    <div className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
                      {certifications.length}
                    </div>
                  </div>
                </div>

                {skills.length > 0 && (
                  <div className="border-t border-border/70 p-5 space-y-2">
                    <div className="text-xs font-medium text-muted-foreground">Verified skills</div>
                    <div className="flex flex-wrap gap-1.5">
                      {skills.slice(0, 24).map((s) => (
                        <Badge key={s.id || s.name} variant="secondary">
                          {s.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
              <CardFooter className="border-t border-border/70 bg-surface-subtle/30 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-muted-foreground">
                  Upload or re-parse your resume to update these records.
                </span>
                <div className="flex items-center gap-2">
                  <Link href="/resume/analysis">
                    <Button variant="outline" size="sm">View Full Analysis</Button>
                  </Link>
                  <Link href="/resume">
                    <Button size="sm">Manage Resume</Button>
                  </Link>
                </div>
              </CardFooter>
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}
