/**
 * Smart Insights Engine
 * Logic-based pattern detection and actionable suggestions.
 * No ML — pure statistical analysis on local data.
 */
import { format, subDays, parseISO, getDay, startOfMonth, endOfMonth } from 'date-fns';
import type { WorkEntry, Job } from '../../core/types';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Insight {
  id: string;
  type: 'pattern' | 'suggestion' | 'alert' | 'achievement';
  icon: string;
  title: string;
  description: string;
  priority: number; // 0 = highest
  color: string;
}

// ─── Engine ───────────────────────────────────────────────────────────────────

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

class InsightsEngine {
  // Cache last result — `generate` is called on every Dashboard render.
  // Only recompute when the entries/jobs array references actually change.
  private _lastEntries: WorkEntry[] | null = null;
  private _lastJobs: Job[] | null = null;
  private _lastResult: Insight[] = [];

  /**
   * Generate all insights from the current entries + jobs.
   */
  generate(entries: WorkEntry[], jobs: Job[]): Insight[] {
    // Return cached result if inputs haven't changed (referential equality)
    if (entries === this._lastEntries && jobs === this._lastJobs) {
      return this._lastResult;
    }

    const active = entries.filter(e => !e.deletedAt);
    if (active.length < 3) {
      return [
        {
          id: 'onboard',
          type: 'suggestion',
          icon: 'lightbulb-on-outline',
          title: 'Start logging your work',
          description: 'Add a few work entries to unlock smart insights about your earnings patterns.',
          priority: 0,
          color: '#F59E0B',
        },
      ];
    }

    const insights: Insight[] = [];

    insights.push(...this.bestDaysPattern(active));
    insights.push(...this.incomeGrowth(active));
    insights.push(...this.hoursOptimization(active, jobs));
    insights.push(...this.consistencyCheck(active));
    insights.push(...this.topPerformer(active, jobs));
    insights.push(...this.streakDetection(active));
    insights.push(...this.earningsGoalPace(active));
    insights.push(...this.weekendVsWeekday(active));
    insights.push(...this.overtimeImpact(active));
    insights.push(...this.incomeDiversity(active, jobs));

    const sorted = insights.sort((a, b) => a.priority - b.priority);

    // Store in cache
    this._lastEntries = entries;
    this._lastJobs = jobs;
    this._lastResult = sorted;

    return sorted;
  }

  // ── Best earning days ───────────────────────────────────────────────────────

  private bestDaysPattern(entries: WorkEntry[]): Insight[] {
    const dayTotals = new Array(7).fill(0);
    const dayCounts = new Array(7).fill(0);

    for (const e of entries) {
      const d = getDay(parseISO(e.date));
      dayTotals[d] += e.earnings;
      dayCounts[d] += 1;
    }

    let bestDay = 0;
    let bestAvg = 0;
    let worstDay = 0;
    let worstAvg = Infinity;

    for (let i = 0; i < 7; i++) {
      const avg = dayCounts[i] > 0 ? dayTotals[i] / dayCounts[i] : 0;
      if (avg > bestAvg) { bestDay = i; bestAvg = avg; }
      if (dayCounts[i] > 0 && avg < worstAvg) { worstDay = i; worstAvg = avg; }
    }

    const insights: Insight[] = [];

    if (bestAvg > 0) {
      insights.push({
        id: 'best-day',
        type: 'pattern',
        icon: 'star',
        title: `${DAY_NAMES[bestDay]} is your best earning day`,
        description: `You average ${Math.round(bestAvg)} per ${DAY_NAMES[bestDay]}. Consider scheduling more work on this day.`,
        priority: 1,
        color: '#10B981',
      });
    }

    if (worstAvg < Infinity && worstAvg < bestAvg * 0.4) {
      insights.push({
        id: 'worst-day',
        type: 'suggestion',
        icon: 'trending-up',
        title: `Opportunity on ${DAY_NAMES[worstDay]}s`,
        description: `Your ${DAY_NAMES[worstDay]} earnings are low. Adding 1-2 more hours could boost your weekly total.`,
        priority: 3,
        color: '#3B82F6',
      });
    }

    return insights;
  }

  // ── Income growth/decline ───────────────────────────────────────────────────

  private incomeGrowth(entries: WorkEntry[]): Insight[] {
    const now = new Date();
    const thisMonth = format(now, 'yyyy-MM');
    const lastMonth = format(new Date(now.getFullYear(), now.getMonth() - 1, 1), 'yyyy-MM');

    const thisTotal = entries
      .filter(e => e.date.startsWith(thisMonth))
      .reduce((s, e) => s + e.earnings, 0);
    const lastTotal = entries
      .filter(e => e.date.startsWith(lastMonth))
      .reduce((s, e) => s + e.earnings, 0);

    if (lastTotal === 0) return [];

    const change = ((thisTotal - lastTotal) / lastTotal) * 100;
    const dayOfMonth = now.getDate();
    const projectedTotal = dayOfMonth > 0 ? (thisTotal / dayOfMonth) * 30 : thisTotal;

    if (change > 10) {
      return [{
        id: 'income-growth',
        type: 'achievement',
        icon: 'rocket-launch',
        title: `Income up ${Math.round(change)}% this month!`,
        description: `Great work! You're on track to earn more than last month. Keep the momentum going.`,
        priority: 0,
        color: '#10B981',
      }];
    }

    if (change < -15) {
      return [{
        id: 'income-decline',
        type: 'alert',
        icon: 'alert-circle-outline',
        title: `Income is down ${Math.abs(Math.round(change))}%`,
        description: `Your projected earnings are below last month. Try adding ${Math.ceil((lastTotal - projectedTotal) / 30)} more per day to match.`,
        priority: 1,
        color: '#EF4444',
      }];
    }

    return [];
  }

