/**
 * Analytics Engine — monthly/yearly calculations + forecasting.
 *
 * All methods are pure functions over arrays of WorkEntry + Job data.
 * No side effects, fully unit-testable.
 */
import { format, startOfMonth, endOfMonth, eachDayOfInterval,
         differenceInDays, isSameMonth, parseISO, getDay } from 'date-fns';
import type { WorkEntry, Job, IncomeType } from '../../../core/types';

// ─── Result Types ─────────────────────────────────────────────────────────────

export interface PeriodSummary {
  totalEarnings: number;
  totalHours: number;
  totalDays: number;
  entryCount: number;
  avgPerDay: number;
  avgPerHour: number;
  topJobId: string | null;
  topJobEarnings: number;
}

export interface JobBreakdown {
  jobId: string;
  jobName: string;
  jobColor: string;
  earnings: number;
  hours: number;
  days: number;
  percentage: number;
}

export interface TypeBreakdown {
  type: IncomeType;
  earnings: number;
  percentage: number;
  entryCount: number;
}

export interface DailyPoint {
  date: string;       // YYYY-MM-DD
  earnings: number;
  hours: number;
  label: string;      // Short e.g. "Apr 1"
}

export interface MonthlyPoint {
  year: number;
  month: number;
  earnings: number;
  hours: number;
  label: string;      // Short e.g. "Jan"
}

export interface Forecast {
  projectedMonthTotal: number;
  projectedYearTotal: number;
  remainingDaysNeeded: number;
  dailyRateNeeded: number;
  confidence: 'low' | 'medium' | 'high';
  trend: 'up' | 'down' | 'flat';
  movingAverage7d: number;
  movingAverage30d: number;
  percentChangeVsPrev: number;
}

export interface MonthReport {
  period: { year: number; month: number; label: string };
  summary: PeriodSummary;
  byJob: JobBreakdown[];
  byType: TypeBreakdown[];
  dailyPoints: DailyPoint[];
  forecast: Forecast;
}

// ─── Engine ───────────────────────────────────────────────────────────────────

export class AnalyticsEngine {
  // ── Helpers ────────────────────────────────────────────────────────────────

  private filterByPeriod(
    entries: WorkEntry[],
    startDate: string,
    endDate: string,
  ): WorkEntry[] {
    return entries.filter(e => !e.deletedAt && e.date >= startDate && e.date <= endDate);
  }

  private sumEarnings(entries: WorkEntry[]): number {
    return entries.reduce((s, e) => s + e.earnings, 0);
  }

  private sumHours(entries: WorkEntry[]): number {
    return entries.reduce((s, e) => s + (e.hours ?? 0), 0);
  }

  private uniqueDays(entries: WorkEntry[]): number {
    return new Set(entries.map(e => e.date)).size;
  }

  // ── Period summary ─────────────────────────────────────────────────────────

  getPeriodSummary(entries: WorkEntry[], startDate: string, endDate: string): PeriodSummary {
    const filtered = this.filterByPeriod(entries, startDate, endDate);
    const totalEarnings = this.sumEarnings(filtered);
    const totalHours = this.sumHours(filtered);
    const totalDays = this.uniqueDays(filtered);

    // Top job by earnings
    const jobTotals = new Map<string, number>();
    for (const e of filtered) {
      jobTotals.set(e.jobId, (jobTotals.get(e.jobId) ?? 0) + e.earnings);
    }
    let topJobId: string | null = null;
    let topJobEarnings = 0;
    for (const [id, amt] of jobTotals) {
      if (amt > topJobEarnings) { topJobId = id; topJobEarnings = amt; }
    }

    return {
      totalEarnings,
      totalHours,
      totalDays,
      entryCount: filtered.length,
      avgPerDay: totalDays > 0 ? totalEarnings / totalDays : 0,
      avgPerHour: totalHours > 0 ? totalEarnings / totalHours : 0,
      topJobId,
      topJobEarnings,
    };
  }

