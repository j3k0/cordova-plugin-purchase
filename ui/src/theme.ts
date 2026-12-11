/**
 * Theme: same fields as react-native-iaptic's IapticTheme, mapped to CSS
 * custom properties. Apps can also set the variables directly in CSS:
 *
 *   .cdvp-root { --cdvp-primary: #ff7a00; }
 */
import type { CSSProperties } from 'react';

export interface PurchaseUITheme {
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  textColor: string;
  secondaryTextColor: string;
  borderColor: string;
  successColor: string;
  warningColor: string;
  errorColor: string;
  /** Corner radius of the sheet and cards, e.g. "16px" */
  radius: string;
  /** Font family; defaults to the system font */
  fontFamily: string;
}

const VARS: Record<keyof PurchaseUITheme, string> = {
  primaryColor: '--cdvp-primary',
  secondaryColor: '--cdvp-secondary',
  backgroundColor: '--cdvp-bg',
  textColor: '--cdvp-text',
  secondaryTextColor: '--cdvp-text-muted',
  borderColor: '--cdvp-border',
  successColor: '--cdvp-success',
  warningColor: '--cdvp-warning',
  errorColor: '--cdvp-error',
  radius: '--cdvp-radius',
  fontFamily: '--cdvp-font',
};

/** Convert a (partial) theme to inline CSS variables */
export function themeToStyle(theme?: Partial<PurchaseUITheme>): CSSProperties {
  const style: Record<string, string> = {};
  if (!theme) return style;
  (Object.keys(theme) as (keyof PurchaseUITheme)[]).forEach(key => {
    const value = theme[key];
    if (value && VARS[key]) style[VARS[key]] = value;
  });
  return style as CSSProperties;
}

/** Light/dark appearance. "auto" follows the OS setting. */
export type ColorScheme = 'light' | 'dark' | 'auto';

export function schemeClass(scheme: ColorScheme = 'light'): string {
  return scheme === 'light' ? '' : ` cdvp-${scheme}`;
}