  // ── Hours optimization ──────────────────────────────────────────────────────

  private hoursOptimization(entries: WorkEntry[], jobs: Job[]): Insight[] {
    const hourlyEntries = entries.filter(e => e.type === 'hourly' && e.hours && e.hours > 0);
    if (hourlyEntries.length < 5) return [];

    const avgHours = hourlyEntries.reduce((s, e) => s + (e.hours ?? 0), 0) / hourlyEntries.length;
    const avgEarnings = hourlyEntries.reduce((s, e) => s + e.earnings, 0) / hourlyEntries.length;
    const ratePerHour = avgHours > 0 ? avgEarnings / avgHours : 0;

    // Find entries where they worked more hours and earned more
    const aboveAvg = hourlyEntries.filter(e => (e.hours ?? 0) > avgHours);
    if (aboveAvg.length > 2) {
      const bonusEarnings = aboveAvg.reduce((s, e) => s + e.earnings, 0) / aboveAvg.length - avgEarnings;
      if (bonusEarnings > 0) {
        return [{
          id: 'hours-optimize',
          type: 'suggestion',
          icon: 'clock-plus-outline',
          title: 'Increase hours to earn more',
          description: `When you work ${Math.round(avgHours + 1)}+ hours, you earn ~${Math.round(ratePerHour)} more per extra hour.`,
          priority: 2,
          color: '#8B5CF6',
        }];
      }
    }

    return [];
  }

  // ── Consistency check ───────────────────────────────────────────────────────

  private consistencyCheck(entries: WorkEntry[]): Insight[] {
    const last14Days = new Set<string>();
    const now = new Date();

    for (let i = 0; i < 14; i++) {
      last14Days.add(format(subDays(now, i), 'yyyy-MM-dd'));
    }

    const daysWorked = new Set(entries.filter(e => last14Days.has(e.date)).map(e => e.date));
    const rate = daysWorked.size / 14;

    if (rate >= 0.8) {
      return [{
        id: 'consistency-great',
        type: 'achievement',
        icon: 'fire',
        title: 'Excellent consistency!',
        description: `You've logged work on ${daysWorked.size} of the last 14 days. Consistency is the key to growth.`,
        priority: 2,
        color: '#F59E0B',
      }];
    }

    if (rate < 0.4) {
      return [{
        id: 'consistency-low',
        type: 'suggestion',
        icon: 'calendar-check',
        title: 'Log your work more often',
        description: `You've only logged ${daysWorked.size} days in the past 2 weeks. Daily logging helps track your real earnings.`,
        priority: 3,
        color: '#3B82F6',
      }];
    }

    return [];
  }

  // ── Top performing job ──────────────────────────────────────────────────────

  private topPerformer(entries: WorkEntry[], jobs: Job[]): Insight[] {
    if (jobs.length < 2) return [];

    const jobEarnings = new Map<string, number>();
    for (const e of entries) {
      jobEarnings.set(e.jobId, (jobEarnings.get(e.jobId) ?? 0) + e.earnings);
    }

    let topJobId = '';
    let topAmount = 0;
    let total = 0;

    for (const [id, amount] of jobEarnings) {
      total += amount;
      if (amount > topAmount) {
        topJobId = id;
        topAmount = amount;
      }
    }

    const topJob = jobs.find(j => j.id === topJobId);
    if (!topJob || total === 0) return [];

    const pct = Math.round((topAmount / total) * 100);
    if (pct > 60) {
      return [{
        id: 'top-job',
        type: 'pattern',
        icon: 'briefcase-check',
        title: `${topJob.name} drives ${pct}% of income`,
        description: `Consider diversifying. Heavy reliance on one source can be risky.`,
        priority: 4,
        color: topJob.color,
      }];
    }

    return [];
  }

  // ── Streak detection ────────────────────────────────────────────────────────

  private streakDetection(entries: WorkEntry[]): Insight[] {
    const today = format(new Date(), 'yyyy-MM-dd');
    let streak = 0;
    let checkDate = new Date();

    const dateSet = new Set(entries.filter(e => !e.deletedAt).map(e => e.date));

    while (dateSet.has(format(checkDate, 'yyyy-MM-dd'))) {
      streak++;
      checkDate = subDays(checkDate, 1);
    }

    if (streak >= 7) {
      return [{
        id: 'streak',
        type: 'achievement',
        icon: 'trophy',
        title: `${streak}-day logging streak!`,
        description: `You've been logging every day for ${streak} days straight. Amazing discipline!`,
        priority: 0,
        color: '#F59E0B',
      }];
    }

    if (streak >= 3) {
      return [{
        id: 'streak-building',
        type: 'achievement',
        icon: 'fire',
        title: `${streak}-day streak and counting`,
        description: 'Keep going! A 7-day streak earns you a special badge.',
        priority: 3,
        color: '#F97316',
      }];
    }

    return [];
  }

