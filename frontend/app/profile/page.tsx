'use client';

import * as React from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/layout/app-shell';
import { PageHeader } from '@/components/common/page-header';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ArrowUpRight } from 'lucide-react';

export default function ProfilePage() {
  return (
    <AppShell>
      <PageHeader
        title="Profile & Preferences"
        description="Candidate identity, target roles, preferred locations, and experience parameters used by matching."
        action={
          <Link href="/profile-health">
            <Button variant="outline" size="sm" rightIcon={<ArrowUpRight className="h-3.5 w-3.5" />}>
              Profile Health Audit
            </Button>
          </Link>
        }
      />

      <div className="max-w-4xl space-y-6">
        <Card>
          <CardHeader className="border-b border-border/70">
            <CardTitle>Identity</CardTitle>
            <CardDescription>Primary candidate account linked to your workspace</CardDescription>
          </CardHeader>
          <CardContent className="pt-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Full name"
                defaultValue="Alex Chen"
                disabled
                helperText="Managed via backend user record"
              />
              <Input
                label="Email address"
                type="email"
                defaultValue="alex.chen@example.com"
                disabled
                helperText="Unique account identifier"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-border/70">
            <CardTitle>Search Preferences</CardTitle>
            <CardDescription>Signals factored into deterministic job matching weights</CardDescription>
          </CardHeader>
          <CardContent className="pt-5 space-y-5">
            <div className="space-y-2">
              <div className="text-xs font-medium text-foreground">Target roles</div>
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="secondary">Staff Software Engineer</Badge>
                <Badge variant="secondary">Full Stack Architect</Badge>
                <Badge variant="secondary">AI Solutions Engineer</Badge>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-foreground">Preferred locations</div>
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="outline">Remote</Badge>
                <Badge variant="outline">San Francisco, CA</Badge>
                <Badge variant="outline">New York, NY</Badge>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
              <Input
                label="Years of experience"
                type="number"
                defaultValue={8}
                disabled
              />
              <Input
                label="Active resume document"
                defaultValue="Managed in Resume Vault"
                disabled
              />
            </div>
          </CardContent>
          <CardFooter className="border-t border-border/70 bg-surface-subtle/30 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-muted-foreground">
              Upload or replace your source resume to refresh extracted skills and experience.
            </span>
            <Link href="/resume">
              <Button size="sm">Open Resume Vault</Button>
            </Link>
          </CardFooter>
        </Card>
      </div>
    </AppShell>
  );
}
