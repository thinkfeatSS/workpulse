/**
 * SettingsScreen â€” App settings, theme, currency, data management.
 */
import React, { useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert, StatusBar, ActivityIndicator,
} from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { useAuthStore } from '../../features/auth/store/authStore';
import { useSettingsStore } from '../../features/settings/store/settingsStore';
import { useJobsStore } from '../../features/jobs/store/jobsStore';
import { useEntriesStore } from '../../features/entries/store/entriesStore';
import { CURRENCIES } from '../../core/types';
import { COLORS, GRADIENTS, SPACING, FONT_SIZES, FONT_WEIGHTS, BORDER_RADIUS } from '../../constants/theme';
import { useTheme } from '../../components/ThemeProvider';
import type { AppStackParamList } from '../../app/navigation/types';

type Props = NativeStackScreenProps<AppStackParamList, 'Settings'>;

export const SettingsScreen = React.memo<Props>(function SettingsScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const currency = useSettingsStore(s => s.currency);
  const isDarkMode = useSettingsStore(s => s.isDarkMode);
  const notificationsEnabled = useSettingsStore(s => s.notificationsEnabled);
  const updateSettings = useSettingsStore(s => s.update);
  const resetSettings = useSettingsStore(s => s.reset);
  const jobs = useJobsStore(s => s.jobs);
  const entries = useEntriesStore(s => s.entries);

  const user          = useAuthStore(s => s.user);
  const authStatus     = useAuthStore(s => s.status);
  const signInWithGoogle = useAuthStore(s => s.signInWithGoogle);
  const signOut        = useAuthStore(s => s.signOut);
  const isGuest        = user?.id === 'guest';
  const authLoading    = authStatus === 'loading';

  const currencyInfo = CURRENCIES.find(c => c.code === currency);

  const handleGoogleSignIn = useCallback(() => { signInWithGoogle(); }, [signInWithGoogle]);
  const handleSignOut = useCallback(() => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => signOut() },
    ]);
  }, [signOut]);

  const handleClearData = useCallback(() => {
    Alert.alert(
      'Clear All Data',
      'This will reset all settings. Your jobs and entries stored locally will remain until you clear app data. Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => resetSettings(),
        },
      ],
    );
  }, [resetSettings]);

  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        <LinearGradient
          colors={[...GRADIENTS.hero]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[s.header, { paddingTop: insets.top + 12 }]}>
          <Text style={s.headerTitle}>Settings</Text>
        </LinearGradient>

        <Animated.View entering={FadeInUp.duration(400)} style={[s.section, { backgroundColor: theme.card }]}>
          <Text style={[s.sectionTitle, { color: theme.text }]}>Account</Text>
          {isGuest ? (
            <>
              <Text style={[s.guestInfoText, { color: theme.textSecondary }]}>
                You're offline — data is saved locally. Sign in with Google to sync across devices.
              </Text>
              <TouchableOpacity
                style={s.googleSignInBtn}
                onPress={handleGoogleSignIn}
                disabled={authLoading}
                activeOpacity={0.8}>
                {authLoading ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <>
                    <Icon name="google" size={18} color="#FFF" />
                    <Text style={s.googleSignInText}>Sign in with Google</Text>
                  </>
                )}
              </TouchableOpacity>
            </>
          ) : (
            <View style={s.accountRow}>
              <View style={[s.accountAvatar, { backgroundColor: `${COLORS.primary}20` }]}>
                <Icon name="account-circle" size={28} color={COLORS.primary} />
              </View>
              <View style={s.accountInfo}>
                <Text style={[s.accountName, { color: theme.text }]}>{user?.fullName || 'Google User'}</Text>
                <Text style={[s.accountEmail, { color: theme.textSecondary }]}>{user?.email}</Text>
              </View>
              <TouchableOpacity onPress={handleSignOut} style={s.signOutIconBtn}>
                <Icon name="logout" size={18} color={COLORS.error} />
              </TouchableOpacity>
            </View>
          )}
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(100).duration(400)} style={[s.section, { backgroundColor: theme.card }]}>
          <Text style={[s.sectionTitle, { color: theme.text }]}>General</Text>

          <TouchableOpacity
            style={s.row}
            onPress={() => navigation.navigate('CurrencySelect', {})}>
            <View style={s.rowLeft}>
              <View style={[s.rowIcon, { backgroundColor: `${COLORS.accent}15` }]}>
                <Icon name="currency-usd" size={20} color={COLORS.accent} />
              </View>
              <View>
                <Text style={[s.rowLabel, { color: theme.text }]}>Currency</Text>
                <Text style={[s.rowSub, { color: theme.textSecondary }]}>
                  {currencyInfo ? `${currencyInfo.flag} ${currencyInfo.code} (${currencyInfo.symbol})` : currency}
                </Text>
              </View>
            </View>
            <Icon name="chevron-right" size={22} color={theme.textTertiary} />
          </TouchableOpacity>

          <View style={s.row}>
            <View style={s.rowLeft}>
              <View style={[s.rowIcon, { backgroundColor: `${COLORS.secondary}15` }]}>
                <Icon name="moon-waning-crescent" size={20} color={COLORS.secondary} />
              </View>
              <Text style={[s.rowLabel, { color: theme.text }]}>Dark Mode</Text>
            </View>
            <Switch
              value={isDarkMode}
              onValueChange={v => updateSettings({ isDarkMode: v })}
              trackColor={{ false: COLORS.gray300, true: COLORS.primaryLight }}
              thumbColor={isDarkMode ? COLORS.primary : COLORS.gray100}
            />
          </View>

          <View style={s.row}>
            <View style={s.rowLeft}>
              <View style={[s.rowIcon, { backgroundColor: `${COLORS.info}15` }]}>
                <Icon name="bell-outline" size={20} color={COLORS.info} />
              </View>
              <Text style={[s.rowLabel, { color: theme.text }]}>Notifications</Text>
            </View>
            <Switch
              value={notificationsEnabled}
              onValueChange={v => updateSettings({ notificationsEnabled: v })}
              trackColor={{ false: COLORS.gray300, true: COLORS.primaryLight }}
              thumbColor={notificationsEnabled ? COLORS.primary : COLORS.gray100}
            />
          </View>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(100).duration(400)} style={[s.section, { backgroundColor: theme.card }]}>
          <Text style={[s.sectionTitle, { color: theme.text }]}>Data</Text>

          <View style={s.dataRow}>
            <View style={s.dataItem}>
              <Text style={[s.dataVal, { color: theme.text }]}>{jobs.length}</Text>
              <Text style={[s.dataLabel, { color: theme.textSecondary }]}>Jobs</Text>
            </View>
            <View style={s.dataDivider} />
            <View style={s.dataItem}>
              <Text style={[s.dataVal, { color: theme.text }]}>{entries.length}</Text>
              <Text style={[s.dataLabel, { color: theme.textSecondary }]}>Entries</Text>
            </View>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(200).duration(400)} style={[s.section, { backgroundColor: theme.card }]}>
          <Text style={[s.sectionTitle, { color: COLORS.error }]}>Danger Zone</Text>

          <TouchableOpacity style={s.dangerBtn} onPress={handleClearData}>
            <Icon name="delete-outline" size={20} color={COLORS.error} />
            <Text style={s.dangerBtnText}>Reset Settings</Text>
          </TouchableOpacity>
        </Animated.View>

        <Text style={[s.version, { color: theme.textTertiary }]}>WorkPulse v1.0.0</Text>
      </ScrollView>
    </View>
  );
};

