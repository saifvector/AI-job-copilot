'use client';

import * as React from 'react';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  UploadCloud,
  FileText,
  Download,
  Trash2,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  FileUp,
  ShieldCheck,
  ArrowUpRight,
} from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { PageHeader } from '@/components/common/page-header';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  Button,
  Badge,
  Modal,
  Progress,
} from '@/components/ui';
import { useResumeStore } from '@/store/resume-store';
import { cn, formatDate } from '@/lib/utils';

export default function ResumePage() {
  const {
    resume,
    loading,
    uploadProgress,
    error,
    fetchResume,
    uploadResume,
    deleteResume,
    downloadResume,
    resetError,
  } = useResumeStore();

  const [isDragging, setIsDragging] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchResume();
  }, [fetchResume]);

  const formatFileSize = (bytes: number): string => {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  const handleFileProcess = async (file: File) => {
    setClientError(null);
    setSuccessMessage(null);
    resetError();

    const validExtensions = ['.pdf', '.docx'];
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!validExtensions.includes(ext)) {
      setClientError('Invalid file type. Please upload a .pdf or .docx document.');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setClientError('File exceeds the 10 MB limit. Compress the document and try again.');
      return;
    }

    if (file.size === 0) {
      setClientError('The selected file is empty (0 bytes).');
      return;
    }

    const success = await uploadResume(file);
    if (success) {
      setSuccessMessage('Resume verified and stored.');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await handleFileProcess(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      await handleFileProcess(e.target.files[0]);
    }
  };

  const triggerBrowse = () => fileInputRef.current?.click();

  const confirmDelete = async () => {
    const success = await deleteResume();
    if (success) {
      setIsDeleteModalOpen(false);
      setSuccessMessage('Resume permanently deleted.');
    }
  };

  const activeError = clientError || error;

  return (
    <AppShell>
      <PageHeader
        title="Resume Vault"
        description="Upload, validate, and manage the source document used across parsing, matching, and tailoring."
        action={
          resume && !loading ? (
            <Button
              variant="outline"
              size="sm"
              onClick={triggerBrowse}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              Replace File
            </Button>
          ) : undefined
        }
      />

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="hidden"
        onChange={handleFileInputChange}
        disabled={loading}
        aria-label="Upload resume file"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Primary Column */}
        <div className="lg:col-span-8 space-y-5">
          {successMessage && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center justify-between gap-3 rounded-lg border border-success/30 bg-success/10 px-4 py-3 text-[13px] text-success"
            >
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{successMessage}</span>
              </span>
              <button
                type="button"
                onClick={() => setSuccessMessage(null)}
                className="text-xs font-medium hover:underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {activeError && (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-[13px] text-destructive"
            >
              <span className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{activeError}</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setClientError(null);
                  resetError();
                }}
                className="text-xs font-medium hover:underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {loading && (
            <Card>
              <CardContent className="p-6 space-y-3">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="font-medium text-foreground">Uploading and inspecting document…</span>
                  <span className="font-mono text-xs font-medium tabular-nums text-primary">
                    {uploadProgress}%
                  </span>
                </div>
                <Progress value={uploadProgress} />
                <p className="text-xs text-muted-foreground">
                  Validating magic bytes, MIME signature, and isolated storage destination.
                </p>
              </CardContent>
            </Card>
          )}

          {resume && !loading && (
            <Card>
              <CardHeader className="flex-row items-start justify-between space-y-0 border-b border-border/70">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-surface-subtle text-foreground">
                    <FileText className="h-5 w-5 stroke-[1.6]" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <CardTitle className="truncate">{resume.originalFilename}</CardTitle>
                    <CardDescription>Active source resume for matching and tailoring</CardDescription>
                  </div>
                </div>
                <Badge variant="success">Verified</Badge>
              </CardHeader>

              <CardContent className="p-0">
                <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border">
                  <div className="p-4 space-y-0.5">
                    <span className="text-[11px] text-muted-foreground">Format</span>
                    <p className="text-[13.5px] font-medium text-foreground">
                      {resume.fileType.includes('pdf') ? 'PDF Document' : 'Word Document (.docx)'}
                    </p>
                  </div>
                  <div className="p-4 space-y-0.5">
                    <span className="text-[11px] text-muted-foreground">File size</span>
                    <p className="text-[13.5px] font-medium tabular-nums text-foreground">
                      {formatFileSize(resume.fileSize)}
                    </p>
                  </div>
                  <div className="p-4 space-y-0.5">
                    <span className="text-[11px] text-muted-foreground">Uploaded</span>
                    <p className="text-[13.5px] font-medium tabular-nums text-foreground">
                      {formatDate(resume.uploadedAt)}
                    </p>
                  </div>
                </div>
              </CardContent>

              <CardFooter className="border-t border-border/70 bg-surface-subtle/30 py-3.5 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href="/resume/analysis">
                    <Button size="sm">Analyze Resume</Button>
                  </Link>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={downloadResume}
                    leftIcon={<Download className="h-3.5 w-3.5" />}
                  >
                    Download
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={triggerBrowse}
                    leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                  >
                    Replace
                  </Button>
                </div>

                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => setIsDeleteModalOpen(true)}
                  leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                >
                  Delete
                </Button>
              </CardFooter>
            </Card>
          )}

          {!resume && !loading && (
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  triggerBrowse();
                }
              }}
              onClick={triggerBrowse}
              className={cn(
                'flex flex-col items-center justify-center rounded-lg border border-dashed px-6 py-16 text-center transition-[border-color,background-color] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                isDragging
                  ? 'border-primary bg-primary/5'
                  : 'border-border bg-card hover:border-foreground/30 hover:bg-surface-subtle/40'
              )}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-md border border-border bg-surface-subtle text-muted-foreground mb-4">
                <UploadCloud className="h-6 w-6 stroke-[1.5]" aria-hidden="true" />
              </div>
              <h2 className="text-[15px] font-semibold text-foreground">
                Drop a PDF or DOCX resume here
              </h2>
              <p className="mt-1.5 text-[13px] text-muted-foreground max-w-sm">
                Files are inspected for valid signatures and isolated per user before parsing. Maximum size 10&nbsp;MB.
              </p>
              <div className="mt-5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  leftIcon={<FileUp className="h-3.5 w-3.5" />}
                  onClick={(e) => {
                    e.stopPropagation();
                    triggerBrowse();
                  }}
                >
                  Select file
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Side Rail: Next Workflows & Security */}
        <div className="lg:col-span-4 space-y-5">
          <Card>
            <CardHeader className="border-b border-border/70 pb-3.5">
              <CardTitle>Next steps</CardTitle>
            </CardHeader>
            <div className="divide-y divide-border/70">
              <Link
                href="/resume/analysis"
                className="group flex items-start justify-between gap-3 p-4 hover:bg-surface-subtle/40 transition-colors"
              >
                <div className="space-y-0.5">
                  <div className="text-[13px] font-medium text-foreground">Resume Analysis</div>
                  <p className="text-xs text-muted-foreground">
                    Extract structured skills, experience, projects, and education.
                  </p>
                </div>
                <ArrowUpRight className="h-4 w-4 text-muted-foreground shrink-0 group-hover:text-primary" aria-hidden="true" />
              </Link>
              <Link
                href="/resume/tailor"
                className="group flex items-start justify-between gap-3 p-4 hover:bg-surface-subtle/40 transition-colors"
              >
                <div className="space-y-0.5">
                  <div className="text-[13px] font-medium text-foreground">Resume Tailoring</div>
                  <p className="text-xs text-muted-foreground">
                    Create ATS, recruiter, and balanced variants for a target job.
                  </p>
                </div>
                <ArrowUpRight className="h-4 w-4 text-muted-foreground shrink-0 group-hover:text-primary" aria-hidden="true" />
              </Link>
            </div>
          </Card>

          <Card className="bg-surface-subtle/35">
            <CardHeader className="pb-2">
              <CardTitle className="text-[13px] flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Validation & storage</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs leading-relaxed text-muted-foreground space-y-2">
              <p>
                Uploads reject executable headers, images, and malformed containers before hitting storage.
              </p>
              <p>
                Files are stored under isolated UUID keys; internal filesystem paths are never exposed in API responses.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="Delete resume document"
        description="This removes the stored file and deletes the active resume record."
        footer={
          <>
            <Button variant="ghost" onClick={() => setIsDeleteModalOpen(false)} disabled={loading}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete} isLoading={loading}>
              Delete Resume
            </Button>
          </>
        }
      >
        {resume && (
          <div className="rounded-md border border-border bg-surface-subtle/50 p-3 text-xs space-y-1">
            <p className="font-medium text-foreground">{resume.originalFilename}</p>
            <p className="text-muted-foreground tabular-nums">{formatFileSize(resume.fileSize)}</p>
          </div>
        )}
      </Modal>
    </AppShell>
  );
}
