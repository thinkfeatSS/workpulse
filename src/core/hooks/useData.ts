/**
 * Custom hooks that wrap stores + engines for UI consumption.
 * These provide computed data, formatted values, and business logic.
 */
import { useMemo, useCallback } from 'react';
import {
  format,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
  eachDayOfInterval,
  subDays,
  isWithinInterval,
  parseISO,
} from 'date-fns';
import { useJobsStore } from '../../features/jobs/store/jobsStore';
import { useEntriesStore } from '../../features/entries/store/entriesStore';
import { useSettingsStore } from '../../features/settings/store/settingsStore';
import type { WorkEntry, Job } from '../types';
import { CURRENCIES } from '../types';

// ─── Currency Formatting ──────────────────────────────────────────────────────

export function useCurrency() {
  const { currency, currencySymbol } = useSettingsStore();

  const formatAmount = useCallback(
    (amount: number, compact = false) => {
      if (compact && amount >= 1000) {
        const k = amount / 1000;
        return `${currencySymbol}${k >= 100 ? Math.round(k) : k.toFixed(1)}k`;
      }
      return `${currencySymbol}${amount.toLocaleString('en-US', {
        minimumFractionDigits: 0,
        maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
      })}`;
    },
    [currencySymbol],
  );

  return { currency, currencySymbol, formatAmount };
}

// ─── Earnings Summary ─────────────────────────────────────────────────────────

export type Period = 'today' | 'week' | 'month' | 'year';

export function useEarnings(period: Period = 'today') {
  const entries = useEntriesStore(s => s.entries);
  const jobs = useJobsStore(s => s.jobs);

  return useMemo(() => {
    const now = new Date();
    const todayStr = format(now, 'yyyy-MM-dd');

    let start: Date;
    let end: Date;

    switch (period) {
      case 'today':
        start = now;
        end = now;
        break;
      case 'week':
        start = startOfWeek(now, { weekStartsOn: 1 });
        end = endOfWeek(now, { weekStartsOn: 1 });
        break;
      case 'month':
        start = startOfMonth(now);
        end = endOfMonth(now);
        break;
      case 'year':
        start = startOfYear(now);
        end = endOfYear(now);
        break;
    }

    const startStr = format(start, 'yyyy-MM-dd');
    const endStr = format(end, 'yyyy-MM-dd');

    const filtered = entries.filter(
      e => !e.deletedAt && e.date >= startStr && e.date <= endStr,
    );

    const total = filtered.reduce((sum, e) => sum + e.earnings, 0);
    const count = filtered.length;
    const hours = filtered.reduce((sum, e) => sum + (e.hours ?? 0), 0);

    // Breakdown per job
    const jobMap = new Map<string, { job: Job | undefined; earnings: number; count: number }>();
    for (const entry of filtered) {
      const existing = jobMap.get(entry.jobId);
      const job = jobs.find(j => j.id === entry.jobId);
      if (existing) {
        existing.earnings += entry.earnings;
        existing.count += 1;
      } else {
        jobMap.set(entry.jobId, { job, earnings: entry.earnings, count: 1 });
      }
    }

    const breakdown = Array.from(jobMap.values())
      .sort((a, b) => b.earnings - a.earnings)
      .map(({ job, earnings, count: c }) => ({
        jobId: job?.id ?? '',
        jobName: job?.name ?? 'Unknown',
        jobColor: job?.color ?? '#6366F1',
        earnings,
        count: c,
        percentage: total > 0 ? (earnings / total) * 100 : 0,
      }));

    return { total, count, hours, breakdown, entries: filtered };
  }, [entries, jobs, period]);
}

// ─── Last 7 Days Data ─────────────────────────────────────────────────────────

export function useLast7Days() {
  const entries = useEntriesStore(s => s.entries);

  return useMemo(() => {
    const now = new Date();
    const days = eachDayOfInterval({
      start: subDays(now, 6),
      end: now,
    });

    return days.map(day => {
      const dateStr = format(day, 'yyyy-MM-dd');
      const dayEntries = entries.filter(e => !e.deletedAt && e.date === dateStr);
      const earnings = dayEntries.reduce((sum, e) => sum + e.earnings, 0);
      return {
        date: dateStr,
        label: format(day, 'EEE'),
        shortLabel: format(day, 'EEEEE'),
        earnings,
        count: dayEntries.length,
      };
    });
  }, [entries]);
}

// ─── Recent Entries ───────────────────────────────────────────────────────────

export function useRecentEntries(limit = 10) {
  const entries = useEntriesStore(s => s.entries);
  const jobs = useJobsStore(s => s.jobs);

  return useMemo(() => {
    const active = entries
      .filter(e => !e.deletedAt)
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);

    return active.map(entry => ({
      ...entry,
      job: jobs.find(j => j.id === entry.jobId),
    }));
  }, [entries, jobs, limit]);
}

// ─── Active Jobs ──────────────────────────────────────────────────────────────

export function useActiveJobs() {
  const jobs = useJobsStore(s => s.jobs);
  return useMemo(() => jobs.filter(j => j.isActive && !j.deletedAt), [jobs]);
}

// ─── Monthly Trend ────────────────────────────────────────────────────────────

export function useMonthlyTrend(months = 6) {
  const entries = useEntriesStore(s => s.entries);

  return useMemo(() => {
    const now = new Date();
    const result: { month: string; label: string; earnings: number }[] = [];

    for (let i = months - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthStart = format(startOfMonth(d), 'yyyy-MM-dd');
      const monthEnd = format(endOfMonth(d), 'yyyy-MM-dd');

      const monthEntries = entries.filter(
        e => !e.deletedAt && e.date >= monthStart && e.date <= monthEnd,
      );

      result.push({
        month: format(d, 'yyyy-MM'),
        label: format(d, 'MMM'),
        earnings: monthEntries.reduce((sum, e) => sum + e.earnings, 0),
      });
    }

    return result;
  }, [entries, months]);
}