const s = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: SPACING.xl, paddingBottom: SPACING.lg },
  headerTitle: { fontSize: FONT_SIZES.xxl, fontWeight: FONT_WEIGHTS.bold as any, color: '#FFF' },
  section: { marginHorizontal: SPACING.lg, marginTop: SPACING.lg, borderRadius: BORDER_RADIUS.xl, padding: SPACING.lg, elevation: 1 },
  sectionTitle: { fontSize: FONT_SIZES.lg, fontWeight: FONT_WEIGHTS.bold as any, marginBottom: SPACING.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: SPACING.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: 'rgba(0,0,0,0.06)' },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  rowIcon: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  rowLabel: { fontSize: FONT_SIZES.md, fontWeight: FONT_WEIGHTS.medium as any },
  rowSub: { fontSize: FONT_SIZES.xs, marginTop: 1 },
  dataRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: SPACING.xxl, paddingVertical: SPACING.md },
  dataItem: { alignItems: 'center' },
  dataVal: { fontSize: FONT_SIZES.xxl, fontWeight: FONT_WEIGHTS.bold as any },
  dataLabel: { fontSize: FONT_SIZES.xs, marginTop: 2 },
  dataDivider: { width: 1, height: 32, backgroundColor: 'rgba(0,0,0,0.08)' },
  dangerBtn: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, paddingVertical: SPACING.md },
  dangerBtnText: { fontSize: FONT_SIZES.md, fontWeight: FONT_WEIGHTS.semibold as any, color: COLORS.error },
  version: { textAlign: 'center', fontSize: FONT_SIZES.sm, marginTop: SPACING.xxxl, paddingBottom: 40 },
  guestInfoText: { fontSize: FONT_SIZES.sm, lineHeight: 20, marginBottom: SPACING.md },
  googleSignInBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 44, borderRadius: BORDER_RADIUS.xl, backgroundColor: COLORS.primary, gap: SPACING.sm },
  googleSignInText: { fontSize: FONT_SIZES.sm, fontWeight: FONT_WEIGHTS.semibold as any, color: '#FFF' },
  accountRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, paddingVertical: SPACING.sm },
  accountAvatar: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  accountInfo: { flex: 1 },
  accountName: { fontSize: FONT_SIZES.md, fontWeight: FONT_WEIGHTS.semibold as any },
  accountEmail: { fontSize: FONT_SIZES.xs, marginTop: 2 },
  signOutIconBtn: { padding: SPACING.sm },
});
