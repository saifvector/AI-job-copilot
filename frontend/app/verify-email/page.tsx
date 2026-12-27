'use client';

import * as React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AuthLayout } from '@/components/auth/auth-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { apiClient, ApiClientError } from '@/services/api-client';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';

  const [status, setStatus] = React.useState<'idle' | 'verifying' | 'success' | 'error'>(
    token ? 'verifying' : 'idle'
  );
  const [message, setMessage] = React.useState<string>('');
  const [resendEmail, setResendEmail] = React.useState('');
  const [resendMsg, setResendMsg] = React.useState<string | null>(null);
  const [isResending, setIsResending] = React.useState(false);

  React.useEffect(() => {
    if (!token) return;
    let cancelled = false;
    apiClient
      .verifyEmail(token)
      .then((res) => {
        if (!cancelled) {
          setStatus('success');
          setMessage(res.message);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setStatus('error');
          setMessage(
            err instanceof ApiClientError
              ? err.message
              : 'Verification link is invalid or expired.'
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsResending(true);
    setResendMsg(null);
    try {
      const res = await apiClient.resendVerification(resendEmail.trim());
      setResendMsg(res.message);
    } catch (err) {
      setResendMsg(
        err instanceof ApiClientError ? err.message : 'Unable to send verification link.'
      );
    } finally {
      setIsResending(false);
    }
  };

  return (
    <AuthLayout
      title="Email verification"
      description="Confirm your email address to complete account verification."
      footer={
        <Link href="/login" className="font-medium text-foreground underline underline-offset-4 hover:opacity-80">
          Back to sign in
        </Link>
      }
    >
      {status === 'verifying' && (
        <p className="text-[13px] text-muted-foreground">Verifying your email link…</p>
      )}

      {status === 'success' && (
        <div className="space-y-4">
          <div className="rounded-md border border-success/40 bg-success/8 px-3.5 py-3 text-[13px] text-foreground">
            {message || 'Your email address has been verified.'}
          </div>
          <Link href="/dashboard" className="block">
            <Button className="w-full" size="lg">
              Open workspace
            </Button>
          </Link>
        </div>
      )}

      {(status === 'error' || status === 'idle') && (
        <div className="space-y-5">
          {status === 'error' && (
            <div
              role="alert"
              className="rounded-md border border-destructive/40 bg-destructive/8 px-3.5 py-2.5 text-[13px] text-destructive"
            >
              {message}
            </div>
          )}

          <form onSubmit={handleResend} className="space-y-3" noValidate>
            <Input
              label="Request a new verification link"
              type="email"
              required
              autoComplete="email"
              placeholder="you@domain.com"
              value={resendEmail}
              onChange={(e) => setResendEmail(e.target.value)}
            />
            <Button
              type="submit"
              variant="outline"
              className="w-full"
              isLoading={isResending}
              disabled={!resendEmail.trim()}
            >
              {isResending ? 'Sending…' : 'Resend verification email'}
            </Button>
            {resendMsg && (
              <p className="text-xs leading-relaxed text-muted-foreground">{resendMsg}</p>
            )}
          </form>
        </div>
      )}
    </AuthLayout>
  );
}

export default function VerifyEmailPage() {
  return (
    <React.Suspense
      fallback={
        <AuthLayout title="Email verification" description="Loading…">
          <div className="h-24" />
        </AuthLayout>
      }
    >
      <VerifyEmailContent />
    </React.Suspense>
  );
}
