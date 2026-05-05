/**
 * OnboardingScreen — Welcome pages + user type selection.
 */
import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, StatusBar } from 'react-native';
import Animated, { FadeInRight, FadeInUp, SlideInRight, SlideOutLeft } from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { COLORS } from '../../constants/theme';

const { width } = Dimensions.get('window');

type Props = NativeStackScreenProps<any, 'Onboarding'>;

const PAGES = [
  {
    icon: 'chart-line-variant',
    iconColor: ['#6366F1', '#8B5CF6'],
    title: 'Track Every Income',
    subtitle: 'Log earnings from multiple jobs — hourly, salary, per task, commission, and more.',
  },
  {
    icon: 'lightbulb-on-outline',
    iconColor: ['#F59E0B', '#F97316'],
    title: 'Smart Insights',
    subtitle: 'Get AI-powered suggestions to optimize your earnings and detect patterns.',
  },
  {
    icon: 'cloud-sync-outline',
    iconColor: ['#10B981', '#059669'],
    title: 'Offline-First, Cloud Synced',
    subtitle: 'Works without internet. Auto-syncs when you\'re back online.',
  },
];

const USER_TYPES = [
  { key: 'multi-job', icon: 'briefcase-variant-outline', label: 'Multi-Job', desc: 'I work at multiple places' },
  { key: 'freelance', icon: 'laptop', label: 'Freelancer', desc: 'I do gig / contract work' },
  { key: 'salaried', icon: 'office-building-outline', label: 'Salaried', desc: 'I have a fixed salary' },
];

export const OnboardingScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const [page, setPage] = useState(0);
  const [userType, setUserType] = useState('');
  const isLastPage = page === PAGES.length;
  const totalPages = PAGES.length + 1; // +1 for user type selection

  const handleNext = () => {
    if (page < PAGES.length) {
      setPage(p => p + 1);
    } else {
      navigation.replace('CurrencySelect' as any, { fromOnboarding: true });
    }
  };

  const handleSkip = () => {
    navigation.replace('CurrencySelect' as any, { fromOnboarding: true });
  };

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />
      {/* Decorative */}
      <View style={[s.circle, s.c1]} />
      <View style={[s.circle, s.c2]} />

      {/* Skip */}
      <TouchableOpacity onPress={handleSkip} style={s.skipBtn}>
        <Text style={s.skipText}>Skip</Text>
      </TouchableOpacity>

      {/* Content */}
      <View style={s.content}>
        {page < PAGES.length ? (
          <Animated.View key={page} entering={SlideInRight.duration(400)} exiting={SlideOutLeft.duration(300)} style={s.pageContent}>
            <LinearGradient colors={PAGES[page].iconColor} style={s.iconCircle}>
              <Icon name={PAGES[page].icon} size={48} color="#FFF" />
            </LinearGradient>
            <Text style={s.title}>{PAGES[page].title}</Text>
            <Text style={s.subtitle}>{PAGES[page].subtitle}</Text>
          </Animated.View>
        ) : (
          <Animated.View entering={FadeInRight.duration(400)} style={s.pageContent}>
            <Text style={s.title}>How do you earn?</Text>
            <Text style={s.subtitle}>This helps us customize your experience</Text>
            <View style={s.typeList}>
              {USER_TYPES.map(t => (
                <TouchableOpacity
                  key={t.key}
                  onPress={() => setUserType(t.key)}
                  style={[s.typeCard, userType === t.key && s.typeCardActive]}
                  activeOpacity={0.7}>
                  <Icon name={t.icon} size={28} color={userType === t.key ? COLORS.primary : COLORS.gray400} />
                  <View style={s.typeTextWrap}>
                    <Text style={[s.typeLabel, userType === t.key && s.typeLabelActive]}>{t.label}</Text>
                    <Text style={s.typeDesc}>{t.desc}</Text>
                  </View>
                  {userType === t.key && <Icon name="check-circle" size={22} color={COLORS.primary} />}
                </TouchableOpacity>
              ))}
            </View>
          </Animated.View>
        )}
      </View>

      {/* Dots + button */}
      <Animated.View entering={FadeInUp.delay(200).duration(400)} style={s.footer}>
        <View style={s.dots}>
          {Array.from({ length: totalPages }).map((_, i) => (
            <View key={i} style={[s.dot, i === page && s.dotActive]} />
          ))}
        </View>

        <TouchableOpacity
          onPress={handleNext}
          disabled={isLastPage && !userType}
          activeOpacity={0.8}>
          <LinearGradient
            colors={isLastPage && !userType ? [COLORS.gray600, COLORS.gray600] : ['#6366F1', '#8B5CF6']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={s.nextBtn}>
            <Text style={s.nextText}>{isLastPage ? 'Continue' : 'Next'}</Text>
            <Icon name="arrow-right" size={20} color="#FFF" />
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
};

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.gray950 },
  circle: { position: 'absolute', borderRadius: 999, backgroundColor: 'rgba(99,102,241,0.05)' },
  c1: { width: 300, height: 300, top: -100, right: -80 },
  c2: { width: 200, height: 200, bottom: 80, left: -60 },
  skipBtn: { position: 'absolute', top: 56, right: 24, zIndex: 10 },
  skipText: { fontSize: 15, color: COLORS.gray400, fontWeight: '500' },
  content: { flex: 1, justifyContent: 'center', paddingHorizontal: 32 },
  pageContent: { alignItems: 'center' },
  iconCircle: { width: 96, height: 96, borderRadius: 28, justifyContent: 'center', alignItems: 'center', marginBottom: 32 },
  title: { fontSize: 26, fontWeight: '700', color: '#F1F5F9', textAlign: 'center', marginBottom: 12 },
  subtitle: { fontSize: 15, color: COLORS.gray400, textAlign: 'center', lineHeight: 22, paddingHorizontal: 8 },
  typeList: { width: '100%', gap: 12, marginTop: 24 },
  typeCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.gray800, borderRadius: 14, padding: 16, borderWidth: 1.5, borderColor: COLORS.gray700, gap: 14 },
  typeCardActive: { borderColor: COLORS.primary, backgroundColor: 'rgba(99,102,241,0.08)' },
  typeTextWrap: { flex: 1 },
  typeLabel: { fontSize: 16, fontWeight: '600', color: COLORS.gray200 },
  typeLabelActive: { color: '#F1F5F9' },
  typeDesc: { fontSize: 12, color: COLORS.gray500, marginTop: 2 },
  footer: { paddingHorizontal: 32, paddingBottom: 40, gap: 20 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.gray700 },
  dotActive: { backgroundColor: COLORS.primary, width: 24 },
  nextBtn: { height: 56, borderRadius: 16, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  nextText: { fontSize: 17, fontWeight: '700', color: '#FFF' },
});
