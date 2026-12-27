'use client';

import * as React from 'react';
import Link from 'next/link';
import { AuthLayout } from '@/components/auth/auth-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { apiClient, ApiClientError } from '@/services/api-client';

export default function RegisterPage() {
  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);
  const [emailStatus, setEmailStatus] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await apiClient.register({
        name: name.trim(),
        email: email.trim(),
        password,
        confirm_password: confirmPassword,
      });
      setSuccessMessage(res.message);
      setEmailStatus(res.email_delivery_status || null);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Unable to create account right now. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create account"
      description="Each account gets an isolated workspace for resumes, matches, applications, and preferences."
      footer={
        <>
          Already have an account?{' '}
          <Link href="/login" className="font-medium text-foreground underline underline-offset-4 hover:opacity-80">
            Sign in
          </Link>
        </>
      }
    >
      {successMessage ? (
        <div className="space-y-4">
          <div className="rounded-md border border-success/40 bg-success/8 px-3.5 py-3 text-[13px] leading-relaxed text-foreground">
            {successMessage}
          </div>
          {emailStatus === 'smtp_not_configured' && (
            <p className="text-xs leading-relaxed text-muted-foreground">
              Note: Outbound SMTP is not configured in this local environment. You can still sign in if verification is optional on the server, or configure <code className="font-mono text-[11px]">SMTP_HOST</code> and <code className="font-mono text-[11px]">EMAIL_FROM</code> to send verification emails.
            </p>
          )}
          <Link href="/login" className="block">
            <Button className="w-full" size="lg">
              Continue to sign in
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
            label="Full name"
            name="name"
            type="text"
            autoComplete="name"
            required
            placeholder="Your full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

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

          <Input
            label="Password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            placeholder="At least 10 characters"
            helperText="Include uppercase, lowercase, a number, and a symbol."
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <Input
            label="Confirm password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            placeholder="Re-enter password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />

          <Button
            type="submit"
            className="w-full"
            size="lg"
            isLoading={isSubmitting}
            disabled={!name.trim() || !email.trim() || !password || !confirmPassword}
          >
            {isSubmitting ? 'Creating account…' : 'Create account'}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
