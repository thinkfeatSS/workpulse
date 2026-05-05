/**
 * ReportsScreen — Monthly report with share functionality.
 */
import React, { useMemo, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Share,
} from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { BarChart } from 'react-native-gifted-charts';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  startOfMonth, endOfMonth, eachDayOfInterval, format, parseISO, isWithinInterval,
} from 'date-fns';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { useJobsStore } from '../../features/jobs/store/jobsStore';
import { useEntriesStore } from '../../features/entries/store/entriesStore';
import { useCurrency } from '../../core/hooks/useData';
import { INCOME_TYPE_LABELS, INCOME_TYPE_COLORS } from '../../core/types';
import type { AppStackParamList } from '../../app/navigation/types';
import { COLORS, GRADIENTS } from '../../constants/theme';
import { useTheme } from '../../components/ThemeProvider';

type Props = NativeStackScreenProps<AppStackParamList, 'MonthlyReport'>;

const MONTHS = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// Defined outside component — stable reference, never recreated
const SUMMARY_META = [
  { icon: 'cash', label: 'Total', color: '#10B981' },
  { icon: 'clock-outline', label: 'Hours', color: '#6366F1' },
  { icon: 'calendar-check', label: 'Days', color: '#F59E0B' },
  { icon: 'counter', label: 'Entries', color: '#EC4899' },
] as const;

export const ReportsScreen = React.memo<Props>(function ReportsScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { formatAmount, currencySymbol } = useCurrency();
  const { year, month } = route.params;

  const jobs = useJobsStore(s => s.jobs);
  const entries = useEntriesStore(s => s.entries);

  const { monthStart, monthEnd } = useMemo(
    () => {
      const ms = startOfMonth(new Date(year, month - 1));
      return { monthStart: ms, monthEnd: endOfMonth(ms) };
    },
    [year, month],
  );

  const monthEntries = useMemo(
    () => entries.filter(e => !e.deletedAt && isWithinInterval(parseISO(e.date), { start: monthStart, end: monthEnd })),
    [entries, monthStart, monthEnd],
  );

  const { total, hours, daysWorked } = useMemo(() => ({
    total: monthEntries.reduce((s, e) => s + e.earnings, 0),
    hours: monthEntries.reduce((s, e) => s + (e.hours ?? 0), 0),
    daysWorked: new Set(monthEntries.map(e => e.date)).size,
  }), [monthEntries]);

  // Daily bar data
  const dailyData = useMemo(() => {
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
    return days.map(d => {
      const ds = format(d, 'yyyy-MM-dd');
      const dayTotal = monthEntries.filter(e => e.date === ds).reduce((s, e) => s + e.earnings, 0);
      return {
        value: dayTotal,
        label: d.getDate() % 5 === 0 ? String(d.getDate()) : '',
        frontColor: dayTotal > 0 ? COLORS.primary : `${COLORS.primary}20`,
      };
    });
  }, [monthEntries, monthStart, monthEnd]);

  // Job breakdown
  const jobBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of monthEntries) map.set(e.jobId, (map.get(e.jobId) ?? 0) + e.earnings);
    return Array.from(map.entries())
      .map(([id, amt]) => {
        const job = jobs.find(j => j.id === id);
        return { name: job?.name ?? 'Unknown', color: job?.color ?? COLORS.gray400, amount: amt };
      })
      .sort((a, b) => b.amount - a.amount);
  }, [monthEntries, jobs]);

  const handleShare = useCallback(async () => {
    const lines = [
      `📊 ${MONTHS[month]} ${year} Report`,
      `Total: ${formatAmount(total)}`,
      `Hours: ${hours.toFixed(1)}h`,
      `Days Worked: ${daysWorked}`,
      '',
      'Breakdown:',
      ...jobBreakdown.map(j => `  ${j.name}: ${formatAmount(j.amount)}`),
    ];
    await Share.share({ message: lines.join('\n') });
  }, [month, year, total, hours, daysWorked, jobBreakdown, formatAmount]);

  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>
      <LinearGradient
        colors={[...GRADIENTS.hero]}
        style={[s.header, { paddingTop: insets.top + 12 }]}>
        <View style={s.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Icon name="arrow-left" size={24} color="#FFF" />
          </TouchableOpacity>
          <Text style={s.headerTitle}>{MONTHS[month]} {year}</Text>
          <TouchableOpacity onPress={handleShare}>
            <Icon name="share-variant" size={22} color="rgba(255,255,255,0.8)" />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
        {/* Summary */}
        <Animated.View entering={FadeInUp.duration(400)} style={s.section}>
          <View style={s.statsRow}>
            {[formatAmount(total), `${hours.toFixed(1)}h`, String(daysWorked), String(monthEntries.length)].map((val, i) => (
              <View key={SUMMARY_META[i].label} style={[s.statCard, { backgroundColor: theme.card }]}>
                <Icon name={SUMMARY_META[i].icon} size={20} color={SUMMARY_META[i].color} />
                <Text style={[s.statValue, { color: theme.text }]}>{val}</Text>
                <Text style={[s.statLabel, { color: theme.textSecondary }]}>{SUMMARY_META[i].label}</Text>
              </View>
            ))}
          </View>
        </Animated.View>

        {/* Daily chart */}
        <Animated.View entering={FadeInUp.delay(200).duration(400)} style={s.section}>
          <Text style={[s.sectionTitle, { color: theme.text }]}>Daily Earnings</Text>
          <View style={[s.chartCard, { backgroundColor: theme.card }]}>
            <BarChart
              data={dailyData}
              barWidth={6}
              barBorderRadius={3}
              spacing={3}
              noOfSections={4}
              yAxisTextStyle={{ color: theme.textTertiary, fontSize: 9 }}
              xAxisLabelTextStyle={{ color: theme.textTertiary, fontSize: 8 }}
              hideRules
              yAxisColor="transparent"
              xAxisColor="transparent"
              isAnimated
              height={120}
            />
          </View>
        </Animated.View>

        {/* Job breakdown */}
        <Animated.View entering={FadeInUp.delay(300).duration(400)} style={s.section}>
          <Text style={[s.sectionTitle, { color: theme.text }]}>By Source</Text>
          {jobBreakdown.map((jb, i) => (
            <View key={jb.name + i} style={[s.breakdownCard, { backgroundColor: theme.card }]}>
              <View style={[s.breakdownDot, { backgroundColor: jb.color }]} />
              <Text style={[s.breakdownName, { color: theme.text }]}>{jb.name}</Text>
              <Text style={[s.breakdownAmt, { color: theme.text }]}>{formatAmount(jb.amount)}</Text>
            </View>
          ))}
        </Animated.View>
      </ScrollView>
    </View>
  );
};

const s = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 16, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#FFF' },
  section: { paddingHorizontal: 20, marginTop: 20 },
  sectionTitle: { fontSize: 18, fontWeight: '700', marginBottom: 12 },
  statsRow: { flexDirection: 'row', gap: 10 },
  statCard: { flex: 1, borderRadius: 14, padding: 14, alignItems: 'center', gap: 6, elevation: 1 },
  statValue: { fontSize: 16, fontWeight: '700' },
  statLabel: { fontSize: 11 },
  chartCard: { borderRadius: 16, padding: 16, elevation: 1, overflow: 'hidden' },
  breakdownCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, padding: 14, gap: 12, marginBottom: 8, elevation: 1 },
  breakdownDot: { width: 10, height: 10, borderRadius: 5 },
  breakdownName: { flex: 1, fontSize: 14, fontWeight: '600' },
  breakdownAmt: { fontSize: 15, fontWeight: '700' },
});
