'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/layout/app-shell';
import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/ui/button';
import { useRecruiterStore } from '@/store';
import { ReferralBoard } from '@/features/recruiters';
import { RefreshCw, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import { ReferralStatus } from '@/types';

export default function ReferralsPage() {
  const {
    referrals,
    loading,
    error,
    fetchReferrals,
    updateReferral,
    deleteReferral,
    fetchAnalytics,
    clearError,
  } = useRecruiterStore();

  const [notification, setNotification] = useState<string | null>(null);

  useEffect(() => {
    fetchReferrals();
    fetchAnalytics();
  }, [fetchReferrals, fetchAnalytics]);

  const handleRefresh = () => {
    fetchReferrals();
    fetchAnalytics();
  };

  const requestedCount = referrals.filter((r) => r.status.toLowerCase() === 'requested').length;
  const pendingCount = referrals.filter((r) => r.status.toLowerCase() === 'pending').length;
  const receivedCount = referrals.filter((r) => r.status.toLowerCase() === 'received').length;
  const totalCount = referrals.length;
  const successRate = totalCount > 0 ? Math.round((receivedCount / totalCount) * 100) : 0;

  return (
    <AppShell>
      <PageHeader
        title="Referral Tracker"
        description="Monitor internal referrals and warm introductions from initial request through confirmation."
        action={
          <>
            <Link href="/recruiters">
              <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}>
                Recruiter CRM
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={loading}
              leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />}
            >
              Refresh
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

        {/* Unified KPI ledger strip */}
        <div className="rounded-lg border border-border bg-card overflow-hidden">
          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-border">
            <div className="p-4">
              <div className="text-[11px] text-muted-foreground">Total referrals</div>
              <div className="mt-1.5 text-2xl font-semibold tabular-nums text-foreground">{totalCount}</div>
            </div>
            <div className="p-4">
              <div className="text-[11px] text-muted-foreground">Endorsed</div>
              <div className="mt-1.5 text-2xl font-semibold tabular-nums text-success">
                {receivedCount}
                <span className="ml-2 text-xs font-normal text-muted-foreground">{successRate}%</span>
              </div>
            </div>
            <div className="p-4">
              <div className="text-[11px] text-muted-foreground">Pending review</div>
              <div className="mt-1.5 text-2xl font-semibold tabular-nums text-foreground">{pendingCount}</div>
            </div>
            <div className="p-4">
              <div className="text-[11px] text-muted-foreground">Requested</div>
              <div className="mt-1.5 text-2xl font-semibold tabular-nums text-foreground">{requestedCount}</div>
            </div>
          </div>
        </div>

        <ReferralBoard
          referrals={referrals}
          loading={loading}
          onUpdateStatus={async (id: string, newStatus: ReferralStatus) => {
            const updated = await updateReferral(id, { status: newStatus });
            if (updated) {
              setNotification(`Referral updated to “${newStatus}”.`);
              setTimeout(() => setNotification(null), 4000);
            }
          }}
          onDeleteReferral={async (id: string) => {
            const ok = await deleteReferral(id);
            if (ok) {
              setNotification('Referral removed.');
              setTimeout(() => setNotification(null), 4000);
            }
            return ok;
          }}
        />
      </div>
    </AppShell>
  );
}
