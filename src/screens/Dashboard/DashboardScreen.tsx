/**
 * DashboardScreen â€” Premium hero earnings card, 7-day chart, insights,
 * income breakdown, recent logs. Uses new feature stores exclusively.
 */
import React, { useState, useMemo, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, StatusBar,
  RefreshControl,
} from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { format } from 'date-fns';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { COLORS, GRADIENTS } from '../../constants/theme';
import { useTheme } from '../../components/ThemeProvider';
import { AnimatedCounter } from '../../components/common/AnimatedCounter';
import { GlassCard } from '../../components/common/GlassCard';
import { MiniBarChart } from '../../components/common/MiniBarChart';
import { PeriodSelector } from '../../components/common/PeriodSelector';
import { SectionHeader } from '../../components/common/SectionHeader';
import {
  useEarnings,
  useLast7Days,
  useRecentEntries,
  useCurrency,
  type Period,
} from '../../core/hooks/useData';
import { useEntriesStore } from '../../features/entries/store/entriesStore';
import { useJobsStore } from '../../features/jobs/store/jobsStore';
import { insightsEngine } from '../../features/insights/InsightsEngine';
import { INCOME_TYPE_LABELS, INCOME_TYPE_ICONS, INCOME_TYPE_COLORS } from '../../core/types';
import type { MainTabParamList, AppStackParamList } from '../../app/navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Dashboard'>,
  NativeStackScreenProps<AppStackParamList>
>;

const PERIOD_OPTIONS = [
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
  { key: 'year', label: 'Year' },
];

// Memoized quick-action card to avoid recreating on every Dashboard render
interface QuickActionCardProps {
  icon: string;
  label: string;
  color: string;
  onPress: () => void;
  theme: ReturnType<typeof import('../../components/ThemeProvider').useTheme>;
}
const QuickActionCard = React.memo<QuickActionCardProps>(({ icon, label, color, onPress, theme }) => (
  <TouchableOpacity style={[s.actionCard, { backgroundColor: theme.card }]} onPress={onPress} activeOpacity={0.7}>
    <View style={[s.actionIcon, { backgroundColor: `${color}15` }]}>
      <Icon name={icon} size={22} color={color} />
    </View>
    <Text style={[s.actionLabel, { color: theme.text }]}>{label}</Text>
  </TouchableOpacity>
));

