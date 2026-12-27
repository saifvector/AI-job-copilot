'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { BrandMark } from '@/components/common/brand-mark';
import { ThemeToggle } from '@/components/common/theme-toggle';
import { SITE_CONFIG } from '@/lib/constants';
import { cn } from '@/lib/utils';

export function Navbar() {
  const [scrolled, setScrolled] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={cn(
        'sticky top-0 z-40 w-full transition-[background-color,border-color] duration-200 border-b',
        scrolled
          ? 'bg-background/92 backdrop-blur-sm border-border'
          : 'bg-background border-border/60'
      )}
    >
      <div className="container flex h-14 items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2 text-foreground hover:opacity-80 transition-opacity">
            <BrandMark className="h-[17px] w-[17px] text-foreground" />
            <span className="text-[14px] font-semibold tracking-tight" translate="no">
              {SITE_CONFIG.name}
            </span>
          </Link>

          <nav aria-label="Landing navigation" className="hidden md:flex items-center gap-6">
            <a href="#platform" className="text-[13px] text-muted-foreground transition-colors hover:text-foreground">
              Platform
            </a>
            <a href="#modules" className="text-[13px] text-muted-foreground transition-colors hover:text-foreground">
              Modules
            </a>
            <a href="#intelligence" className="text-[13px] text-muted-foreground transition-colors hover:text-foreground">
              Intelligence
            </a>
            <a href="#architecture" className="text-[13px] text-muted-foreground transition-colors hover:text-foreground">
              Architecture
            </a>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <ThemeToggle />
          <Link
            href="/dashboard"
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3.5 text-xs font-medium text-primary-foreground transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.97]"
          >
            <span>Open Workspace</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  );
}
