/**
 * SessionTrackerScreen — Live timer for time-based jobs.
 */
import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Alert,
} from 'react-native';
import Animated, { FadeInUp, ZoomIn } from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { useJobsStore } from '../../features/jobs/store/jobsStore';
import { useEntriesStore } from '../../features/entries/store/entriesStore';
import { useCurrency } from '../../core/hooks/useData';
import type { Job } from '../../core/types';
import type { AppStackParamList } from '../../app/navigation/types';
import { COLORS, GRADIENTS } from '../../constants/theme';
import { useTheme } from '../../components/ThemeProvider';
import { format } from 'date-fns';

type Props = NativeStackScreenProps<AppStackParamList, 'SessionTracker'>;

// Pure utility — defined outside component so it is never recreated
function formatTime(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const SessionTrackerScreen = React.memo<Props>(function SessionTrackerScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { formatAmount, currencySymbol } = useCurrency();

  const jobs = useJobsStore(s => s.jobs);
  const addEntry = useEntriesStore(s => s.addEntry);
  const activeJobs = useMemo(() => jobs.filter(j => j.isActive && !j.deletedAt), [jobs]);

  const [selectedJob, setSelectedJob] = useState<Job | null>(
    route.params?.jobId ? activeJobs.find(j => j.id === route.params?.jobId) ?? null : activeJobs[0] ?? null,
  );

  const [isRunning, setIsRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0); // seconds
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const hours = elapsed / 3600;
  const hourlyRate = useMemo(() => {
    if (!selectedJob) return 0;
    const rule = selectedJob.rules.find(r => r.type === 'hourly') ?? selectedJob.rules[0];
    return rule?.baseRate ?? 0;
  }, [selectedJob]);

  const estimatedEarnings = hours * hourlyRate;

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => setElapsed(p => p + 1), 1000);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isRunning]);

  const handleStart = () => setIsRunning(true);
  const handlePause = () => setIsRunning(false);

  const handleStop = () => {
    setIsRunning(false);
    if (elapsed < 60 || !selectedJob) {
      setElapsed(0);
      return;
    }
    Alert.alert(
      'Save Session?',
      `${formatTime(elapsed)} · ${formatAmount(estimatedEarnings)}`,
      [
        { text: 'Discard', style: 'destructive', onPress: () => setElapsed(0) },
        {
          text: 'Save',
          onPress: async () => {
            const rule = selectedJob.rules.find(r => r.type === 'hourly') ?? selectedJob.rules[0];
            await addEntry(selectedJob, {
              jobId: selectedJob.id,
              date: format(new Date(), 'yyyy-MM-dd'),
              type: rule?.type ?? 'hourly',
              hours: parseFloat(hours.toFixed(2)),
              notes: `Timer session: ${formatTime(elapsed)}`,
            });
            setElapsed(0);
            navigation.goBack();
          },
        },
      ],
    );
  };

  const handleReset = () => {
    setIsRunning(false);
    setElapsed(0);
  };

  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>
      <LinearGradient
        colors={[...GRADIENTS.hero]}
        style={[s.header, { paddingTop: insets.top + 12 }]}>
        <View style={s.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Icon name="arrow-left" size={24} color="#FFF" />
          </TouchableOpacity>
          <Text style={s.headerTitle}>Session Timer</Text>
          <View style={{ width: 24 }} />
        </View>
      </LinearGradient>

      <View style={s.content}>
        {/* Job selector */}
        <Animated.View entering={FadeInUp.duration(400)} style={s.jobRow}>
          {activeJobs.slice(0, 5).map(job => {
            const active = selectedJob?.id === job.id;
            return (
              <TouchableOpacity key={job.id} onPress={() => !isRunning && setSelectedJob(job)}
                style={[s.jobChip, { borderColor: active ? job.color : theme.border, backgroundColor: active ? `${job.color}15` : theme.card }]}>
                <View style={[s.jobDot, { backgroundColor: job.color }]} />
                <Text style={[s.jobText, { color: active ? theme.text : theme.textSecondary }]} numberOfLines={1}>{job.name}</Text>
              </TouchableOpacity>
            );
          })}
        </Animated.View>

        {/* Timer display */}
        <Animated.View entering={ZoomIn.delay(200).duration(500)} style={s.timerWrap}>
          <View style={[s.timerCircle, { borderColor: isRunning ? COLORS.primary : theme.border }]}>
            <Text style={[s.timerText, { color: theme.text }]}>{formatTime(elapsed)}</Text>
            <Text style={[s.timerEarnings, { color: COLORS.primary }]}>{currencySymbol}{estimatedEarnings.toFixed(0)}</Text>
            <Text style={[s.timerRate, { color: theme.textSecondary }]}>{currencySymbol}{hourlyRate}/hr</Text>
          </View>
        </Animated.View>

        {/* Controls */}
        <Animated.View entering={FadeInUp.delay(400).duration(400)} style={s.controls}>
          {!isRunning && elapsed === 0 ? (
            <TouchableOpacity onPress={handleStart} activeOpacity={0.8}>
              <LinearGradient colors={['#10B981', '#059669']} style={s.mainBtn}>
                <Icon name="play" size={32} color="#FFF" />
              </LinearGradient>
            </TouchableOpacity>
          ) : isRunning ? (
            <View style={s.runningControls}>
              <TouchableOpacity onPress={handlePause} style={[s.ctrlBtn, { backgroundColor: '#F59E0B' }]}>
                <Icon name="pause" size={24} color="#FFF" />
              </TouchableOpacity>
              <TouchableOpacity onPress={handleStop} activeOpacity={0.8}>
                <LinearGradient colors={['#EF4444', '#DC2626']} style={s.mainBtn}>
                  <Icon name="stop" size={32} color="#FFF" />
                </LinearGradient>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleReset} style={[s.ctrlBtn, { backgroundColor: theme.inputBackground }]}>
                <Icon name="refresh" size={24} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={s.runningControls}>
              <TouchableOpacity onPress={handleReset} style={[s.ctrlBtn, { backgroundColor: theme.inputBackground }]}>
                <Icon name="refresh" size={24} color={theme.textSecondary} />
              </TouchableOpacity>
              <TouchableOpacity onPress={handleStart} activeOpacity={0.8}>
                <LinearGradient colors={['#10B981', '#059669']} style={s.mainBtn}>
                  <Icon name="play" size={32} color="#FFF" />
                </LinearGradient>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleStop} style={[s.ctrlBtn, { backgroundColor: COLORS.error }]}>
                <Icon name="content-save" size={24} color="#FFF" />
              </TouchableOpacity>
            </View>
          )}
        </Animated.View>
      </View>
    </View>
  );
};

const s = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 16, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#FFF' },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  jobRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginBottom: 40 },
  jobChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1.5 },
  jobDot: { width: 8, height: 8, borderRadius: 4 },
  jobText: { fontSize: 12, fontWeight: '600', maxWidth: 80 },
  timerWrap: { marginBottom: 50 },
  timerCircle: { width: 240, height: 240, borderRadius: 120, borderWidth: 4, justifyContent: 'center', alignItems: 'center' },
  timerText: { fontSize: 40, fontWeight: '700', fontVariant: ['tabular-nums'] },
  timerEarnings: { fontSize: 24, fontWeight: '700', marginTop: 8 },
  timerRate: { fontSize: 13, marginTop: 4 },
  controls: { alignItems: 'center' },
  runningControls: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  mainBtn: { width: 72, height: 72, borderRadius: 36, justifyContent: 'center', alignItems: 'center', elevation: 4 },
  ctrlBtn: { width: 52, height: 52, borderRadius: 26, justifyContent: 'center', alignItems: 'center' },
});