  // ── Monthly goal pacing ─────────────────────────────────────────────────────

  private earningsGoalPace(entries: WorkEntry[]): Insight[] {
    const now = new Date();
    const monthStart = format(startOfMonth(now), 'yyyy-MM-dd');
    const monthEnd = format(endOfMonth(now), 'yyyy-MM-dd');

    const monthEntries = entries.filter(
      e => !e.deletedAt && e.date >= monthStart && e.date <= monthEnd,
    );

    const earned = monthEntries.reduce((s, e) => s + e.earnings, 0);
    const dayOfMonth = now.getDate();
    const daysInMonth = parseInt(format(endOfMonth(now), 'd'), 10);
    const daysLeft = daysInMonth - dayOfMonth;

    if (dayOfMonth < 5 || earned === 0) return [];

    const dailyRate = earned / dayOfMonth;
    const projected = dailyRate * daysInMonth;

    return [{
      id: 'pace',
      type: 'pattern',
      icon: 'speedometer',
      title: `On pace for ${Math.round(projected)} this month`,
      description: `At your current rate of ${Math.round(dailyRate)}/day with ${daysLeft} days left.`,
      priority: 5,
      color: '#6366F1',
    }];
  }

  // ── Weekend vs weekday earnings ─────────────────────────────────────────────

  private weekendVsWeekday(entries: WorkEntry[]): Insight[] {
    if (entries.length < 10) return [];

    let weekdayTotal = 0, weekdayCount = 0;
    let weekendTotal = 0, weekendCount = 0;

    for (const e of entries) {
      const d = getDay(parseISO(e.date));
      if (d === 0 || d === 6) {
        weekendTotal += e.earnings;
        weekendCount++;
      } else {
        weekdayTotal += e.earnings;
        weekdayCount++;
      }
    }

    if (weekendCount < 3 || weekdayCount < 5) return [];

    const weekendAvg = weekendTotal / weekendCount;
    const weekdayAvg = weekdayTotal / weekdayCount;

    if (weekendAvg > weekdayAvg * 1.15) {
      const pct = Math.round(((weekendAvg - weekdayAvg) / weekdayAvg) * 100);
      return [{
        id: 'weekend-premium',
        type: 'pattern',
        icon: 'calendar-weekend',
        title: `You earn ${pct}% more on weekends`,
        description: `Your weekend average is ${Math.round(weekendAvg)} vs ${Math.round(weekdayAvg)} on weekdays. Prioritize weekend availability.`,
        priority: 2,
        color: '#8B5CF6',
      }];
    }

    return [];
  }

  // ── Overtime impact analysis ────────────────────────────────────────────────

  private overtimeImpact(entries: WorkEntry[]): Insight[] {
    const otEntries = entries.filter(e => e.type === 'overtime' || (e.overtimeHours && e.overtimeHours > 0));
    if (otEntries.length < 3) return [];

    const otEarnings = otEntries.reduce((s, e) => s + e.earnings, 0);
    const totalEarnings = entries.reduce((s, e) => s + e.earnings, 0);

    if (totalEarnings === 0) return [];

    const pct = Math.round((otEarnings / totalEarnings) * 100);

    if (pct > 10) {
      return [{
        id: 'overtime-impact',
        type: 'pattern',
        icon: 'clock-fast',
        title: `Overtime accounts for ${pct}% of income`,
        description: `You've earned ${Math.round(otEarnings)} from overtime across ${otEntries.length} entries. ${pct > 30 ? 'Watch for burnout risk.' : 'Good extra income source.'}`,
        priority: 3,
        color: '#EF4444',
      }];
    }

    return [];
  }

  // ── Income source diversity ─────────────────────────────────────────────────

  private incomeDiversity(entries: WorkEntry[], jobs: Job[]): Insight[] {
    const activeJobs = jobs.filter(j => j.isActive && !j.deletedAt);
    if (activeJobs.length < 3) return [];

    const typesUsed = new Set(entries.map(e => e.type));

    if (typesUsed.size >= 4) {
      return [{
        id: 'income-diverse',
        type: 'achievement',
        icon: 'chart-pie',
        title: 'Well-diversified income!',
        description: `You earn from ${typesUsed.size} different income types across ${activeJobs.length} jobs. Great risk management.`,
        priority: 4,
        color: '#10B981',
      }];
    }

    if (typesUsed.size === 1 && activeJobs.length >= 2) {
      return [{
        id: 'income-single-type',
        type: 'suggestion',
        icon: 'information-outline',
        title: 'Consider diversifying income types',
        description: `All your earnings come from one type. Adding commission or per-task work could boost total income.`,
        priority: 5,
        color: '#3B82F6',
      }];
    }

    return [];
  }
}

export const insightsEngine = new InsightsEngine();
