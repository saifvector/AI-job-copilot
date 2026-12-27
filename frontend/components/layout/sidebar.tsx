'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  X,
  ArrowUpRight,
  LogOut,
} from 'lucide-react';
import { BrandMark } from '@/components/common/brand-mark';
import { NavIcon } from '@/components/layout/command-palette';
import { NAV_GROUPS, SITE_CONFIG } from '@/lib/constants';
import { useUIStore } from '@/store/ui-store';
import { useAuthStore } from '@/store/auth-store';
import { cn } from '@/lib/utils';

interface SidebarProps {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
  onOpenCommand?: () => void;
}

export function Sidebar({
  mobileOpen = false,
  onMobileClose,
  onOpenCommand,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { sidebarOpen, toggleSidebar } = useUIStore();
  const { user, logout } = useAuthStore();

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  const isRouteActive = React.useCallback(
    (href: string, exact?: boolean) => {
      if (exact) return pathname === href;
      return pathname === href || pathname.startsWith(`${href}/`);
    },
    [pathname]
  );

  // Close mobile drawer on route change
  React.useEffect(() => {
    onMobileClose?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const renderContent = (expanded: boolean, isMobile = false) => (
    <div className="flex h-full flex-col bg-surface-subtle/75 dark:bg-card">
      {/* Brand header */}
      <div
        className={cn(
          'flex h-12 shrink-0 items-center border-b border-border px-3',
          expanded ? 'justify-between' : 'justify-center'
        )}
      >
        <Link
          href="/"
          className={cn(
            'flex items-center gap-2 text-foreground transition-opacity hover:opacity-80',
            !expanded && 'justify-center'
          )}
          aria-label="Meridian home"
        >
          <BrandMark className="h-[18px] w-[18px] text-primary" />
          {expanded && (
            <span className="text-[14px] font-semibold tracking-tight" translate="no">
              {SITE_CONFIG.name}
            </span>
          )}
        </Link>

        {isMobile ? (
          <button
            type="button"
            onClick={onMobileClose}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          expanded && (
            <button
              type="button"
              onClick={toggleSidebar}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground cursor-pointer"
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
            >
              <PanelLeftClose className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )
        )}
      </div>

      {/* Quick command search trigger */}
      <div className="px-2.5 pt-2.5 pb-1 shrink-0">
        {expanded ? (
          <button
            type="button"
            onClick={() => {
              onMobileClose?.();
              onOpenCommand?.();
            }}
            className="flex h-8 w-full items-center justify-between rounded-md border border-border bg-card px-2.5 text-xs text-muted-foreground transition-[border-color,color] duration-150 hover:border-foreground/20 hover:text-foreground cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Jump to…</span>
            </span>
            <kbd className="font-mono text-[10px] text-muted-foreground/80">⌘K</kbd>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenCommand}
            className="mx-auto flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card text-muted-foreground hover:text-foreground cursor-pointer"
            aria-label="Open command palette"
            title="Search (⌘K)"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Grouped Navigation */}
      <nav
        aria-label="Primary workspace navigation"
        className="flex-1 overflow-y-auto overscroll-contain px-2 py-2 space-y-4 scrollbar-none"
      >
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {expanded ? (
              <div className="px-2.5 pb-1 text-[10px] font-medium uppercase tracking-[0.08em] text-muted-foreground/80">
                {group.label}
              </div>
            ) : (
              <div className="mx-2 mb-1.5 border-t border-border/70 first:hidden" />
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = isRouteActive(item.href, item.exact);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    title={!expanded ? item.name : undefined}
                    className={cn(
                      'group flex h-8 items-center rounded-md text-[13px] transition-[color,background-color] duration-120',
                      expanded ? 'gap-2.5 px-2.5' : 'justify-center px-0',
                      active
                        ? 'bg-accent text-foreground font-medium'
                        : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
                    )}
                  >
                    <NavIcon
                      iconKey={item.iconKey}
                      className={cn(
                        'h-[15px] w-[15px] shrink-0 transition-colors duration-120',
                        active ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'
                      )}
                    />
                    {expanded && <span className="truncate">{item.name}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer controls */}
      <div className="shrink-0 border-t border-border p-2.5 space-y-2">
        {expanded ? (
          <>
            {user && (
              <div className="flex items-center justify-between gap-2 rounded-md border border-border/70 bg-card/60 px-2 py-1.5">
                <div className="min-w-0">
                  <div className="truncate text-[12px] font-medium text-foreground">{user.name}</div>
                  <div className="truncate text-[10px] text-muted-foreground">{user.email}</div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
                  aria-label="Sign out"
                  title="Sign out"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
            <div className="flex items-center justify-between px-1.5 text-[11px] text-muted-foreground">
              <a
                href={`${SITE_CONFIG.apiBaseUrl}/docs`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
                <span>API Docs</span>
                <ArrowUpRight className="h-3 w-3 opacity-60" aria-hidden="true" />
              </a>
              <span className="font-mono text-[10px] opacity-60">v{SITE_CONFIG.version}</span>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={handleLogout}
              className="mx-auto flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={toggleSidebar}
              className="mx-auto flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
              aria-label="Expand sidebar"
              title="Expand sidebar"
            >
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent collapsible rail */}
      <aside
        className={cn(
          'hidden md:block shrink-0 border-r border-border transition-[width] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] h-screen sticky top-0',
          sidebarOpen ? 'w-[236px]' : 'w-[58px]'
        )}
      >
        {renderContent(sidebarOpen, false)}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex md:hidden bg-black/50"
          onClick={(e) => {
            if (e.target === e.currentTarget) onMobileClose?.();
          }}
        >
          <aside className="w-[264px] max-w-[82vw] h-full border-r border-border elevation-sheet">
            {renderContent(true, true)}
          </aside>
        </div>
      )}
    </>
  );
}
