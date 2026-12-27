import * as React from 'react';
import { cn } from '@/lib/utils';

export interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value?: number;
}

export function Progress({ className, value = 0, ...props }: ProgressProps) {
  const safeVal = Number.isFinite(value) ? value : 0;
  const percentage = Math.min(100, Math.max(0, safeVal));

  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(percentage)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn('relative h-1.5 w-full overflow-hidden rounded-full bg-secondary', className)}
      {...props}
    >
      <div
        className="h-full bg-primary transition-[width] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] rounded-full"
        style={{ width: `${percentage}%` }}
      />
    </div>
  );
}
