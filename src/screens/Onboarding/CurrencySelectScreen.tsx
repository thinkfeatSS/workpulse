/**
 * CurrencySelectScreen — Currency selection during onboarding.
 */
import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, StatusBar } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { CURRENCIES } from '../../core/types';
import { useSettingsStore } from '../../features/settings/store/settingsStore';
import { COLORS } from '../../constants/theme';

type Props = NativeStackScreenProps<any, 'CurrencySelect'>;

export const CurrencySelectScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { currency, update } = useSettingsStore();
  const [selected, setSelected] = useState(currency);

  const handleDone = async () => {
    const cur = CURRENCIES.find(c => c.code === selected);
    await update({
      currency: selected,
      currencySymbol: cur?.symbol ?? selected,
      hasOnboarded: true,
    });
    navigation.replace('App' as any);
  };

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />
      <View style={[s.circle, s.c1]} />

      <Animated.View entering={FadeInUp.duration(500)} style={s.header}>
        <Text style={s.title}>Choose Your Currency</Text>
        <Text style={s.subtitle}>You can change this later in settings</Text>
      </Animated.View>

      <FlatList
        data={CURRENCIES}
        keyExtractor={item => item.code}
        contentContainerStyle={s.list}
        showsVerticalScrollIndicator={false}
        renderItem={({ item, index }) => {
          const isActive = item.code === selected;
          return (
            <Animated.View entering={FadeInUp.delay(index * 40).duration(400)}>
              <TouchableOpacity
                onPress={() => setSelected(item.code)}
                style={[s.card, isActive && s.cardActive]}
                activeOpacity={0.7}>
                <Text style={s.flag}>{item.flag}</Text>
                <View style={s.textWrap}>
                  <Text style={[s.code, isActive && s.codeActive]}>{item.code}</Text>
                  <Text style={s.name}>{item.name}</Text>
                </View>
                <Text style={[s.symbol, isActive && s.symbolActive]}>{item.symbol}</Text>
                {isActive && <Icon name="check-circle" size={22} color={COLORS.primary} />}
              </TouchableOpacity>
            </Animated.View>
          );
        }}
      />

      <Animated.View entering={FadeInUp.delay(300).duration(500)} style={s.footer}>
        <TouchableOpacity onPress={handleDone} activeOpacity={0.8}>
          <LinearGradient
            colors={['#6366F1', '#8B5CF6']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={s.doneBtn}>
            <Text style={s.doneText}>Get Started</Text>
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
  c1: { width: 250, height: 250, top: -60, right: -60 },
  header: { paddingHorizontal: 24, paddingTop: 20, paddingBottom: 16 },
  title: { fontSize: 26, fontWeight: '700', color: '#F1F5F9', marginBottom: 6 },
  subtitle: { fontSize: 14, color: COLORS.gray400 },
  list: { paddingHorizontal: 20, paddingBottom: 20, gap: 8 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.gray800, borderRadius: 14, padding: 16, borderWidth: 1.5, borderColor: COLORS.gray700, gap: 12 },
  cardActive: { borderColor: COLORS.primary, backgroundColor: 'rgba(99,102,241,0.08)' },
  flag: { fontSize: 28 },
  textWrap: { flex: 1 },
  code: { fontSize: 16, fontWeight: '700', color: COLORS.gray200 },
  codeActive: { color: '#F1F5F9' },
  name: { fontSize: 12, color: COLORS.gray500, marginTop: 1 },
  symbol: { fontSize: 20, fontWeight: '600', color: COLORS.gray500, marginRight: 4 },
  symbolActive: { color: COLORS.primaryLight },
  footer: { paddingHorizontal: 24, paddingBottom: 32, paddingTop: 8 },
  doneBtn: { height: 56, borderRadius: 16, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  doneText: { fontSize: 17, fontWeight: '700', color: '#FFF' },
});
