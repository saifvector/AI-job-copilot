'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Activity,
  Briefcase,
  FileText,
  GraduationCap,
  Users,
  Cpu,
  TrendingUp,
  Check,
} from 'lucide-react';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { apiClient } from '@/services/api-client';
import { useTheme } from '@/hooks/use-theme';
import { useMounted } from '@/hooks/use-mounted';
import { cn } from '@/lib/utils';

const MeridianField = dynamic(
  () => import('@/components/three/meridian-orrery').then((m) => m.MeridianOrrery),
  { ssr: false, loading: () => null }
);

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const WORKFLOW_STAGES = [
  {
    label: 'Discover',
    title: 'Curated role aggregation',
    body: 'Pull openings across connected job providers, filter by compensation, seniority, and location, and inspect structured skill requirements.',
    href: '/jobs',
    cta: 'Job Discovery',
  },
  {
    label: 'Match',
    title: 'Weighted compatibility scoring',
    body: 'Score every role across skills, experience depth, title alignment, location preference, and education using transparent weights.',
    href: '/matching',
    cta: 'AI Matches',
  },
  {
    label: 'Tailor',
    title: 'ATS-calibrated resume versions',
    body: 'Generate balanced, recruiter-focused, or ATS-optimized variants against a specific role and export to PDF, DOCX, or Markdown.',
    href: '/resume/tailor',
    cta: 'Tailoring Studio',
  },
  {
    label: 'Learn',
    title: 'Closed-loop outcome intelligence',
    body: 'Record interviews, assessments, rejections, and offers to measure which resume variants and skills actually convert.',
    href: '/intelligence',
    cta: 'Career Intelligence',
  },
];

const MODULES = [
  {
    id: 'matching',
    name: 'Matching Engine',
    href: '/matching',
    icon: Briefcase,
    summary: 'Deterministic multi-factor scoring combined with optional AI explanations.',
    details: [
      'Configurable weights across skills, experience, role, location, and education',
      'Missing-skill diagnostics surfaced per opportunity',
      'Side-by-side comparison and persistent saved role list',
    ],
  },
  {
    id: 'resume',
    name: 'Resume Studio',
    href: '/resume/tailor',
    icon: FileText,
    summary: 'End-to-end document pipeline from raw PDF/DOCX extraction to tailored export.',
    details: [
      'Magic-byte validated document vault with isolated storage',
      'Structured extraction of skills, projects, experience, and credentials',
      'Version comparison across baseline, ATS, recruiter, and balanced drafts',
    ],
  },
  {
    id: 'interview',
    name: 'Interview Coaching',
    href: '/interview',
    icon: GraduationCap,
    summary: 'Role-grounded question generation, written practice, and mock simulation.',
    details: [
      'Category and difficulty filtering across technical and behavioral prompts',
      'Structured answer evaluation with concrete improvement notes',
      'Dedicated practice and full mock interview sessions',
    ],
  },
  {
    id: 'crm',
    name: 'Recruiter CRM',
    href: '/recruiters',
    icon: Users,
    summary: 'Structured relationship tracking for recruiters, hiring managers, and referrals.',
    details: [
      'Company-level contact directory with interaction timeline',
      'Dedicated referral tracker linked from request through outcome',
      'Follow-up visibility alongside your active application pipeline',
    ],
  },
  {
    id: 'agents',
    name: 'Agents & Workflows',
    href: '/agents',
    icon: Cpu,
    summary: 'Multi-agent task orchestration with observable execution history and routing.',
    details: [
      'Inspect available agents, memory entries, and model routing recommendations',
      'Trigger reusable multi-step workflow templates with live status tracking',
      'Observability metrics and developer API integration hooks',
    ],
  },
];

