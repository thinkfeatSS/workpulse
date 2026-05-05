/**
 * JobsListScreen â€” List of income sources with search and active/inactive toggle.
 */
import React, { useMemo, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, StatusBar, TextInput,
} from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { useJobsStore } from '../../features/jobs/store/jobsStore';
import { useEntriesStore } from '../../features/entries/store/entriesStore';
import {
  INCOME_TYPE_LABELS,
  INCOME_TYPE_COLORS,
  type Job,
} from '../../core/types';
import { COLORS, GRADIENTS, SPACING, FONT_SIZES, FONT_WEIGHTS, BORDER_RADIUS } from '../../constants/theme';
import { useTheme } from '../../components/ThemeProvider';
import { useCurrency } from '../../core/hooks/useData';
import { FAB } from '../../components/common/FAB';
import type { MainTabParamList, AppStackParamList } from '../../app/navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Jobs'>,
  NativeStackScreenProps<AppStackParamList>
>;

export const JobsListScreen = React.memo<Props>(function JobsListScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { formatAmount } = useCurrency();
  const jobs = useJobsStore(s => s.jobs);
  const entries = useEntriesStore(s => s.entries);
  const updateJob = useJobsStore(s => s.updateJob);

  const [query, setQuery] = useState('');
  const [showInactive, setShowInactive] = useState(false);

  const jobsWithEarnings = useMemo(() => {
    return jobs
      .filter(j => showInactive || j.isActive)
      .filter(j => !query || j.name.toLowerCase().includes(query.toLowerCase()) || j.organization.toLowerCase().includes(query.toLowerCase()))
      .map(j => {
        const jobEntries = entries.filter(e => e.jobId === j.id);
        const totalEarnings = jobEntries.reduce((s, e) => s + e.earnings, 0);
        return { ...j, totalEarnings, entryCount: jobEntries.length };
      })
      .sort((a, b) => b.totalEarnings - a.totalEarnings);
  }, [jobs, entries, query, showInactive]);

  const renderJob = useCallback(({ item, index }: { item: typeof jobsWithEarnings[0]; index: number }) => (
    <Animated.View entering={FadeInUp.delay(index * 60).duration(400)}>
      <TouchableOpacity
        style={[s.jobCard, { backgroundColor: theme.card }]}
        onPress={() => navigation.navigate('AddEditJob', { jobId: item.id })}
        activeOpacity={0.7}>
        <View style={[s.jobColorBar, { backgroundColor: item.color }]} />
        <View style={s.jobContent}>
          <View style={s.jobMain}>
            <View style={[s.jobIconWrap, { backgroundColor: `${item.color}15` }]}>
              <Icon name={item.icon ?? 'briefcase'} size={22} color={item.color} />
            </View>
            <View style={s.jobInfo}>
              <Text style={[s.jobName, { color: theme.text }]}>{item.name}</Text>
              <Text style={[s.jobOrg, { color: theme.textSecondary }]}>{item.organization || 'No organization'}</Text>
            </View>
            <View style={s.jobRight}>
              <Text style={[s.jobEarnings, { color: COLORS.success }]}>{formatAmount(item.totalEarnings)}</Text>
              <Text style={[s.jobCount, { color: theme.textSecondary }]}>{item.entryCount} entries</Text>
            </View>
          </View>
          <View style={s.ruleChips}>
            {item.rules.slice(0, 3).map(r => (
              <View key={r.id} style={[s.ruleChip, { backgroundColor: `${INCOME_TYPE_COLORS[r.type]}15` }]}>
                <Text style={[s.ruleChipText, { color: INCOME_TYPE_COLORS[r.type] }]}>{INCOME_TYPE_LABELS[r.type]}</Text>
              </View>
            ))}
            {!item.isActive && (
              <View style={[s.ruleChip, { backgroundColor: `${COLORS.error}15` }]}>
                <Text style={[s.ruleChipText, { color: COLORS.error }]}>Inactive</Text>
              </View>
            )}
          </View>
          <View style={s.jobActions}>
            <TouchableOpacity
              onPress={() => navigation.navigate('JobRules', { jobId: item.id })}
              style={s.jobActionBtn}>
              <Icon name="tune" size={16} color={theme.textSecondary} />
              <Text style={[s.jobActionText, { color: theme.textSecondary }]}>Rules</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => updateJob(item.id, { isActive: !item.isActive })}
              style={s.jobActionBtn}>
              <Icon name={item.isActive ? 'pause-circle-outline' : 'play-circle-outline'} size={16} color={theme.textSecondary} />
              <Text style={[s.jobActionText, { color: theme.textSecondary }]}>{item.isActive ? 'Deactivate' : 'Activate'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  ), [theme, formatAmount, navigation, updateJob]);

  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />
      <LinearGradient
        colors={[...GRADIENTS.hero]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[s.header, { paddingTop: insets.top + 12 }]}>
        <Text style={s.headerTitle}>Income Sources</Text>
        <Text style={s.headerSub}>{jobs.filter(j => j.isActive).length} active Â· {jobs.length} total</Text>
      </LinearGradient>

      <View style={[s.searchWrap, { backgroundColor: theme.card }]}>
        <Icon name="magnify" size={20} color={theme.textTertiary} />
        <TextInput
          style={[s.searchInput, { color: theme.text }]}
          placeholder="Search jobs..."
          placeholderTextColor={theme.textTertiary}
          value={query}
          onChangeText={setQuery}
        />
        <TouchableOpacity onPress={() => setShowInactive(!showInactive)} style={s.filterBtn}>
          <Icon name={showInactive ? 'eye' : 'eye-off'} size={18} color={showInactive ? COLORS.primary : theme.textTertiary} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={jobsWithEarnings}
        keyExtractor={item => item.id}
        renderItem={renderJob}
        contentContainerStyle={s.listContent}
        initialNumToRender={10}
        maxToRenderPerBatch={5}
        windowSize={5}
        removeClippedSubviews
        ListEmptyComponent={
          <View style={s.emptyWrap}>
            <Icon name="briefcase-plus-outline" size={48} color={theme.textTertiary} />
            <Text style={[s.emptyTitle, { color: theme.text }]}>No Income Sources</Text>
            <Text style={[s.emptySub, { color: theme.textSecondary }]}>Add your first job to start tracking</Text>
          </View>
        }
      />

      <FAB icon="plus" onPress={() => navigation.navigate('AddEditJob', {})} />
    </View>
  );
};

