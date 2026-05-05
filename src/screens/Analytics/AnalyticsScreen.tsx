/**
 * AnalyticsScreen â€” Charts, trends, income breakdown using feature stores.
 */
import React, { useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, StatusBar,
} from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { BarChart, PieChart } from 'react-native-gifted-charts';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { format, subMonths } from 'date-fns';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { useJobsStore } from '../../features/jobs/store/jobsStore';
import { useEntriesStore } from '../../features/entries/store/entriesStore';
import { analyticsEngine } from '../../features/analytics/engine/AnalyticsEngine';
import { INCOME_TYPE_LABELS, INCOME_TYPE_ICONS, INCOME_TYPE_COLORS, type IncomeType } from '../../core/types';
import type { MainTabParamList, AppStackParamList } from '../../app/navigation/types';
import { COLORS, GRADIENTS, SPACING, FONT_SIZES, FONT_WEIGHTS, BORDER_RADIUS } from '../../constants/theme';
import { useTheme } from '../../components/ThemeProvider';
import { useCurrency } from '../../core/hooks/useData';
import { GlassCard } from '../../components/common/GlassCard';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Analytics'>,
  NativeStackScreenProps<AppStackParamList>
>;

export const AnalyticsScreen = React.memo<Props>(function AnalyticsScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { formatAmount } = useCurrency();
  const jobs = useJobsStore(s => s.jobs);
  const entries = useEntriesStore(s => s.entries);

  const last6Months = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 6 }, (_, i) => {
      const d = subMonths(now, 5 - i);
      return { year: d.getFullYear(), month: d.getMonth() + 1, label: format(d, 'MMM') };
    });
  }, []);

  const [selectedIdx, setSelectedIdx] = useState(5);
  const sel = last6Months[selectedIdx];

  const report = useMemo(
    () => analyticsEngine.getMonthReport(entries, jobs, sel.year, sel.month),
    [entries, jobs, sel.year, sel.month],
  );

  const monthlyTrendValues = useMemo(
    () => last6Months.map(m => {
      const r = analyticsEngine.getMonthReport(entries, jobs, m.year, m.month);
      return { label: m.label, value: r.summary.totalEarnings };
    }),
    [entries, jobs, last6Months],
  );

  // Separate the selected-index highlight from the underlying data so
  // the heavy computation above only reruns when data actually changes.
  const monthlyTrend = useMemo(
    () => monthlyTrendValues.map((d, i) => ({
      label: d.label,
      value: d.value,
      frontColor: i === selectedIdx ? COLORS.primary : COLORS.gray300,
    })),
    [monthlyTrendValues, selectedIdx],
  );

  const dailyData = useMemo(
    () => report.dailyPoints.map(d => ({
      label: format(new Date(d.date), 'd'),
      value: d.earnings,
      frontColor: d.earnings > 0 ? COLORS.primary : COLORS.gray200,
    })),
    [report.dailyPoints],
  );

  const pieData = useMemo(
    () => report.byJob.map((j, i) => ({
      value: j.earnings,
      color: j.jobColor || COLORS.jobColors?.[i % 10] || COLORS.primary,
      text: j.jobName,
    })),
    [report.byJob],
  );

  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        <LinearGradient
          colors={[...GRADIENTS.hero]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[s.header, { paddingTop: insets.top + 12 }]}>
          <Text style={s.headerTitle}>Analytics</Text>
          <Text style={s.headerSub}>{format(new Date(sel.year, sel.month - 1), 'MMMM yyyy')}</Text>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.monthRow}>
            {last6Months.map((m, i) => {
              const active = i === selectedIdx;
              return (
                <TouchableOpacity
                  key={`${m.year}-${m.month}`}
                  onPress={() => setSelectedIdx(i)}
                  style={[s.monthBtn, active && s.monthBtnActive]}>
                  <Text style={[s.monthLabel, active && s.monthLabelActive]}>{m.label}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </LinearGradient>

        <View style={s.summaryRow}>
          {[
            { icon: 'cash-multiple', label: 'Earned', val: formatAmount(report.summary.totalEarnings), color: COLORS.success },
            { icon: 'clock-outline', label: 'Hours', val: `${report.summary.totalHours.toFixed(1)}h`, color: COLORS.info },
            { icon: 'calendar-check', label: 'Days', val: `${report.summary.totalDays}`, color: COLORS.accent },
            { icon: 'file-document-outline', label: 'Entries', val: `${report.summary.entryCount}`, color: COLORS.secondary },
          ].map((item, i) => (
            <Animated.View key={i} entering={FadeInUp.delay(i * 80).duration(400)} style={[s.summaryCard, { backgroundColor: theme.card }]}>
              <Icon name={item.icon} size={20} color={item.color} />
              <Text style={[s.summaryVal, { color: theme.text }]}>{item.val}</Text>
              <Text style={[s.summaryLabel, { color: theme.textSecondary }]}>{item.label}</Text>
            </Animated.View>
          ))}
        </View>

        <Animated.View entering={FadeInUp.delay(300).duration(400)}>
          <Text style={[s.sectionTitle, { color: theme.text }]}>Monthly Trend</Text>
          <View style={[s.chartCard, { backgroundColor: theme.card }]}>
            <BarChart
              data={monthlyTrend}
              barWidth={28}
              spacing={16}
              noOfSections={4}
              hideRules
              xAxisThickness={0}
              yAxisThickness={0}
              yAxisTextStyle={{ color: theme.textSecondary, fontSize: 10 }}
              xAxisLabelTextStyle={{ color: theme.textSecondary, fontSize: 10 }}
              isAnimated
              height={140}
            />
          </View>
        </Animated.View>

        {dailyData.length > 0 && (
          <Animated.View entering={FadeInUp.delay(400).duration(400)}>
            <Text style={[s.sectionTitle, { color: theme.text }]}>Daily Breakdown</Text>
            <View style={[s.chartCard, { backgroundColor: theme.card }]}>
              <BarChart
                data={dailyData}
                barWidth={8}
                spacing={4}
                noOfSections={4}
                hideRules
                xAxisThickness={0}
                yAxisThickness={0}
                yAxisTextStyle={{ color: theme.textSecondary, fontSize: 9 }}
                xAxisLabelTextStyle={{ color: theme.textSecondary, fontSize: 8 }}
                isAnimated
                height={120}
              />
            </View>
          </Animated.View>
        )}

        {pieData.length > 0 && (
          <Animated.View entering={FadeInUp.delay(500).duration(400)}>
            <Text style={[s.sectionTitle, { color: theme.text }]}>By Source</Text>
            <View style={[s.chartCard, { backgroundColor: theme.card }]}>
              <View style={s.pieWrap}>
                <PieChart data={pieData} radius={70} innerRadius={45} donut />
                <View style={s.pieLegend}>
                  {report.byJob.slice(0, 5).map((j, i) => (
                    <View key={j.jobId} style={s.legendRow}>
                      <View style={[s.legendDot, { backgroundColor: pieData[i]?.color }]} />
                      <Text style={[s.legendName, { color: theme.text }]} numberOfLines={1}>{j.jobName}</Text>
                      <Text style={[s.legendVal, { color: theme.textSecondary }]}>{j.percentage.toFixed(0)}%</Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>
          </Animated.View>
        )}

        <Animated.View entering={FadeInUp.delay(600).duration(400)}>
          <Text style={[s.sectionTitle, { color: theme.text }]}>By Income Type</Text>
          <View style={s.typeList}>
            {report.byType.map(tb => (
              <View key={tb.type} style={[s.typeCard, { backgroundColor: theme.card }]}>
                <Icon
                  name={INCOME_TYPE_ICONS[tb.type] ?? 'cash'}
                  size={20}
                  color={INCOME_TYPE_COLORS[tb.type] ?? COLORS.primary}
                />
                <View style={s.typeInfo}>
                  <View style={s.typeRow}>
                    <Text style={[s.typeName, { color: theme.text }]}>{INCOME_TYPE_LABELS[tb.type] ?? tb.type}</Text>
                    <Text style={[s.typeVal, { color: theme.text }]}>{formatAmount(tb.earnings)}</Text>
                  </View>
                  <View style={[s.typeBar, { backgroundColor: theme.border }]}>
                    <View style={[s.typeBarFill, {
                      width: `${tb.percentage}%`,
                      backgroundColor: INCOME_TYPE_COLORS[tb.type] ?? COLORS.primary,
                    }]} />
                  </View>
                </View>
              </View>
            ))}
          </View>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(700).duration(400)}>
          <Text style={[s.sectionTitle, { color: theme.text }]}>Key Stats</Text>
          <View style={s.keyStats}>
            {[
              { label: 'Avg / Day', val: formatAmount(report.summary.avgPerDay) },
              { label: 'Days Worked', val: `${report.summary.totalDays}` },
              { label: 'Total Hours', val: `${report.summary.totalHours.toFixed(1)}h` },
              { label: 'Total Entries', val: `${report.summary.entryCount}` },
            ].map((kv, i) => (
              <View key={i} style={[s.keyStat, { backgroundColor: theme.card }]}>
                <Text style={[s.keyStatVal, { color: theme.text }]}>{kv.val}</Text>
                <Text style={[s.keyStatLabel, { color: theme.textSecondary }]}>{kv.label}</Text>
              </View>
            ))}
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
};

const s = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: SPACING.xl, paddingBottom: SPACING.lg, borderBottomLeftRadius: BORDER_RADIUS.xl, borderBottomRightRadius: BORDER_RADIUS.xl },
  headerTitle: { fontSize: FONT_SIZES.xxl, fontWeight: FONT_WEIGHTS.bold as any, color: '#FFF' },
  headerSub: { fontSize: FONT_SIZES.sm, color: 'rgba(255,255,255,0.6)', marginTop: 2, marginBottom: SPACING.md },
  monthRow: { gap: SPACING.sm },
  monthBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: BORDER_RADIUS.lg, backgroundColor: 'rgba(255,255,255,0.1)' },
  monthBtnActive: { backgroundColor: 'rgba(255,255,255,0.25)' },
  monthLabel: { fontSize: FONT_SIZES.sm, fontWeight: FONT_WEIGHTS.semibold as any, color: 'rgba(255,255,255,0.6)' },
  monthLabelActive: { color: '#FFF' },
  summaryRow: { flexDirection: 'row', paddingHorizontal: SPACING.xl, marginTop: -SPACING.lg, gap: SPACING.sm },
  summaryCard: { flex: 1, alignItems: 'center', borderRadius: BORDER_RADIUS.lg, paddingVertical: SPACING.md, elevation: 2, gap: 4 },
  summaryVal: { fontSize: FONT_SIZES.md, fontWeight: FONT_WEIGHTS.bold as any },
  summaryLabel: { fontSize: FONT_SIZES.xs },
  sectionTitle: { fontSize: FONT_SIZES.lg, fontWeight: FONT_WEIGHTS.bold as any, paddingHorizontal: SPACING.xl, marginTop: SPACING.xxl, marginBottom: SPACING.md },
  chartCard: { marginHorizontal: SPACING.xl, borderRadius: BORDER_RADIUS.lg, padding: SPACING.lg, elevation: 1 },
  pieWrap: { flexDirection: 'row', alignItems: 'center', gap: SPACING.lg },
  pieLegend: { flex: 1, gap: SPACING.sm },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendName: { flex: 1, fontSize: FONT_SIZES.sm },
  legendVal: { fontSize: FONT_SIZES.sm, fontWeight: FONT_WEIGHTS.semibold as any },
  typeList: { paddingHorizontal: SPACING.xl, gap: SPACING.sm },
  typeCard: { flexDirection: 'row', alignItems: 'center', borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, gap: SPACING.md, elevation: 1 },
  typeInfo: { flex: 1, gap: 4 },
  typeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  typeName: { fontSize: FONT_SIZES.sm, fontWeight: FONT_WEIGHTS.medium as any },
  typeVal: { fontSize: FONT_SIZES.sm, fontWeight: FONT_WEIGHTS.bold as any },
  typeBar: { height: 4, borderRadius: 2, overflow: 'hidden' },
  typeBarFill: { height: '100%', borderRadius: 2 },
  keyStats: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: SPACING.xl, gap: SPACING.sm },
  keyStat: { width: '47%', borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, alignItems: 'center', elevation: 1 },
  keyStatVal: { fontSize: FONT_SIZES.lg, fontWeight: FONT_WEIGHTS.bold as any },
  keyStatLabel: { fontSize: FONT_SIZES.xs, marginTop: 2 },
});
