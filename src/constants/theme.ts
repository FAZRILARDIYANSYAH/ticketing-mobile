export const COLORS = {
  // Brand Identity (Navy & Royal Blue)
  primary: '#111d5e',
  primaryDark: '#0c1543',
  primaryLight: '#1b2b80',
  primaryMuted: '#e8ecf8',
  royalBlue: '#1e50ff',
  accent: '#2563eb',
  accentLight: '#eff6ff',

  // Surfaces & Backgrounds
  background: '#ffffff',
  surface: '#fafbfc',
  surfaceLight: '#f8fafc',
  card: '#ffffff',
  slate50: '#f8fafc',
  slate100: '#f1f5f9',
  slate200: '#e2e8f0',

  // Borders & Dividers
  border: '#e2e8f0',
  borderLight: '#f1f5f9',
  borderFocus: '#111d5e',

  // Text Hierarchy
  text: '#0f172a',
  textSecondary: '#334155',
  textMuted: '#64748b',
  textSubtle: '#94a3b8',
  textInverse: '#ffffff',

  // Status & Feedback Colors
  success: '#059669',
  successBg: '#ecfdf5',
  successBorder: '#a7f3d0',

  danger: '#e11d48',
  dangerBg: '#fff1f2',
  dangerBorder: '#fecdd3',

  warning: '#d97706',
  warningBg: '#fffbeb',
  warningBorder: '#fde68a',

  info: '#0284c7',
  infoBg: '#f0f9ff',
  infoBorder: '#bae6fd',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const RADIUS = {
  xs: 6,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  full: 9999,
};

export const FONT_SIZE = {
  xs: 11,
  sm: 13,
  md: 14,
  base: 15,
  lg: 17,
  xl: 20,
  xxl: 24,
  hero: 28,
};

export const SHADOWS = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  subtle: {
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  card: {
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 2,
  },
  elevated: {
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 4,
  },
  xs: {
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  sm: {
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.07,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  lg: {
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
    elevation: 5,
  },
};

// Aliases for compatibility
export const Colors = {
  light: {
    tint: COLORS.primary,
    tabIconDefault: COLORS.textSubtle,
    tabIconSelected: COLORS.primary,
  },
  dark: {
    tint: COLORS.primary,
    tabIconDefault: COLORS.textSubtle,
    tabIconSelected: COLORS.primary,
  },
  ...COLORS,
};
export const Spacing = SPACING;
export const BottomTabInset = 16;
export const MaxContentWidth = 1200;
export const Fonts = {
  regular: 'System',
  medium: 'System',
  bold: 'System',
};
export type ThemeColor = keyof typeof COLORS;
