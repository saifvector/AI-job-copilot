'use client';

import React, { useEffect, useState } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useApplicationStore, useJobStore } from '@/store';
import {
  ApplicationAnalyticsHeader,
  KanbanBoard,
  ApplicationDetailModal,
  ScheduleInterviewModal,
  TrackApplicationModal,
} from '@/features/applications';
import { Plus, RefreshCw, AlertCircle } from 'lucide-react';
import { ApplicationStatus, CreateApplicationPayload, CreateInterviewPayload } from '@/types';

export default function ApplicationsPage() {
  const {
    pipeline,
    selectedApplication,
    analytics,
    loading,
    analyticsLoading,
    error,
    fetchPipeline,
    fetchAnalytics,
    selectApplicationById,
    createApplication,
    updateStatus,
    updateNotes,
    addEvent,
    addInterview,
    deleteApplication,
    clearSelected,
    clearError,
  } = useApplicationStore();

  const { fetchJobs } = useJobStore();

  const [isTrackModalOpen, setIsTrackModalOpen] = useState(false);
  const [trackDefaultStatus, setTrackDefaultStatus] = useState<ApplicationStatus>('SAVED');
  const [isInterviewModalOpen, setIsInterviewModalOpen] = useState(false);

  useEffect(() => {
    fetchPipeline();
    fetchAnalytics();
    fetchJobs();
  }, [fetchPipeline, fetchAnalytics, fetchJobs]);

  const handleOpenTrackModal = (defaultStatus: ApplicationStatus = 'SAVED') => {
    setTrackDefaultStatus(defaultStatus);
    setIsTrackModalOpen(true);
  };

  const handleRefresh = () => {
    fetchPipeline();
    fetchAnalytics();
  };

  return (
    <AppShell>
      <PageHeader
        title="Applications"
        description="Track every active opportunity from saved draft through submission, interviews, and final decision."
        action={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={loading}
              leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />}
            >
              Refresh
            </Button>
            <Button
              size="sm"
              onClick={() => handleOpenTrackModal('SAVED')}
              leftIcon={<Plus className="h-3.5 w-3.5" />}
            >
              Track Application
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

        <ApplicationAnalyticsHeader
          analytics={analytics}
          loading={analyticsLoading && !analytics}
        />

        <Card className="p-4 sm:p-5 overflow-hidden">
          <KanbanBoard
            pipeline={pipeline}
            loading={loading}
            onSelectApplication={(id) => selectApplicationById(id)}
            onStatusChange={(id, newStatus) => updateStatus(id, newStatus)}
            onOpenTrackModal={handleOpenTrackModal}
          />
        </Card>
      </div>

      <ApplicationDetailModal
        application={selectedApplication}
        isOpen={!!selectedApplication}
        onClose={clearSelected}
        onStatusChange={async (newStatus) => {
          if (selectedApplication) await updateStatus(selectedApplication.id, newStatus);
        }}
        onUpdateNotes={async (notes) => {
          if (selectedApplication) await updateNotes(selectedApplication.id, notes);
        }}
        onAddEvent={async (payload) =>
          selectedApplication ? await addEvent(selectedApplication.id, payload) : false
        }
        onScheduleInterview={() => setIsInterviewModalOpen(true)}
        onDelete={async () => {
          if (selectedApplication) await deleteApplication(selectedApplication.id);
        }}
      />

      {selectedApplication && (
        <ScheduleInterviewModal
          isOpen={isInterviewModalOpen}
          onClose={() => setIsInterviewModalOpen(false)}
          onSubmit={async (payload: CreateInterviewPayload) =>
            await addInterview(selectedApplication.id, payload)
          }
          companyName={selectedApplication.job?.company || 'Target Employer'}
          jobTitle={selectedApplication.job?.title || 'Target Role'}
          defaultRound={(selectedApplication.interviews?.length || 0) + 1}
        />
      )}

      <TrackApplicationModal
        isOpen={isTrackModalOpen}
        onClose={() => setIsTrackModalOpen(false)}
        onSubmit={async (payload: CreateApplicationPayload) => await createApplication(payload)}
        defaultStatus={trackDefaultStatus}
      />
    </AppShell>
  );
}
