'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  LayoutDashboard,
  TrendingUp,
  BarChart3,
  Briefcase,
  Target,
  Compass,
  Layers,
  Bot,
  FileText,
  ScanSearch,
  Wand2,
  User,
  HeartPulse,
  GraduationCap,
  Users,
  Award,
  Cpu,
  FileDown,
  Code2,
  Settings,
  Sun,
  Moon,
  ArrowUpRight,
  Home,
} from 'lucide-react';
import { ALL_NAV_ITEMS, type NavEntry } from '@/lib/constants';
import { useTheme } from '@/hooks/use-theme';
import { cn } from '@/lib/utils';

const ICON_MAP: Record<NavEntry['iconKey'], React.ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  intelligence: TrendingUp,
  analytics: BarChart3,
  jobs: Briefcase,
  matching: Target,
  insights: Compass,
  applications: Layers,
  assistant: Bot,
  resume: FileText,
  analysis: ScanSearch,
  tailor: Wand2,
  profile: User,
  health: HeartPulse,
  interview: GraduationCap,
  recruiters: Users,
  referrals: Award,
  agents: Cpu,
  reports: FileDown,
  developer: Code2,
  settings: Settings,
};

export function NavIcon({
  iconKey,
  className,
}: {
  iconKey: NavEntry['iconKey'];
  className?: string;
}) {
  const Icon = ICON_MAP[iconKey] || LayoutDashboard;
  return <Icon className={className} aria-hidden="true" />;
}

interface CommandItem {
  id: string;
  label: string;
  group: string;
  href?: string;
  action?: () => void;
  icon: React.ReactNode;
  keywords?: string;
}

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [query, setQuery] = React.useState('');
  const [selectedIndex, setSelectedIndex] = React.useState(0);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const items = React.useMemo<CommandItem[]>(() => {
    const routeItems: CommandItem[] = ALL_NAV_ITEMS.map((item) => ({
      id: item.href,
      label: item.name,
      group: item.group,
      href: item.href,
      icon: <NavIcon iconKey={item.iconKey} className="h-4 w-4 text-muted-foreground" />,
      keywords: [item.name, item.group, ...(item.keywords || [])].join(' ').toLowerCase(),
    }));

    const quickItems: CommandItem[] = [
      {
        id: 'action-practice',
        label: 'Start Interview Practice',
        group: 'Quick Actions',
        href: '/interview/practice',
        icon: <GraduationCap className="h-4 w-4 text-muted-foreground" aria-hidden="true" />,
        keywords: 'interview practice questions session',
      },
      {
        id: 'action-mock',
        label: 'Launch Mock Interview',
        group: 'Quick Actions',
        href: '/interview/mock',
        icon: <GraduationCap className="h-4 w-4 text-muted-foreground" aria-hidden="true" />,
        keywords: 'mock interview simulation',
      },
      {
        id: 'action-theme',
        label: theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme',
        group: 'Quick Actions',
        action: () => setTheme(theme === 'dark' ? 'light' : 'dark'),
        icon:
          theme === 'dark' ? (
            <Sun className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          ) : (
            <Moon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          ),
        keywords: 'theme light dark mode appearance',
      },
      {
        id: 'action-home',
        label: 'Go to Landing Page',
        group: 'Quick Actions',
        href: '/',
        icon: <Home className="h-4 w-4 text-muted-foreground" aria-hidden="true" />,
        keywords: 'landing home marketing overview',
      },
    ];

    return [...quickItems, ...routeItems];
  }, [theme, setTheme]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) => item.label.toLowerCase().includes(q) || item.keywords?.includes(q)
    );
  }, [items, query]);

  React.useEffect(() => {
    setSelectedIndex(0);
  }, [query, open]);

  React.useEffect(() => {
    if (open) {
      setQuery('');
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const runItem = React.useCallback(
    (item: CommandItem) => {
      onClose();
      if (item.action) {
        item.action();
      } else if (item.href) {
        router.push(item.href);
      }
    },
    [onClose, router]
  );

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % Math.max(1, filtered.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + Math.max(1, filtered.length)) % Math.max(1, filtered.length));
      } else if (e.key === 'Enter' && filtered[selectedIndex]) {
        e.preventDefault();
        runItem(filtered[selectedIndex]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, filtered, selectedIndex, onClose, runItem]);

  if (!open) return null;

  // Deliberately zero open/close animation: keyboard-initiated actions must feel instantaneous.
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/45 dark:bg-black/65"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div className="w-full max-w-lg rounded-lg border border-border bg-popover elevation-sheet overflow-hidden">
        <div className="flex items-center gap-2.5 border-b border-border px-3.5 h-11 focus-within:border-primary/60 transition-colors">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pages and actions…"
            aria-label="Search commands"
            autoComplete="off"
            spellCheck={false}
            className="flex-1 bg-transparent text-[13px] text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          <kbd className="rounded border border-border bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            ESC
          </kbd>
        </div>

        <div className="max-h-[340px] overflow-y-auto overscroll-contain p-1.5" role="listbox">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-[13px] text-muted-foreground">
              No matching pages or actions for “{query}”.
            </div>
          ) : (
            filtered.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => runItem(item)}
                  className={cn(
                    'flex w-full items-center justify-between gap-3 rounded-md px-2.5 py-2 text-left text-[13px] transition-colors duration-75 cursor-pointer',
                    isSelected
                      ? 'bg-accent text-foreground'
                      : 'text-foreground/85 hover:bg-accent/60'
                  )}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    {item.icon}
                    <span className="truncate font-medium">{item.label}</span>
                  </span>
                  <span className="flex items-center gap-2 shrink-0 text-[11px] text-muted-foreground">
                    <span>{item.group}</span>
                    {isSelected && <ArrowUpRight className="h-3 w-3 text-primary" aria-hidden="true" />}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border/70 bg-surface-subtle/50 px-3.5 py-2 text-[11px] text-muted-foreground">
          <span>Navigate with ↑ ↓ and Enter</span>
          <span className="font-mono">⌘&nbsp;K</span>
        </div>
      </div>
    </div>
  );
}
