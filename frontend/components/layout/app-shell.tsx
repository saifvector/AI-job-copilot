'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Menu, Search, ChevronRight } from 'lucide-react';
import { Sidebar } from './sidebar';
import { CommandPalette } from './command-palette';
import { ThemeToggle } from '@/components/common/theme-toggle';
import { ROUTE_LABELS } from '@/lib/constants';
import { useAuthStore } from '@/store/auth-store';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, initialized, fetchMe } = useAuthStore();
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);
  const [commandOpen, setCommandOpen] = React.useState(false);

  // Verify live backend session before revealing private workspace content
  React.useEffect(() => {
    let mounted = true;
    fetchMe().then((me) => {
      if (mounted && !me) {
        const next = encodeURIComponent(pathname || '/dashboard');
        router.replace(`/login?next=${next}`);
      }
    });
    return () => {
      mounted = false;
    };
  }, [fetchMe, pathname, router]);

  // Global Cmd/Ctrl+K shortcut
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const routeMeta = React.useMemo(() => {
    if (ROUTE_LABELS[pathname]) return ROUTE_LABELS[pathname];
    if (pathname.startsWith('/jobs/')) return { label: 'Role Detail', group: 'Job Discovery' };
    const matched = Object.keys(ROUTE_LABELS)
      .sort((a, b) => b.length - a.length)
      .find((key) => pathname.startsWith(key));
    return matched ? ROUTE_LABELS[matched] : { label: 'Workspace' };
  }, [pathname]);

  if (!initialized || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-muted-foreground text-[13px]">
        Verifying session…
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      <Sidebar
        mobileOpen={mobileNavOpen}
        onMobileClose={() => setMobileNavOpen(false)}
        onOpenCommand={() => setCommandOpen(true)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Single slim context header — zero duplicate nav links */}
        <header className="sticky top-0 z-30 flex h-12 items-center justify-between border-b border-border bg-background/95 backdrop-blur-sm px-4 sm:px-6 lg:px-8 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="inline-flex md:hidden h-8 w-8 items-center justify-center rounded-md border border-border bg-card text-foreground hover:bg-accent cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] min-w-0">
              {routeMeta.group && (
                <>
                  <span className="text-muted-foreground hidden sm:inline truncate">
                    {routeMeta.group}
                  </span>
                  <ChevronRight
                    className="h-3.5 w-3.5 text-muted-foreground/60 hidden sm:inline shrink-0"
                    aria-hidden="true"
                  />
                </>
              )}
              <span className="font-medium text-foreground truncate">{routeMeta.label}</span>
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="inline-flex md:hidden h-8 w-8 items-center justify-center rounded-md border border-border bg-card text-muted-foreground hover:text-foreground cursor-pointer"
              aria-label="Open command palette"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <Link
              href="/jobs"
              className="hidden sm:inline-flex h-8 items-center rounded-md px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              Explore Roles
            </Link>

            <ThemeToggle />
          </div>
        </header>

        <main
          id="main-content"
          className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8 min-w-0"
        >
          {children}
        </main>
      </div>

      <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} />
    </div>
  );
}
