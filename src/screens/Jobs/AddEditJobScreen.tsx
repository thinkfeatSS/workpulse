/**
 * AddEditJobScreen â€” Create/edit income source with React Hook Form + Zod.
 */
import React, { useEffect, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, StatusBar, Alert,
} from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { useJobsStore } from '../../features/jobs/store/jobsStore';
import { useSettingsStore } from '../../features/settings/store/settingsStore';
import {
  JOB_COLORS,
  INCOME_TYPES,
  INCOME_TYPE_LABELS,
  INCOME_TYPE_ICONS,
  INCOME_TYPE_COLORS,
  type IncomeType,
  type IncomeRule,
} from '../../core/types';
import { jobSchema, type JobFormData } from '../../core/validation/schemas';
import { COLORS, SPACING, FONT_SIZES, FONT_WEIGHTS, BORDER_RADIUS } from '../../constants/theme';
import { useTheme } from '../../components/ThemeProvider';
import { Input } from '../../components/common/Input';
import type { AppStackParamList } from '../../app/navigation/types';

type Props = NativeStackScreenProps<AppStackParamList, 'AddEditJob'>;

export const AddEditJobScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const jobId = route.params?.jobId;
  const isEdit = !!jobId;
  const existingJob = useJobsStore(s => s.jobs.find(j => j.id === jobId));
  const addJob = useJobsStore(s => s.addJob);
  const updateJob = useJobsStore(s => s.updateJob);
  const currency = useSettingsStore(s => s.currency);

  const defaultRule: Omit<IncomeRule, 'id'> & { id?: string } = {
    type: 'hourly' as IncomeType,
    label: 'Standard Rate',
    baseRate: 0,
    multiplier: 1,
  };

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(jobSchema) as any,
    defaultValues: existingJob
      ? {
          name: existingJob.name,
          organization: existingJob.organization,
          color: existingJob.color,
          notes: existingJob.notes ?? '',
          rules: existingJob.rules.map(r => ({
            type: r.type,
            label: r.label,
            baseRate: r.baseRate,
            multiplier: r.multiplier,
            thresholdHours: r.thresholdHours,
          })),
        }
      : {
          name: '',
          organization: '',
          color: JOB_COLORS[0],
          notes: '',
          rules: [{ type: 'hourly', label: 'Standard Rate', baseRate: 0, multiplier: 1 }],
        },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'rules' });
  const selectedColor = watch('color');

  const onSubmit = async (data: any) => {
    try {
      if (isEdit && jobId) {
        updateJob(jobId, {
          name: data.name,
          organization: data.organization,
          color: data.color,
          notes: data.notes,
          rules: data.rules.map((r: any, i: number) => ({
            id: existingJob?.rules[i]?.id ?? `rule-${Date.now()}-${i}`,
            type: r.type as IncomeType,
            label: r.label,
            baseRate: r.baseRate,
            multiplier: r.multiplier ?? 1,
            thresholdHours: r.thresholdHours,
          })),
        });
      } else {
        addJob({
          userId: 'local',
          name: data.name,
          organization: data.organization,
          color: data.color,
          icon: 'briefcase',
          notes: data.notes,
          isActive: true,
          currency,
          rules: data.rules.map((r: any, i: number) => ({
            id: `rule-${Date.now()}-${i}`,
            type: r.type as IncomeType,
            label: r.label,
            baseRate: r.baseRate,
            multiplier: r.multiplier ?? 1,
            thresholdHours: r.thresholdHours,
          })),
        });
      }
      navigation.goBack();
    } catch (e: any) {
      Alert.alert('Error', e.message ?? 'Failed to save');
    }
  };

  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        <LinearGradient
          colors={[selectedColor || COLORS.primary, `${selectedColor || COLORS.primary}CC`]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[s.header, { paddingTop: insets.top + 12 }]}>
          <Text style={s.headerTitle}>{isEdit ? 'Edit Job' : 'New Income Source'}</Text>
          <Text style={s.headerSub}>{isEdit ? 'Update details' : 'Set up your income source'}</Text>
        </LinearGradient>

        <Animated.View entering={FadeInUp.duration(400)} style={[s.section, { backgroundColor: theme.card }]}>
          <Text style={[s.sectionTitle, { color: theme.text }]}>Basic Info</Text>

          <Controller
            control={control}
            name="name"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Job Name"
                placeholder="e.g. Freelance Design"
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
                error={errors.name?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="organization"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Organization"
                placeholder="e.g. Acme Corp"
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
                error={errors.organization?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="notes"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Notes (optional)"
                placeholder="Any additional details..."
                onBlur={onBlur}
                onChangeText={onChange}
                value={value ?? ''}
                multiline
              />
            )}
          />
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(100).duration(400)} style={[s.section, { backgroundColor: theme.card }]}>
          <Text style={[s.sectionTitle, { color: theme.text }]}>Color</Text>
          <View style={s.colorRow}>
            {JOB_COLORS.map(c => (
              <TouchableOpacity
                key={c}
                onPress={() => setValue('color', c)}
                style={[s.colorBtn, { backgroundColor: c }, selectedColor === c && s.colorSelected]}>
                {selectedColor === c && <Icon name="check" size={16} color="#FFF" />}
              </TouchableOpacity>
            ))}
          </View>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(200).duration(400)} style={[s.section, { backgroundColor: theme.card }]}>
          <View style={s.sectionHead}>
            <Text style={[s.sectionTitle, { color: theme.text }]}>Income Rules</Text>
            <TouchableOpacity
              onPress={() => append({ type: 'hourly', label: '', baseRate: 0, multiplier: 1 })}
              style={s.addRuleBtn}>
              <Icon name="plus" size={18} color={COLORS.primary} />
              <Text style={s.addRuleText}>Add Rule</Text>
            </TouchableOpacity>
          </View>

          {fields.map((field, idx) => (
            <View key={field.id} style={[s.ruleCard, { borderColor: theme.border }]}>
              <View style={s.ruleHeader}>
                <Text style={[s.ruleIdx, { color: theme.textSecondary }]}>Rule {idx + 1}</Text>
                {fields.length > 1 && (
                  <TouchableOpacity onPress={() => remove(idx)}>
                    <Icon name="close-circle" size={20} color={COLORS.error} />
                  </TouchableOpacity>
                )}
              </View>

              <Controller
                control={control}
                name={`rules.${idx}.label`}
                render={({ field: { onChange, value } }) => (
                  <Input label="Label" placeholder="e.g. Regular Hours" onChangeText={onChange} value={value} error={errors.rules?.[idx]?.label?.message} />
                )}
              />

              <Text style={[s.fieldLabel, { color: theme.textSecondary }]}>Income Type</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.typeRow}>
                {INCOME_TYPES.map(t => {
                  const active = watch(`rules.${idx}.type`) === t;
                  return (
                    <TouchableOpacity
                      key={t}
                      onPress={() => setValue(`rules.${idx}.type`, t)}
                      style={[s.typeChip, active && { backgroundColor: `${INCOME_TYPE_COLORS[t]}20`, borderColor: INCOME_TYPE_COLORS[t] }]}>
                      <Icon name={INCOME_TYPE_ICONS[t]} size={16} color={active ? INCOME_TYPE_COLORS[t] : theme.textSecondary} />
                      <Text style={[s.typeChipText, active && { color: INCOME_TYPE_COLORS[t] }]}>{INCOME_TYPE_LABELS[t]}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <View style={s.rateRow}>
                <Controller
                  control={control}
                  name={`rules.${idx}.baseRate`}
                  render={({ field: { onChange, value } }) => (
                    <View style={s.rateField}>
                      <Input label="Base Rate" keyboardType="numeric" onChangeText={v => onChange(parseFloat(v) || 0)} value={value?.toString() ?? '0'} error={errors.rules?.[idx]?.baseRate?.message} />
                    </View>
                  )}
                />
                <Controller
                  control={control}
                  name={`rules.${idx}.multiplier`}
                  render={({ field: { onChange, value } }) => (
                    <View style={s.rateField}>
                      <Input label="Multiplier" keyboardType="numeric" onChangeText={v => onChange(parseFloat(v) || 1)} value={value?.toString() ?? '1'} />
                    </View>
                  )}
                />
              </View>
            </View>
          ))}
        </Animated.View>

        <View style={s.actions}>
          <TouchableOpacity onPress={handleSubmit(onSubmit)} activeOpacity={0.8}>
            <LinearGradient colors={[COLORS.primary, COLORS.primaryDark]} style={s.saveBtn}>
              <Icon name="check" size={20} color="#FFF" />
              <Text style={s.saveBtnText}>{isEdit ? 'Update Job' : 'Create Job'}</Text>
            </LinearGradient>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.goBack()} style={[s.cancelBtn, { borderColor: theme.border }]}>
            <Text style={[s.cancelBtnText, { color: theme.textSecondary }]}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

const s = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: SPACING.xl, paddingBottom: SPACING.xxl, borderBottomLeftRadius: BORDER_RADIUS.xl, borderBottomRightRadius: BORDER_RADIUS.xl },
  headerTitle: { fontSize: FONT_SIZES.xxl, fontWeight: FONT_WEIGHTS.bold as any, color: '#FFF' },
  headerSub: { fontSize: FONT_SIZES.sm, color: 'rgba(255,255,255,0.7)', marginTop: 4 },
  section: { marginHorizontal: SPACING.lg, marginTop: SPACING.lg, borderRadius: BORDER_RADIUS.xl, padding: SPACING.lg, elevation: 1 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.sm },
  sectionTitle: { fontSize: FONT_SIZES.lg, fontWeight: FONT_WEIGHTS.bold as any, marginBottom: SPACING.sm },
  colorRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  colorBtn: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  colorSelected: { borderWidth: 3, borderColor: '#FFF', elevation: 4 },
  addRuleBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  addRuleText: { fontSize: FONT_SIZES.sm, fontWeight: FONT_WEIGHTS.semibold as any, color: COLORS.primary },
  ruleCard: { borderWidth: 1, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.md },
  ruleHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.sm },
  ruleIdx: { fontSize: FONT_SIZES.sm, fontWeight: FONT_WEIGHTS.semibold as any },
  fieldLabel: { fontSize: FONT_SIZES.sm, fontWeight: FONT_WEIGHTS.medium as any, marginTop: SPACING.sm, marginBottom: SPACING.xs },
  typeRow: { gap: SPACING.sm, paddingVertical: SPACING.xs },
  typeChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: BORDER_RADIUS.lg, borderWidth: 1, borderColor: 'transparent' },
  typeChipText: { fontSize: FONT_SIZES.xs, fontWeight: FONT_WEIGHTS.medium as any },
  rateRow: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.sm },
  rateField: { flex: 1 },
  actions: { paddingHorizontal: SPACING.lg, marginTop: SPACING.xxl, gap: SPACING.sm, paddingBottom: 40 },
  saveBtn: { height: 52, borderRadius: BORDER_RADIUS.lg, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: SPACING.sm },
  saveBtnText: { fontSize: FONT_SIZES.lg, fontWeight: FONT_WEIGHTS.bold as any, color: '#FFF' },
  cancelBtn: { height: 48, borderRadius: BORDER_RADIUS.lg, justifyContent: 'center', alignItems: 'center', borderWidth: 1 },
  cancelBtnText: { fontSize: FONT_SIZES.md, fontWeight: FONT_WEIGHTS.semibold as any },
});
