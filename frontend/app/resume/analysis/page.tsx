'use client';

import * as React from 'react';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  RefreshCw,
  UploadCloud,
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  FileText,
  ScanSearch,
} from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { useProfileStore } from '@/store/profile-store';
import { useResumeStore } from '@/store/resume-store';
import {
  ProfileCard,
  SummarySection,
  SkillsSection,
  ProjectsSection,
  ExperienceSection,
  EducationSection,
  CertificationsSection,
  AnalysisSkeleton,
} from '@/features/resume-analysis';

export default function ResumeAnalysisPage() {
  const {
    profile,
    skills,
    projects,
    education,
    experience,
    certifications,
    loading: profileLoading,
    error: profileError,
    modelUsed,
    parsedAt,
    fetchProfile,
    parseResume,
    resetError,
  } = useProfileStore();

  const { resume, fetchResume } = useResumeStore();
  const [analyzing, setAnalyzing] = useState(false);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  useEffect(() => {
    fetchResume();
    fetchProfile();
  }, [fetchResume, fetchProfile]);

  const handleTriggerAnalysis = async () => {
    resetError();
    setSuccessNotice(null);
    setAnalyzing(true);
    const success = await parseResume();
    setAnalyzing(false);
    if (success) {
      setSuccessNotice('Resume parsed and normalized.');
      setTimeout(() => setSuccessNotice(null), 5000);
    }
  };

  const hasIntelligenceData =
    Boolean(profile?.contact?.name) ||
    skills.length > 0 ||
    projects.length > 0 ||
    education.length > 0 ||
    experience.length > 0;

  const isLoading = profileLoading || analyzing;

  return (
    <AppShell>
      <div className="mb-3">
        <Link
          href="/resume"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Resume Vault</span>
        </Link>
      </div>

      <PageHeader
        title="Resume Analysis"
        description="Structured extraction of candidate identity, skills, experience, projects, and education."
        action={
          <>
            {resume && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleTriggerAnalysis}
                disabled={isLoading}
                leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
              >
                {isLoading ? 'Extracting…' : 'Re-analyze'}
              </Button>
            )}
            <Link href="/resume">
              <Button size="sm" leftIcon={<UploadCloud className="h-3.5 w-3.5" />}>
                Manage File
              </Button>
            </Link>
          </>
        }
      />

      <div className="space-y-6">
        {successNotice && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2.5 rounded-lg border border-success/30 bg-success/10 px-4 py-3 text-[13px] text-success"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{successNotice}</span>
          </div>
        )}

        {profileError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-[13px] text-destructive"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-medium">Analysis error</p>
              <p className="text-xs opacity-90 mt-0.5">{profileError}</p>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-6">
            <div className="flex items-center gap-3 rounded-lg border border-border bg-surface-subtle/50 px-4 py-3 text-[13px]">
              <RefreshCw className="h-4 w-4 animate-spin text-primary shrink-0" aria-hidden="true" />
              <div>
                <p className="font-medium text-foreground">Extracting structured profile…</p>
                <p className="text-xs text-muted-foreground">
                  Validating schema, normalizing skills, and assembling timeline.
                </p>
              </div>
            </div>
            <AnalysisSkeleton />
          </div>
        ) : !hasIntelligenceData ? (
          <EmptyState
            icon={<FileText className="h-5 w-5" />}
            title="No parsed resume data yet"
            description={
              resume
                ? `Your active file (${resume.originalFilename}) is uploaded and ready for structured extraction.`
                : 'Upload a PDF or DOCX resume to extract skills, projects, experience, and credentials.'
            }
            action={
              resume ? (
                <Button onClick={handleTriggerAnalysis} leftIcon={<ScanSearch className="h-4 w-4" />}>
                  Run Resume Analysis
                </Button>
              ) : (
                <Link href="/resume">
                  <Button leftIcon={<UploadCloud className="h-4 w-4" />}>Upload Resume</Button>
                </Link>
              )
            }
          />
        ) : (
          <div className="space-y-6">
            <ProfileCard contact={profile?.contact} modelUsed={modelUsed} parsedAt={parsedAt} />
            <SummarySection summary={profile?.summary} />
            <SkillsSection skills={skills} />
            <ProjectsSection projects={projects} />
            <ExperienceSection experience={experience} />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <EducationSection education={education} />
              <CertificationsSection certifications={certifications} />
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
