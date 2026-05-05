/**
 * Supabase client — single source of truth for all remote operations.
 * Uses react-native-url-polyfill for URL compatibility.
 * Auth storage backed by MMKV for offline-first session persistence.
 */
import 'react-native-url-polyfill/auto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { authStorage } from '../database/mmkv';

// ─── Configuration ────────────────────────────────────────────────────────────
// These should be set as environment variables or through a config file
// For development, we use placeholder values that the developer should replace
// Replace these with your actual Supabase project URL and anon key

const SUPABASE_URL = 'https://asrpnqjbtpcasjbdfqoh.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFzcnBucWpidHBjYXNqYmRmcW9oIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY0NTM4MDUsImV4cCI6MjA5MjAyOTgwNX0.40tv3XkBt89zdwg7L_2Bpkf6vTKN6zTsThakRD51s9M';

// ─── MMKV-backed auth storage adapter (replaces AsyncStorage) ────────────────
const mmkvStorage = {
  getItem: (key: string): string | null => {
    return authStorage.getString(key) ?? null;
  },
  setItem: (key: string, value: string): void => {
    authStorage.set(key, value);
  },
  removeItem: (key: string): void => {
    authStorage.remove(key);
  },
};

// ─── Client singleton ─────────────────────────────────────────────────────────
export const supabase: SupabaseClient = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  {
    auth: {
      storage: mmkvStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  },
);

// ─── Table name constants (typed) ─────────────────────────────────────────────
export const TABLES = {
  USERS:   'users',
  JOBS:    'jobs',
  ENTRIES: 'work_entries',
  PAYMENTS:'payments',
  GOALS:   'monthly_goals',
  SESSIONS:'timer_sessions',
} as const;

export type TableName = typeof TABLES[keyof typeof TABLES];

// ─── Helper: unwrap Supabase result or throw ──────────────────────────────────
export function unwrap<T>(result: { data: T | null; error: unknown }): T {
  if (result.error) throw result.error;
  if (result.data === null) throw new Error('No data returned');
  return result.data;
}
