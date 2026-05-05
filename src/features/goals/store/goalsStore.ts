/**
 * Goals feature store — Zustand + MMKV + Supabase sync.
 * Manages monthly earnings goals with offline-first persistence.
 */
import { create } from 'zustand';
import { v4 as uuid } from 'uuid';
import { TypedStorage } from '../../../core/database/mmkv';
import { goalsStorage } from '../../../core/database/mmkv';
import { syncEngine } from '../../../core/sync/SyncEngine';
import { TABLES } from '../../../core/supabase/client';
import type { MonthlyGoal } from '../../../core/types';

const store = new TypedStorage<MonthlyGoal>(goalsStorage, 'goal');

function makeBase() {
  const now = new Date().toISOString();
  return { id: uuid(), createdAt: now, updatedAt: now, syncStatus: 'pending' as const, version: 1 };
}

function touch(goal: MonthlyGoal): MonthlyGoal {
  return { ...goal, updatedAt: new Date().toISOString(), syncStatus: 'pending', version: goal.version + 1 };
}

interface GoalsState {
  goals: MonthlyGoal[];
  isLoading: boolean;

  initialize: (userId: string) => void;
  addGoal: (input: Pick<MonthlyGoal, 'targetAmount' | 'color' | 'label'> & { year?: number; month?: number }) => MonthlyGoal;
  updateGoal: (id: string, patch: Partial<Pick<MonthlyGoal, 'targetAmount' | 'color' | 'label'>>) => void;
  deleteGoal: (id: string) => void;
  getGoalsForMonth: (year: number, month: number) => MonthlyGoal[];
  getCurrentMonthGoals: () => MonthlyGoal[];
}

export const useGoalsStore = create<GoalsState>((set, get) => ({
  goals: [],
  isLoading: false,

  initialize: (userId: string) => {
    const local = store.getAll().filter(g => g.userId === userId && !g.deletedAt);
    set({ goals: local, isLoading: false });

    syncEngine.onPull(TABLES.GOALS, (row) => {
      const remote = fromRemote(row) as MonthlyGoal;
      if (remote.userId !== userId) return;
      const existing = get().goals.find(g => g.id === remote.id);
      let resolved: MonthlyGoal;
      if (existing) {
        const localTime = new Date(existing.updatedAt).getTime();
        const remoteTime = new Date(remote.updatedAt).getTime();
        resolved = remoteTime >= localTime ? remote : existing;
      } else {
        resolved = remote;
      }
      store.set(resolved.id, resolved);
      set(s => ({
        goals: s.goals.some(g => g.id === resolved.id)
          ? s.goals.map(g => g.id === resolved.id ? resolved : g)
          : [...s.goals, resolved],
      }));
    });
  },

  addGoal: (input) => {
    const now = new Date();
    const goal: MonthlyGoal = {
      ...makeBase(),
      userId: '',
      year: input.year ?? now.getFullYear(),
      month: input.month ?? now.getMonth() + 1,
      targetAmount: input.targetAmount,
      color: input.color,
      label: input.label,
    };
    store.set(goal.id, goal);
    set(s => ({ goals: [...s.goals, goal] }));
    syncEngine.trackChange(TABLES.GOALS, goal);
    return goal;
  },

  updateGoal: (id, patch) => {
    const existing = get().goals.find(g => g.id === id);
    if (!existing) return;
    const updated = touch({ ...existing, ...patch });
    store.set(id, updated);
    set(s => ({ goals: s.goals.map(g => g.id === id ? updated : g) }));
    syncEngine.trackChange(TABLES.GOALS, updated);
  },

  deleteGoal: (id) => {
    const existing = get().goals.find(g => g.id === id);
    if (!existing) return;
    const deleted = touch({ ...existing, deletedAt: new Date().toISOString() });
    store.set(id, deleted);
    set(s => ({ goals: s.goals.filter(g => g.id !== id) }));
    syncEngine.trackChange(TABLES.GOALS, deleted, 'delete');
  },

  getGoalsForMonth: (year, month) => get().goals.filter(g => g.year === year && g.month === month),

  getCurrentMonthGoals: () => {
    const now = new Date();
    return get().getGoalsForMonth(now.getFullYear(), now.getMonth() + 1);
  },
}));

function fromRemote(row: Record<string, unknown>): Partial<MonthlyGoal> {
  const mapped: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    mapped[key.replace(/_([a-z])/g, (_, c) => c.toUpperCase())] = value;
  }
  return mapped as Partial<MonthlyGoal>;
}