// Stable helper — no need to recompute inside the component
function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export const DashboardScreen = React.memo<Props>(function DashboardScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { formatAmount, currencySymbol } = useCurrency();
  const [period, setPeriod] = useState<Period>('month');
  const [refreshing, setRefreshing] = useState(false);

  const earnings = useEarnings(period);
  const last7 = useLast7Days();
  const recent = useRecentEntries(5);
  const allEntries = useEntriesStore(s => s.entries);
  const jobs = useJobsStore(s => s.jobs);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    // Force re-read from stores (triggers re-render)
    setTimeout(() => setRefreshing(false), 600);
  }, []);

  const greeting = getGreeting();

  const insights = useMemo(
    () => insightsEngine.generate(allEntries, jobs).slice(0, 3),
    [allEntries, jobs],
  );

  const typeBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of earnings.entries) {
      map.set(e.type, (map.get(e.type) ?? 0) + e.earnings);
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([type, amount]) => ({ type, amount, label: INCOME_TYPE_LABELS[type as keyof typeof INCOME_TYPE_LABELS] ?? type }));
  }, [earnings.entries]);

  const greeting = getGreeting();

  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
            progressBackgroundColor={theme.card}
          />
        }>
        <LinearGradient
          colors={[...GRADIENTS.hero]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[s.hero, { paddingTop: insets.top + 16 }]}>
          <View style={[s.heroCircle, s.hc1]} />
          <View style={[s.heroCircle, s.hc2]} />
          <Animated.View entering={FadeInDown.duration(500)} style={s.topRow}>
            <View>
              <Text style={s.greeting}>{greeting} ðŸ‘‹</Text>
              <Text style={s.dateText}>{format(new Date(), 'EEEE, MMM d')}</Text>
            </View>
            <View style={s.topActions}>
              <TouchableOpacity onPress={() => navigation.navigate('Calendar')} style={s.topBtn}>
                <Icon name="calendar-month-outline" size={22} color="rgba(255,255,255,0.8)" />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => navigation.navigate('Settings')} style={s.topBtn}>
                <Icon name="cog-outline" size={22} color="rgba(255,255,255,0.8)" />
              </TouchableOpacity>
            </View>
          </Animated.View>
          <Animated.View entering={FadeInUp.delay(200).duration(600)}>
            <GlassCard style={s.earningsCard} intensity="medium">
              <Text style={s.earningsLabel}>Total Earnings</Text>
              <AnimatedCounter value={earnings.total} prefix={currencySymbol} style={s.earningsValue} />
              <View style={s.statsRow}>
                <View style={s.statItem}>
                  <Icon name="briefcase-outline" size={14} color="rgba(255,255,255,0.6)" />
                  <Text style={s.statText}>{earnings.count} logs</Text>
                </View>
                <View style={s.statDivider} />
                <View style={s.statItem}>
                  <Icon name="clock-outline" size={14} color="rgba(255,255,255,0.6)" />
                  <Text style={s.statText}>{earnings.hours.toFixed(1)}h</Text>
                </View>
                <View style={s.statDivider} />
                <View style={s.statItem}>
                  <Icon name="source-branch" size={14} color="rgba(255,255,255,0.6)" />
                  <Text style={s.statText}>{earnings.breakdown.length} sources</Text>
                </View>
              </View>
            </GlassCard>
          </Animated.View>
          <Animated.View entering={FadeInUp.delay(350).duration(500)} style={s.periodWrap}>
            <PeriodSelector options={PERIOD_OPTIONS} selected={period} onSelect={k => setPeriod(k as Period)} />
          </Animated.View>
        </LinearGradient>

        <Animated.View entering={FadeInUp.delay(400).duration(500)}>
          <SectionHeader title="Last 7 Days" />
          <View style={[s.chartCard, { backgroundColor: theme.card }]}>
            <MiniBarChart data={last7.map(d => ({ label: d.label, value: d.earnings }))} height={130} />
            <View style={s.chartFooter}>
              <Text style={[s.chartFooterText, { color: theme.textSecondary }]}>
                Avg: {formatAmount(last7.reduce((sum, d) => sum + d.earnings, 0) / 7)}/day
              </Text>
            </View>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(500).duration(500)}>
          <SectionHeader title="Quick Actions" />
          <View style={s.actionsRow}>
            <QuickActionCard icon="plus-circle" label="Log Work" color={COLORS.primary} onPress={() => navigation.navigate('AddEntry', {})} theme={theme} />
            <QuickActionCard icon="briefcase-plus" label="Add Job" color={COLORS.success} onPress={() => navigation.navigate('AddEditJob', {})} theme={theme} />
            <QuickActionCard icon="timer-outline" label="Timer" color={COLORS.accent} onPress={() => navigation.navigate('SessionTracker', {})} theme={theme} />
            <QuickActionCard icon="chart-bar" label="Reports" color="#EC4899" onPress={() => navigation.navigate('MonthlyReport', { year: new Date().getFullYear(), month: new Date().getMonth() + 1 })} theme={theme} />
          </View>
        </Animated.View>

        {insights.length > 0 && (
          <Animated.View entering={FadeInUp.delay(600).duration(500)}>
            <SectionHeader title="Smart Insights" />
            <View style={s.insightsList}>
              {insights.map(insight => (
                <View key={insight.id} style={[s.insightCard, { backgroundColor: theme.card }]}>
                  <View style={[s.insightIcon, { backgroundColor: `${insight.color}15` }]}>
                    <Icon name={insight.icon} size={20} color={insight.color} />
                  </View>
                  <View style={s.insightText}>
                    <Text style={[s.insightTitle, { color: theme.text }]}>{insight.title}</Text>
                    <Text style={[s.insightDesc, { color: theme.textSecondary }]} numberOfLines={2}>{insight.description}</Text>
                  </View>
                </View>
              ))}
            </View>
          </Animated.View>
        )}

        {earnings.breakdown.length > 0 && (
          <Animated.View entering={FadeInUp.delay(700).duration(500)}>
            <SectionHeader title="Income Sources" action="See All" onAction={() => navigation.navigate('Jobs' as any)} />
            <View style={s.breakdownList}>
              {earnings.breakdown.slice(0, 4).map((item, i) => (
                <View key={item.jobId || i} style={[s.breakdownCard, { backgroundColor: theme.card }]}>
                  <View style={[s.breakdownDot, { backgroundColor: item.jobColor }]} />
                  <View style={s.breakdownInfo}>
                    <Text style={[s.breakdownName, { color: theme.text }]}>{item.jobName}</Text>
                    <Text style={[s.breakdownMeta, { color: theme.textSecondary }]}>{item.count} entries Â· {item.percentage.toFixed(0)}%</Text>
                  </View>
                  <Text style={[s.breakdownAmount, { color: theme.text }]}>{formatAmount(item.earnings)}</Text>
                </View>
              ))}
            </View>
          </Animated.View>
        )}

        {typeBreakdown.length > 0 && (
          <Animated.View entering={FadeInUp.delay(800).duration(500)}>
            <SectionHeader title="By Income Type" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.typesRow}>
              {typeBreakdown.map(tb => (
                <View key={tb.type} style={[s.typeChip, { backgroundColor: theme.card }]}>
                  <Icon
                    name={INCOME_TYPE_ICONS[tb.type as keyof typeof INCOME_TYPE_ICONS] ?? 'cash'}
                    size={18}
                    color={INCOME_TYPE_COLORS[tb.type as keyof typeof INCOME_TYPE_COLORS] ?? COLORS.primary}
                  />
                  <Text style={[s.typeChipLabel, { color: theme.text }]}>{tb.label}</Text>
                  <Text style={[s.typeChipAmount, { color: theme.primary }]}>{formatAmount(tb.amount, true)}</Text>
                </View>
              ))}
            </ScrollView>
          </Animated.View>
        )}

        <Animated.View entering={FadeInUp.delay(900).duration(500)}>
          <SectionHeader title="Recent Activity" action="View All" onAction={() => navigation.navigate('Calendar')} />
          {recent.length === 0 ? (
            <View style={[s.emptyCard, { backgroundColor: theme.card }]}>
              <Icon name="playlist-plus" size={40} color={theme.textTertiary} />
              <Text style={[s.emptyText, { color: theme.textSecondary }]}>No recent entries</Text>
              <TouchableOpacity onPress={() => navigation.navigate('AddEntry', {})} style={s.emptyBtn}>
                <Text style={s.emptyBtnText}>Log Your First Entry</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={s.recentList}>
              {recent.map(entry => (
                <View key={entry.id} style={[s.recentCard, { backgroundColor: theme.card }]}>
                  <View style={[s.recentDot, { backgroundColor: entry.job?.color ?? COLORS.gray400 }]} />
                  <View style={s.recentInfo}>
                    <Text style={[s.recentJob, { color: theme.text }]}>{entry.job?.name ?? 'Unknown'}</Text>
                    <Text style={[s.recentDate, { color: theme.textSecondary }]}>
                      {format(new Date(entry.date), 'MMM d')} Â· {entry.hours ? `${entry.hours}h` : entry.type}
                    </Text>
                  </View>
                  <Text style={[s.recentAmount, { color: COLORS.success }]}>{formatAmount(entry.earnings)}</Text>
                </View>
              ))}
            </View>
          )}
        </Animated.View>
      </ScrollView>
    </View>
  );
};

