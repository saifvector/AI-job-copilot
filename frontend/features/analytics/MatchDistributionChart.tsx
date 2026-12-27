'use client';

import * as React from 'react';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { MatchDistributionData } from '@/types';

interface MatchDistributionChartProps {
  data: MatchDistributionData | null;
  loading?: boolean;
}

const MINERAL_COLORS = [
  'hsl(var(--chart-1))',
  'hsl(var(--chart-3))',
  'hsl(var(--chart-2))',
  'hsl(var(--chart-4))',
];

export function MatchDistributionChart({ data, loading }: MatchDistributionChartProps) {
  const [isMounted, setIsMounted] = React.useState(false);

  React.useEffect(() => {
    setIsMounted(true);
  }, []);

  if (loading || !isMounted || !data) {
    return (
      <Card className="h-full">
        <CardHeader className="border-b border-border/70">
          <CardTitle>Match Distribution</CardTitle>
          <CardDescription>Fit breakdown across evaluated roles</CardDescription>
        </CardHeader>
        <CardContent className="p-5 flex items-center justify-center h-[260px]">
          <div className="h-36 w-36 rounded-full bg-muted animate-pulse" />
        </CardContent>
      </Card>
    );
  }

  const chartData = data.items.map((item, idx) => ({
    name: item.name,
    value: item.value,
    percentage: item.percentage,
    color: MINERAL_COLORS[idx % MINERAL_COLORS.length],
  }));

  const hasData = data.total > 0;

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="flex-row items-start justify-between space-y-0 border-b border-border/70">
        <div className="space-y-1">
          <CardTitle>Match Distribution</CardTitle>
          <CardDescription>Candidate fit across evaluated roles</CardDescription>
        </div>
        <span className="text-xs text-muted-foreground tabular-nums shrink-0">
          {data.total} total
        </span>
      </CardHeader>

      <CardContent className="p-5 flex-1 flex flex-col justify-between gap-4">
        {hasData ? (
          <div className="w-full h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const item = payload[0].payload;
                      return (
                        <div className="rounded-md border border-border bg-popover px-3 py-2 text-xs elevation-sheet">
                          <div className="flex items-center gap-2 font-medium text-foreground">
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: item.color }}
                            />
                            <span>{item.name}</span>
                          </div>
                          <div className="mt-0.5 text-muted-foreground tabular-nums">
                            {item.value} roles ({item.percentage}%)
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={2}
                  dataKey="value"
                  stroke="hsl(var(--card))"
                  strokeWidth={2}
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center py-10 text-center text-[13px] text-muted-foreground">
            No matching runs yet. Run AI Matching to populate distribution.
          </div>
        )}

        <div className="grid grid-cols-2 gap-x-4 gap-y-2 pt-3 border-t border-border/70 text-xs">
          {chartData.map((item) => (
            <div key={item.name} className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-muted-foreground truncate">
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="truncate">{item.name}</span>
              </span>
              <span className="font-medium tabular-nums text-foreground">{item.value}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
