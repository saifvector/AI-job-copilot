'use client';

import * as React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AuthLayout } from '@/components/auth/auth-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { apiClient, ApiClientError } from '@/services/api-client';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const tokenFromUrl = searchParams.get('token') || '';

  const [token, setToken] = React.useState(tokenFromUrl);
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await apiClient.resetPassword({
        token: token.trim(),
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      setSuccess(res.message);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Could not reset password. The link may have expired.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Set a new password"
      description="Resetting your password signs out all existing sessions on every device."
      footer={
        <Link href="/login" className="font-medium text-foreground underline underline-offset-4 hover:opacity-80">
          Back to sign in
        </Link>
      }
    >
      {success ? (
        <div className="space-y-4">
          <div className="rounded-md border border-success/40 bg-success/8 px-3.5 py-3 text-[13px] text-foreground">
            {success}
          </div>
          <Link href="/login" className="block">
            <Button className="w-full" size="lg">
              Sign in with new password
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {error && (
            <div
              role="alert"
              className="rounded-md border border-destructive/40 bg-destructive/8 px-3.5 py-2.5 text-[13px] text-destructive"
            >
              {error}
            </div>
          )}

          {!tokenFromUrl && (
            <Input
              label="Reset token"
              name="token"
              type="text"
              required
              placeholder="Paste token from reset email"
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
          )}

          <Input
            label="New password"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            required
            placeholder="At least 10 characters"
            helperText="Include uppercase, lowercase, a number, and a symbol."
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />

          <Input
            label="Confirm new password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            placeholder="Re-enter new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />

          <Button
            type="submit"
            className="w-full"
            size="lg"
            isLoading={isSubmitting}
            disabled={!token.trim() || !newPassword || !confirmPassword}
          >
            {isSubmitting ? 'Updating password…' : 'Update password'}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}

export default function ResetPasswordPage() {
  return (
    <React.Suspense
      fallback={
        <AuthLayout title="Set a new password" description="Loading…">
          <div className="h-40" />
        </AuthLayout>
      }
    >
      <ResetPasswordForm />
    </React.Suspense>
  );
}
