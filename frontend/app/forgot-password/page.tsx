'use client';

import * as React from 'react';
import Link from 'next/link';
import { AuthLayout } from '@/components/auth/auth-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { apiClient, ApiClientError } from '@/services/api-client';

export default function ForgotPasswordPage() {
  const [email, setEmail] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);
  const [emailStatus, setEmailStatus] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await apiClient.forgotPassword(email.trim());
      setMessage(res.message);
      setEmailStatus(res.email_delivery_status || null);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Request failed. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Reset password"
      description="Enter your account email to receive a single-use password reset link."
      footer={
        <Link href="/login" className="font-medium text-foreground underline underline-offset-4 hover:opacity-80">
          Back to sign in
        </Link>
      }
    >
      {message ? (
        <div className="space-y-4">
          <div className="rounded-md border border-border bg-surface-subtle px-3.5 py-3 text-[13px] leading-relaxed text-foreground">
            {message}
          </div>
          {emailStatus === 'smtp_not_configured' && (
            <p className="text-xs leading-relaxed text-muted-foreground">
              Outbound SMTP is not configured on this server, so no reset email could be dispatched. Configure <code className="font-mono text-[11px]">SMTP_HOST</code> and <code className="font-mono text-[11px]">EMAIL_FROM</code> in the backend environment.
            </p>
          )}
          <Link href="/login" className="block">
            <Button variant="outline" className="w-full">
              Return to sign in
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

          <Input
            label="Email address"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@domain.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <Button
            type="submit"
            className="w-full"
            size="lg"
            isLoading={isSubmitting}
            disabled={!email.trim()}
          >
            {isSubmitting ? 'Sending link…' : 'Send reset link'}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
