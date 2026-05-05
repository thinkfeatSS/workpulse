export const COLORS = {
  // Primary
  primary: '#6366F1',
  primaryLight: '#818CF8',
  primaryDark: '#4338CA',
  primaryGlow: '#6366F120',

  // Secondary
  secondary: '#8B5CF6',
  secondaryLight: '#A78BFA',

  // Accent
  accent: '#F59E0B',
  accentLight: '#FCD34D',

  // Status
  success: '#10B981',
  successLight: '#6EE7B7',
  warning: '#F59E0B',
  error: '#EF4444',
  info: '#3B82F6',

  // Neutrals
  white: '#FFFFFF',
  black: '#000000',
  gray50: '#F9FAFB',
  gray100: '#F3F4F6',
  gray200: '#E5E7EB',
  gray300: '#D1D5DB',
  gray400: '#9CA3AF',
  gray500: '#6B7280',
  gray600: '#4B5563',
  gray700: '#374151',
  gray800: '#1F2937',
  gray850: '#18212F',
  gray900: '#0F172A',
  gray950: '#080E1A',

  // Job color tags
  jobColors: [
    '#6366F1', '#8B5CF6', '#EC4899', '#EF4444',
    '#F97316', '#F59E0B', '#10B981', '#14B8A6',
    '#3B82F6', '#06B6D4',
  ],

  // Payment status
  paid: '#10B981',
  pending: '#F59E0B',
  partial: '#3B82F6',

  // Backgrounds
  background: '#F8FAFC',
  backgroundDark: '#0F172A',
  card: '#FFFFFF',
  cardDark: '#1E293B',

  // Gradients (used as start/end pairs)
  gradientPrimary: ['#6366F1', '#8B5CF6'] as [string, string],
  gradientSuccess: ['#10B981', '#059669'] as [string, string],
  gradientWarning: ['#F59E0B', '#D97706'] as [string, string],
  gradientDanger:  ['#EF4444', '#DC2626'] as [string, string],
  gradientInfo:    ['#3B82F6', '#2563EB'] as [string, string],
};

// ─── Gradient Presets ──────────────────────────────────────────────────────────

export const GRADIENTS = {
  /** Main header/hero gradient (3-stop indigo) */
  hero: ['#312E81', '#4338CA', '#6366F1'] as const,
  /** Primary 2-stop */
  primary: ['#6366F1', '#8B5CF6'] as const,
  /** Success */
  success: ['#10B981', '#059669'] as const,
  /** Warning/Amber */
  warning: ['#F59E0B', '#D97706'] as const,
  /** Danger/Red */
  danger: ['#EF4444', '#DC2626'] as const,
  /** Info/Blue */
  info: ['#3B82F6', '#2563EB'] as const,
  /** Dark card overlay */
  darkCard: ['#1E293B', '#334155'] as const,
  /** Premium gold accent */
  gold: ['#F59E0B', '#EAB308', '#FCD34D'] as const,
  /** Night sky (for dark mode headers) */
  nightSky: ['#0F172A', '#1E293B', '#334155'] as const,
} as const;

export const LIGHT_THEME = {
  background: '#F8FAFC',
  card: COLORS.white,
  cardElevated: '#FFFFFF',
  text: '#0F172A',
  textSecondary: '#64748B',
  textTertiary: '#94A3B8',
  border: '#E2E8F0',
  inputBackground: '#F1F5F9',
  primary: COLORS.primary,
  primaryLight: COLORS.primaryLight,
  statusBar: 'dark-content' as const,
  tabBar: COLORS.white,
};

export const DARK_THEME = {
  background: '#0F172A',
  card: '#1E293B',
  cardElevated: '#263044',
  text: '#F1F5F9',
  textSecondary: '#94A3B8',
  textTertiary: '#64748B',
  border: '#334155',
  inputBackground: '#263044',
  primary: COLORS.primaryLight,
  primaryLight: COLORS.primary,
  statusBar: 'light-content' as const,
  tabBar: '#1E293B',
};

export interface AppTheme {
  background: string;
  card: string;
  cardElevated: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  border: string;
  inputBackground: string;
  primary: string;
  primaryLight: string;
  statusBar: string;
  tabBar: string;
}

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const FONT_SIZES = {
  xs: 10,
  sm: 12,
  md: 14,
  lg: 16,
  xl: 18,
  xxl: 22,
  xxxl: 28,
  display: 36,
};

export const FONT_WEIGHTS = {
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
};

export const BORDER_RADIUS = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  full: 999,
};

// ─── Shadow Presets ────────────────────────────────────────────────────────────

export const SHADOWS = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
  glow: (color: string) => ({
    shadowColor: color,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  }),
} as const;

// ─── Glass Effect ──────────────────────────────────────────────────────────────

export const GLASS = {
  light: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  dark: {
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
} as const;
