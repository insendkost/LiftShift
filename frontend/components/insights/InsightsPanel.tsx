
import React, { memo, useMemo } from 'react';

import { AlertTriangle, Calendar, Dumbbell, Footprints, Trophy } from 'lucide-react';

import type { DashboardInsights, PRInsights } from '../../utils/analysis/insights';
import type { DailySummary } from '../../types';
import { AIAnalysisCard } from './AIAnalysisCard';
import { KPICard } from './KPICard';
import { useIsMobile } from './useIsMobile';

// PR Status Badge
const PRStatusBadge: React.FC<{ prInsights: PRInsights }> = ({ prInsights }) => {
  const { daysSinceLastPR, prDrought } = prInsights;

  if (daysSinceLastPR < 0) {
    return (
      <span className="text-xs sm:text-sm text-slate-500">Chase your first PR</span>
    );
  }

  if (prDrought) {
    return (
      <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/10">
        <AlertTriangle className="w-3 h-3 text-amber-400 flex-shrink-0" />
        <span className="text-xs sm:text-sm font-bold text-amber-400 whitespace-nowrap">{daysSinceLastPR}d drought</span>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/10">
      <Trophy className="w-3 h-3 text-emerald-400 flex-shrink-0" />
      <span className="text-xs sm:text-sm font-bold text-emerald-400 whitespace-nowrap">
        {daysSinceLastPR === 0 ? 'PR today!' : `${daysSinceLastPR}d ago`}
      </span>
    </div>
  );
};

// Main Insights Panel Component
interface InsightsPanelProps {
  insights: DashboardInsights;
  totalWorkouts: number;
  totalSets: number;
  totalPRs: number;
  dailyData: DailySummary[];
  effectiveNow: Date;
  // AI Analysis props
  onAIAnalyze?: () => void;
}

export const InsightsPanel: React.FC<InsightsPanelProps> = memo(function InsightsPanel(props) {
  const {
    insights,
    totalWorkouts,
    totalSets,
    totalPRs,
    dailyData,
    effectiveNow,
    onAIAnalyze,
  } = props;
  const { rolling7d, streakInfo, prInsights, volumeSparkline, workoutSparkline, prSparkline, setsSparkline, consistencySparkline } = insights;

  // Only show AI Analysis card on mobile (hidden on desktop where it's in the header)
  const isMobile = useIsMobile();
  const showAICard = onAIAnalyze && isMobile;
  const stepStats = useMemo(() => {
    const normalizeDateKey = (d: Date): string => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    };
    const readSteps = (entry: DailySummary): number => {
      const value = Number((entry as any).steps ?? (entry as any).totalSteps ?? 0);
      return Number.isFinite(value) && value > 0 ? value : 0;
    };

    const todayKey = normalizeDateKey(effectiveNow);
    const startTs = new Date(
      effectiveNow.getFullYear(),
      effectiveNow.getMonth(),
      effectiveNow.getDate() - 6
    ).getTime();

    let today = 0;
    let last7d = 0;
    const last7Series: Array<{ date: string; value: number }> = [];

    for (const d of dailyData) {
      const steps = readSteps(d);
      if (d.date === todayKey) today += steps;
      if (d.timestamp >= startTs) {
        last7d += steps;
        last7Series.push({ date: d.date, value: steps });
      }
    }

    const sparkline = last7Series
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-8)
      .map((entry) => ({ label: entry.date.slice(5), value: entry.value }));

    return { today, last7d, sparkline };
  }, [dailyData, effectiveNow]);
  const stepsBadge = (
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400">
      <span className="text-xs sm:text-sm font-bold">7d total</span>
      <span className="text-xs sm:text-sm font-bold">{stepStats.last7d.toLocaleString()}</span>
    </span>
  );

  return (
    <div className={`grid gap-2 ${showAICard ? 'grid-cols-2 lg:grid-cols-5' : 'grid-cols-2 lg:grid-cols-4'}`}>
      {/* Workouts */}
      <KPICard
        title="Lst 7d"
        value={rolling7d.current.totalWorkouts}
        subtitle="workouts"
        icon={Calendar}
        iconColor="text-blue-400"
        delta={rolling7d.workouts ?? undefined}
        deltaContext="vs prev 7d"
        sparkline={workoutSparkline}
        sparklineColor="#3b82f6"
      />

      {/* Sets This Week */}
      <KPICard
        title="Sets"
        value={rolling7d.current.totalSets}
        subtitle="lst 7d"
        icon={Dumbbell}
        iconColor="text-purple-400"
        delta={rolling7d.sets ?? undefined}
        deltaContext="vs prev 7d"
        sparkline={setsSparkline}
        sparklineColor="#a855f7"
      />

      {/* Steps */}
      <KPICard
        title="Steps"
        value={stepStats.today}
        subtitle="today"
        icon={Footprints}
        iconColor="text-cyan-400"
        sparkline={stepStats.sparkline}
        sparklineColor="#22d3ee"
        badge={stepsBadge}
      />

      {/* PRs */}
      <KPICard
        title="PRs"
        value={totalPRs}
        subtitle="total"
        icon={Trophy}
        iconColor="text-yellow-400"
        sparkline={prSparkline}
        sparklineColor="#eab308"
        badge={<PRStatusBadge prInsights={prInsights} />}
      />

      {/* AI Analysis Card - Mobile Only */}
      {showAICard && onAIAnalyze && (
        <AIAnalysisCard onAIAnalyze={onAIAnalyze} />
      )}
    </div>
  );
});

