'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ChecklistResponse } from '@/types';
import {
  CheckCircle2,
  XCircle,
  AlertCircle,
  FileCheck,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';

interface ChecklistProgressProps {
  checklist: ChecklistResponse | null;
  onNavigateToStep?: (step: number) => void;
}

export const ChecklistProgress: React.FC<ChecklistProgressProps> = ({
  checklist,
  onNavigateToStep,
}) => {
  const score = Math.round(checklist?.readinessScore ?? 0);
  const isReady = checklist?.isReadyForReview ?? (score >= 80);
  const items = checklist?.items ?? [];
  const missingFields = checklist?.missingFields ?? [];

  const getScoreColor = (sc: number) => {
    if (sc >= 80) return 'text-success dark:text-success';
    if (sc >= 50) return 'text-warning dark:text-warning';
    return 'text-destructive dark:text-destructive';
  };

  return (
    <Card className="border border-border bg-card shadow-sm mb-6">
      <CardHeader className="p-5 pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base font-bold text-foreground flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-info dark:text-info" />
              Application Readiness Checklist
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground mt-1">
              Automated audit verifying document attachment, required questions, and profile integrity.
            </CardDescription>
          </div>

          <div className="flex items-center gap-2">
            <span className={`text-2xl font-black ${getScoreColor(score)}`}>
              {score}%
            </span>
            <Badge variant={isReady ? 'success' : 'secondary'} className="text-xs">
              {isReady ? 'Ready for Review' : 'Incomplete'}
            </Badge>
          </div>
        </div>

        <div className="mt-3">
          <Progress value={score} className="h-2" />
        </div>
      </CardHeader>

      <CardContent className="p-5 pt-3 space-y-4">
        {/* Missing Fields Box */}
        {missingFields.length > 0 && (
          <div className="p-3.5 rounded-xl bg-warning/10/70 dark:bg-amber-950/30 border border-warning/25/80 dark:border-amber-900/50">
            <div className="flex items-center gap-2 mb-2 text-xs font-bold text-amber-800 dark:text-amber-300">
              <AlertCircle className="w-4 h-4 text-warning dark:text-warning" />
              Missing Information Identified ({missingFields.length})
            </div>
            <ul className="space-y-1 text-xs text-warning dark:text-warning pl-6 list-disc">
              {missingFields.map((field, idx) => (
                <li key={idx} className="font-medium">
                  {field}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Checklist Items Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {items.map((item, idx) => (
            <div
              key={idx}
              className={`p-3.5 rounded-xl border flex items-start gap-3 transition-colors ${
                item.isCompleted
                  ? 'border-success/25/60 border-success/25/60 bg-success/5 dark:bg-emerald-950/10'
                  : 'border-border bg-surface-subtle/40 bg-card/30'
              }`}
            >
              <div className="mt-0.5 shrink-0">
                {item.isCompleted ? (
                  <CheckCircle2 className="w-5 h-5 text-success dark:text-success" />
                ) : (
                  <XCircle className="w-5 h-5 text-muted-foreground/80 dark:text-muted-foreground" />
                )}
              </div>

              <div className="flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs font-bold ${
                    item.isCompleted ? 'text-foreground' : 'text-foreground/85 text-foreground/90'
                  }`}>
                    {item.label}
                  </span>
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0 uppercase">
                    {item.category}
                  </Badge>
                </div>
                {item.details && (
                  <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">
                    {item.details}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>

        {onNavigateToStep && !isReady && (
          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={() => onNavigateToStep(2)}
              className="text-xs text-primary dark:text-info font-semibold hover:underline inline-flex items-center gap-1"
            >
              <span>Address missing items in Questions</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
