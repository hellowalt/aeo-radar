/* =========================================================================
 * AEO Radar — Minimal Black & White Theme
 *
 * A grayscale-only design system. White backgrounds, black text, gray
 * accents. No color — the data is the visual.
 *
 * Exports:
 *   COLORS       — grayscale palette (ramp from #ffffff to #000000)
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
  white: '#ffffff',
  gray50: '#fafafa',
  gray100: '#f4f4f4',
  gray200: '#e5e5e5',
  gray300: '#d4d4d4',
  gray400: '#a3a3a3',
  gray500: '#737373',
  gray600: '#525252',
  gray700: '#404040',
  gray800: '#262626',
  gray900: '#171717',
  black: '#000000',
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
// 4. Elevation — very soft, only for hovered/raised elements
// =========================================================================

export const ELEVATION = {
  e1: '0 1px 2px rgba(0,0,0,0.04), 0 1px 3px rgba(0,0,0,0.06)',
  e2: '0 2px 4px rgba(0,0,0,0.04), 0 4px 8px rgba(0,0,0,0.06)',
  e3: '0 4px 8px rgba(0,0,0,0.06), 0 8px 16px rgba(0,0,0,0.08)',
} as const;

// =========================================================================
// 5. AntD ThemeConfig — light / minimal
// =========================================================================

export const appTheme: ThemeConfig = {
  algorithm: theme.defaultAlgorithm,
  token: {
    colorPrimary: COLORS.black,
    colorBgBase: COLORS.white,
    colorBgContainer: COLORS.white,
    colorBgElevated: COLORS.white,
    colorBgLayout: COLORS.gray50,
    colorText: COLORS.gray900,
    colorTextSecondary: COLORS.gray600,
    colorTextTertiary: COLORS.gray500,
    colorBorder: COLORS.gray200,
    colorBorderSecondary: COLORS.gray100,
    colorSuccess: COLORS.gray800,
    colorError: COLORS.gray900,
    colorWarning: COLORS.gray600,
    colorInfo: COLORS.gray700,
    borderRadius: SHAPE.sm,
    fontFamily:
      "'Inter', -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', sans-serif",
  },
  components: {
    Card: {
      colorBgContainer: COLORS.white,
      headerBg: COLORS.white,
    },
    Table: {
      colorBgContainer: COLORS.white,
      headerBg: COLORS.gray50,
      rowHoverBg: COLORS.gray50,
      borderColor: COLORS.gray200,
    },
    Menu: {
      itemBg: COLORS.white,
      itemSelectedBg: COLORS.gray100,
      itemSelectedColor: COLORS.black,
      itemHoverBg: COLORS.gray50,
    },
    Layout: {
      siderBg: COLORS.white,
      headerBg: COLORS.white,
      bodyBg: COLORS.gray50,
    },
    Button: {
      defaultBg: COLORS.white,
      defaultBorderColor: COLORS.gray300,
      primaryColor: COLORS.white,
    },
    DatePicker: { colorBgContainer: COLORS.white },
    Segmented: {
      itemSelectedBg: COLORS.black,
      itemSelectedColor: COLORS.white,
    },
    Tabs: {
      itemColor: COLORS.gray500,
      itemSelectedColor: COLORS.black,
      inkBarColor: COLORS.black,
    },
  },
};

// =========================================================================
// 6. Recharts shared styling
// =========================================================================

export const CHART_COLORS = {
  grid: COLORS.gray200,
  gridDash: '3 3',
  axisTick: COLORS.gray500,
  tooltipBg: COLORS.white,
  tooltipBorder: COLORS.gray300,
  tooltipText: COLORS.gray900,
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

// Series palette — grayscale ramp from dark to light, for up to 6 series.
export const CHART_PALETTE = [
  COLORS.black,
  COLORS.gray700,
  COLORS.gray500,
  COLORS.gray400,
  COLORS.gray300,
  COLORS.gray200,
] as const;

// =========================================================================
// 7. Platform colors — kept as a map so charts can render multiple platforms
//    consistently. With ChatGPT as the default single platform, this simply
//    returns a dark gray.
// =========================================================================

export const PLATFORM_COLORS: Record<string, string> = {
  chatgpt: COLORS.black,
};

// =========================================================================
// 8. Tag style helper
// =========================================================================

export function tagStyle(hex: string): React.CSSProperties {
  return {
    backgroundColor: COLORS.gray50,
    color: hex,
    border: `1px solid ${COLORS.gray200}`,
  };
}

// =========================================================================
// 9. Semantic aliases used by existing components
// =========================================================================

export const DS = {
  text: COLORS.gray900,
  textSecondary: COLORS.gray600,
  textTertiary: COLORS.gray500,
  textDisabled: COLORS.gray400,
  bgBase: COLORS.white,
  bgContainer: COLORS.white,
  bgContent: COLORS.gray50,
  bgHover: COLORS.gray100,
  border: COLORS.gray200,
  borderSecondary: COLORS.gray100,
  success: COLORS.gray800,
  error: COLORS.gray900,
  warning: COLORS.gray600,
  accent: COLORS.black,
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
//     These flatten the grayscale palette into the ADS-style nested shape.
// =========================================================================

export const ADS_COLORS = {
  surface: {
    surface: COLORS.white,
    surfaceDim: COLORS.gray50,
    surfaceBright: COLORS.white,
    containerLowest: COLORS.white,
    containerLow: COLORS.gray50,
    container: COLORS.white,
    containerHigh: COLORS.gray100,
    containerHighest: COLORS.gray200,
    onSurface: COLORS.gray900,
    onSurfaceVariant: COLORS.gray600,
    onSurfaceHint: COLORS.gray500,
  },
  primary: {
    primary: COLORS.black,
    onPrimary: COLORS.white,
    container: COLORS.gray900,
    onContainer: COLORS.gray100,
  },
  secondary: {
    secondary: COLORS.gray700,
    onSecondary: COLORS.white,
    container: COLORS.gray200,
    onContainer: COLORS.gray900,
  },
  error: {
    error: COLORS.gray900,
    onError: COLORS.white,
    container: COLORS.gray100,
    onContainer: COLORS.gray900,
  },
  success: {
    success: COLORS.gray800,
    onSuccess: COLORS.white,
    container: COLORS.gray100,
    onContainer: COLORS.gray800,
  },
  warning: {
    warning: COLORS.gray600,
    onWarning: COLORS.white,
    container: COLORS.gray100,
    onContainer: COLORS.gray700,
  },
  background: COLORS.white,
  onBackground: COLORS.gray900,
  outline: {
    outline: COLORS.gray400,
    variantMedium: COLORS.gray300,
    variant: COLORS.gray200,
  },
  scrim: 'rgba(0, 0, 0, 0.4)',
} as const;

export const ADS_SHAPE = SHAPE;
export const ADS_SPACER = SPACER;
export const ADS_ELEVATION = ELEVATION;
