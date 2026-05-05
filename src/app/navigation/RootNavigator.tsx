/**
 * Root Navigator — orchestrates the entire navigation tree.
 *
 * Flow:
 *   App start → check auth status
 *   unauthenticated → Auth stack (Login → Register → OTP)
 *   authenticated   → App stack (MainTabs → all screens)
 *
 * All stores are MMKV-based (offline-first).
 */
import React, { useEffect, useRef } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import {
  NavigationContainer,
  type NavigationContainerRef,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import {
  useAuthStore,
  configureGoogleSignIn,
} from '../../features/auth/store/authStore';
import { useJobsStore } from '../../features/jobs/store/jobsStore';
import { useEntriesStore } from '../../features/entries/store/entriesStore';
import { useGoalsStore } from '../../features/goals/store/goalsStore';
import { useSettingsStore } from '../../features/settings/store/settingsStore';
import { syncEngine } from '../../core/sync/SyncEngine';
import { notificationEngine } from '../../core/notifications/NotificationEngine';
import { TABLES } from '../../core/supabase/client';
import { COLORS } from '../../constants/theme';

import { AuthNavigator } from './AuthNavigator';
import { AppNavigator } from './AppNavigator';

// Onboarding screens
import { SplashScreen } from '../../screens/Onboarding/SplashScreen';
import { OnboardingScreen } from '../../screens/Onboarding/OnboardingScreen';
import { CurrencySelectScreen } from '../../screens/Onboarding/CurrencySelectScreen';

import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

// Replace with your actual Web Client ID from Google Cloud Console
const GOOGLE_WEB_CLIENT_ID = '__GOOGLE_WEB_CLIENT_ID__';

export const RootNavigator: React.FC = () => {
  const authStatus = useAuthStore(s => s.status);
  const authUser = useAuthStore(s => s.user);
  const authInit = useAuthStore(s => s.initialize);
  const { hasOnboarded } = useSettingsStore();
  const navRef = useRef<NavigationContainerRef<RootStackParamList>>(null);

  // ── Bootstrap on mount ────────────────────────────────────────────────────
  useEffect(() => {
    configureGoogleSignIn(GOOGLE_WEB_CLIENT_ID);
    authInit();
    notificationEngine.initialize().catch(() => {
      /* non-blocking */
    });
  }, []);

  // ── When user is authenticated, initialize feature stores + sync ────────
  useEffect(() => {
    if (authStatus !== 'authenticated' || !authUser) return;

    useJobsStore.getState().initialize(authUser.id);
    useEntriesStore.getState().initialize(authUser.id);
    useGoalsStore.getState().initialize(authUser.id);

    const syncTables = [
      TABLES.JOBS,
      TABLES.ENTRIES,
      TABLES.PAYMENTS,
      TABLES.GOALS,
    ];
    syncEngine.sync(syncTables, authUser.id).catch(() => {
      /* non-blocking */
    });
  }, [authStatus, authUser]);

  // ── Loading splash ─────────────────────────────────────────────────────────
  if (authStatus === 'idle') {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  const isAuthenticated = authStatus === 'authenticated';

  // Route decision: onboarding → auth → app
  const initialRoute: keyof RootStackParamList = !hasOnboarded
    ? 'Splash'
    : isAuthenticated
    ? 'App'
    : 'Auth';

  return (
    <NavigationContainer ref={navRef}>
      <Stack.Navigator
        initialRouteName={initialRoute}
        screenOptions={{ headerShown: false, animation: 'fade' }}
      >
        <Stack.Screen
          name="Splash"
          component={SplashScreen as React.ComponentType<any>}
        />
        <Stack.Screen
          name="Onboarding"
          component={OnboardingScreen as React.ComponentType<any>}
        />
        <Stack.Screen
          name="CurrencySelect"
          component={CurrencySelectScreen as React.ComponentType<any>}
        />
        <Stack.Screen
          name="Auth"
          component={AuthNavigator}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="App"
          component={AppNavigator}
          options={{ animation: 'fade' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
