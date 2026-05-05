/**
 * AddWorkLogScreen (AddIncomeScreen) — Log daily work entries.
 * Dynamic form fields based on selected job's income type.
 * React Hook Form + Zod + Rule Engine auto-calculation.
 */
import React, { useMemo, useState, useCallback } from 'react';
import {
  View, Text, TextInput, StyleSheet, TouchableOpacity,
  ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { format } from 'date-fns';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { useJobsStore } from '../../features/jobs/store/jobsStore';
import { useEntriesStore } from '../../features/entries/store/entriesStore';
import { useSettingsStore } from '../../features/settings/store/settingsStore';
import { ruleEngine } from '../../features/entries/rule-engine/RuleEngine';
import { workLogSchema, type WorkLogFormData } from '../../core/validation/schemas';
import {
  INCOME_TYPE_LABELS, INCOME_TYPE_ICONS, INCOME_TYPE_COLORS,
} from '../../core/types';
import type { Job, IncomeRule } from '../../core/types';
import type { AppStackParamList } from '../../app/navigation/types';
import { COLORS, GRADIENTS } from '../../constants/theme';
import { useTheme } from '../../components/ThemeProvider';

type Props = NativeStackScreenProps<AppStackParamList, 'AddEntry'>;

export const AddIncomeScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { currencySymbol } = useSettingsStore();

  const jobs = useJobsStore(s => s.jobs);
  const addEntry = useEntriesStore(s => s.addEntry);
  const activeJobs = useMemo(() => jobs.filter(j => j.isActive && !j.deletedAt), [jobs]);

  const [selectedJob, setSelectedJob] = useState<Job | null>(
    route.params?.jobId ? activeJobs.find(j => j.id === route.params?.jobId) ?? null : null,
  );
  const [selectedRule, setSelectedRule] = useState<IncomeRule | null>(null);

  const { control, handleSubmit, formState: { errors }, watch, setValue, reset } = useForm<WorkLogFormData>({
    resolver: zodResolver(workLogSchema),
    defaultValues: {
      jobId: route.params?.jobId ?? '',
      date: format(new Date(), 'yyyy-MM-dd'),
      hours: undefined,
      taskCount: undefined,
      studentCount: undefined,
      baseAmount: undefined,
      commissionRate: undefined,
      quantity: undefined,
      unitValue: undefined,
      isFullDay: false,
      notes: '',
    },
  });

  const watchFields = watch();

  // Auto-select rule when job changes
  const handleSelectJob = useCallback((job: Job) => {
    setSelectedJob(job);
    setValue('jobId', job.id);
    const defaultRule = job.rules.find(r => r.id === job.defaultRuleId) ?? job.rules[0];
    setSelectedRule(defaultRule ?? null);
    setValue('ruleId', defaultRule?.id);
  // Watch only the fields needed for the earnings preview — not the whole form.
  // This prevents a re-render on every keystroke in unrelated fields (e.g. date, notes).
  const [
    wHours, wTaskCount, wStudentCount, wBaseAmount,
    wCommissionRate, wQuantity, wUnitValue, wIsFullDay,
    wRegularHours, wOvertimeHours,
  ] = watch([
    'hours', 'taskCount', 'studentCount', 'baseAmount',
    'commissionRate', 'quantity', 'unitValue', 'isFullDay',
    'regularHours', 'overtimeHours',
  ]);

  // Live earnings preview
  const previewEarnings = useMemo(() => {
    if (!selectedJob || !selectedRule) return 0;
    try {
      return ruleEngine.calculateWithRule(selectedRule, {
        hours: wHours,
        taskCount: wTaskCount,
        studentCount: wStudentCount,
        baseAmount: wBaseAmount,
        commissionRate: wCommissionRate,
        quantity: wQuantity,
        unitValue: wUnitValue ?? selectedRule.baseRate,
        isFullDay: wIsFullDay,
        regularHours: wRegularHours,
        overtimeHours: wOvertimeHours,
      });
    } catch { return 0; }
  }, [selectedJob, selectedRule, wHours, wTaskCount, wStudentCount, wBaseAmount, wCommissionRate, wQuantity, wUnitValue, wIsFullDay, wRegularHours, wOvertimeHours]);

  const onSubmit = async (data: WorkLogFormData) => {
    if (!selectedJob) return;

    const earnings = data.earningsOverride ?? previewEarnings;
    await addEntry(selectedJob, {
      jobId: selectedJob.id,
      date: data.date,
      type: selectedRule?.type ?? selectedJob.rules[0]?.type ?? 'hourly',
      hours: data.hours,
      taskCount: data.taskCount,
      studentCount: data.studentCount,
      baseAmount: data.baseAmount,
      commissionRate: data.commissionRate,
      quantity: data.quantity,
      unitValue: data.unitValue,
      isFullDay: data.isFullDay,
      regularHours: data.regularHours,
      overtimeHours: data.overtimeHours,
      notes: data.notes,
    });

    navigation.goBack();
  };

  const ruleType = selectedRule?.type;

  return (
    <KeyboardAvoidingView style={[s.root, { backgroundColor: theme.background }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[s.scroll, { paddingBottom: insets.bottom + 100 }]}
        keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

        {/* ── Header ────────────────────────────────────────────────── */}
        <LinearGradient
          colors={[...GRADIENTS.hero]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[s.header, { paddingTop: insets.top + 12 }]}>
          <View style={s.heroCircle} />
          <View style={s.headerRow}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Icon name="arrow-left" size={24} color="#FFF" />
            </TouchableOpacity>
            <Text style={s.headerTitle}>Log Work</Text>
            <View style={{ width: 24 }} />
          </View>

          {/* Earnings Preview */}
          <View style={s.previewWrap}>
            <Text style={s.previewLabel}>Estimated Earnings</Text>
            <Text style={s.previewAmount}>{currencySymbol}{previewEarnings.toLocaleString('en-US', { maximumFractionDigits: 0 })}</Text>
          </View>
        </LinearGradient>

        {/* ── Job Selector ──────────────────────────────────────────── */}
        <Animated.View entering={FadeInUp.duration(500)} style={s.section}>
          <Text style={[s.sectionTitle, { color: theme.text }]}>Select Job</Text>
          {errors.jobId && <Text style={s.errText}>{errors.jobId.message}</Text>}
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={s.jobsRow}>
              {activeJobs.map(job => {
                const active = selectedJob?.id === job.id;
                return (
                  <TouchableOpacity key={job.id} onPress={() => handleSelectJob(job)}
                    style={[s.jobChip, { borderColor: active ? job.color : theme.border, backgroundColor: active ? `${job.color}15` : theme.card }]}
                    activeOpacity={0.7}>
                    <View style={[s.jobDot, { backgroundColor: job.color }]} />
                    <Text style={[s.jobChipText, { color: active ? theme.text : theme.textSecondary }]}>{job.name}</Text>
                    {active && <Icon name="check-circle" size={16} color={job.color} />}
                  </TouchableOpacity>
                );
              })}
              <TouchableOpacity onPress={() => navigation.navigate('AddEditJob', {})}
                style={[s.jobChip, { borderColor: theme.border, borderStyle: 'dashed' }]}>
                <Icon name="plus" size={16} color={theme.textTertiary} />
                <Text style={[s.jobChipText, { color: theme.textTertiary }]}>Add Job</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </Animated.View>

        {/* ── Rule Selector (if job has multiple rules) ──────────────── */}
        {selectedJob && selectedJob.rules.length > 1 && (
          <Animated.View entering={FadeInUp.delay(100).duration(400)} style={s.section}>
            <Text style={[s.sectionTitle, { color: theme.text }]}>Income Rule</Text>
            <View style={s.rulesRow}>
              {selectedJob.rules.map(rule => {
                const active = selectedRule?.id === rule.id;
                const typeColor = INCOME_TYPE_COLORS[rule.type] ?? COLORS.primary;
                return (
                  <TouchableOpacity key={rule.id} onPress={() => setSelectedRule(rule)}
                    style={[s.ruleChip, { borderColor: active ? typeColor : theme.border, backgroundColor: active ? `${typeColor}15` : theme.card }]}>
                    <Icon name={INCOME_TYPE_ICONS[rule.type]} size={16} color={active ? typeColor : theme.textTertiary} />
                    <Text style={[s.ruleChipText, { color: active ? theme.text : theme.textSecondary }]}>{rule.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Animated.View>
        )}

        {/* ── Date ──────────────────────────────────────────────────── */}
        <Animated.View entering={FadeInUp.delay(150).duration(400)} style={s.section}>
          <FormField label="Date" error={errors.date?.message} theme={theme}>
            <Controller control={control} name="date"
              render={({ field: { onChange, value } }) => (
                <View style={[s.inputRow, { backgroundColor: theme.inputBackground }]}>
                  <Icon name="calendar" size={20} color={theme.textTertiary} />
                  <TextInput style={[s.input, { color: theme.text }]}
                    value={value} onChangeText={onChange}
                    placeholder="YYYY-MM-DD" placeholderTextColor={theme.textTertiary} />
                </View>
              )}
            />
          </FormField>
        </Animated.View>

        {/* ── Dynamic Fields Based on Rule Type ──────────────────────── */}
        {selectedRule && (
          <Animated.View entering={FadeInUp.delay(200).duration(400)} style={s.section}>
            <Text style={[s.sectionTitle, { color: theme.text }]}>
              <Icon name={INCOME_TYPE_ICONS[ruleType!] ?? 'cash'} size={18} color={INCOME_TYPE_COLORS[ruleType!]} />{' '}
              {INCOME_TYPE_LABELS[ruleType!]} Details
            </Text>

            {/* Hourly / Overtime */}
            {(ruleType === 'hourly' || ruleType === 'overtime') && (
              <>
                <FormField label="Hours Worked" theme={theme}>
                  <Controller control={control} name="hours"
                    render={({ field: { onChange, value } }) => (
                      <NumericInput value={value} onChange={onChange} placeholder="0" theme={theme} suffix="hrs" />
                    )}
                  />
                </FormField>
                {ruleType === 'overtime' && (
                  <>
                    <FormField label="Regular Hours" theme={theme}>
                      <Controller control={control} name="regularHours"
                        render={({ field: { onChange, value } }) => (
                          <NumericInput value={value} onChange={onChange} placeholder="0" theme={theme} suffix="hrs" />
                        )}
                      />
                    </FormField>
                    <FormField label="Overtime Hours" theme={theme}>
                      <Controller control={control} name="overtimeHours"
                        render={({ field: { onChange, value } }) => (
                          <NumericInput value={value} onChange={onChange} placeholder="0" theme={theme} suffix="hrs" />
                        )}
                      />
                    </FormField>
                  </>
                )}
              </>
            )}

            {/* Daily */}
            {ruleType === 'daily' && (
              <FormField label="Full Day?" theme={theme}>
                <Controller control={control} name="isFullDay"
                  render={({ field: { onChange, value } }) => (
                    <View style={s.toggleRow}>
                      {[true, false].map(v => (
                        <TouchableOpacity key={String(v)} onPress={() => onChange(v)}
                          style={[s.toggleBtn, { backgroundColor: value === v ? COLORS.primary : theme.inputBackground }]}>
                          <Text style={{ color: value === v ? '#FFF' : theme.textSecondary, fontWeight: '600', fontSize: 14 }}>
                            {v ? 'Full Day' : 'Half Day'}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                />
              </FormField>
            )}

            {/* Per Task */}
            {ruleType === 'per_task' && (
              <>
                <FormField label="Tasks Completed" theme={theme}>
                  <Controller control={control} name="taskCount"
                    render={({ field: { onChange, value } }) => (
                      <NumericInput value={value} onChange={onChange} placeholder="0" theme={theme} suffix="tasks" />
                    )}
                  />
                </FormField>
                <FormField label={`Rate per Task (${currencySymbol})`} theme={theme}>
                  <Controller control={control} name="unitValue"
                    render={({ field: { onChange, value } }) => (
                      <NumericInput value={value} onChange={onChange} placeholder={String(selectedRule.baseRate)} theme={theme} />
                    )}
                  />
                </FormField>
              </>
            )}

            {/* Per Student */}
            {ruleType === 'per_student' && (
              <FormField label="Number of Students" theme={theme}>
                <Controller control={control} name="studentCount"
                  render={({ field: { onChange, value } }) => (
                    <NumericInput value={value} onChange={onChange} placeholder="0" theme={theme} suffix="students" />
                  )}
                />
              </FormField>
            )}

            {/* Commission */}
            {ruleType === 'commission' && (
              <>
                <FormField label={`Base Amount (${currencySymbol})`} theme={theme}>
                  <Controller control={control} name="baseAmount"
                    render={({ field: { onChange, value } }) => (
                      <NumericInput value={value} onChange={onChange} placeholder="0" theme={theme} />
                    )}
                  />
                </FormField>
                <FormField label="Commission Rate %" theme={theme}>
                  <Controller control={control} name="commissionRate"
                    render={({ field: { onChange, value } }) => (
                      <NumericInput value={value} onChange={onChange} placeholder={String(selectedRule.baseRate)} theme={theme} suffix="%" />
                    )}
                  />
                </FormField>
              </>
            )}

            {/* Salary / Bonus */}
            {(ruleType === 'salary' || ruleType === 'bonus') && (
              <FormField label={`Amount (${currencySymbol})`} theme={theme}>
                <Controller control={control} name="baseAmount"
                  render={({ field: { onChange, value } }) => (
                    <NumericInput value={value} onChange={onChange} placeholder={String(selectedRule.baseRate)} theme={theme} />
                  )}
                />
              </FormField>
            )}
          </Animated.View>
        )}

        {/* ── Notes ─────────────────────────────────────────────────── */}
        <Animated.View entering={FadeInUp.delay(300).duration(400)} style={s.section}>
          <FormField label="Notes (optional)" theme={theme}>
            <Controller control={control} name="notes"
              render={({ field: { onChange, value } }) => (
                <TextInput style={[s.inputLarge, { backgroundColor: theme.inputBackground, color: theme.text }]}
                  value={value ?? ''} onChangeText={onChange}
                  placeholder="What did you work on?" placeholderTextColor={theme.textTertiary}
                  multiline numberOfLines={3} textAlignVertical="top" />
              )}
            />
          </FormField>
        </Animated.View>
      </ScrollView>

      {/* ── Submit ──────────────────────────────────────────────────── */}
      <View style={[s.bottomBar, { paddingBottom: insets.bottom + 12, backgroundColor: theme.background }]}>
        <TouchableOpacity onPress={handleSubmit(onSubmit)} activeOpacity={0.8} style={{ flex: 1 }}>
          <LinearGradient colors={['#6366F1', '#8B5CF6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.saveBtn}>
            <Icon name="check" size={20} color="#FFF" />
            <Text style={s.saveText}>Save Entry · {currencySymbol}{previewEarnings.toLocaleString('en-US', { maximumFractionDigits: 0 })}</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

/* ── Helper Components ──────────────────────────────────────────────────────── */

const FormField = React.memo<{ label: string; error?: string; theme: any; children: React.ReactNode }>(({ label, error, theme, children }) => (
  <View style={s.fieldWrap}>
    <Text style={[s.label, { color: theme.textSecondary }]}>{label}</Text>
    {children}
    {error && <Text style={s.errText}>{error}</Text>}
  </View>
));

const NumericInput = React.memo<{
  value: number | undefined;
  onChange: (v: number | undefined) => void;
  placeholder: string;
  theme: any;
  suffix?: string;
}> = ({ value, onChange, placeholder, theme, suffix }) => (
  <View style={[s.inputRow, { backgroundColor: theme.inputBackground }]}>
    <TextInput
      style={[s.input, { color: theme.text, flex: 1 }]}
      value={value !== undefined ? String(value) : ''}
      onChangeText={t => onChange(t ? parseFloat(t) : undefined)}
      placeholder={placeholder}
      placeholderTextColor={theme.textTertiary}
      keyboardType="numeric"
    />
    {suffix && <Text style={[s.suffix, { color: theme.textTertiary }]}>{suffix}</Text>}
  </View>
);

const s = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flexGrow: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 24, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, overflow: 'hidden' },
  heroCircle: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.04)', top: -60, right: -40 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#FFF' },
  previewWrap: { alignItems: 'center' },
  previewLabel: { fontSize: 13, color: 'rgba(255,255,255,0.6)', marginBottom: 4 },
  previewAmount: { fontSize: 36, fontWeight: '700', color: '#FFF' },
  section: { paddingHorizontal: 20, marginTop: 20 },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12 },
  jobsRow: { flexDirection: 'row', gap: 10, paddingRight: 20 },
  jobChip: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, borderWidth: 1.5 },
  jobDot: { width: 10, height: 10, borderRadius: 5 },
  jobChipText: { fontSize: 13, fontWeight: '600' },
  rulesRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  ruleChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1.5 },
  ruleChipText: { fontSize: 12, fontWeight: '600' },
  fieldWrap: { marginBottom: 14 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 6, marginLeft: 2 },
  inputRow: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, paddingHorizontal: 14, height: 48 },
  input: { fontSize: 15 },
  inputLarge: { borderRadius: 12, paddingHorizontal: 14, paddingTop: 12, height: 80, fontSize: 15 },
  suffix: { fontSize: 13, fontWeight: '500', marginLeft: 4 },
  errText: { fontSize: 12, color: COLORS.error, marginTop: 4, marginLeft: 2 },
  toggleRow: { flexDirection: 'row', gap: 10 },
  toggleBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  bottomBar: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 20, paddingTop: 12 },
  saveBtn: { height: 52, borderRadius: 14, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  saveText: { fontSize: 16, fontWeight: '700', color: '#FFF' },
});
