/**
 * Settings store — persisted to MMKV with synchronous reads.
 */
import { create } from 'zustand';
import { settingsStorage, storageGet, storageSet } from '../../../core/database/mmkv';
import { DEFAULT_SETTINGS, type AppSettings } from '../../../core/types';

const KEY = 'settings:data';

interface SettingsState extends AppSettings {
  update: (patch: Partial<AppSettings>) => void;
  reset: () => void;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  ...storageGet<AppSettings>(settingsStorage, KEY, DEFAULT_SETTINGS),

  update: (patch) => {
    set(prev => {
      const next = { ...prev, ...patch };
      storageSet(settingsStorage, KEY, extractSettings(next));
      return next;
    });
  },

  reset: () => {
    storageSet(settingsStorage, KEY, DEFAULT_SETTINGS);
    set(DEFAULT_SETTINGS);
  },
}));

function extractSettings(state: SettingsState): AppSettings {
  const { update: _, reset: __, ...settings } = state;
  return settings;
}
