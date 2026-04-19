/* =========================================================================
 * AEO Radar — Minimal Dark Theme
 *
 * A grayscale-only design system. Near-black backgrounds, near-white text,
 * subtle dark-gray borders. No chromatic accent — the data is the visual.
 *
 * Exports:
 *   COLORS       — grayscale palette (ramp from #000000 to #ffffff)
 *   SHAPE        — corner radii
 *   SPACER       — spacing scale
 *   ELEVATION    — shadow tokens
 *   appTheme     — AntD ConfigProvider
 *   CHART_*      — Recharts styling
 *   PLATFORM_COLORS — per-platform grayscale assignment
 *   DS           — semantic aliases used across components
 *   STATUS_TAG_STYLES — status-tag presets
 * ========================================================================= */

import type React from 'react';
import { theme } from 'antd';
import type { ThemeConfig } from 'antd';

// =========================================================================
// 1. Grayscale ramp
// =========================================================================

export const COLORS = {
  black: '#000000',
  gray950: '#0a0a0a',
  gray900: '#121212',
  gray850: '#171717',
  gray800: '#1f1f1f',
  gray700: '#262626',
  gray600: '#363636',
  gray500: '#525252',
  gray400: '#737373',
  gray300: '#a3a3a3',
  gray200: '#d4d4d4',
  gray100: '#e5e5e5',
  gray50: '#f4f4f4',
  white: '#ffffff',
} as const;

// =========================================================================
// 2. Shape (corner radii)
// =========================================================================

export const SHAPE = {
  none: 0,
  xs: 2,
  sm: 4,
  md: 6,
  lg: 8,
  xl: 12,
  full: 1000,
} as const;

// =========================================================================
// 3. Spacer
// =========================================================================

export const SPACER = {
  '4': 4,
  '8': 8,
  '12': 12,
  '16': 16,
  '20': 20,
  '24': 24,
  '32': 32,
  '48': 48,
} as const;

// =========================================================================
// 4. Elevation — soft shadows; mostly invisible on dark bg, kept for
//    focus / dropdown surfaces
// =========================================================================

export const ELEVATION = {
  e1: '0 1px 2px rgba(0,0,0,0.50)',
  e2: '0 2px 4px rgba(0,0,0,0.50), 0 4px 8px rgba(0,0,0,0.30)',
  e3: '0 4px 8px rgba(0,0,0,0.50), 0 8px 16px rgba(0,0,0,0.30)',
} as const;

// =========================================================================
// 5. AntD ThemeConfig — dark algorithm
// =========================================================================

export const appTheme: ThemeConfig = {
  algorithm: theme.darkAlgorithm,
  token: {
    colorPrimary: COLORS.white,
    colorBgBase: COLORS.black,
    colorBgContainer: COLORS.gray900,
    colorBgElevated: COLORS.gray900,
    colorBgLayout: COLORS.black,
    colorText: COLORS.gray100,
    colorTextSecondary: COLORS.gray300,
    colorTextTertiary: COLORS.gray400,
    colorTextQuaternary: COLORS.gray500,
    colorBorder: COLORS.gray700,
    colorBorderSecondary: COLORS.gray800,
    colorSuccess: COLORS.gray100,
    colorError: COLORS.white,
    colorWarning: COLORS.gray300,
    colorInfo: COLORS.gray200,
    borderRadius: SHAPE.sm,
    fontFamily:
      "'Inter', -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', sans-serif",
  },
  components: {
    Card: {
      colorBgContainer: COLORS.gray900,
      headerBg: COLORS.gray900,
      colorBorderSecondary: COLORS.gray700,
    },
    Table: {
      colorBgContainer: COLORS.gray900,
      headerBg: COLORS.gray850,
      rowHoverBg: COLORS.gray800,
      borderColor: COLORS.gray700,
    },
    Menu: {
      // Light-theme tokens (used if <Menu> omits theme="dark")
      itemBg: COLORS.black,
      itemSelectedBg: COLORS.gray800,
      itemSelectedColor: COLORS.white,
      itemHoverBg: COLORS.gray850,
      itemColor: COLORS.gray200,
      // Dark-theme tokens (used when <Menu theme="dark">). AntD falls back to
      // colorPrimary for the selected background if these are missing, which
      // paints the item pure white on our palette and hides the white label.
      darkItemBg: COLORS.black,
      darkSubMenuItemBg: COLORS.black,
      darkItemSelectedBg: COLORS.gray800,
      darkItemSelectedColor: COLORS.white,
      darkItemHoverBg: COLORS.gray850,
      darkItemHoverColor: COLORS.white,
      darkItemColor: COLORS.gray200,
      darkGroupTitleColor: COLORS.gray400,
    },
    Layout: {
      siderBg: COLORS.black,
      headerBg: COLORS.black,
      bodyBg: COLORS.black,
    },
    Button: {
      defaultBg: COLORS.gray900,
      defaultBorderColor: COLORS.gray600,
      defaultColor: COLORS.gray100,
      primaryColor: COLORS.black,
    },
    DatePicker: { colorBgContainer: COLORS.gray900 },
    Segmented: {
      itemSelectedBg: COLORS.white,
      itemSelectedColor: COLORS.black,
      itemColor: COLORS.gray300,
      trackBg: COLORS.gray900,
    },
    Tabs: {
      itemColor: COLORS.gray400,
      itemSelectedColor: COLORS.white,
      inkBarColor: COLORS.white,
    },
    Tag: {
      defaultBg: COLORS.gray800,
      defaultColor: COLORS.gray100,
    },
    Empty: {
      colorTextDisabled: COLORS.gray500,
    },
  },
};

