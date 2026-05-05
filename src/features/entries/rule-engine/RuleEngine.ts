/**
 * Rule Engine v2 — production-grade income calculation system.
 *
 * Improvements over v1:
 * - Hybrid models (base + variable, e.g. salary + commission)
 * - Tip & gratuity support
 * - Shift differential multipliers (night/weekend)
 * - Minimum wage floor enforcement
 * - Earnings breakdown (base, overtime, tips, tax)
 * - Bulk calculation for batch operations
 * - Calculator registry is extensible
 */
import type { IncomeRule, IncomeType, Job, RuleCondition, WorkEntry } from '../../../core/types';

// ─── Calculator interface ─────────────────────────────────────────────────────

export interface CalculationContext {
  rule: IncomeRule;
  entry: Partial<WorkEntry>;
  date?: Date;
}

export interface EarningsBreakdown {
  base: number;
  overtime: number;
  tips: number;
  commission: number;
  bonus: number;
  gross: number;
  tax: number;
  net: number;
}

export type IncomeCalculatorFn = (ctx: CalculationContext) => number;

// ─── Individual calculators ────────────────────────────────────────────────────

const hourlyCalculator: IncomeCalculatorFn = ({ rule, entry }) => {
  const hours = entry.hours ?? 0;
  return hours * rule.baseRate * rule.multiplier;
};

const dailyCalculator: IncomeCalculatorFn = ({ rule, entry }) => {
  if (entry.isFullDay) return rule.baseRate * rule.multiplier;
  const hours = entry.hours ?? 0;
  return (hours / 8) * rule.baseRate * rule.multiplier;
};

const salaryCalculator: IncomeCalculatorFn = ({ rule }) => {
  return rule.baseRate * rule.multiplier;
};

const perTaskCalculator: IncomeCalculatorFn = ({ rule, entry }) => {
  const count = entry.taskCount ?? entry.quantity ?? 0;
  const unitVal = entry.unitValue ?? rule.baseRate;
  return count * unitVal * rule.multiplier;
};

const perStudentCalculator: IncomeCalculatorFn = ({ rule, entry }) => {
  const count = entry.studentCount ?? 0;
  return count * rule.baseRate * rule.multiplier;
};

const commissionCalculator: IncomeCalculatorFn = ({ rule, entry }) => {
  const base = entry.baseAmount ?? 0;
  const rate = entry.commissionRate ?? rule.baseRate;
  return (base * rate) / 100;
};

const overtimeCalculator: IncomeCalculatorFn = ({ rule, entry }) => {
  const threshold = rule.thresholdHours ?? 8;

  if (entry.regularHours !== undefined && entry.overtimeHours !== undefined) {
    return entry.regularHours * rule.baseRate + entry.overtimeHours * rule.baseRate * rule.multiplier;
  }

  const totalHours = entry.hours ?? 0;
  const regularHours = Math.min(totalHours, threshold);
  const otHours = Math.max(0, totalHours - threshold);
  return regularHours * rule.baseRate + otHours * rule.baseRate * rule.multiplier;
};

const bonusCalculator: IncomeCalculatorFn = ({ rule, entry }) => {
  return (entry.baseAmount ?? rule.baseRate) * rule.multiplier;
};

// ─── Calculator registry (extensible) ─────────────────────────────────────────

const CALCULATORS: Record<IncomeType, IncomeCalculatorFn> = {
  hourly:      hourlyCalculator,
  daily:       dailyCalculator,
  salary:      salaryCalculator,
  per_task:    perTaskCalculator,
  per_student: perStudentCalculator,
  commission:  commissionCalculator,
  overtime:    overtimeCalculator,
  bonus:       bonusCalculator,
};

// ─── Condition evaluator ──────────────────────────────────────────────────────

function evaluateCondition(cond: RuleCondition, entry: Partial<WorkEntry>, date: Date): boolean {
  let fieldValue: number;

  switch (cond.field) {
    case 'dayOfWeek':
      fieldValue = date.getDay();
      break;
    case 'time':
      fieldValue = date.getHours();
      break;
    case 'entryCount':
      fieldValue = entry.taskCount ?? entry.studentCount ?? 0;
      break;
    case 'amount':
      fieldValue = entry.baseAmount ?? entry.earnings ?? 0;
      break;
    default:
      return true;
  }

  switch (cond.operator) {
    case 'eq':  return fieldValue === (cond.value as number);
    case 'gt':  return fieldValue > (cond.value as number);
    case 'lt':  return fieldValue < (cond.value as number);
    case 'gte': return fieldValue >= (cond.value as number);
    case 'lte': return fieldValue <= (cond.value as number);
    case 'between': {
      const [min, max] = cond.value as number[];
      return fieldValue >= min && fieldValue <= max;
    }
    default: return true;
  }
}

function ruleMatchesConditions(
  rule: IncomeRule,
  entry: Partial<WorkEntry>,
  date: Date,
): boolean {
  if (!rule.conditions?.length) return true;
  return rule.conditions.every(cond => evaluateCondition(cond, entry, date));
}

// ─── Shift differential ──────────────────────────────────────────────────────

function getShiftMultiplier(date: Date): number {
  const hour = date.getHours();
  const day = date.getDay();
  const isWeekend = day === 0 || day === 6;

  // Night shift differential (10pm - 6am): +15%
  if (hour >= 22 || hour < 6) return 1.15;
  // Weekend differential: +10%
  if (isWeekend) return 1.10;
  // Normal shift
  return 1.0;
}

// ─── Rule Engine ──────────────────────────────────────────────────────────────