const STACK_LEDGER = [
  { layer: 'Interface', tech: 'Next.js 15 App Router · React 19', detail: 'TypeScript strict mode, Tailwind CSS, Zustand stores, Recharts, WebGL shader' },
  { layer: 'API Engine', tech: 'FastAPI · Pydantic v2', detail: 'Async repository/service architecture, OpenAPI 3.1 docs, structured logging' },
  { layer: 'Persistence', tech: 'SQLAlchemy 2.0 Async · Prisma', detail: 'PostgreSQL 16 production schema with SQLite local development fallback' },
  { layer: 'Cache & Tasks', tech: 'Redis · In-Memory Fallback', detail: 'TTL caching for job searches, matches, and analytics plus background scheduler' },
  { layer: 'Intelligence', tech: 'Google Gemini Orchestrator', detail: 'Primary/fallback model routing with JSON schema validation and timeouts' },
  { layer: 'Platform API', tech: 'API Keys · Webhooks · OAuth', detail: 'Public developer portal with key rotation, delivery logs, and plugin registry' },
];

type PreviewTab = 'weights' | 'pipeline' | 'tailor';

function HeroWorkspacePreview({ healthStatus }: { healthStatus: string | null }) {
  const [tab, setTab] = React.useState<PreviewTab>('weights');

  const weights = [
    { label: 'Skills alignment', pct: 50, note: 'Core stack & domain match' },
    { label: 'Experience depth', pct: 20, note: 'Tenure & role seniority' },
    { label: 'Role title fit', pct: 15, note: 'Target title similarity' },
    { label: 'Location preference', pct: 10, note: 'Remote / city match' },
    { label: 'Education', pct: 5, note: 'Degree & credentials' },
  ];

  const stages = [
    { stage: 'Discover', route: '/jobs', state: 'Sync & filter openings' },
    { stage: 'Evaluate', route: '/matching', state: 'Deterministic fit score' },
    { stage: 'Draft', route: '/application-assistant', state: 'Grounded Q&A + audit' },
    { stage: 'Track', route: '/applications', state: 'Kanban & interview log' },
    { stage: 'Review', route: '/intelligence', state: 'Outcome conversion data' },
  ];

  const variants = [
    { code: 'A', label: 'ATS-Calibrated', desc: 'Keyword density & section parsability for automated screening.' },
    { code: 'B', label: 'Recruiter-Focused', desc: 'Concise impact hierarchy optimized for fast human scanning.' },
    { code: 'C', label: 'Balanced Draft', desc: 'Joint readability and keyword alignment exported to PDF / DOCX.' },
  ];

  return (
    <div className="relative z-10 w-full rounded-lg border border-border bg-card elevation-sheet overflow-hidden">
      {/* Window bar */}
      <div className="flex items-center justify-between border-b border-border px-4 h-10 bg-surface-subtle/50">
        <div className="flex items-center gap-1" role="tablist" aria-label="Workspace preview">
          {([
            { id: 'weights', label: 'Matching' },
            { id: 'pipeline', label: 'Pipeline' },
            { id: 'tailor', label: 'Resume' },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                'px-2.5 py-1 rounded text-[11.5px] font-medium transition-colors cursor-pointer',
                tab === t.id
                  ? 'bg-card text-foreground border border-border/80'
                  : 'text-muted-foreground hover:text-foreground border border-transparent'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <span className="inline-flex items-center gap-1.5 text-[10.5px] font-mono text-muted-foreground">
          <span
            className={cn(
              'h-1.5 w-1.5 rounded-full',
              healthStatus === 'unreachable' ? 'bg-destructive' : 'bg-success'
            )}
            aria-hidden="true"
          />
          <span>{healthStatus ? healthStatus : 'Model spec'}</span>
        </span>
      </div>

      {/* Tab Body */}
      <div className="p-5 min-h-[278px] flex flex-col justify-between">
        <AnimatePresence mode="wait">
          {tab === 'weights' && (
            <motion.div
              key="weights"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: EASE_OUT }}
              className="space-y-4"
            >
              <div className="flex items-baseline justify-between gap-2 border-b border-border/70 pb-3">
                <div>
                  <div className="text-[13.5px] font-semibold text-foreground">
                    Scoring weight architecture
                  </div>
                  <p className="text-[11.5px] text-muted-foreground mt-0.5">
                    Default backend configuration in <code className="font-mono">core/config.py</code>
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums text-muted-foreground">100%</span>
              </div>

              <div className="space-y-3">
                {weights.map((w) => (
                  <div key={w.label} className="space-y-1">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="font-medium text-foreground">{w.label}</span>
                      <span className="text-muted-foreground font-mono tabular-nums">{w.pct}%</span>
                    </div>
                    <div className="h-1 w-full rounded-full bg-secondary overflow-hidden">
                      <div
                        className="h-full rounded-full bg-foreground/80"
                        style={{ width: `${w.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {tab === 'pipeline' && (
            <motion.div
              key="pipeline"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: EASE_OUT }}
              className="space-y-3"
            >
              <div className="border-b border-border/70 pb-3">
                <div className="text-[13.5px] font-semibold text-foreground">
                  End-to-end execution flow
                </div>
                <p className="text-[11.5px] text-muted-foreground mt-0.5">
                  Shared candidate context across every stage
                </p>
              </div>
              <div className="divide-y divide-border/60">
                {stages.map((s, idx) => (
                  <Link
                    key={s.route}
                    href={s.route}
                    className="group flex items-center justify-between py-2.5 text-[12.5px] hover:text-foreground transition-colors"
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                        {idx + 1}
                      </span>
                      <span className="font-medium text-foreground">{s.stage}</span>
                      <span className="text-xs text-muted-foreground truncate hidden sm:inline">
                        {s.state}
                      </span>
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground shrink-0 group-hover:text-foreground" aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </motion.div>
          )}

          {tab === 'tailor' && (
            <motion.div
              key="tailor"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: EASE_OUT }}
              className="space-y-3"
            >
              <div className="border-b border-border/70 pb-3">
                <div className="text-[13.5px] font-semibold text-foreground">
                  Synthesized resume variants
                </div>
                <p className="text-[11.5px] text-muted-foreground mt-0.5">
                  Generated from your uploaded PDF or DOCX without fabricated claims
                </p>
              </div>
              <div className="divide-y divide-border/60">
                {variants.map((v) => (
                  <div key={v.code} className="flex items-start gap-3 py-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-border bg-surface-subtle font-mono text-[11px] font-medium text-foreground">
                      {v.code}
                    </span>
                    <div className="space-y-0.5">
                      <div className="text-[13px] font-medium text-foreground">{v.label}</div>
                      <p className="text-xs leading-relaxed text-muted-foreground">{v.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex items-center justify-between pt-4 mt-2 border-t border-border/60 text-[11px] text-muted-foreground">
          <span>Interactive system preview</span>
          <Link href="/dashboard" className="text-foreground font-medium hover:underline">
            Enter workspace
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const { theme } = useTheme();
  const mounted = useMounted();
  const [activeModuleId, setActiveModuleId] = React.useState(MODULES[0].id);
  const [healthStatus, setHealthStatus] = React.useState<string | null>(null);
  const [isCheckingHealth, setIsCheckingHealth] = React.useState(false);

  const isDark = mounted
    ? theme === 'dark' ||
      (theme === 'system' &&
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches)
    : true;

  const activeModule = MODULES.find((m) => m.id === activeModuleId) || MODULES[0];

  const checkHealth = async () => {
    setIsCheckingHealth(true);
    try {
      const res = await apiClient.checkRootHealth();
      setHealthStatus(res.status);
    } catch {
      setHealthStatus('unreachable');
    } finally {
      setIsCheckingHealth(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />

      <main id="main-content" className="flex-1">
        {/* Editorial Hero with subtle WebGL contour backdrop + live architectural product frame */}
        <section className="relative overflow-hidden border-b border-border">
          {/* Quiet monochrome WebGL topographic dot matrix */}
          <div className="pointer-events-none absolute inset-0 opacity-90">
            <MeridianField isDark={isDark} />
          </div>

          <div className="container relative z-10 px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center py-16 lg:py-24">
              {/* Left Editorial Copy */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: EASE_OUT }}
                className="lg:col-span-6 space-y-6"
              >
                <h1 className="font-display text-[44px] sm:text-[56px] lg:text-[64px] font-normal leading-[1.03] tracking-[-0.025em] text-foreground">
                  A quieter instrument for your next career move.
                </h1>

                <p className="text-[15px] leading-[1.65] text-muted-foreground max-w-[50ch]">
                  Meridian brings job discovery, deterministic role matching, ATS resume tailoring, interview coaching, and outcome analytics into one disciplined workspace.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link href="/dashboard">
                    <Button size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                      Open Workspace
                    </Button>
                  </Link>
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={checkHealth}
                    isLoading={isCheckingHealth}
                    leftIcon={<Activity className="h-4 w-4" />}
                  >
                    Check API Health
                  </Button>
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
                    <span>Live FastAPI backend</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <kbd className="rounded border border-border bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] text-foreground">
                      ⌘K
                    </kbd>
                    <span>Command navigation</span>
                  </span>
                  {healthStatus && (
                    <Badge variant={healthStatus === 'healthy' ? 'success' : 'destructive'}>
                      GET /health: {healthStatus}
                    </Badge>
                  )}
                </div>
              </motion.div>

              {/* Right Interactive Product Architecture Frame */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.08, ease: EASE_OUT }}
                className="lg:col-span-6"
              >
                <HeroWorkspacePreview healthStatus={healthStatus} />
              </motion.div>
            </div>
          </div>
        </section>

        {/* Workflow Ledger Strip */}
        <section id="platform" className="border-b border-border bg-surface-subtle/35">
          <div className="container px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-border">
              {WORKFLOW_STAGES.map((stage, i) => (
                <motion.div
                  key={stage.label}
                  initial={{ opacity: 0, y: 8 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.3, delay: i * 0.05, ease: EASE_OUT }}
                  className="py-9 sm:px-6 first:sm:pl-0 last:sm:pr-0 flex flex-col justify-between gap-6"
                >
                  <div className="space-y-2">
                    <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                      {stage.label}
                    </span>
                    <h2 className="text-[16px] font-semibold tracking-tight text-foreground">
                      {stage.title}
                    </h2>
                    <p className="text-[13.5px] leading-relaxed text-muted-foreground">
                      {stage.body}
                    </p>
                  </div>
                  <Link
                    href={stage.href}
                    className="inline-flex items-center gap-1.5 text-[13px] font-medium text-foreground link-underline w-fit"
                  >
                    <span>{stage.cta}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Interactive Module Explorer */}
        <section id="modules" className="py-20 lg:py-24 border-b border-border">
          <div className="container px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="max-w-2xl space-y-2.5">
              <h2 className="font-display text-[34px] sm:text-[42px] font-normal leading-[1.08] tracking-[-0.02em] text-foreground">
                Every workflow, kept in sync.
              </h2>
              <p className="text-[14.5px] leading-relaxed text-muted-foreground">
                Each module reads from the same candidate profile, resume parse, and application history — without duplicating context or inventing metrics.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 border border-border rounded-lg overflow-hidden bg-card">
              <div
                className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-border bg-surface-subtle/40 divide-y divide-border/70"
                role="tablist"
                aria-label="Platform modules"
              >
                {MODULES.map((mod) => {
                  const Icon = mod.icon;
                  const active = mod.id === activeModuleId;
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveModuleId(mod.id)}
                      className={cn(
                        'flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors duration-150 cursor-pointer',
                        active
                          ? 'bg-card text-foreground'
                          : 'text-muted-foreground hover:bg-card/60 hover:text-foreground'
                      )}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="text-[13.5px] font-medium truncate">{mod.name}</span>
                      </span>
                      <ArrowRight
                        className={cn(
                          'h-3.5 w-3.5 shrink-0 transition-opacity',
                          active ? 'opacity-100 text-foreground' : 'opacity-0'
                        )}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-8 p-7 sm:p-10 flex flex-col justify-between gap-8" role="tabpanel">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="text-xl font-semibold tracking-tight text-foreground">
                      {activeModule.name}
                    </h3>
                    <Link
                      href={activeModule.href}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground link-underline shrink-0"
                    >
                      <span>Open module</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>

                  <p className="text-[14.5px] leading-relaxed text-muted-foreground max-w-[58ch]">
                    {activeModule.summary}
                  </p>

                  <ul className="space-y-3 pt-3 border-t border-border/70">
                    {activeModule.details.map((line) => (
                      <li key={line} className="flex items-start gap-2.5 text-[13.5px] text-foreground/90">
                        <Check className="h-4 w-4 text-success shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex items-center justify-between border-t border-border/70 pt-5 text-xs text-muted-foreground">
                  <span className="font-mono">{activeModule.href}</span>
                  <Link href={activeModule.href}>
                    <Button variant="outline" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                      Launch {activeModule.name}
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Closed-Loop Career Intelligence Narrative */}
        <section id="intelligence" className="py-20 lg:py-24 border-b border-border bg-surface-subtle/30">
          <div className="container px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              <div className="lg:col-span-5 space-y-4">
                <h2 className="font-display text-[34px] sm:text-[42px] font-normal leading-[1.08] tracking-[-0.02em] text-foreground">
                  Grounded in real application outcomes.
                </h2>
                <p className="text-[14.5px] leading-relaxed text-muted-foreground">
                  Instead of generic advice or fabricated readiness scores, Meridian closes the feedback loop between what you submit and how companies respond.
                </p>
                <div className="pt-2">
                  <Link href="/intelligence">
                    <Button variant="outline" rightIcon={<TrendingUp className="h-4 w-4" />}>
                      Inspect Career Intelligence
                    </Button>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-7 border-t border-border divide-y divide-border">
                {[
                  {
                    term: 'Outcome Events',
                    desc: 'Capture interview invites, assessments, offers, rejections, and withdrawals tied directly to the application and resume version used.',
                  },
                  {
                    term: 'Resume Benchmarking',
                    desc: 'Compare response, interview, and offer conversion across baseline and tailored resume variants once real outcomes accumulate.',
                  },
                  {
                    term: 'Skill Impact Mapping',
                    desc: 'Identify which technical skills appear most frequently in high-scoring roles and where your current profile has measurable gaps.',
                  },
                  {
                    term: 'Report Exports',
                    desc: 'Generate structured reports in PDF, Excel, CSV, or JSON from your live database state for personal review or advising.',
                  },
                ].map((row) => (
                  <div key={row.term} className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6 py-5">
                    <div className="sm:col-span-4 text-[13.5px] font-semibold text-foreground">
                      {row.term}
                    </div>
                    <div className="sm:col-span-8 text-[13.5px] leading-relaxed text-muted-foreground">
                      {row.desc}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* System Architecture Ledger */}
        <section id="architecture" className="py-20 lg:py-24 border-b border-border">
          <div className="container px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2 max-w-xl">
                <h2 className="font-display text-[32px] sm:text-[38px] font-normal leading-[1.1] tracking-[-0.02em] text-foreground">
                  Engineering architecture
                </h2>
                <p className="text-[14px] text-muted-foreground">
                  Built on real API contracts, typed stores, and clean separation between interface, services, and persistence.
                </p>
              </div>
              <Link
                href="/developer"
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-foreground link-underline w-fit"
              >
                <span>Open Developer Portal</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              </Link>
            </div>

            <div className="border-t border-b border-border divide-y divide-border">
              {STACK_LEDGER.map((row) => (
                <div key={row.layer} className="grid grid-cols-1 md:grid-cols-12 gap-1.5 md:gap-6 py-4 items-baseline">
                  <div className="md:col-span-2 text-xs font-medium uppercase tracking-[0.06em] text-muted-foreground">
                    {row.layer}
                  </div>
                  <div className="md:col-span-4 text-[13.5px] font-semibold text-foreground">
                    {row.tech}
                  </div>
                  <div className="md:col-span-6 text-[13px] text-muted-foreground leading-relaxed">
                    {row.detail}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Quiet Editorial Closing Band */}
        <section className="py-20 lg:py-24">
          <div className="container px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-end justify-between gap-8">
            <div className="space-y-3 max-w-xl">
              <h2 className="font-display text-[36px] sm:text-[46px] font-normal leading-[1.06] tracking-[-0.02em] text-foreground">
                Ready to run your search with precision.
              </h2>
              <p className="text-[14.5px] text-muted-foreground">
                Jump straight into the workspace to upload a resume, sync live roles, or inspect your dashboard telemetry.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link href="/dashboard">
                <Button size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Go to Dashboard
                </Button>
              </Link>
              <Link href="/resume">
                <Button variant="outline" size="lg">
                  Upload Resume
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
