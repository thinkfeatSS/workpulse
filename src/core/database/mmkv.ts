/**
 * MMKV Storage Layer — react-native-mmkv v4 (Nitro-based)
 * Fast synchronous key-value store. Replaces AsyncStorage for all local data.
 * Uses separate MMKV instances per domain for isolation and faster access.
 */
import { createMMKV, type MMKV } from 'react-native-mmkv';

// ─── Named instances (isolated per feature) ──────────────────────────────────
export const authStorage    = createMMKV({ id: 'wp.auth' });
export const jobsStorage    = createMMKV({ id: 'wp.jobs' });
export const entriesStorage = createMMKV({ id: 'wp.entries' });
export const syncStorage    = createMMKV({ id: 'wp.sync' });
export const settingsStorage = createMMKV({ id: 'wp.settings' });
export const analyticsStorage = createMMKV({ id: 'wp.analytics' });
export const goalsStorage   = createMMKV({ id: 'wp.goals' });

// ─── Generic typed storage accessor ──────────────────────────────────────────
export class TypedStorage<T extends object> {
  constructor(private readonly storage: MMKV, private readonly prefix: string = '') {}

  private key(id: string): string {
    return this.prefix ? `${this.prefix}:${id}` : id;
  }

  set(id: string, value: T): void {
    this.storage.set(this.key(id), JSON.stringify(value));
  }

  get(id: string): T | null {
    const raw = this.storage.getString(this.key(id));
    return raw ? (JSON.parse(raw) as T) : null;
  }

  getAll(): T[] {
    const result: T[] = [];
    for (const key of this.storage.getAllKeys()) {
      if (!this.prefix || key.startsWith(`${this.prefix}:`)) {
        const raw = this.storage.getString(key);
        if (raw) result.push(JSON.parse(raw) as T);
      }
    }
    return result;
  }

  delete(id: string): void {
    this.storage.remove(this.key(id));
  }

  clear(): void {
    for (const key of this.storage.getAllKeys()) {
      if (!this.prefix || key.startsWith(`${this.prefix}:`)) {
        this.storage.remove(key);
      }
    }
  }

  has(id: string): boolean {
    return this.storage.contains(this.key(id));
  }
}


// ─── Primitive helpers ────────────────────────────────────────────────────────
export function storageGet<T>(storage: MMKV, key: string, fallback: T): T {
  const raw = storage.getString(key);
  return raw ? (JSON.parse(raw) as T) : fallback;
}

export function storageSet(storage: MMKV, key: string, value: unknown): void {
  storage.set(key, JSON.stringify(value));
}