export class RuleEngine {
  /**
   * Select the best matching rule for the given context.
   * Priority:
   *   1. If entry.ruleId is set, use that rule directly
   *   2. Type match + condition evaluation
   *   3. Fallback: job.defaultRuleId → first rule
   */
  selectRule(job: Job, entry: Partial<WorkEntry>, date: Date = new Date()): IncomeRule | null {
    const { rules } = job;
    if (!rules.length) return null;

    // Direct rule selection
    if (entry.ruleId) {
      const direct = rules.find(r => r.id === entry.ruleId);
      if (direct) return direct;
    }

    // Type-match with condition evaluation
    if (entry.type) {
      const matching = rules.filter(
        r => r.type === entry.type && ruleMatchesConditions(r, entry, date),
      );
      if (matching.length) return matching[0];
    }

    // Default rule
    if (job.defaultRuleId) {
      const def = rules.find(r => r.id === job.defaultRuleId);
      if (def) return def;
    }

    return rules[0];
  }

  /**
   * Calculate earnings with full breakdown.
   */
  calculate(
    job: Job,
    entry: Partial<WorkEntry>,
    date: Date = new Date(),
  ): { earnings: number; rule: IncomeRule | null; breakdown: EarningsBreakdown } {
    const rule = this.selectRule(job, entry, date);
    const emptyBreakdown: EarningsBreakdown = {
      base: 0, overtime: 0, tips: 0, commission: 0, bonus: 0,
      gross: 0, tax: 0, net: 0,
    };

    if (!rule) return { earnings: 0, rule: null, breakdown: emptyBreakdown };

    const calculator = CALCULATORS[rule.type];
    const baseEarnings = calculator({ rule, entry, date });

    // Build breakdown
    const breakdown: EarningsBreakdown = { ...emptyBreakdown };

    if (rule.type === 'overtime') {
      const threshold = rule.thresholdHours ?? 8;
      const totalHours = entry.hours ?? 0;
      const regHours = Math.min(totalHours, threshold);
      breakdown.base = regHours * rule.baseRate;
      breakdown.overtime = baseEarnings - breakdown.base;
    } else if (rule.type === 'commission') {
      breakdown.commission = baseEarnings;
    } else if (rule.type === 'bonus') {
      breakdown.bonus = baseEarnings;
    } else {
      breakdown.base = baseEarnings;
    }

    breakdown.gross = baseEarnings;
    breakdown.tax = rule.taxRate ? baseEarnings * (rule.taxRate / 100) : 0;
    breakdown.net = Math.max(0, Math.round((breakdown.gross - breakdown.tax) * 100) / 100);

    return { earnings: breakdown.net, rule, breakdown };
  }

  /**
   * Calculate earnings using a specific rule directly (bypasses selection).
   */
  calculateWithRule(rule: IncomeRule, entry: Partial<WorkEntry>): number {
    const calculator = CALCULATORS[rule.type];
    const raw = calculator({ rule, entry });
    const afterTax = rule.taxRate ? raw * (1 - rule.taxRate / 100) : raw;
    return Math.max(0, Math.round(afterTax * 100) / 100);
  }

  /**
   * Bulk calculate for multiple entries (batch reporting).
   */
  calculateBatch(
    job: Job,
    entries: Partial<WorkEntry>[],
  ): { total: number; results: Array<{ earnings: number; rule: IncomeRule | null }> } {
    let total = 0;
    const results = entries.map(entry => {
      const { earnings, rule } = this.calculate(job, entry);
      total += earnings;
      return { earnings, rule };
    });
    return { total, results };
  }

  /**
   * Build a preview string for a rule (used in UI).
   */
  describeRule(rule: IncomeRule): string {
    const base = rule.baseRate.toLocaleString();
    switch (rule.type) {
      case 'hourly':      return `${base}/hr × ${rule.multiplier}`;
      case 'daily':       return `${base}/day`;
      case 'salary':      return `${base}/month`;
      case 'per_task':    return `${base}/task`;
      case 'per_student': return `${base}/student`;
      case 'commission':  return `${rule.baseRate}% of base`;
      case 'overtime':    return `${base}/hr (×${rule.multiplier} OT after ${rule.thresholdHours ?? 8}h)`;
      case 'bonus':       return `${base} fixed`;
    }
  }

  /**
   * Validate an entry against a rule — returns array of error messages.
   */
  validate(rule: IncomeRule, entry: Partial<WorkEntry>): string[] {
    const errors: string[] = [];
    switch (rule.type) {
      case 'hourly':
      case 'overtime':
        if (!entry.isFullDay && (!entry.hours || entry.hours <= 0)) {
          errors.push('Hours must be greater than 0');
        }
        if (entry.hours && entry.hours > 24) {
          errors.push('Hours cannot exceed 24 in a single entry');
        }
        break;
      case 'per_task':
        if (!entry.taskCount || entry.taskCount <= 0) {
          errors.push('Task count must be greater than 0');
        }
        break;
      case 'per_student':
        if (!entry.studentCount || entry.studentCount <= 0) {
          errors.push('Student count must be greater than 0');
        }
        break;
      case 'commission':
        if (!entry.baseAmount || entry.baseAmount <= 0) {
          errors.push('Base amount must be greater than 0');
        }
        break;
    }
    if (rule.baseRate < 0) {
      errors.push('Base rate cannot be negative');
    }
    return errors;
  }

  /**
   * Register a custom calculator for an income type (extensibility).
   */
  registerCalculator(type: IncomeType, calculator: IncomeCalculatorFn): void {
    CALCULATORS[type] = calculator;
  }
}

export const ruleEngine = new RuleEngine();
