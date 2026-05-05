/**
 * Auth store — Google Sign-In + Guest mode.
 * Offline-first: guest users are fully functional with local MMKV data.
 * Google Sign-In enables Supabase cloud sync.
 */
import { create } from 'zustand';
import { supabase } from '../../../core/supabase/client';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { authStorage, storageGet, storageSet } from '../../../core/database/mmkv';
import type { User } from '../../../core/types';

// ─── Types ────────────────────────────────────────────────────────────────────

type AuthStatus = 'idle' | 'loading' | 'authenticated' | 'unauthenticated';

interface AuthState {
  status: AuthStatus;
  user: User | null;
  error: string | null;

  // Actions
  signInWithGoogle: () => Promise<void>;
  continueAsGuest: () => void;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
  clearError: () => void;
  initialize: () => Promise<void>;
}

const USER_CACHE_KEY = 'auth:user';
const GUEST_KEY      = 'auth:isGuest';

const GUEST_USER: User = {
  id: 'guest',
  email: '',
  fullName: 'Guest',
  avatarUrl: undefined,
  currency: 'PKR',
  timezone: 'Asia/Karachi',
  createdAt: new Date().toISOString(),
};

// ─── Store ────────────────────────────────────────────────────────────────────

export const useAuthStore = create<AuthState>((set) => ({
  status: 'idle',
  user: null,
  error: null,

  // ── Initialize ────────────────────────────────────────────────────────────
  initialize: async () => {
    set({ status: 'loading' });
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        const user = mapSupabaseUser(session.user);
        storageSet(authStorage, USER_CACHE_KEY, user);
        set({ status: 'authenticated', user });
        return;
      }
    } catch { /* network unavailable — fall through to offline checks */ }

    // Persisted guest session
    if (storageGet<boolean>(authStorage, GUEST_KEY, false)) {
      set({ status: 'authenticated', user: GUEST_USER });
      return;
    }

    // Cached real user (offline, had session before)
    const cached = storageGet<User | null>(authStorage, USER_CACHE_KEY, null);
    if (cached) {
      set({ status: 'authenticated', user: cached });
      return;
    }

    set({ status: 'unauthenticated' });
  },

  // ── Guest Mode ────────────────────────────────────────────────────────────
  continueAsGuest: () => {
    storageSet(authStorage, GUEST_KEY, true);
    set({ status: 'authenticated', user: GUEST_USER });
  },

  // ── Google Sign-In ────────────────────────────────────────────────────────
  signInWithGoogle: async () => {
    set({ status: 'loading', error: null });
    try {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const userInfo = await GoogleSignin.signIn();
      const idToken = userInfo.data?.idToken;
      if (!idToken) throw new Error('Failed to get Google ID token');

      const { data, error } = await supabase.auth.signInWithIdToken({
        provider: 'google',
        token: idToken,
      });
      if (error) throw error;

      const user = mapSupabaseUser(data.user!);
      storageSet(authStorage, USER_CACHE_KEY, user);
      authStorage.remove(GUEST_KEY);
      set({ status: 'authenticated', user });
    } catch (err) {
      set({ status: 'unauthenticated', error: extractMessage(err) });
    }
  },

  // ── Sign-Out ──────────────────────────────────────────────────────────────
  signOut: async () => {
    set({ status: 'loading' });
    try {
      await supabase.auth.signOut();
      try { await GoogleSignin.signOut(); } catch { /* ignore if not signed in */ }
      authStorage.clearAll();
      set({ status: 'unauthenticated', user: null });
    } catch (err) {
      set({ status: 'unauthenticated', user: null, error: extractMessage(err) });
    }
  },

  // ── Refresh user profile from Supabase ───────────────────────────────────
  refreshUser: async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const mapped = mapSupabaseUser(user);
        storageSet(authStorage, USER_CACHE_KEY, mapped);
        set({ user: mapped });
      }
    } catch { /* non-critical */ }
  },

  clearError: () => set({ error: null }),
}));

// ─── Helpers ──────────────────────────────────────────────────────────────────

function mapSupabaseUser(supabaseUser: { id: string; email?: string; user_metadata?: Record<string, string>; created_at?: string }): User {
  return {
    id: supabaseUser.id,
    email: supabaseUser.email ?? '',
    fullName: supabaseUser.user_metadata?.full_name,
    avatarUrl: supabaseUser.user_metadata?.avatar_url,
    currency: supabaseUser.user_metadata?.currency ?? 'PKR',
    timezone: supabaseUser.user_metadata?.timezone ?? 'Asia/Karachi',
    createdAt: supabaseUser.created_at ?? new Date().toISOString(),
  };
}

function extractMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'object' && err !== null && 'message' in err) return String((err as {message: unknown}).message);
  return 'An unexpected error occurred';
}

// ─── Google Sign-In config ────────────────────────────────────────────────────
// Call this once on app start (App.tsx or AppNavigator)
export function configureGoogleSignIn(webClientId: string): void {
  GoogleSignin.configure({ webClientId });
}
