/**
 * GoalsScreen — Monthly earnings goals with progress rings.
 */
import React, { useMemo, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Modal, TextInput, Alert,
} from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { startOfMonth, endOfMonth, isWithinInterval, parseISO } from 'date-fns';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { useEntriesStore } from '../../features/entries/store/entriesStore';
import { useSettingsStore } from '../../features/settings/store/settingsStore';
import { useGoalsStore } from '../../features/goals/store/goalsStore';
import { useCurrency } from '../../core/hooks/useData';
import { JOB_COLORS } from '../../core/types';
import type { MonthlyGoal } from '../../core/types';
import type { MainTabParamList, AppStackParamList } from '../../app/navigation/types';
import { COLORS, GRADIENTS } from '../../constants/theme';
import { useTheme } from '../../components/ThemeProvider';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Goals'>,
  NativeStackScreenProps<AppStackParamList>
>;

const PALETTE = [COLORS.primary, '#10B981', '#F59E0B', '#EC4899', '#8B5CF6', '#3B82F6', '#EF4444', '#F97316'];

export const GoalsScreen = React.memo<Props>(function GoalsScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { formatAmount, currencySymbol } = useCurrency();
  const entries = useEntriesStore(s => s.entries);
  const { goals, addGoal, deleteGoal } = useGoalsStore();

  const [showModal, setShowModal] = useState(false);
  const [formTarget, setFormTarget] = useState('');
  const [formLabel, setFormLabel] = useState('');
  const [formColor, setFormColor] = useState(PALETTE[0]);

  const { monthStart, monthEnd } = useMemo(() => {
    const now = new Date();
    return { monthStart: startOfMonth(now), monthEnd: endOfMonth(now) };
  }, []);

  const monthEarnings = useMemo(() => {
    return entries
      .filter(e => !e.deletedAt && isWithinInterval(parseISO(e.date), { start: monthStart, end: monthEnd }))
      .reduce((s, e) => s + e.earnings, 0);
  }, [entries, monthStart, monthEnd]);

  const goalsWithProgress = useMemo(() =>
    goals.map(g => ({
      ...g,
      current: monthEarnings,
      progress: g.targetAmount > 0 ? Math.min(monthEarnings / g.targetAmount, 1) : 0,
    })),
  [goals, monthEarnings]);

  const handleAdd = useCallback(() => {
    const target = parseFloat(formTarget);
    if (!target || target <= 0) return;
    addGoal({ targetAmount: target, label: formLabel || 'Monthly Goal', color: formColor });
    setFormTarget('');
    setFormLabel('');
    setShowModal(false);
  }, [formTarget, formLabel, formColor, addGoal]);

  const handleDelete = useCallback((id: string) => {
    Alert.alert('Delete Goal', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteGoal(id) },
    ]);
  }, [deleteGoal]);

  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>
      <LinearGradient
        colors={[...GRADIENTS.hero]}
        style={[s.header, { paddingTop: insets.top + 16 }]}>
        <View style={s.headerCircle} />
        <Text style={s.headerTitle}>Goals</Text>
        <Text style={s.headerSub}>Track your monthly targets</Text>
        <View style={s.summaryCard}>
          <Text style={s.summaryLabel}>This Month</Text>
          <Text style={s.summaryValue}>{formatAmount(monthEarnings)}</Text>
        </View>
      </LinearGradient>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}>
        {goalsWithProgress.length === 0 ? (
          <Animated.View entering={FadeInUp.duration(400)} style={s.empty}>
            <Icon name="flag-outline" size={48} color={theme.textTertiary} />
            <Text style={[s.emptyText, { color: theme.textSecondary }]}>No goals yet</Text>
            <Text style={[s.emptyHint, { color: theme.textTertiary }]}>Set a monthly earnings target</Text>
          </Animated.View>
        ) : (
          goalsWithProgress.map((g, i) => (
            <Animated.View key={g.id} entering={FadeInUp.delay(i * 80).duration(400)} style={s.section}>
              <TouchableOpacity onLongPress={() => handleDelete(g.id)} style={[s.goalCard, { backgroundColor: theme.card }]}>
                <View style={s.goalTop}>
                  <View style={[s.goalDot, { backgroundColor: g.color }]} />
                  <Text style={[s.goalLabel, { color: theme.text }]}>{g.label}</Text>
                  <Text style={[s.goalPct, { color: g.color }]}>{(g.progress * 100).toFixed(0)}%</Text>
                </View>
                {/* Progress bar */}
                <View style={[s.progressBar, { backgroundColor: theme.inputBackground }]}>
                  <View style={[s.progressFill, { width: `${g.progress * 100}%`, backgroundColor: g.color }]} />
                </View>
                <View style={s.goalBottom}>
                  <Text style={[s.goalCurrent, { color: theme.textSecondary }]}>{formatAmount(g.current)}</Text>
                  <Text style={[s.goalTarget, { color: theme.textSecondary }]}>of {formatAmount(g.targetAmount)}</Text>
                </View>
              </TouchableOpacity>
            </Animated.View>
          ))
        )}
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity
        style={[s.fab, { bottom: insets.bottom + 20 }]}
        onPress={() => setShowModal(true)}
        activeOpacity={0.85}>
        <LinearGradient colors={['#6366F1', '#8B5CF6']} style={s.fabGradient}>
          <Icon name="plus" size={26} color="#FFF" />
        </LinearGradient>
      </TouchableOpacity>

      {/* Add Goal Modal */}
      <Modal visible={showModal} transparent animationType="slide">
        <View style={s.modalOverlay}>
          <View style={[s.modalContent, { backgroundColor: theme.card }]}>
            <Text style={[s.modalTitle, { color: theme.text }]}>New Goal</Text>

            <Text style={[s.inputLabel, { color: theme.textSecondary }]}>Label</Text>
            <TextInput
              style={[s.input, { backgroundColor: theme.inputBackground, color: theme.text }]}
              value={formLabel} onChangeText={setFormLabel}
              placeholder="e.g. Rent Target" placeholderTextColor={theme.textTertiary}
            />

            <Text style={[s.inputLabel, { color: theme.textSecondary }]}>Target Amount ({currencySymbol})</Text>
            <TextInput
              style={[s.input, { backgroundColor: theme.inputBackground, color: theme.text }]}
              value={formTarget} onChangeText={setFormTarget}
              placeholder="50000" placeholderTextColor={theme.textTertiary}
              keyboardType="numeric"
            />

            <Text style={[s.inputLabel, { color: theme.textSecondary }]}>Color</Text>
            <View style={s.colorRow}>
              {PALETTE.map(c => (
                <TouchableOpacity key={c} onPress={() => setFormColor(c)}
                  style={[s.colorDot, { backgroundColor: c }, formColor === c && s.colorDotActive]}>
                  {formColor === c && <Icon name="check" size={12} color="#FFF" />}
                </TouchableOpacity>
              ))}
            </View>

            <View style={s.modalActions}>
              <TouchableOpacity onPress={() => setShowModal(false)} style={s.cancelBtn}>
                <Text style={[s.cancelText, { color: theme.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleAdd} activeOpacity={0.8}>
                <LinearGradient colors={['#6366F1', '#8B5CF6']} style={s.saveBtn}>
                  <Text style={s.saveText}>Create Goal</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const s = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 24, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, overflow: 'hidden' },
  headerCircle: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.04)', top: -60, right: -40 },
  headerTitle: { fontSize: 26, fontWeight: '700', color: '#FFF' },
  headerSub: { fontSize: 13, color: 'rgba(255,255,255,0.6)', marginTop: 4 },
  summaryCard: { backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 14, padding: 16, marginTop: 16, alignItems: 'center' },
  summaryLabel: { fontSize: 12, color: 'rgba(255,255,255,0.6)', marginBottom: 4 },
  summaryValue: { fontSize: 28, fontWeight: '700', color: '#FFF' },
  section: { paddingHorizontal: 20, marginTop: 16 },
  goalCard: { borderRadius: 16, padding: 16, elevation: 1 },
  goalTop: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  goalDot: { width: 10, height: 10, borderRadius: 5 },
  goalLabel: { flex: 1, fontSize: 16, fontWeight: '700' },
  goalPct: { fontSize: 16, fontWeight: '700' },
  progressBar: { height: 8, borderRadius: 4, overflow: 'hidden', marginBottom: 10 },
  progressFill: { height: '100%', borderRadius: 4 },
  goalBottom: { flexDirection: 'row', justifyContent: 'space-between' },
  goalCurrent: { fontSize: 13 },
  goalTarget: { fontSize: 13 },
  empty: { alignItems: 'center', paddingTop: 80, gap: 10 },
  emptyText: { fontSize: 16, fontWeight: '600' },
  emptyHint: { fontSize: 13 },
  fab: { position: 'absolute', right: 20 },
  fabGradient: { width: 56, height: 56, borderRadius: 16, justifyContent: 'center', alignItems: 'center', elevation: 8 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 },
  modalTitle: { fontSize: 20, fontWeight: '700', marginBottom: 20 },
  inputLabel: { fontSize: 13, fontWeight: '600', marginBottom: 6, marginLeft: 2 },
  input: { borderRadius: 12, paddingHorizontal: 14, height: 48, fontSize: 15, marginBottom: 14 },
  colorRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  colorDot: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  colorDotActive: { borderWidth: 3, borderColor: '#FFF' },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 12 },
  cancelBtn: { paddingHorizontal: 16, paddingVertical: 12 },
  cancelText: { fontSize: 15, fontWeight: '600' },
  saveBtn: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  saveText: { fontSize: 15, fontWeight: '700', color: '#FFF' },
});
