/**
 * SplashScreen — Animated logo reveal + auto-navigation.
 */
import React, { useEffect } from 'react';
import { View, Text, StyleSheet, StatusBar } from 'react-native';
import Animated, { FadeIn, FadeInUp, ZoomIn } from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { COLORS } from '../../constants/theme';
import { useSettingsStore } from '../../features/settings/store/settingsStore';

type Props = NativeStackScreenProps<any, 'Splash'>;

export const SplashScreen: React.FC<Props> = ({ navigation }) => {
  const hasOnboarded = useSettingsStore(s => s.hasOnboarded);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (hasOnboarded) {
        navigation.replace('App' as any);
      } else {
        navigation.replace('Onboarding' as any);
      }
    }, 2000);
    return () => clearTimeout(timer);
  }, [hasOnboarded, navigation]);

  return (
    <LinearGradient colors={['#0F172A', '#1E293B', '#0F172A']} style={s.root}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />
      {/* Decorative circles */}
      <View style={[s.circle, s.c1]} />
      <View style={[s.circle, s.c2]} />
      <View style={[s.circle, s.c3]} />

      <Animated.View entering={ZoomIn.duration(800)} style={s.logoWrap}>
        <LinearGradient colors={['#4338CA', '#6366F1', '#818CF8']} style={s.logoBox}>
          <Icon name="chart-line-variant" size={48} color="#FFF" />
        </LinearGradient>
      </Animated.View>

      <Animated.Text entering={FadeInUp.delay(400).duration(600)} style={s.appName}>
        Smart Income Tracker
      </Animated.Text>
      <Animated.Text entering={FadeInUp.delay(600).duration(600)} style={s.tagline}>
        Track. Analyze. Grow.
      </Animated.Text>

      <Animated.View entering={FadeIn.delay(1200).duration(600)} style={s.dots}>
        {[0, 1, 2].map(i => (
          <Animated.View
            key={i}
            entering={FadeIn.delay(1200 + i * 200).duration(400)}
            style={s.dot}
          />
        ))}
      </Animated.View>
    </LinearGradient>
  );
};

const s = StyleSheet.create({
  root: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  circle: { position: 'absolute', borderRadius: 999, backgroundColor: 'rgba(99,102,241,0.06)' },
  c1: { width: 300, height: 300, top: -80, right: -80 },
  c2: { width: 200, height: 200, bottom: 60, left: -60 },
  c3: { width: 100, height: 100, top: '40%', left: '60%' },
  logoWrap: { marginBottom: 24 },
  logoBox: { width: 96, height: 96, borderRadius: 28, justifyContent: 'center', alignItems: 'center' },
  appName: { fontSize: 28, fontWeight: '700', color: '#F1F5F9', marginBottom: 6 },
  tagline: { fontSize: 15, color: COLORS.gray400 },
  dots: { flexDirection: 'row', gap: 8, position: 'absolute', bottom: 80 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.primary },
});
