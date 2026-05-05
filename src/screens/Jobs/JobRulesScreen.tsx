/**
 * JobRulesScreen — Manage income rules for a specific job.
 */
import React, { useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert,
} from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { useJobsStore } from '../../features/jobs/store/jobsStore';
import { useCurrency } from '../../core/hooks/useData';
import { INCOME_TYPE_LABELS, INCOME_TYPE_ICONS, INCOME_TYPE_COLORS } from '../../core/types';
import type { IncomeRule } from '../../core/types';
import type { AppStackParamList } from '../../app/navigation/types';
import { COLORS } from '../../constants/theme';
import { useTheme } from '../../components/ThemeProvider';

type Props = NativeStackScreenProps<AppStackParamList, 'JobRules'>;

export const JobRulesScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { formatAmount, currencySymbol } = useCurrency();
  const { jobId } = route.params;

  const jobs = useJobsStore(s => s.jobs);
  const updateJob = useJobsStore(s => s.updateJob);
  const job = useMemo(() => jobs.find(j => j.id === jobId), [jobs, jobId]);

  if (!job) {
    return (
      <View style={[s.root, { backgroundColor: theme.background, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={[{ color: theme.textSecondary }]}>Job not found</Text>
      </View>
    );
  }

  const handleDelete = (ruleId: string) => {
    if (job.rules.length <= 1) {
      Alert.alert('Cannot Delete', 'A job must have at least one rule.');
      return;
    }
    Alert.alert('Delete Rule', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => updateJob(job.id, { rules: job.rules.filter(r => r.id !== ruleId) }),
      },
    ]);
  };

  const handleSetDefault = (ruleId: string) => {
    updateJob(job.id, { defaultRuleId: ruleId });
  };

  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>
      <LinearGradient
        colors={[job.color + 'DD', job.color, job.color + '99']}
        style={[s.header, { paddingTop: insets.top + 12 }]}>
        <View style={s.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Icon name="arrow-left" size={24} color="#FFF" />
          </TouchableOpacity>
          <Text style={s.headerTitle}>{job.name} Rules</Text>
          <TouchableOpacity onPress={() => navigation.navigate('AddEditJob', { jobId: job.id })}>
            <Icon name="pencil" size={20} color="rgba(255,255,255,0.8)" />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[s.list, { paddingBottom: insets.bottom + 40 }]}>
        {job.rules.map((rule, i) => {
          const isDefault = job.defaultRuleId === rule.id || (!job.defaultRuleId && i === 0);
          const typeColor = INCOME_TYPE_COLORS[rule.type] ?? COLORS.primary;

          return (
            <Animated.View key={rule.id} entering={FadeInUp.delay(i * 80).duration(400)}>
              <View style={[s.card, { backgroundColor: theme.card, borderLeftColor: typeColor }]}>
                <View style={s.cardTop}>
                  <View style={[s.typeIcon, { backgroundColor: `${typeColor}15` }]}>
                    <Icon name={INCOME_TYPE_ICONS[rule.type]} size={20} color={typeColor} />
                  </View>
                  <View style={s.cardInfo}>
                    <Text style={[s.cardLabel, { color: theme.text }]}>{rule.label}</Text>
                    <Text style={[s.cardType, { color: typeColor }]}>{INCOME_TYPE_LABELS[rule.type]}</Text>
                  </View>
                  {isDefault && (
                    <View style={[s.defaultBadge, { backgroundColor: `${typeColor}15` }]}>
                      <Text style={[s.defaultText, { color: typeColor }]}>Default</Text>
                    </View>
                  )}
                </View>

                <View style={s.detailsRow}>
                  <View style={s.detail}>
                    <Text style={[s.detailLabel, { color: theme.textSecondary }]}>Base Rate</Text>
                    <Text style={[s.detailValue, { color: theme.text }]}>{currencySymbol}{rule.baseRate}</Text>
                  </View>
                  <View style={s.detail}>
                    <Text style={[s.detailLabel, { color: theme.textSecondary }]}>Multiplier</Text>
                    <Text style={[s.detailValue, { color: theme.text }]}>{rule.multiplier}x</Text>
                  </View>
                  {rule.taxRate !== undefined && (
                    <View style={s.detail}>
                      <Text style={[s.detailLabel, { color: theme.textSecondary }]}>Tax</Text>
                      <Text style={[s.detailValue, { color: theme.text }]}>{rule.taxRate}%</Text>
                    </View>
                  )}
                </View>

                <View style={s.cardActions}>
                  {!isDefault && (
                    <TouchableOpacity onPress={() => handleSetDefault(rule.id)} style={s.actionBtn}>
                      <Icon name="star-outline" size={16} color={theme.textSecondary} />
                      <Text style={[s.actionText, { color: theme.textSecondary }]}>Set Default</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity onPress={() => handleDelete(rule.id)} style={s.actionBtn}>
                    <Icon name="trash-can-outline" size={16} color={COLORS.error} />
                    <Text style={[s.actionText, { color: COLORS.error }]}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Animated.View>
          );
        })}
      </ScrollView>
    </View>
  );
};

const s = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 16, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#FFF' },
  list: { paddingHorizontal: 20, paddingTop: 20, gap: 12 },
  card: { borderRadius: 16, padding: 16, elevation: 1, borderLeftWidth: 4 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  typeIcon: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  cardInfo: { flex: 1 },
  cardLabel: { fontSize: 16, fontWeight: '700' },
  cardType: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  defaultBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  defaultText: { fontSize: 11, fontWeight: '700' },
  detailsRow: { flexDirection: 'row', gap: 20, marginBottom: 14, paddingLeft: 4 },
  detail: {},
  detailLabel: { fontSize: 11, marginBottom: 2 },
  detailValue: { fontSize: 15, fontWeight: '700' },
  cardActions: { flexDirection: 'row', gap: 16, borderTopWidth: 1, borderTopColor: 'rgba(0,0,0,0.05)', paddingTop: 12 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actionText: { fontSize: 12, fontWeight: '600' },
});
