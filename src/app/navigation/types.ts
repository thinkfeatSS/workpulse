/**
 * Navigation type definitions for the entire WorkPulse app.
 * Split into Auth stack and Main (app) stack.
 */
import type { IncomeType } from '../../core/types';

// ─── Auth Stack ────────────────────────────────────────────────────────────────
export type AuthStackParamList = {
  Login: undefined;
};

// ─── Main (app) Stack ─────────────────────────────────────────────────────────
export type MainTabParamList = {
  Dashboard:    undefined;
  Jobs:         undefined;
  AddEntryTab:  undefined;   // Center + button
  Analytics:    undefined;
  Goals:        undefined;
};

export type AppStackParamList = {
  MainTabs:       undefined;
  AddEntry:       { jobId?: string; incomeType?: IncomeType };
  AddIncome:      { jobId?: string; incomeType?: IncomeType }; // alias — backward compat
  AddEditJob:     { jobId?: string };
  JobRules:       { jobId: string };
  SessionTracker: { jobId?: string };
  MonthlyReport:  { year: number; month: number };
  Calendar:       undefined;
  Settings:       undefined;
  CurrencySelect: { fromOnboarding?: boolean };
};

// ─── Root ─────────────────────────────────────────────────────────────────────
export type RootStackParamList = {
  Splash:         undefined;
  Onboarding:     undefined;
  CurrencySelect: { fromOnboarding?: boolean };
  Auth:           undefined;    // Auth sub-stack
  App:            undefined;    // Main app sub-stack
};
