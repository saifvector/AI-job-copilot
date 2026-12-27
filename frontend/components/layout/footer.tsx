import * as React from 'react';
import Link from 'next/link';
import { BrandMark } from '@/components/common/brand-mark';
import { SITE_CONFIG } from '@/lib/constants';

export function Footer() {
  return (
    <footer className="w-full border-t border-border bg-surface-subtle/40">
      <div className="container px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-border/70">
          <div className="md:col-span-5 space-y-3">
            <Link href="/" className="inline-flex items-center gap-2 text-foreground">
              <BrandMark className="h-[18px] w-[18px] text-primary" />
              <span className="text-[15px] font-semibold tracking-tight" translate="no">
                {SITE_CONFIG.name}
              </span>
            </Link>
            <p className="text-[13px] leading-relaxed text-muted-foreground max-w-sm">
              Career intelligence workspace for structured job discovery, ATS resume engineering, interview preparation, and closed-loop outcome analytics.
            </p>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <div className="text-xs font-medium text-foreground">Workspace</div>
            <ul className="space-y-2 text-[13px] text-muted-foreground">
              <li><Link href="/dashboard" className="hover:text-foreground transition-colors">Dashboard</Link></li>
              <li><Link href="/jobs" className="hover:text-foreground transition-colors">Job Discovery</Link></li>
              <li><Link href="/matching" className="hover:text-foreground transition-colors">AI Matches</Link></li>
              <li><Link href="/applications" className="hover:text-foreground transition-colors">Applications</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <div className="text-xs font-medium text-foreground">Materials</div>
            <ul className="space-y-2 text-[13px] text-muted-foreground">
              <li><Link href="/resume" className="hover:text-foreground transition-colors">Resume Vault</Link></li>
              <li><Link href="/resume/tailor" className="hover:text-foreground transition-colors">Resume Tailoring</Link></li>
              <li><Link href="/interview" className="hover:text-foreground transition-colors">Interview Prep</Link></li>
              <li><Link href="/recruiters" className="hover:text-foreground transition-colors">Recruiter CRM</Link></li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <div className="text-xs font-medium text-foreground">System</div>
            <ul className="space-y-2 text-[13px] text-muted-foreground">
              <li><Link href="/intelligence" className="hover:text-foreground transition-colors">Career Intelligence</Link></li>
              <li><Link href="/agents" className="hover:text-foreground transition-colors">AI Agents</Link></li>
              <li><Link href="/developer" className="hover:text-foreground transition-colors">Developer API</Link></li>
              <li>
                <a
                  href={`${SITE_CONFIG.apiBaseUrl}/docs`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-foreground transition-colors"
                >
                  OpenAPI Documentation
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-6 text-xs text-muted-foreground">
          <span>AI Job Copilot — Meridian Workspace</span>
          <a
            href={`${SITE_CONFIG.apiBaseUrl}/health`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors font-mono"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
            <span>Service Health</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
