/**
 * Shared base types used across the entire WorkPulse architecture.
 * Every persisted entity extends SyncableEntity for offline-first sync support.
 */

// ─── Base Entities ────────────────────────────────────────────────────────────

export interface BaseEntity {
  id: string;
  createdAt: string;  // ISO-8601
  updatedAt: string;  // ISO-8601
}

/**
 * Every local record carries sync metadata.
 * - syncStatus: tracks if the record needs to be pushed to Supabase
 * - deletedAt: soft-delete marker (for sync)
 * - version: monotonic counter for conflict resolution (last-write-wins with version check)
 */
export interface SyncableEntity extends BaseEntity {
  syncStatus: 'synced' | 'pending' | 'conflict' | 'error';
  syncedAt?: string;
  deletedAt?: string | null;
  version: number;
  localOnly?: boolean;       // true = never sync (seed/preview data)
}

// ─── Income / Job Types ───────────────────────────────────────────────────────

export type IncomeType =
  | 'hourly'
  | 'daily'
  | 'salary'
  | 'per_task'
  | 'per_student'
  | 'commission'
  | 'overtime'
  | 'bonus';

export interface IncomeRule {
  id: string;
  type: IncomeType;
  label: string;              // Custom label e.g. "Overtime weekday"
  baseRate: number;           // Base monetary value
  multiplier: number;         // Default 1.0
  thresholdHours?: number;    // For overtime: hours before OT kicks in
  taxRate?: number;           // Percentage 0–100 (optional, per-rule override)
  conditions?: RuleCondition[];
}

export interface RuleCondition {
  field: 'dayOfWeek' | 'time' | 'entryCount' | 'amount';
  operator: 'eq' | 'gt' | 'lt' | 'gte' | 'lte' | 'between';
  value: number | number[];
}

export interface Job extends SyncableEntity {
  userId: string;
  name: string;
  organization: string;
  color: string;
  icon?: string;
  notes?: string;
  isActive: boolean;
  currency: string;           // e.g. "PKR"
  rules: IncomeRule[];        // ≥1 rule, the rule engine picks the right one
  overtimeMultiplier?: number;
  defaultRuleId?: string;     // Rule to use when logging manually
}

export interface WorkEntry extends SyncableEntity {
  userId: string;
  jobId: string;
  ruleId: string;             // Which IncomeRule was applied
  date: string;               // YYYY-MM-DD
  type: IncomeType;

  // Flexible payload — only relevant fields set per type
  hours?: number;
  isFullDay?: boolean;
  taskCount?: number;
  studentCount?: number;
  baseAmount?: number;
  commissionRate?: number;    // 0–100
  regularHours?: number;
  overtimeHours?: number;
  quantity?: number;
  unitValue?: number;

  earnings: number;           // Calculated and stored (denormalized)
  notes?: string;
  attachmentUrl?: string;
}

// ─── Payment ──────────────────────────────────────────────────────────────────

export interface Payment extends SyncableEntity {
  userId: string;
  jobId: string;
  amount: number;
  currency: string;
  date: string;
  notes?: string;
  referenceId?: string;
}

// ─── Goal ─────────────────────────────────────────────────────────────────────

export interface MonthlyGoal extends SyncableEntity {
  userId: string;
  year: number;
  month: number;
  targetAmount: number;
  color: string;
  label?: string;
}

// ─── Timer Session ────────────────────────────────────────────────────────────

export interface TimerSession extends SyncableEntity {
  userId: string;
  jobId: string;
  ruleId: string;
  startTime: string;
  endTime?: string;
  elapsedSeconds: number;
  estimatedEarnings: number;
  isActive: boolean;
  savedAsEntry: boolean;
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  fullName?: string;
  avatarUrl?: string;
  phone?: string;
  currency: string;
  timezone: string;
  createdAt: string;
}

export type AuthProvider = 'email' | 'google' | 'otp';

// ─── Settings ────────────────────────────────────────────────────────────────

