/**
 * TAPX Design System for React Native
 * Adapted from design-system.json
 */

export const colors = {
  // Primary Colors
  primary: {
    neonGreen: '#00FF87',
    neonGreenLight: '#52FF6E',
    mintGreen: '#8AFFC7',
    darkGreenGlow: '#003320',
  },
  
  // Neutrals
  neutrals: {
    black: '#000000',
    jetBlack: '#020202',
    charcoal: '#0C0F11',
    graphite: '#1A1F22',
    smokeGray: '#B8C4C9',
    white: '#FFFFFF',
  },
  
  // Semantic Colors
  semantic: {
    success: '#4ade80',
    successLight: '#22c55e',
    successDark: '#16a34a',
    warning: '#fbbf24',
    warningLight: '#facc15',
    warningDark: '#f59e0b',
    error: '#ef4444',
    errorLight: '#f87171',
    errorDark: '#dc2626',
    info: '#3b82f6',
    infoLight: '#60a5fa',
    infoDark: '#2563eb',
  },
  
  // Opacity variants
  opacity: {
    white5: 'rgba(255, 255, 255, 0.05)',
    white10: 'rgba(255, 255, 255, 0.1)',
    white15: 'rgba(255, 255, 255, 0.15)',
    white20: 'rgba(255, 255, 255, 0.2)',
    white30: 'rgba(255, 255, 255, 0.3)',
    white40: 'rgba(255, 255, 255, 0.4)',
    white50: 'rgba(255, 255, 255, 0.5)',
    white60: 'rgba(255, 255, 255, 0.6)',
    white70: 'rgba(255, 255, 255, 0.7)',
    white80: 'rgba(255, 255, 255, 0.8)',
    white90: 'rgba(255, 255, 255, 0.9)',
    black40: 'rgba(0, 0, 0, 0.4)',
    black50: 'rgba(0, 0, 0, 0.5)',
    black70: 'rgba(0, 0, 0, 0.7)',
    black80: 'rgba(0, 0, 0, 0.8)',
  },
};

export const typography = {
  // Font sizes
  fontSize: {
    caption: 12,
    bodySmall: 14,
    body: 16,
    bodyLarge: 18,
    h4: 20,
    h3: 24,
    h2: 40,
    h1: 64,
  },
  
  // Font weights
  fontWeight: {
    light: '300' as const,
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },
  
  // Line heights
  lineHeight: {
    tight: 1.1,
    normal: 1.4,
    relaxed: 1.6,
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  '2xl': 32,
  '3xl': 40,
  '4xl': 48,
  '5xl': 64,
  '6xl': 80,
};

export const borderRadius = {
  none: 0,
  sm: 4,
  base: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  full: 9999,
};

export const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 2,
  },
  base: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 4,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.6,
    shadowRadius: 40,
    elevation: 20,
  },
  glow: {
    white: {
      shadowColor: '#FFFFFF',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.3,
      shadowRadius: 20,
      elevation: 8,
    },
    green: {
      shadowColor: '#00FF87',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.3,
      shadowRadius: 20,
      elevation: 8,
    },
  },
};

// Component styles
export const components = {
  button: {
    primary: {
      backgroundColor: colors.neutrals.white,
      color: colors.neutrals.black,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing['2xl'],
      borderRadius: borderRadius.full,
      ...shadows.md,
    },
    secondary: {
      backgroundColor: colors.opacity.white5,
      color: colors.neutrals.white,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing['2xl'],
      borderRadius: borderRadius.full,
      borderWidth: 1,
      borderColor: colors.opacity.white10,
    },
    ghost: {
      backgroundColor: 'transparent',
      color: colors.neutrals.white,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing['2xl'],
      borderRadius: borderRadius.full,
    },
  },
  
  card: {
    glass: {
      backgroundColor: colors.opacity.white5,
      borderRadius: borderRadius['2xl'],
      borderWidth: 1,
      borderColor: colors.opacity.white10,
      padding: spacing['2xl'],
    },
    elevated: {
      backgroundColor: colors.neutrals.charcoal,
      borderRadius: borderRadius['2xl'],
      borderWidth: 1,
      borderColor: colors.opacity.white10,
      padding: spacing['2xl'],
      ...shadows.lg,
    },
  },
  
  input: {
    default: {
      backgroundColor: colors.opacity.white5,
      borderWidth: 1,
      borderColor: colors.opacity.white10,
      borderRadius: borderRadius.md,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.base,
      color: colors.neutrals.white,
      fontSize: typography.fontSize.body,
    },
    focused: {
      borderColor: colors.opacity.white30,
    },
  },
  
  badge: {
    default: {
      backgroundColor: colors.opacity.white5,
      borderWidth: 1,
      borderColor: colors.opacity.white10,
      borderRadius: borderRadius.full,
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.base,
    },
  },
};

// Status colors
export const statusColors = {
  ready: colors.semantic.success,
  processing: colors.semantic.warning,
  success: colors.semantic.success,
  failed: colors.semantic.error,
};

export const theme = {
  colors,
  typography,
  spacing,
  borderRadius,
  shadows,
  components,
  statusColors,
};

export default theme;

