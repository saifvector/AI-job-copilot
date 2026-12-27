'use client';

import * as React from 'react';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { BrandMark } from '@/components/common/brand-mark';
import { ThemeToggle } from '@/components/common/theme-toggle';
import { SITE_CONFIG } from '@/lib/constants';

interface AuthLayoutProps {
  title: string;
  description: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function AuthLayout({ title, description, children, footer }: AuthLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Slim editorial header */}
      <header className="flex h-14 items-center justify-between border-b border-border px-5 sm:px-8 shrink-0">
        <Link
          href="/"
          className="flex items-center gap-2 text-foreground transition-opacity hover:opacity-80"
          aria-label="Meridian home"
        >
          <BrandMark className="h-[18px] w-[18px] text-primary" />
          <span className="text-[14px] font-semibold tracking-tight" translate="no">
            {SITE_CONFIG.name}
          </span>
        </Link>
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Home
          </Link>
          <ThemeToggle />
        </div>
      </header>

      {/* Main split composition */}
      <main className="flex-1 flex items-center justify-center px-4 py-10 sm:py-16">
        <div className="w-full max-w-[440px]">
          <div className="mb-7">
            <h1 className="font-display text-[32px] leading-[1.15] tracking-tight text-foreground">
              {title}
            </h1>
            <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">
              {description}
            </p>
          </div>

          <div className="rounded-md border border-border bg-card p-6 sm:p-7">
            {children}
          </div>

          {footer && (
            <div className="mt-5 text-center text-[13px] text-muted-foreground">
              {footer}
            </div>
          )}

          <div className="mt-8 flex items-center justify-center gap-2 text-[11px] text-muted-foreground/80">
            <ShieldCheck className="h-3.5 w-3.5 text-success" aria-hidden="true" />
            <span>HttpOnly sessions · Argon2id hashing · Per-account isolation</span>
          </div>
        </div>
      </main>
    </div>
  );
}