export interface AppSettings {
  currency: string;
  currencySymbol: string;
  timezone: string;
  isDarkMode: boolean;
  hasOnboarded: boolean;
  hasSeeded: boolean;
  notificationsEnabled: boolean;
  reminderHour: number;       // 0–23, daily reminder hour
  weekStartsOn: 0 | 1 | 6;   // 0=Sun, 1=Mon, 6=Sat
  biometricEnabled: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  currency: 'PKR',
  currencySymbol: '₨',
  timezone: 'Asia/Karachi',
  isDarkMode: true,
  hasOnboarded: false,
  hasSeeded: false,
  notificationsEnabled: true,
  reminderHour: 21,
  weekStartsOn: 1,
  biometricEnabled: false,
};

// ─── Income type metadata ─────────────────────────────────────────────────────

export const INCOME_TYPES: IncomeType[] = [
  'hourly', 'daily', 'salary', 'per_task',
  'per_student', 'commission', 'overtime', 'bonus',
];

export const INCOME_TYPE_LABELS: Record<IncomeType, string> = {
  hourly:      'Hourly',
  daily:       'Daily Wage',
  salary:      'Monthly Salary',
  per_task:    'Per Task / Gig',
  per_student: 'Per Student',
  commission:  'Commission %',
  overtime:    'Overtime',
  bonus:       'Bonus / Extra',
};

export const INCOME_TYPE_ICONS: Record<IncomeType, string> = {
  hourly:      'clock-outline',
  daily:       'calendar-today',
  salary:      'calendar-month',
  per_task:    'check-circle-outline',
  per_student: 'school-outline',
  commission:  'percent',
  overtime:    'clock-fast',
  bonus:       'star-circle-outline',
};

export const INCOME_TYPE_COLORS: Record<IncomeType, string> = {
  hourly:      '#4F46E5',
  daily:       '#F59E0B',
  salary:      '#10B981',
  per_task:    '#EC4899',
  per_student: '#3B82F6',
  commission:  '#8B5CF6',
  overtime:    '#EF4444',
  bonus:       '#F97316',
};

export const JOB_COLORS = [
  '#6366F1', '#8B5CF6', '#EC4899', '#EF4444',
  '#F97316', '#F59E0B', '#10B981', '#14B8A6',
  '#3B82F6', '#06B6D4',
];

export const CURRENCIES = [
  { code: 'PKR', symbol: '₨',   name: 'Pakistani Rupee',  flag: '🇵🇰' },
  { code: 'USD', symbol: '$',    name: 'US Dollar',        flag: '🇺🇸' },
  { code: 'INR', symbol: '₹',   name: 'Indian Rupee',     flag: '🇮🇳' },
  { code: 'EUR', symbol: '€',   name: 'Euro',             flag: '🇪🇺' },
  { code: 'GBP', symbol: '£',   name: 'British Pound',    flag: '🇬🇧' },
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham',       flag: '🇦🇪' },
  { code: 'SAR', symbol: '﷼',  name: 'Saudi Riyal',      flag: '🇸🇦' },
  { code: 'CAD', symbol: 'C$',  name: 'Canadian Dollar',  flag: '🇨🇦' },
  { code: 'AUD', symbol: 'A$',  name: 'Australian Dollar',flag: '🇦🇺' },
  { code: 'BDT', symbol: '৳',  name: 'Bangladeshi Taka', flag: '🇧🇩' },
  { code: 'LKR', symbol: '₨',  name: 'Sri Lankan Rupee', flag: '🇱🇰' },
  { code: 'MYR', symbol: 'RM',  name: 'Malaysian Ringgit',flag: '🇲🇾' },
] as const;

export type CurrencyCode = typeof CURRENCIES[number]['code'];

// ─── Backward compat aliases ──────────────────────────────────────────────────
export type JobType = IncomeType;
export const JOB_TYPE_LABELS = INCOME_TYPE_LABELS;
export const JOB_TYPE_ICONS  = INCOME_TYPE_ICONS;