const s = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: SPACING.xl, paddingBottom: SPACING.lg },
  headerTitle: { fontSize: FONT_SIZES.xxl, fontWeight: FONT_WEIGHTS.bold as any, color: '#FFF' },
  headerSub: { fontSize: FONT_SIZES.sm, color: 'rgba(255,255,255,0.6)', marginTop: 2 },
  searchWrap: { flexDirection: 'row', alignItems: 'center', marginHorizontal: SPACING.lg, marginTop: -SPACING.sm, borderRadius: BORDER_RADIUS.lg, paddingHorizontal: SPACING.md, elevation: 2, gap: SPACING.sm },
  searchInput: { flex: 1, height: 44, fontSize: FONT_SIZES.md },
  filterBtn: { padding: 6 },
  listContent: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.lg, paddingBottom: 100 },
  jobCard: { borderRadius: BORDER_RADIUS.xl, marginBottom: SPACING.md, overflow: 'hidden', elevation: 1 },
  jobColorBar: { height: 4 },
  jobContent: { padding: SPACING.lg },
  jobMain: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  jobIconWrap: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  jobInfo: { flex: 1 },
  jobName: { fontSize: FONT_SIZES.lg, fontWeight: FONT_WEIGHTS.bold as any },
  jobOrg: { fontSize: FONT_SIZES.xs, marginTop: 1 },
  jobRight: { alignItems: 'flex-end' },
  jobEarnings: { fontSize: FONT_SIZES.lg, fontWeight: FONT_WEIGHTS.bold as any },
  jobCount: { fontSize: FONT_SIZES.xs, marginTop: 1 },
  ruleChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: SPACING.sm },
  ruleChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: BORDER_RADIUS.sm },
  ruleChipText: { fontSize: FONT_SIZES.xs, fontWeight: FONT_WEIGHTS.semibold as any },
  jobActions: { flexDirection: 'row', gap: SPACING.lg, marginTop: SPACING.md, borderTopWidth: 1, borderTopColor: 'rgba(0,0,0,0.05)', paddingTop: SPACING.sm },
  jobActionBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  jobActionText: { fontSize: FONT_SIZES.xs, fontWeight: FONT_WEIGHTS.medium as any },
  emptyWrap: { alignItems: 'center', paddingTop: 80, gap: SPACING.sm },
  emptyTitle: { fontSize: FONT_SIZES.xl, fontWeight: FONT_WEIGHTS.bold as any },
  emptySub: { fontSize: FONT_SIZES.md },
});
