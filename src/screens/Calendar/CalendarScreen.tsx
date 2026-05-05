/**
 * CalendarScreen â€” Calendar with dot markers per entry.
 */
import React, { useMemo, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, StatusBar } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import { Calendar as RNCalendar } from 'react-native-calendars';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { format } from 'date-fns';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { useJobsStore } from '../../features/jobs/store/jobsStore';
import { useEntriesStore } from '../../features/entries/store/entriesStore';
import { COLORS, GRADIENTS, SPACING, FONT_SIZES, FONT_WEIGHTS, BORDER_RADIUS } from '../../constants/theme';
import { useTheme } from '../../components/ThemeProvider';
import { useCurrency } from '../../core/hooks/useData';
import type { AppStackParamList } from '../../app/navigation/types';

type Props = NativeStackScreenProps<AppStackParamList, 'Calendar'>;

export const CalendarScreen = React.memo<Props>(function CalendarScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { formatAmount } = useCurrency();
  const jobs = useJobsStore(s => s.jobs);
  const entries = useEntriesStore(s => s.entries);
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  const markedDates = useMemo(() => {
    const marks: Record<string, any> = {};
    const jobColorMap = new Map(jobs.map(j => [j.id, j.color]));

    for (const e of entries) {
      if (!marks[e.date]) {
        marks[e.date] = { dots: [], marked: true };
      }
      const color = jobColorMap.get(e.jobId) || COLORS.gray400;
      if (!marks[e.date].dots.some((d: any) => d.color === color)) {
        marks[e.date].dots.push({ key: e.jobId, color });
      }
    }
    if (marks[selectedDate]) {
      marks[selectedDate] = { ...marks[selectedDate], selected: true, selectedColor: COLORS.primary };
    } else {
      marks[selectedDate] = { selected: true, selectedColor: COLORS.primary, dots: [] };
    }
    return marks;
  }, [entries, jobs, selectedDate]);

  const dayEntries = useMemo(() => {
    return entries
      .filter(e => e.date === selectedDate)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [entries, selectedDate]);

  const dayTotal = useMemo(() => dayEntries.reduce((s, e) => s + e.earnings, 0), [dayEntries]);

  const getJob = useCallback(
    (jobId: string) => jobs.find(j => j.id === jobId),
    [jobs],
  );

  const renderEntry = useCallback(({ item, index }: { item: typeof entries[0]; index: number }) => {
    const job = getJob(item.jobId);
    return (
      <Animated.View entering={FadeInUp.delay(index * 50).duration(300)}>
        <View style={[s.logCard, { backgroundColor: theme.card }]}>
          <View style={[s.logDot, { backgroundColor: job?.color ?? COLORS.gray400 }]} />
          <View style={s.logInfo}>
            <Text style={[s.logJob, { color: theme.text }]}>{job?.name ?? 'Unknown'}</Text>
            <Text style={[s.logMeta, { color: theme.textSecondary }]}>
              {item.hours ? `${item.hours}h` : item.type}
              {item.notes ? ` · ${item.notes}` : ''}
            </Text>
          </View>
          <Text style={[s.logAmount, { color: COLORS.success }]}>{formatAmount(item.earnings)}</Text>
        </View>
      </Animated.View>
    );
  }, [getJob, theme, formatAmount]);

  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />
      <LinearGradient
        colors={[...GRADIENTS.hero]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[s.header, { paddingTop: insets.top + 12 }]}>
        <Text style={s.headerTitle}>Calendar</Text>
      </LinearGradient>

      <View style={[s.calendarWrap, { backgroundColor: theme.card }]}>
        <RNCalendar
          onDayPress={(day: any) => setSelectedDate(day.dateString)}
          markingType="multi-dot"
          markedDates={markedDates}
          theme={{
            backgroundColor: 'transparent',
            calendarBackground: 'transparent',
            textSectionTitleColor: theme.textSecondary,
            todayTextColor: COLORS.primary,
            dayTextColor: theme.text,
            monthTextColor: theme.text,
            textMonthFontWeight: '700',
            arrowColor: COLORS.primary,
          }}
        />
      </View>

      <View style={s.dayHeader}>
        <Text style={[s.dayTitle, { color: theme.text }]}>{format(new Date(selectedDate), 'EEEE, MMM d')}</Text>
        {dayTotal > 0 && (
          <Text style={[s.dayTotal, { color: COLORS.success }]}>{formatAmount(dayTotal)}</Text>
        )}
      </View>

      <FlatList
        data={dayEntries}
        keyExtractor={item => item.id}
        renderItem={renderEntry}
        contentContainerStyle={s.listContent}
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={5}
        removeClippedSubviews
        ListEmptyComponent={
          <View style={s.emptyWrap}>
            <Icon name="calendar-blank-outline" size={40} color={theme.textTertiary} />
            <Text style={[s.emptyText, { color: theme.textSecondary }]}>No entries on this day</Text>
          </View>
        }
      />
    </View>
  );
};

const s = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: SPACING.xl, paddingBottom: SPACING.lg },
  headerTitle: { fontSize: FONT_SIZES.xxl, fontWeight: FONT_WEIGHTS.bold as any, color: '#FFF' },
  calendarWrap: { marginHorizontal: SPACING.lg, marginTop: -SPACING.sm, borderRadius: BORDER_RADIUS.xl, padding: SPACING.sm, elevation: 2 },
  dayHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: SPACING.xl, marginTop: SPACING.lg, marginBottom: SPACING.sm },
  dayTitle: { fontSize: FONT_SIZES.lg, fontWeight: FONT_WEIGHTS.bold as any },
  dayTotal: { fontSize: FONT_SIZES.lg, fontWeight: FONT_WEIGHTS.bold as any },
  listContent: { paddingHorizontal: SPACING.xl, paddingBottom: 100 },
  logCard: { flexDirection: 'row', alignItems: 'center', borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, gap: SPACING.md, marginBottom: SPACING.sm, elevation: 1 },
  logDot: { width: 10, height: 10, borderRadius: 5 },
  logInfo: { flex: 1 },
  logJob: { fontSize: FONT_SIZES.md, fontWeight: FONT_WEIGHTS.semibold as any },
  logMeta: { fontSize: FONT_SIZES.xs, marginTop: 2 },
  logAmount: { fontSize: FONT_SIZES.md, fontWeight: FONT_WEIGHTS.bold as any },
  emptyWrap: { alignItems: 'center', paddingTop: 40, gap: SPACING.sm },
  emptyText: { fontSize: FONT_SIZES.md },
});