const s = StyleSheet.create({
  root: { flex: 1 },
  hero: { paddingHorizontal: 20, paddingBottom: 20, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, overflow: 'hidden' },
  heroCircle: { position: 'absolute', borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.04)' },
  hc1: { width: 250, height: 250, top: -80, right: -60 },
  hc2: { width: 180, height: 180, bottom: -40, left: -40 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  greeting: { fontSize: 22, fontWeight: '700', color: '#FFFFFF' },
  dateText: { fontSize: 13, color: 'rgba(255,255,255,0.6)', marginTop: 2 },
  topActions: { flexDirection: 'row', gap: 8 },
  topBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.1)', justifyContent: 'center', alignItems: 'center' },
  earningsCard: { marginBottom: 16 },
  earningsLabel: { fontSize: 13, color: 'rgba(255,255,255,0.6)', marginBottom: 4 },
  earningsValue: { fontSize: 36, fontWeight: '700', color: '#FFFFFF', marginBottom: 12 },
  statsRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  statItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statText: { fontSize: 12, color: 'rgba(255,255,255,0.6)' },
  statDivider: { width: 1, height: 12, backgroundColor: 'rgba(255,255,255,0.15)' },
  periodWrap: { marginTop: 4 },
  chartCard: { marginHorizontal: 20, borderRadius: 16, padding: 16, elevation: 1 },
  chartFooter: { marginTop: 8, alignItems: 'center' },
  chartFooterText: { fontSize: 12 },
  actionsRow: { flexDirection: 'row', paddingHorizontal: 20, gap: 10 },
  actionCard: { flex: 1, alignItems: 'center', borderRadius: 14, paddingVertical: 14, elevation: 1 },
  actionIcon: { width: 42, height: 42, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  actionLabel: { fontSize: 11, fontWeight: '600' },
  insightsList: { paddingHorizontal: 20, gap: 8 },
  insightCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, padding: 14, gap: 12, elevation: 1 },
  insightIcon: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  insightText: { flex: 1 },
  insightTitle: { fontSize: 14, fontWeight: '600', marginBottom: 2 },
  insightDesc: { fontSize: 12, lineHeight: 16 },
  breakdownList: { paddingHorizontal: 20, gap: 6 },
  breakdownCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, padding: 14, gap: 12, elevation: 1 },
  breakdownDot: { width: 10, height: 10, borderRadius: 5 },
  breakdownInfo: { flex: 1 },
  breakdownName: { fontSize: 14, fontWeight: '600' },
  breakdownMeta: { fontSize: 11, marginTop: 1 },
  breakdownAmount: { fontSize: 15, fontWeight: '700' },
  typesRow: { paddingHorizontal: 20, gap: 10 },
  typeChip: { borderRadius: 12, padding: 12, alignItems: 'center', minWidth: 90, gap: 6, elevation: 1 },
  typeChipLabel: { fontSize: 11, fontWeight: '600' },
  typeChipAmount: { fontSize: 13, fontWeight: '700' },
  recentList: { paddingHorizontal: 20, gap: 6 },
  recentCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, padding: 14, gap: 12, elevation: 1 },
  recentDot: { width: 8, height: 8, borderRadius: 4 },
  recentInfo: { flex: 1 },
  recentJob: { fontSize: 14, fontWeight: '600' },
  recentDate: { fontSize: 11, marginTop: 1 },
  recentAmount: { fontSize: 15, fontWeight: '700' },
  emptyCard: { marginHorizontal: 20, borderRadius: 16, padding: 32, alignItems: 'center', gap: 10, elevation: 1 },
  emptyText: { fontSize: 14 },
  emptyBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10, marginTop: 4 },
  emptyBtnText: { fontSize: 14, fontWeight: '600', color: '#FFF' },
});