  // ── Monthly report ─────────────────────────────────────────────────────────

  getMonthReport(
    entries: WorkEntry[],
    jobs: Job[],
    year: number,
    month: number,
    goal?: number,
  ): MonthReport {
    const start = format(new Date(year, month - 1, 1), 'yyyy-MM-dd');
    const end = format(endOfMonth(new Date(year, month - 1)), 'yyyy-MM-dd');
    const filtered = this.filterByPeriod(entries, start, end);
    const summary = this.getPeriodSummary(entries, start, end);

    return {
      period: {
        year,
        month,
        label: format(new Date(year, month - 1), 'MMMM yyyy'),
      },
      summary,
      byJob: this.getJobBreakdown(filtered, jobs),
      byType: this.getTypeBreakdown(filtered),
      dailyPoints: this.getDailyPoints(filtered, year, month),
      forecast: this.getForecast(entries, year, month, goal),
    };
  }

  // ── Job breakdown ──────────────────────────────────────────────────────────

  getJobBreakdown(entries: WorkEntry[], jobs: Job[]): JobBreakdown[] {
    const totals = new Map<string, { earnings: number; hours: number; days: Set<string> }>();
    const totalEarnings = this.sumEarnings(entries);

    for (const e of entries) {
      if (!totals.has(e.jobId)) {
        totals.set(e.jobId, { earnings: 0, hours: 0, days: new Set() });
      }
      const t = totals.get(e.jobId)!;
      t.earnings += e.earnings;
      t.hours += e.hours ?? 0;
      t.days.add(e.date);
    }

    return Array.from(totals.entries())
      .map(([jobId, t]) => {
        const job = jobs.find(j => j.id === jobId);
        return {
          jobId,
          jobName: job?.name ?? 'Unknown',
          jobColor: job?.color ?? '#888',
          earnings: t.earnings,
          hours: t.hours,
          days: t.days.size,
          percentage: totalEarnings > 0 ? (t.earnings / totalEarnings) * 100 : 0,
        };
      })
      .sort((a, b) => b.earnings - a.earnings);
  }

  // ── Income type breakdown ──────────────────────────────────────────────────

  getTypeBreakdown(entries: WorkEntry[]): TypeBreakdown[] {
    const totals = new Map<IncomeType, { earnings: number; count: number }>();
    const totalEarnings = this.sumEarnings(entries);

    for (const e of entries) {
      if (!totals.has(e.type)) totals.set(e.type, { earnings: 0, count: 0 });
      const t = totals.get(e.type)!;
      t.earnings += e.earnings;
      t.count += 1;
    }

    return Array.from(totals.entries())
      .map(([type, t]) => ({
        type,
        earnings: t.earnings,
        percentage: totalEarnings > 0 ? (t.earnings / totalEarnings) * 100 : 0,
        entryCount: t.count,
      }))
      .sort((a, b) => b.earnings - a.earnings);
  }

  // ── Daily earnings series ──────────────────────────────────────────────────

  getDailyPoints(entries: WorkEntry[], year: number, month: number): DailyPoint[] {
    const monthStart = new Date(year, month - 1, 1);
    const monthEnd = endOfMonth(monthStart);
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

    const byDate = new Map<string, { earnings: number; hours: number }>();
    for (const e of entries) {
      if (!byDate.has(e.date)) byDate.set(e.date, { earnings: 0, hours: 0 });
      const d = byDate.get(e.date)!;
      d.earnings += e.earnings;
      d.hours += e.hours ?? 0;
    }

    return days.map(d => {
      const key = format(d, 'yyyy-MM-dd');
      const data = byDate.get(key) ?? { earnings: 0, hours: 0 };
      return {
        date: key,
        earnings: data.earnings,
        hours: data.hours,
        label: format(d, 'd'),
      };
    });
  }

