/**
 * Zod validation schemas for all form inputs.
 * Used with React Hook Form via @hookform/resolvers/zod.
 */
import { z } from 'zod';
import { INCOME_TYPES } from '../types';

// ─── Income Source (Job) Schema ───────────────────────────────────────────────

export const incomeRuleSchema = z.object({
  type: z.enum(INCOME_TYPES as [string, ...string[]]),
  label: z.string().min(1, 'Label is required'),
  baseRate: z.number().min(0, 'Rate must be positive'),
  multiplier: z.number().min(0.01).default(1),
  thresholdHours: z.number().optional(),
  taxRate: z.number().min(0).max(100).optional(),
});

export const jobSchema = z.object({
  name: z.string().min(1, 'Name is required').max(50),
  organization: z.string().max(80).default(''),
  color: z.string().default('#6366F1'),
  icon: z.string().optional(),
  notes: z.string().max(300).optional(),
  currency: z.string().default('PKR'),
  rules: z.array(incomeRuleSchema).min(1, 'At least one income rule is required'),
  overtimeMultiplier: z.number().min(1).optional(),
  schedule: z
    .object({
      days: z.array(z.number().min(0).max(6)).optional(),
      startTime: z.string().optional(),
      endTime: z.string().optional(),
    })
    .optional(),
});
export type JobFormData = z.infer<typeof jobSchema>;

// ─── Work Log Entry Schema ────────────────────────────────────────────────────

export const workLogSchema = z.object({
  jobId: z.string().min(1, 'Select a job'),
  ruleId: z.string().optional(),
  date: z.string().min(1, 'Date is required'),
  hours: z.number().min(0).optional(),
  taskCount: z.number().int().min(0).optional(),
  studentCount: z.number().int().min(0).optional(),
  baseAmount: z.number().min(0).optional(),
  commissionRate: z.number().min(0).max(100).optional(),
  regularHours: z.number().min(0).optional(),
  overtimeHours: z.number().min(0).optional(),
  quantity: z.number().min(0).optional(),
  unitValue: z.number().min(0).optional(),
  isFullDay: z.boolean().optional(),
  earningsOverride: z.number().min(0).optional(),
  notes: z.string().max(500).optional(),
});
export type WorkLogFormData = z.infer<typeof workLogSchema>;

// ─── Goal Schema ──────────────────────────────────────────────────────────────

export const goalSchema = z.object({
  targetAmount: z.number().min(1, 'Goal amount is required'),
  year: z.number(),
  month: z.number().min(1).max(12),
  label: z.string().max(50).optional(),
  color: z.string().default('#6366F1'),
});
export type GoalFormData = z.infer<typeof goalSchema>;
