'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/layout/app-shell';
import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/ui/empty-state';
import { useRecruiterStore } from '@/store';
import {
  NetworkingAnalyticsHeader,
  RecruiterCard,
  CreateRecruiterModal,
  AddInteractionModal,
  AddReferralModal,
  RecruiterDetailModal,
} from '@/features/recruiters';
import {
  Users,
  Plus,
  RefreshCw,
  Search,
  AlertCircle,
  CheckCircle2,
  ArrowUpRight,
} from 'lucide-react';
import {
  CreateInteractionPayload,
  CreateRecruiterPayload,
  CreateReferralPayload,
  Recruiter,
} from '@/types';

export default function RecruitersPage() {
  const {
    recruiters,
    selectedRecruiter,
    analytics,
    companies,
    loading,
    analyticsLoading,
    error,
    fetchRecruiters,
    selectRecruiterById,
    createRecruiter,
    deleteRecruiter,
    addInteraction,
    addReferral,
    fetchAnalytics,
    clearSelected,
    clearError,
  } = useRecruiterStore();

  const [search, setSearch] = useState('');
  const [selectedCompany, setSelectedCompany] = useState<string>('ALL');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isInteractionOpen, setIsInteractionOpen] = useState(false);
  const [isReferralOpen, setIsReferralOpen] = useState(false);
  const [modalTargetRecruiter, setModalTargetRecruiter] = useState<Recruiter | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  useEffect(() => {
    fetchRecruiters();
    fetchAnalytics();
  }, [fetchRecruiters, fetchAnalytics]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearch(val);
    fetchRecruiters({
      search: val || undefined,
      company: selectedCompany !== 'ALL' ? selectedCompany : undefined,
    });
  };

  const handleCompanyChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setSelectedCompany(val);
    fetchRecruiters({
      search: search || undefined,
      company: val !== 'ALL' ? val : undefined,
    });
  };

  const handleRefresh = () => {
    fetchRecruiters({
      search: search || undefined,
      company: selectedCompany !== 'ALL' ? selectedCompany : undefined,
    });
    fetchAnalytics();
  };

  return (
    <AppShell>
      <PageHeader
        title="Recruiter CRM"
        description="Manage recruiter contacts, outreach touchpoints, response history, and internal referrals."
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
            <Link href="/referrals">
              <Button variant="outline" size="sm" rightIcon={<ArrowUpRight className="h-3.5 w-3.5" />}>
                Referrals
              </Button>
            </Link>
            <Button
              size="sm"
              onClick={() => setIsCreateOpen(true)}
              leftIcon={<Plus className="h-3.5 w-3.5" />}
            >
              Add Contact
            </Button>
          </>
        }
      />

      <div className="space-y-6">
        {notification && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-between gap-3 rounded-lg border border-success/30 bg-success/10 px-4 py-3 text-[13px] text-success"
          >
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{notification}</span>
            </span>
            <button type="button" onClick={() => setNotification(null)} className="text-xs underline cursor-pointer">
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

        <NetworkingAnalyticsHeader analytics={analytics} loading={analyticsLoading} />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-border bg-card p-3">
          <div className="w-full sm:w-80">
            <Input
              value={search}
              onChange={handleSearchChange}
              placeholder="Search name, company, title…"
              leftIcon={<Search className="h-3.5 w-3.5" />}
              aria-label="Search recruiters"
            />
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="company-filter" className="text-xs text-muted-foreground shrink-0">
              Company
            </label>
            <select
              id="company-filter"
              value={selectedCompany}
              onChange={handleCompanyChange}
              className="h-9 rounded-md border border-input bg-card px-2.5 text-[13px] text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="ALL">All ({companies.length})</option>
              {companies.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        {recruiters.length === 0 ? (
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title={
              search || selectedCompany !== 'ALL'
                ? 'No contacts match these filters'
                : 'No recruiter contacts added yet'
            }
            description="Track outreach conversations, follow-up dates, and warm introductions in one directory."
            action={
              <Button size="sm" onClick={() => setIsCreateOpen(true)} leftIcon={<Plus className="h-3.5 w-3.5" />}>
                Add First Contact
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {recruiters.map((recruiter) => (
              <RecruiterCard
                key={recruiter.id}
                recruiter={recruiter}
                onSelect={async (r) => {
                  const full = await selectRecruiterById(r.id);
                  if (full) setIsDetailOpen(true);
                }}
                onAddInteraction={(r) => {
                  setModalTargetRecruiter(r);
                  setIsInteractionOpen(true);
                }}
                onAddReferral={(r) => {
                  setModalTargetRecruiter(r);
                  setIsReferralOpen(true);
                }}
              />
            ))}
          </div>
        )}
      </div>

      <CreateRecruiterModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={async (payload: CreateRecruiterPayload) => {
          const created = await createRecruiter(payload);
          if (created) {
            setNotification(`Added ${created.name} at ${created.company}.`);
            setTimeout(() => setNotification(null), 5000);
          }
          return created;
        }}
        loading={loading}
      />

      <RecruiterDetailModal
        recruiter={selectedRecruiter}
        isOpen={isDetailOpen}
        onClose={() => {
          setIsDetailOpen(false);
          clearSelected();
        }}
        onAddInteraction={(r) => {
          setModalTargetRecruiter(r);
          setIsInteractionOpen(true);
        }}
        onAddReferral={(r) => {
          setModalTargetRecruiter(r);
          setIsReferralOpen(true);
        }}
        onDeleteRecruiter={async (id) => {
          const ok = await deleteRecruiter(id);
          if (ok) {
            setNotification('Contact removed.');
            setTimeout(() => setNotification(null), 5000);
          }
          return ok;
        }}
      />

      <AddInteractionModal
        recruiter={modalTargetRecruiter}
        isOpen={isInteractionOpen}
        onClose={() => {
          setIsInteractionOpen(false);
          setModalTargetRecruiter(null);
        }}
        onSubmit={async (recruiterId: string, payload: CreateInteractionPayload) => {
          const res = await addInteraction(recruiterId, payload);
          if (res) {
            setNotification(`Logged touchpoint with ${modalTargetRecruiter?.name || 'contact'}.`);
            setTimeout(() => setNotification(null), 5000);
          }
          return res;
        }}
      />

      <AddReferralModal
        recruiter={modalTargetRecruiter}
        isOpen={isReferralOpen}
        onClose={() => {
          setIsReferralOpen(false);
          setModalTargetRecruiter(null);
        }}
        onSubmit={async (recruiterId: string, payload: CreateReferralPayload) => {
          const res = await addReferral(recruiterId, payload);
          if (res) {
            setNotification(`Referral logged for ${payload.role} at ${payload.company}.`);
            setTimeout(() => setNotification(null), 5000);
          }
          return res;
        }}
      />
    </AppShell>
  );
}