  // ── Yearly trend (12 monthly points) ──────────────────────────────────────

  getYearlyTrend(entries: WorkEntry[], year: number): MonthlyPoint[] {
    return Array.from({ length: 12 }, (_, i) => {
      const month = i + 1;
      const start = format(new Date(year, i, 1), 'yyyy-MM-dd');
      const end = format(endOfMonth(new Date(year, i)), 'yyyy-MM-dd');
      const filtered = this.filterByPeriod(entries, start, end);
      return {
        year,
        month,
        earnings: this.sumEarnings(filtered),
        hours: this.sumHours(filtered),
        label: format(new Date(year, i), 'MMM'),
      };
    });
  }

  // ── Forecast ───────────────────────────────────────────────────────────────

  getForecast(
    entries: WorkEntry[],
    year: number,
    month: number,
    goal?: number,
  ): Forecast {
    const now = new Date();
    const isCurrentMonth = now.getFullYear() === year && now.getMonth() + 1 === month;

    const start = format(new Date(year, month - 1, 1), 'yyyy-MM-dd');
    const end = format(endOfMonth(new Date(year, month - 1)), 'yyyy-MM-dd');
    const monthEntries = this.filterByPeriod(entries, start, end);

    const totalDaysInMonth = differenceInDays(endOfMonth(new Date(year, month - 1)), new Date(year, month - 1, 1)) + 1;
    const daysPassed = isCurrentMonth
      ? differenceInDays(now, new Date(year, month - 1, 1)) + 1
      : totalDaysInMonth;
    const daysRemaining = Math.max(0, totalDaysInMonth - daysPassed);

    const earnedSoFar = this.sumEarnings(monthEntries);
    const avgPerDay = daysPassed > 0 ? earnedSoFar / daysPassed : 0;
    const projectedMonthTotal = isCurrentMonth
      ? earnedSoFar + avgPerDay * daysRemaining
      : earnedSoFar;

    // Trend: compare avg/day to previous month
    const prevMonth = month === 1 ? 12 : month - 1;
    const prevYear = month === 1 ? year - 1 : year;
    const prevStart = format(new Date(prevYear, prevMonth - 1, 1), 'yyyy-MM-dd');
    const prevEnd = format(endOfMonth(new Date(prevYear, prevMonth - 1)), 'yyyy-MM-dd');
    const prevEntries = this.filterByPeriod(entries, prevStart, prevEnd);
    const prevTotal = this.sumEarnings(prevEntries);
    const prevDays = this.uniqueDays(prevEntries);
    const prevAvg = prevDays > 0 ? prevTotal / prevDays : 0;

    let trend: Forecast['trend'] = 'flat';
    if (prevAvg > 0) {
      const delta = (avgPerDay - prevAvg) / prevAvg;
      if (delta > 0.05) trend = 'up';
      else if (delta < -0.05) trend = 'down';
    }

    // Yearly projection: annualize based on avg monthly
    const last3Months = this.getLast3MonthsAvg(entries, year, month);
    const projectedYearTotal = last3Months * 12;

    // Goal-based calculations
    const remaining = goal ? Math.max(0, goal - earnedSoFar) : 0;
    const dailyRateNeeded = daysRemaining > 0 && remaining > 0
      ? remaining / daysRemaining
      : 0;
    const remainingDaysNeeded = avgPerDay > 0 && remaining > 0
      ? Math.ceil(remaining / avgPerDay)
      : 0;

    // Confidence based on data availability
    const confidence: Forecast['confidence'] =
      monthEntries.length >= 10 ? 'high' :
      monthEntries.length >= 4  ? 'medium' : 'low';

    return {
      projectedMonthTotal: Math.round(projectedMonthTotal),
      projectedYearTotal: Math.round(projectedYearTotal),
      remainingDaysNeeded,
      dailyRateNeeded: Math.round(dailyRateNeeded),
      confidence,
      trend,
      movingAverage7d: this.getMovingAverage(entries, 7),
      movingAverage30d: this.getMovingAverage(entries, 30),
      percentChangeVsPrev: prevTotal > 0 ? ((earnedSoFar - prevTotal) / prevTotal) * 100 : 0,
    };
  }

