export const SITE_CONFIG = {
  name: 'Meridian',
  productName: 'AI Job Copilot',
  description:
    'Executive career intelligence platform for precision matching, ATS resume engineering, interview preparation, and outcome learning.',
  url: 'https://jobcopilot.dev',
  version: '2.0',
  apiBaseUrl: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
};

export interface NavEntry {
  name: string;
  href: string;
  iconKey:
    | 'dashboard'
    | 'intelligence'
    | 'analytics'
    | 'jobs'
    | 'matching'
    | 'insights'
    | 'applications'
    | 'assistant'
    | 'resume'
    | 'analysis'
    | 'tailor'
    | 'profile'
    | 'health'
    | 'interview'
    | 'recruiters'
    | 'referrals'
    | 'agents'
    | 'reports'
    | 'developer'
    | 'settings';
  keywords?: string[];
  exact?: boolean;
}

export interface NavGroup {
  label: string;
  items: NavEntry[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { name: 'Dashboard', href: '/dashboard', iconKey: 'dashboard', keywords: ['home', 'overview', 'kpi'] },
      { name: 'Career Intelligence', href: '/intelligence', iconKey: 'intelligence', keywords: ['outcomes', 'learning', 'recommendations'] },
      { name: 'Analytics', href: '/analytics', iconKey: 'analytics', keywords: ['charts', 'metrics', 'trends'] },
    ],
  },
  {
    label: 'Pipeline',
    items: [
      { name: 'Job Discovery', href: '/jobs', iconKey: 'jobs', keywords: ['search', 'roles', 'sync', 'openings'] },
      { name: 'AI Matches', href: '/matching', iconKey: 'matching', keywords: ['scores', 'rank', 'match'] },
      { name: 'Match Insights', href: '/insights', iconKey: 'insights', keywords: ['gaps', 'saved', 'skills'] },
      { name: 'Applications', href: '/applications', iconKey: 'applications', keywords: ['kanban', 'tracker', 'pipeline'] },
      { name: 'Application Assistant', href: '/application-assistant', iconKey: 'assistant', keywords: ['draft', 'answers', 'checklist'] },
    ],
  },
  {
    label: 'Materials',
    items: [
      { name: 'Resume Vault', href: '/resume', iconKey: 'resume', exact: true, keywords: ['upload', 'pdf', 'docx', 'files'] },
      { name: 'Resume Analysis', href: '/resume/analysis', iconKey: 'analysis', keywords: ['parse', 'extract', 'skills'] },
      { name: 'Resume Tailoring', href: '/resume/tailor', iconKey: 'tailor', keywords: ['ats', 'customize', 'keywords'] },
      { name: 'Profile', href: '/profile', iconKey: 'profile', keywords: ['preferences', 'roles', 'experience'] },
      { name: 'Profile Health', href: '/profile-health', iconKey: 'health', keywords: ['audit', 'score', 'checklist'] },
    ],
  },
  {
    label: 'Prep & Network',
    items: [
      { name: 'Interview Prep', href: '/interview', iconKey: 'interview', keywords: ['practice', 'mock', 'coaching', 'questions'] },
      { name: 'Recruiter CRM', href: '/recruiters', iconKey: 'recruiters', keywords: ['contacts', 'outreach', 'network'] },
      { name: 'Referral Tracker', href: '/referrals', iconKey: 'referrals', keywords: ['referrals', 'warm intro'] },
    ],
  },
  {
    label: 'System',
    items: [
      { name: 'AI Agents', href: '/agents', iconKey: 'agents', keywords: ['workflows', 'automation', 'swarm'] },
      { name: 'Reports & Exports', href: '/reports', iconKey: 'reports', keywords: ['pdf', 'csv', 'excel', 'export'] },
      { name: 'Developer API', href: '/developer', iconKey: 'developer', keywords: ['keys', 'webhooks', 'oauth', 'plugins'] },
      { name: 'Settings', href: '/settings', iconKey: 'settings', keywords: ['theme', 'preferences', 'config'] },
    ],
  },
];

export const ALL_NAV_ITEMS: (NavEntry & { group: string })[] = NAV_GROUPS.flatMap((group) =>
  group.items.map((item) => ({ ...item, group: group.label }))
);

export const ROUTE_LABELS: Record<string, { label: string; group?: string }> = {
  '/dashboard': { label: 'Dashboard', group: 'Overview' },
  '/intelligence': { label: 'Career Intelligence', group: 'Overview' },
  '/analytics': { label: 'Analytics', group: 'Overview' },
  '/jobs': { label: 'Job Discovery', group: 'Pipeline' },
  '/matching': { label: 'AI Matches', group: 'Pipeline' },
  '/insights': { label: 'Match Insights', group: 'Pipeline' },
  '/applications': { label: 'Applications', group: 'Pipeline' },
  '/application-assistant': { label: 'Application Assistant', group: 'Pipeline' },
  '/resume': { label: 'Resume Vault', group: 'Materials' },
  '/resume/analysis': { label: 'Resume Analysis', group: 'Materials' },
  '/resume/tailor': { label: 'Resume Tailoring', group: 'Materials' },
  '/profile': { label: 'Profile', group: 'Materials' },
  '/profile-health': { label: 'Profile Health', group: 'Materials' },
  '/interview': { label: 'Interview Prep', group: 'Prep & Network' },
  '/interview/practice': { label: 'Practice Session', group: 'Interview Prep' },
  '/interview/mock': { label: 'Mock Interview', group: 'Interview Prep' },
  '/recruiters': { label: 'Recruiter CRM', group: 'Prep & Network' },
  '/referrals': { label: 'Referral Tracker', group: 'Prep & Network' },
  '/agents': { label: 'AI Agents & Workflows', group: 'System' },
  '/reports': { label: 'Reports & Exports', group: 'System' },
  '/developer': { label: 'Developer API', group: 'System' },
  '/settings': { label: 'Settings', group: 'System' },
};

// Kept for backward compatibility if any file imports NAV_ITEMS
export const NAV_ITEMS = [
  { label: 'Overview', href: '/dashboard' },
  { label: 'Jobs', href: '/jobs' },
  { label: 'Resume', href: '/resume' },
  { label: 'Intelligence', href: '/intelligence' },
  { label: 'Settings', href: '/settings' },
] as const;
