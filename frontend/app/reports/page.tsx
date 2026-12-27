'use client';

import React, { useEffect, useState } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { PageHeader } from '@/components/common/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useReportStore } from '@/store';
import {
  ReportStatsHeader,
  ReportWizardModal,
  ReportHistoryTable,
  ReportPreviewModal,
} from '@/features/reports';
import {
  FileText,
  Plus,
  RefreshCw,
  AlertCircle,
  BarChart3,
  Target,
  Layers,
  CheckCircle2,
  ArrowUpRight,
} from 'lucide-react';
import { ExportFormat, ReportGeneratePayload, ReportType } from '@/types';

const TEMPLATES: {
  type: ReportType;
  title: string;
  description: string;
  format: ExportFormat;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    type: 'APPLICATION_REPORT',
    title: 'Application Funnel',
    description: 'Pipeline conversion and response velocity over time.',
    format: 'PDF',
    icon: BarChart3,
  },
  {
    type: 'MATCH_REPORT',
    title: 'Job Match Analysis',
    description: 'Weighted compatibility breakdown across top roles.',
    format: 'PDF',
    icon: Target,
  },
  {
    type: 'SKILL_REPORT',
    title: 'Skill Gap Workbook',
    description: 'Employer demand counts with prioritized gap list.',
    format: 'XLSX',
    icon: Layers,
  },
  {
    type: 'CAREER_REPORT',
    title: 'Career Readiness',
    description: 'Overall readiness index and market positioning.',
    format: 'PDF',
    icon: CheckCircle2,
  },
  {
    type: 'RESUME_REPORT',
    title: 'ATS & Resume Audit',
    description: 'ATS scoring, keyword coverage, and tailored versions.',
    format: 'CSV',
    icon: FileText,
  },
];

export default function ReportsPage() {
  const {
    reports,
    stats,
    selectedReport,
    loading,
    generating,
    downloading,
    error,
    fetchReports,
    generateReport,
    selectReportById,
    deleteReport,
    downloadReport,
    clearSelected,
    clearError,
  } = useReportStore();

  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [initialType, setInitialType] = useState<ReportType | undefined>(undefined);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const handleOpenWizard = (type?: ReportType) => {
    setInitialType(type);
    setIsWizardOpen(true);
  };

  return (
    <AppShell>
      <PageHeader
        title="Reports & Exports"
        description="Generate structured PDF briefs, Excel workbooks, CSV feeds, and JSON archives from your live data."
        action={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchReports()}
              disabled={loading}
              leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />}
            >
              Refresh
            </Button>
            <Button
              size="sm"
              onClick={() => handleOpenWizard()}
              leftIcon={<Plus className="h-3.5 w-3.5" />}
            >
              Generate Report
            </Button>
          </>
        }
      />

      <div className="space-y-6">
        {successBanner && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-between gap-3 rounded-lg border border-success/30 bg-success/10 px-4 py-3 text-[13px] text-success"
          >
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{successBanner}</span>
            </span>
            <button type="button" onClick={() => setSuccessBanner(null)} className="text-xs underline cursor-pointer">
              Dismiss
            </button>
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
            <button type="button" onClick={clearError} className="text-xs underline cursor-pointer">
              Dismiss
            </button>
          </div>
        )}

        <ReportStatsHeader stats={stats} />

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[13px] font-medium text-muted-foreground">Report templates</h2>
            <span className="text-xs text-muted-foreground">Click any template to configure</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 border border-border rounded-lg bg-card divide-y sm:divide-y-0 sm:divide-x divide-border overflow-hidden">
            {TEMPLATES.map((tmpl) => {
              const Icon = tmpl.icon;
              return (
                <button
                  key={tmpl.type}
                  type="button"
                  onClick={() => handleOpenWizard(tmpl.type)}
                  className="group p-4 text-left flex flex-col justify-between gap-4 transition-colors hover:bg-surface-subtle/50 cursor-pointer"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <Icon className="h-4 w-4 text-primary" aria-hidden="true" />
                      <Badge variant="outline" className="font-mono text-[10px]">
                        {tmpl.format}
                      </Badge>
                    </div>
                    <div>
                      <div className="text-[13px] font-semibold text-foreground">{tmpl.title}</div>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {tmpl.description}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                    <span>Configure</span>
                    <ArrowUpRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <ReportHistoryTable
          reports={reports}
          loading={loading}
          onPreview={(report) => {
            selectReportById(report.id);
            setIsPreviewOpen(true);
          }}
          onDownload={async (id, fileName) => await downloadReport(id, fileName)}
          onDelete={async (id) => {
            const success = await deleteReport(id);
            if (success && selectedReport?.id === id) {
              setIsPreviewOpen(false);
              clearSelected();
            }
            return success;
          }}
        />
      </div>

      <ReportWizardModal
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        onGenerate={async (payload: ReportGeneratePayload) => {
          const report = await generateReport(payload);
          if (report) {
            setSuccessBanner(`Generated “${report.title}” (${report.format}).`);
            setTimeout(() => setSuccessBanner(null), 5000);
          }
          return report;
        }}
        generating={generating}
        initialType={initialType}
      />

      <ReportPreviewModal
        report={selectedReport}
        isOpen={isPreviewOpen}
        onClose={() => {
          setIsPreviewOpen(false);
          clearSelected();
        }}
        onDownload={async (id, fileName) => await downloadReport(id, fileName)}
        onDelete={async (id) => {
          const ok = await deleteReport(id);
          if (ok && selectedReport?.id === id) {
            setIsPreviewOpen(false);
            clearSelected();
          }
          return ok;
        }}
        isDownloading={downloading}
      />
    </AppShell>
  );
}