  private getLast3MonthsAvg(entries: WorkEntry[], year: number, month: number): number {
    let total = 0;
    for (let i = 1; i <= 3; i++) {
      let m = month - i;
      let y = year;
      if (m <= 0) { m += 12; y -= 1; }
      const s = format(new Date(y, m - 1, 1), 'yyyy-MM-dd');
      const e = format(endOfMonth(new Date(y, m - 1)), 'yyyy-MM-dd');
      total += this.sumEarnings(this.filterByPeriod(entries, s, e));
    }
    return total / 3;
  }

  // ── Moving average (N-day rolling window) ──────────────────────────────────

  getMovingAverage(entries: WorkEntry[], windowDays: number): number {
    const now = new Date();
    const start = format(new Date(now.getTime() - windowDays * 86_400_000), 'yyyy-MM-dd');
    const end = format(now, 'yyyy-MM-dd');
    const filtered = this.filterByPeriod(entries, start, end);
    const total = this.sumEarnings(filtered);
    return windowDays > 0 ? Math.round(total / windowDays) : 0;
  }

  // ── Day-of-week analysis ───────────────────────────────────────────────────

  getDayOfWeekBreakdown(entries: WorkEntry[]): Array<{
    day: number;
    dayName: string;
    avgEarnings: number;
    totalEarnings: number;
    entryCount: number;
  }> {
    const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const buckets = Array.from({ length: 7 }, () => ({ total: 0, count: 0 }));

    for (const e of entries.filter(x => !x.deletedAt)) {
      const dayIdx = getDay(parseISO(e.date));
      buckets[dayIdx].total += e.earnings;
      buckets[dayIdx].count += 1;
    }

    return buckets.map((b, i) => ({
      day: i,
      dayName: DAYS[i],
      avgEarnings: b.count > 0 ? Math.round(b.total / b.count) : 0,
      totalEarnings: Math.round(b.total),
      entryCount: b.count,
    }));
  }

  // ── Hourly rate analysis (effective rate across all entries) ────────────────

  getEffectiveHourlyRate(entries: WorkEntry[]): number {
    const live = entries.filter(e => !e.deletedAt && e.hours && e.hours > 0);
    const totalEarnings = live.reduce((s, e) => s + e.earnings, 0);
    const totalHours = live.reduce((s, e) => s + (e.hours ?? 0), 0);
    return totalHours > 0 ? Math.round((totalEarnings / totalHours) * 100) / 100 : 0;
  }

  // ── Best stats ─────────────────────────────────────────────────────────────

  getBestDay(entries: WorkEntry[]): { date: string; earnings: number } | null {
    const byDate = new Map<string, number>();
    for (const e of entries.filter(e => !e.deletedAt)) {
      byDate.set(e.date, (byDate.get(e.date) ?? 0) + e.earnings);
    }
    if (!byDate.size) return null;
    const best = Array.from(byDate.entries()).sort((a, b) => b[1] - a[1])[0];
    return { date: best[0], earnings: best[1] };
  }

  getAllTimeSummary(entries: WorkEntry[]): PeriodSummary {
    const live = entries.filter(e => !e.deletedAt);
    if (!live.length) {
      return {
        totalEarnings: 0, totalHours: 0, totalDays: 0,
        entryCount: 0, avgPerDay: 0, avgPerHour: 0,
        topJobId: null, topJobEarnings: 0,
      };
    }
    const dates = live.map(e => e.date).sort();
    return this.getPeriodSummary(entries, dates[0], dates[dates.length - 1]);
  }
}

export const analyticsEngine = new AnalyticsEngine();
