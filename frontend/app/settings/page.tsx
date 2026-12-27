'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Download, LogOut, Shield, Trash2, MonitorSmartphone } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { SITE_CONFIG } from '@/lib/constants';
import { useTheme } from '@/hooks/use-theme';
import { useAuthStore } from '@/store/auth-store';
import { apiClient, ApiClientError, type ActiveSessionItem } from '@/services/api-client';
import { cn } from '@/lib/utils';

type SettingsTab = 'account' | 'security' | 'privacy';

export default function SettingsPage() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { user, logout, logoutAll, clear } = useAuthStore();

  const [tab, setTab] = React.useState<SettingsTab>('account');

  // Password change state
  const [currentPassword, setCurrentPassword] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [pwMsg, setPwMsg] = React.useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [pwLoading, setPwLoading] = React.useState(false);

  // Sessions state
  const [sessions, setSessions] = React.useState<ActiveSessionItem[]>([]);
  const [sessionsLoading, setSessionsLoading] = React.useState(false);
  const [sessionsError, setSessionsError] = React.useState<string | null>(null);

  // Verification resend state
  const [resendMsg, setResendMsg] = React.useState<string | null>(null);
  const [resendLoading, setResendLoading] = React.useState(false);

  // Export state
  const [exporting, setExporting] = React.useState(false);
  const [exportError, setExportError] = React.useState<string | null>(null);

  // Account deletion state
  const [deletePassword, setDeletePassword] = React.useState('');
  const [deleteConfirm, setDeleteConfirm] = React.useState('');
  const [deleteError, setDeleteError] = React.useState<string | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const loadSessions = React.useCallback(async () => {
    setSessionsLoading(true);
    setSessionsError(null);
    try {
      const res = await apiClient.getSessions();
      setSessions(res.sessions);
    } catch (err) {
      setSessionsError(err instanceof ApiClientError ? err.message : 'Unable to load active sessions.');
    } finally {
      setSessionsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (tab === 'security') {
      loadSessions();
    }
  }, [tab, loadSessions]);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    if (newPassword !== confirmPassword) {
      setPwMsg({ type: 'err', text: 'New passwords do not match.' });
      return;
    }
    setPwLoading(true);
    try {
      const res = await apiClient.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      setPwMsg({ type: 'ok', text: res.message });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      loadSessions();
    } catch (err) {
      setPwMsg({
        type: 'err',
        text: err instanceof ApiClientError ? err.message : 'Failed to update password.',
      });
    } finally {
      setPwLoading(false);
    }
  };

  const handleRevokeSession = async (sessionId: string, isCurrent: boolean) => {
    try {
      await apiClient.revokeSession(sessionId);
      if (isCurrent) {
        clear();
        router.replace('/login');
        return;
      }
      loadSessions();
    } catch (err) {
      setSessionsError(err instanceof ApiClientError ? err.message : 'Failed to revoke session.');
    }
  };

  const handleLogoutAll = async () => {
    await logoutAll();
    router.replace('/login');
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  const handleResendVerification = async () => {
    if (!user?.email) return;
    setResendLoading(true);
    setResendMsg(null);
    try {
      const res = await apiClient.resendVerification(user.email);
      setResendMsg(res.message);
    } catch (err) {
      setResendMsg(err instanceof ApiClientError ? err.message : 'Unable to send email.');
    } finally {
      setResendLoading(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    setExportError(null);
    try {
      const { blob, filename } = await apiClient.exportAccountData();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setExportError(err instanceof ApiClientError ? err.message : 'Account export failed.');
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleteError(null);
    setDeleting(true);
    try {
      await apiClient.deleteAccount({
        password: deletePassword,
        confirm_text: deleteConfirm.trim(),
      });
      clear();
      router.replace('/register');
    } catch (err) {
      setDeleteError(err instanceof ApiClientError ? err.message : 'Could not delete account.');
    } finally {
      setDeleting(false);
    }
  };

  const themeOptions: { value: 'dark' | 'light' | 'system'; label: string; desc: string }[] = [
    { value: 'dark', label: 'Carbon Dark', desc: 'Warm obsidian surfaces with muted sage status cues' },
    { value: 'light', label: 'Editorial Light', desc: 'Alabaster paper surfaces with mineral pine status cues' },
    { value: 'system', label: 'System', desc: 'Follow your operating system appearance' },
  ];

  const tabs: { id: SettingsTab; label: string }[] = [
    { id: 'account', label: 'Account & Appearance' },
    { id: 'security', label: 'Security & Sessions' },
    { id: 'privacy', label: 'Data & Privacy' },
  ];

  return (
    <AppShell>
      <PageHeader
        title="Settings"
        description="Manage your account identity, active sessions, appearance, and private data."
      />

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Settings sections"
        className="mb-6 flex flex-wrap gap-1 border-b border-border"
      >
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              'px-3.5 py-2 text-[13px] font-medium transition-colors border-b-2 -mb-px cursor-pointer',
              tab === t.id
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="max-w-3xl space-y-6">
        {tab === 'account' && (
          <>
            <Card>
              <CardHeader className="border-b border-border/70">
                <CardTitle>Account identity</CardTitle>
                <CardDescription>Signed-in credentials for your isolated workspace</CardDescription>
              </CardHeader>
              <CardContent className="pt-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input label="Name" value={user?.name || ''} disabled />
                  <Input label="Email address" value={user?.email || ''} disabled />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>Email status:</span>
                    <Badge variant={user?.is_verified ? 'success' : 'warning'}>
                      {user?.is_verified ? 'Verified' : 'Unverified'}
                    </Badge>
                    {!user?.is_verified && (
                      <Button
                        variant="outline"
                        size="sm"
                        isLoading={resendLoading}
                        onClick={handleResendVerification}
                      >
                        Resend verification
                      </Button>
                    )}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<LogOut className="h-3.5 w-3.5" />}
                    onClick={handleLogout}
                  >
                    Sign out
                  </Button>
                </div>
                {resendMsg && (
                  <p className="text-xs text-muted-foreground">{resendMsg}</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="border-b border-border/70">
                <CardTitle>Appearance</CardTitle>
                <CardDescription>Choose an independently calibrated theme for this device</CardDescription>
              </CardHeader>
              <CardContent className="pt-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {themeOptions.map((opt) => {
                    const active = theme === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setTheme(opt.value)}
                        aria-pressed={active}
                        className={cn(
                          'rounded-md border p-4 text-left transition-[border-color,background-color] duration-150 cursor-pointer',
                          active
                            ? 'border-primary bg-primary/8 text-foreground'
                            : 'border-border bg-card hover:bg-surface-subtle text-foreground'
                        )}
                      >
                        <div className="text-[13px] font-semibold">{opt.label}</div>
                        <div className="mt-1 text-xs leading-relaxed text-muted-foreground">
                          {opt.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="border-b border-border/70">
                <CardTitle>Environment</CardTitle>
                <CardDescription>Read-only runtime endpoints configured for this frontend</CardDescription>
              </CardHeader>
              <CardContent className="pt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Backend API base URL"
                  defaultValue={SITE_CONFIG.apiBaseUrl}
                  disabled
                  helperText="Set via NEXT_PUBLIC_API_URL"
                />
                <Input
                  label="Environment"
                  defaultValue={process.env.NEXT_PUBLIC_APP_ENV || 'development'}
                  disabled
                  helperText="Set via NEXT_PUBLIC_APP_ENV"
                />
              </CardContent>
            </Card>
          </>
        )}

        {tab === 'security' && (
          <>
            <Card>
              <CardHeader className="border-b border-border/70">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  <CardTitle>Change password</CardTitle>
                </div>
                <CardDescription>
                  Updating your password revokes all other active sessions on every device.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-5">
                <form onSubmit={handleChangePassword} className="space-y-4 max-w-md" noValidate>
                  {pwMsg && (
                    <div
                      role={pwMsg.type === 'err' ? 'alert' : 'status'}
                      className={cn(
                        'rounded-md border px-3.5 py-2.5 text-[13px]',
                        pwMsg.type === 'err'
                          ? 'border-destructive/40 bg-destructive/8 text-destructive'
                          : 'border-success/40 bg-success/8 text-foreground'
                      )}
                    >
                      {pwMsg.text}
                    </div>
                  )}
                  <Input
                    label="Current password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                  />
                  <Input
                    label="New password"
                    type="password"
                    autoComplete="new-password"
                    required
                    helperText="At least 10 characters with upper, lower, number, and symbol."
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                  <Input
                    label="Confirm new password"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                  <Button
                    type="submit"
                    isLoading={pwLoading}
                    disabled={!currentPassword || !newPassword || !confirmPassword}
                  >
                    {pwLoading ? 'Updating…' : 'Update password'}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="border-b border-border/70 flex flex-row items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <MonitorSmartphone className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    <CardTitle>Active sessions</CardTitle>
                  </div>
                  <CardDescription>Server-tracked refresh sessions signed into your account</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={handleLogoutAll}>
                  Sign out all devices
                </Button>
              </CardHeader>
              <CardContent className="pt-4">
                {sessionsLoading && (
                  <p className="text-[13px] text-muted-foreground">Loading sessions…</p>
                )}
                {sessionsError && (
                  <p role="alert" className="text-[13px] text-destructive">{sessionsError}</p>
                )}
                {!sessionsLoading && sessions.length === 0 && !sessionsError && (
                  <p className="text-[13px] text-muted-foreground">No session history found.</p>
                )}
                <div className="divide-y divide-border/70">
                  {sessions.map((s) => (
                    <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 text-[13px] font-medium text-foreground">
                          <span className="truncate max-w-[320px]">
                            {s.user_agent || 'Unknown client'}
                          </span>
                          {s.is_current && <Badge variant="success">Current</Badge>}
                          {!s.is_active && <Badge variant="secondary">Revoked / Expired</Badge>}
                        </div>
                        <div className="font-mono text-[11px] text-muted-foreground tabular-nums">
                          IP: {s.ip_address || 'Unknown'} · Last used:{' '}
                          {new Date(s.last_used_at).toLocaleString()}
                        </div>
                      </div>
                      {s.is_active && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRevokeSession(s.id, s.is_current)}
                        >
                          {s.is_current ? 'Sign out' : 'Revoke'}
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {tab === 'privacy' && (
          <>
            <Card>
              <CardHeader className="border-b border-border/70">
                <CardTitle>Export your data</CardTitle>
                <CardDescription>
                  Download a JSON archive of your account profile, resume metadata, extracted skills, matches, applications, interviews, recruiter contacts, and audit logs.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-5 space-y-3">
                {exportError && (
                  <p role="alert" className="text-[13px] text-destructive">{exportError}</p>
                )}
                <Button
                  variant="outline"
                  isLoading={exporting}
                  leftIcon={<Download className="h-3.5 w-3.5" />}
                  onClick={handleExport}
                >
                  {exporting ? 'Preparing archive…' : 'Download JSON export'}
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="border-b border-border/70">
                <CardTitle>External AI processing notice</CardTitle>
                <CardDescription>How private information interacts with AI features</CardDescription>
              </CardHeader>
              <CardContent className="pt-5 space-y-2 text-[13px] leading-relaxed text-muted-foreground">
                <p>
                  When you explicitly run AI-powered parsing, tailoring, answer generation, or interview evaluation, the minimum necessary text from your own account is sent server-side to the configured AI provider (Google Gemini).
                </p>
                <p>
                  API keys stay strictly server-side, requests never mix data across accounts, and raw resumes or prompts are excluded from application logs. External AI providers remain subject to their own API data-retention and processing policies.
                </p>
              </CardContent>
            </Card>

            <Card className="border-destructive/40">
              <CardHeader className="border-b border-destructive/25">
                <div className="flex items-center gap-2 text-destructive">
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  <CardTitle>Delete account</CardTitle>
                </div>
                <CardDescription>
                  Permanently deletes your account, active sessions, uploaded resume files, generated reports, matches, and application history. This action cannot be undone.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-5">
                <form onSubmit={handleDeleteAccount} className="space-y-4 max-w-md" noValidate>
                  {deleteError && (
                    <div
                      role="alert"
                      className="rounded-md border border-destructive/40 bg-destructive/8 px-3.5 py-2.5 text-[13px] text-destructive"
                    >
                      {deleteError}
                    </div>
                  )}
                  <Input
                    label="Confirm password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                  />
                  <Input
                    label="Type DELETE to confirm"
                    type="text"
                    required
                    placeholder="DELETE"
                    value={deleteConfirm}
                    onChange={(e) => setDeleteConfirm(e.target.value)}
                  />
                  <Button
                    type="submit"
                    variant="destructive"
                    isLoading={deleting}
                    disabled={!deletePassword || deleteConfirm.trim() !== 'DELETE'}
                  >
                    {deleting ? 'Deleting account…' : 'Permanently delete account'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}
