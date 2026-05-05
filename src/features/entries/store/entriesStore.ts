/**
 * Entries (Work Log) feature store — Zustand + MMKV + Supabase sync.
 * Integrates the Rule Engine for live earnings calculation.
 */
import { create } from 'zustand';
import { v4 as uuid } from 'uuid';
import { TypedStorage, entriesStorage } from '../../../core/database/mmkv';
import { syncEngine } from '../../../core/sync/SyncEngine';
import { TABLES } from '../../../core/supabase/client';
import { ruleEngine } from '../rule-engine/RuleEngine';
import type { WorkEntry, Job } from '../../../core/types';

const store = new TypedStorage<WorkEntry>(entriesStorage, 'entry');

function makeBase() {
  const now = new Date().toISOString();
  return { id: uuid(), createdAt: now, updatedAt: now, syncStatus: 'pending' as const, version: 1 };
}

function touch(entry: WorkEntry): WorkEntry {
  return { ...entry, updatedAt: new Date().toISOString(), syncStatus: 'pending', version: entry.version + 1 };
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface EntriesState {
  entries: WorkEntry[];
  isLoading: boolean;

  initialize: (userId: string) => void;
  addEntry: (
    job: Job,
    input: Omit<WorkEntry, 'id' | 'userId' | 'earnings' | 'ruleId' | 'createdAt' | 'updatedAt' | 'syncStatus' | 'version'>,
  ) => WorkEntry | null;
  addEntryWithEarnings: (entry: Omit<WorkEntry, 'id' | 'createdAt' | 'updatedAt' | 'syncStatus' | 'version'>) => WorkEntry;
  updateEntry: (id: string, patch: Partial<Omit<WorkEntry, 'id' | 'userId'>>) => void;
  deleteEntry: (id: string) => void;
  getEntriesForJob: (jobId: string) => WorkEntry[];
  getEntriesForDate: (date: string) => WorkEntry[];
  getEntriesForMonth: (year: number, month: number) => WorkEntry[];
  getTotalEarnings: () => number;
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useEntriesStore = create<EntriesState>((set, get) => ({
  entries: [],
  isLoading: false,

  initialize: (userId: string) => {
    const local = store.getAll().filter(e => e.userId === userId && !e.deletedAt);
    set({ entries: local, isLoading: false });

    syncEngine.onPull(TABLES.ENTRIES, (row) => {
      const remote = fromRemote(row) as WorkEntry;
      if (remote.userId !== userId) return;
      const existing = get().entries.find(e => e.id === remote.id);
      let resolved: WorkEntry;
      if (existing) {
        const localTime = new Date(existing.updatedAt).getTime();
        const remoteTime = new Date(remote.updatedAt).getTime();
        resolved = remoteTime >= localTime ? remote : existing;
      } else {
        resolved = remote;
      }
      store.set(resolved.id, resolved);
      set(s => ({
        entries: s.entries.some(e => e.id === resolved.id)
          ? s.entries.map(e => e.id === resolved.id ? resolved : e)
          : [...s.entries, resolved],
      }));
    });
  },

  // ── Add entry: auto-calculate earnings via Rule Engine ────────────────────
  addEntry: (job, input) => {
    const { earnings, rule } = ruleEngine.calculate(job, input);
    if (!rule) return null;
    const entry: WorkEntry = {
      ...makeBase(),
      userId: job.userId,
      ruleId: rule.id,
      earnings,
      ...input,
    };
    store.set(entry.id, entry);
    set(s => ({ entries: [entry, ...s.entries] }));
    syncEngine.trackChange(TABLES.ENTRIES, entry);
    return entry;
  },

  // ── Add entry with pre-calculated earnings (used by SessionTracker) ───────
  addEntryWithEarnings: (input) => {
    const entry: WorkEntry = { ...makeBase(), ...input };
    store.set(entry.id, entry);
    set(s => ({ entries: [entry, ...s.entries] }));
    syncEngine.trackChange(TABLES.ENTRIES, entry);
    return entry;
  },

  updateEntry: (id, patch) => {
    const existing = get().entries.find(e => e.id === id);
    if (!existing) return;
    const updated = touch({ ...existing, ...patch });
    store.set(id, updated);
    set(s => ({ entries: s.entries.map(e => e.id === id ? updated : e) }));
    syncEngine.trackChange(TABLES.ENTRIES, updated);
  },

  deleteEntry: (id) => {
    const existing = get().entries.find(e => e.id === id);
    if (!existing) return;
    const deleted = touch({ ...existing, deletedAt: new Date().toISOString() });
    store.set(id, deleted);
    set(s => ({ entries: s.entries.filter(e => e.id !== id) }));
    syncEngine.trackChange(TABLES.ENTRIES, deleted, 'delete');
  },

  getEntriesForJob: (jobId) => get().entries.filter(e => e.jobId === jobId),

  getEntriesForDate: (date) => get().entries.filter(e => e.date === date),

  getEntriesForMonth: (year, month) =>
    get().entries.filter(e => {
      const d = new Date(e.date);
      return d.getFullYear() === year && d.getMonth() + 1 === month;
    }),

  getTotalEarnings: () => get().entries.reduce((s, e) => s + e.earnings, 0),
}));

// ─── snake_case → camelCase ───────────────────────────────────────────────────

function fromRemote(row: Record<string, unknown>): Partial<WorkEntry> {
  const mapped: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    const camelKey = key.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
    mapped[camelKey] = value;
  }
  return mapped as Partial<WorkEntry>;
}