// =========================================================================
// 6. Recharts shared styling
// =========================================================================

export const CHART_COLORS = {
  grid: COLORS.gray800,
  gridDash: '3 3',
  axisTick: COLORS.gray400,
  tooltipBg: COLORS.gray900,
  tooltipBorder: COLORS.gray700,
  tooltipText: COLORS.gray100,
} as const;

export const CHART_TOOLTIP_STYLE = {
  contentStyle: {
    backgroundColor: CHART_COLORS.tooltipBg,
    border: `1px solid ${CHART_COLORS.tooltipBorder}`,
    color: CHART_COLORS.tooltipText,
    borderRadius: SHAPE.sm,
  },
  labelStyle: { color: CHART_COLORS.tooltipText, fontWeight: 500 },
  itemStyle: { color: CHART_COLORS.tooltipText },
} as const;

// Series palette — grayscale ramp from white to dark gray, for up to 6 series.
export const CHART_PALETTE = [
  COLORS.white,
  COLORS.gray200,
  COLORS.gray400,
  COLORS.gray500,
  COLORS.gray600,
  COLORS.gray700,
] as const;

// =========================================================================
// 7. Platform colors — kept as a map so charts can render multiple platforms
//    consistently. With ChatGPT as the default single platform, this is a
//    bright white on dark background.
// =========================================================================

export const PLATFORM_COLORS: Record<string, string> = {
  chatgpt: COLORS.white,
};

// =========================================================================
// 8. Tag style helper
// =========================================================================

export function tagStyle(hex: string): React.CSSProperties {
  return {
    backgroundColor: COLORS.gray800,
    color: hex,
    border: `1px solid ${COLORS.gray700}`,
  };
}

// =========================================================================
// 9. Semantic aliases used by existing components
// =========================================================================

export const DS = {
  text: COLORS.gray100,
  textSecondary: COLORS.gray300,
  textTertiary: COLORS.gray400,
  textDisabled: COLORS.gray500,
  bgBase: COLORS.black,
  bgContainer: COLORS.gray900,
  bgContent: COLORS.gray950,
  bgHover: COLORS.gray800,
  border: COLORS.gray700,
  borderSecondary: COLORS.gray800,
  success: COLORS.gray100,
  error: COLORS.white,
  warning: COLORS.gray300,
  accent: COLORS.white,
} as const;

// =========================================================================
// 10. Pre-built status tag styles
// =========================================================================

export const STATUS_TAG_STYLES = {
  success: tagStyle(DS.success),
  error: tagStyle(DS.error),
  warning: tagStyle(DS.warning),
  neutral: tagStyle(DS.textTertiary),
  accent: tagStyle(DS.accent),
} as const;

// =========================================================================
// 11. Compatibility aliases — keep older component imports working.
// =========================================================================

export const ADS_COLORS = {
  surface: {
    surface: COLORS.black,
    surfaceDim: COLORS.black,
    surfaceBright: COLORS.gray900,
    containerLowest: COLORS.black,
    containerLow: COLORS.gray950,
    container: COLORS.gray900,
    containerHigh: COLORS.gray850,
    containerHighest: COLORS.gray800,
    onSurface: COLORS.gray100,
    onSurfaceVariant: COLORS.gray300,
    onSurfaceHint: COLORS.gray400,
  },
  primary: {
    primary: COLORS.white,
    onPrimary: COLORS.black,
    container: COLORS.gray100,
    onContainer: COLORS.black,
  },
  secondary: {
    secondary: COLORS.gray300,
    onSecondary: COLORS.black,
    container: COLORS.gray800,
    onContainer: COLORS.gray100,
  },
  error: {
    error: COLORS.white,
    onError: COLORS.black,
    container: COLORS.gray800,
    onContainer: COLORS.white,
  },
  success: {
    success: COLORS.gray100,
    onSuccess: COLORS.black,
    container: COLORS.gray800,
    onContainer: COLORS.gray100,
  },
  warning: {
    warning: COLORS.gray300,
    onWarning: COLORS.black,
    container: COLORS.gray800,
    onContainer: COLORS.gray300,
  },
  background: COLORS.black,
  onBackground: COLORS.gray100,
  outline: {
    outline: COLORS.gray500,
    variantMedium: COLORS.gray600,
    variant: COLORS.gray700,
  },
  scrim: 'rgba(0, 0, 0, 0.65)',
} as const;

export const ADS_SHAPE = SHAPE;
export const ADS_SPACER = SPACER;
export const ADS_ELEVATION = ELEVATION;
