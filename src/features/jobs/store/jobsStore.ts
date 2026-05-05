/**
 * Jobs feature store — Zustand + MMKV + Supabase sync.
 *
 * Data flow:
 *   write → MMKV (immediate) → syncEngine.trackChange() → Supabase (background)
 *   read  → MMKV (always, no network required)
 *
 * The store re-hydrates from MMKV on first access.
 * Remote pulls are handled by syncEngine.onPull() subscription.
 */
import { create } from 'zustand';
import { v4 as uuid } from 'uuid';
import { TypedStorage, jobsStorage } from '../../../core/database/mmkv';
import { syncEngine } from '../../../core/sync/SyncEngine';
import { TABLES } from '../../../core/supabase/client';
import type { Job, IncomeRule } from '../../../core/types';

// ─── Storage ──────────────────────────────────────────────────────────────────

const store = new TypedStorage<Job>(jobsStorage, 'job');

// ─── Helper ───────────────────────────────────────────────────────────────────

function makeBase(): { id: string; createdAt: string; updatedAt: string; syncStatus: Job['syncStatus']; version: number } {
  const now = new Date().toISOString();
  return { id: uuid(), createdAt: now, updatedAt: now, syncStatus: 'pending', version: 1 };
}

function touch(job: Job): Job {
  return { ...job, updatedAt: new Date().toISOString(), syncStatus: 'pending', version: job.version + 1 };
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface JobsState {
  jobs: Job[];
  isLoading: boolean;

  initialize: (userId: string) => void;
  addJob: (input: Omit<Job, 'id' | 'createdAt' | 'updatedAt' | 'syncStatus' | 'version'>) => Job;
  updateJob: (id: string, patch: Partial<Omit<Job, 'id' | 'userId'>>) => void;
  deleteJob: (id: string) => void;
  addRule: (jobId: string, rule: Omit<IncomeRule, 'id'>) => void;
  updateRule: (jobId: string, ruleId: string, patch: Partial<IncomeRule>) => void;
  deleteRule: (jobId: string, ruleId: string) => void;
  setDefaultRule: (jobId: string, ruleId: string) => void;
  getJob: (id: string) => Job | undefined;
  getActiveJobs: () => Job[];
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useJobsStore = create<JobsState>((set, get) => ({
  jobs: [],
  isLoading: false,

  // ── Hydrate from MMKV, subscribe to remote pulls ──────────────────────────
  initialize: (userId: string) => {
    const local = store.getAll().filter(j => j.userId === userId);
    set({ jobs: local, isLoading: false });

    // Subscribe to remote pull events from SyncEngine
    syncEngine.onPull(TABLES.JOBS, (row) => {
      const remote = fromRemote(row) as Job;
      if (remote.userId !== userId) return;
      const existing = get().jobs.find(j => j.id === remote.id);

      let resolved: Job;
      if (existing) {
        const localTime = new Date(existing.updatedAt).getTime();
        const remoteTime = new Date(remote.updatedAt).getTime();
        resolved = remoteTime >= localTime ? remote : existing;
      } else {
        resolved = remote;
      }
      store.set(resolved.id, resolved);
      set(s => ({
        jobs: s.jobs.some(j => j.id === resolved.id)
          ? s.jobs.map(j => j.id === resolved.id ? resolved : j)
          : [...s.jobs, resolved],
      }));
    });
  },

  // ── CRUD ──────────────────────────────────────────────────────────────────
  addJob: (input) => {
    const job: Job = { ...makeBase(), ...input };
    store.set(job.id, job);
    set(s => ({ jobs: [...s.jobs, job] }));
    syncEngine.trackChange(TABLES.JOBS, job);
    return job;
  },

  updateJob: (id, patch) => {
    const existing = get().jobs.find(j => j.id === id);
    if (!existing) return;
    const updated = touch({ ...existing, ...patch });
    store.set(id, updated);
    set(s => ({ jobs: s.jobs.map(j => j.id === id ? updated : j) }));
    syncEngine.trackChange(TABLES.JOBS, updated);
  },

  deleteJob: (id) => {
    const existing = get().jobs.find(j => j.id === id);
    if (!existing) return;
    const deleted = touch({ ...existing, deletedAt: new Date().toISOString() });
    store.set(id, deleted);
    set(s => ({ jobs: s.jobs.filter(j => j.id !== id) }));
    syncEngine.trackChange(TABLES.JOBS, deleted, 'delete');
  },

  // ── Rule management (rules live inside the Job document) ──────────────────
  addRule: (jobId, ruleInput) => {
    const rule: IncomeRule = { ...ruleInput, id: uuid() };
    get().updateJob(jobId, {
      rules: [...(get().jobs.find(j => j.id === jobId)?.rules ?? []), rule],
    });
  },

  updateRule: (jobId, ruleId, patch) => {
    const job = get().jobs.find(j => j.id === jobId);
    if (!job) return;
    get().updateJob(jobId, {
      rules: job.rules.map(r => r.id === ruleId ? { ...r, ...patch } : r),
    });
  },

  deleteRule: (jobId, ruleId) => {
    const job = get().jobs.find(j => j.id === jobId);
    if (!job) return;
    get().updateJob(jobId, {
      rules: job.rules.filter(r => r.id !== ruleId),
    });
  },

  setDefaultRule: (jobId, ruleId) => {
    get().updateJob(jobId, { defaultRuleId: ruleId });
  },

  getJob: (id) => get().jobs.find(j => j.id === id),
  getActiveJobs: () => get().jobs.filter(j => j.isActive && !j.deletedAt),
}));

// ─── snake_case → camelCase (for pulled remote records) ──────────────────────

function fromRemote(row: Record<string, unknown>): Partial<Job> {
  const mapped: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    const camelKey = key.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
    mapped[camelKey] = value;
  }
  return mapped as Partial<Job>;
}
