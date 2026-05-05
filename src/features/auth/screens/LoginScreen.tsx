/**
 * LoginScreen — Google Sign-In + Use Without Account (Guest).
 */
import React, { useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator,
} from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuthStore } from '../store/authStore';
import { COLORS } from '../../../constants/theme';

export const LoginScreen: React.FC = () => {
  const signInWithGoogle = useAuthStore(s => s.signInWithGoogle);
  const continueAsGuest  = useAuthStore(s => s.continueAsGuest);
  const status           = useAuthStore(s => s.status);
  const error            = useAuthStore(s => s.error);
  const clearError       = useAuthStore(s => s.clearError);

  const insets    = useSafeAreaInsets();
  const isLoading = status === 'loading';

  const onGooglePress = useCallback(() => {
    clearError();
    signInWithGoogle();
  }, [clearError, signInWithGoogle]);

  const onGuestPress = useCallback(() => {
    continueAsGuest();
  }, [continueAsGuest]);

  return (
    <View style={[s.root, { paddingTop: insets.top, paddingBottom: insets.bottom + 24 }]}>
      {/* Branding */}
      <Animated.View entering={FadeInDown.duration(600)} style={s.hero}>
        <LinearGradient
          colors={['#4338CA', '#6366F1', '#818CF8']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={s.logo}>
          <Icon name="chart-line-variant" size={40} color="#FFF" />
        </LinearGradient>
        <Text style={s.appName}>WorkPulse</Text>
        <Text style={s.tagline}>Track every rupee, grow every day</Text>
      </Animated.View>

      {/* Actions */}
      <Animated.View entering={FadeInUp.delay(300).duration(500)} style={s.actions}>
        {error ? (
          <View style={s.errBanner}>
            <Icon name="alert-circle" size={16} color={COLORS.error} />
            <Text style={s.errText}>{error}</Text>
          </View>
        ) : null}

        {/* Google Sign-In */}
        <TouchableOpacity
          style={s.googleBtn}
          onPress={onGooglePress}
          disabled={isLoading}
          activeOpacity={0.8}>
          {isLoading ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <>
              <Icon name="google" size={22} color="#FFF" />
              <Text style={s.googleText}>Continue with Google</Text>
            </>
          )}
        </TouchableOpacity>

        {/* Divider */}
        <View style={s.divRow}>
          <View style={s.divLine} />
          <Text style={s.divText}>or</Text>
          <View style={s.divLine} />
        </View>

        {/* Guest */}
        <TouchableOpacity
          style={s.guestBtn}
          onPress={onGuestPress}
          disabled={isLoading}
          activeOpacity={0.7}>
          <Icon name="account-outline" size={20} color={COLORS.gray300} />
          <Text style={s.guestText}>Use Without Account</Text>
        </TouchableOpacity>

        <Text style={s.guestNote}>
          Your data stays on this device. Sign in with Google anytime to back it up.
        </Text>
      </Animated.View>
    </View>
  );
};

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0F172A',
    justifyContent: 'space-between',
    paddingHorizontal: 28,
  },
  hero: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  logo: {
    width: 80,
    height: 80,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  appName: {
    fontSize: 32,
    fontWeight: '700',
    color: '#F1F5F9',
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 15,
    color: COLORS.gray400,
  },
  actions: {
    gap: 12,
    paddingBottom: 8,
  },
  errBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(239,68,68,0.12)',
    padding: 12,
    borderRadius: 12,
  },
  errText: {
    fontSize: 13,
    color: COLORS.error,
    flex: 1,
  },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 56,
    borderRadius: 16,
    backgroundColor: '#6366F1',
    gap: 10,
    elevation: 4,
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  googleText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFF',
  },
  divRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 4,
  },
  divLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#1E293B',
  },
  divText: {
    fontSize: 13,
    color: COLORS.gray500,
  },
  guestBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#334155',
    gap: 8,
  },
  guestText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.gray300,
  },
  guestNote: {
    textAlign: 'center',
    fontSize: 12,
    color: COLORS.gray500,
    lineHeight: 18,
    marginTop: 4,
  },
});
