import type { CSSProperties } from 'react';
import {
  CATEGORY_COLORS,
  CATEGORY_COLOR_ORDER,
  type PresetCategoryColor,
  type VaultCategoryColor,
} from '../types/vault';

const PRESET_HEX_MAP: Record<PresetCategoryColor, string> = {
  emerald: '#10b981',
  sky: '#0ea5e9',
  violet: '#8b5cf6',
  amber: '#fbbf24',
  rose: '#f43f5e',
  teal: '#14b8a6',
  indigo: '#6366f1',
  slate: '#64748b',
};

export function isPresetColor(color?: string): color is PresetCategoryColor {
  return Boolean(color && color in PRESET_HEX_MAP);
}

export function normalizeHexColor(input: string): string | null {
  const trimmed = input.trim();
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  if (/^#[0-9a-fA-F]{6}$/.test(withHash)) {
    return withHash.toUpperCase();
  }
  if (/^#[0-9a-fA-F]{3}$/.test(withHash)) {
    const r = withHash[1];
    const g = withHash[2];
    const b = withHash[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return null;
}

export function resolveCategoryHex(color?: VaultCategoryColor): string {
  if (!color) return PRESET_HEX_MAP.emerald;
  if (isPresetColor(color)) return PRESET_HEX_MAP[color];
  return normalizeHexColor(color) ?? PRESET_HEX_MAP.emerald;
}

export function getCategoryColorLabel(color?: VaultCategoryColor): string {
  if (!color) return CATEGORY_COLORS.emerald.label;
  if (isPresetColor(color)) return CATEGORY_COLORS[color].label;
  return normalizeHexColor(color) ?? CATEGORY_COLORS.emerald.label;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return { r, g, b };
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function hslToHex(h: number, s: number, l: number): string {
  const sn = s / 100;
  const ln = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sn * Math.min(ln, 1 - ln);
  const f = (n: number) =>
    ln - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (x: number) =>
    Math.round(x * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`.toUpperCase();
}

function getContrastTextHex(hex: string): string {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  const luminance =
    0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return luminance > 0.36 ? '#020617' : '#ffffff';
}

export function getCategoryCssVars(color?: VaultCategoryColor): CSSProperties {
  const hex = resolveCategoryHex(color);
  const { r, g, b } = hexToRgb(hex);
  const { h, s, l } = rgbToHsl(r, g, b);

  const btnFg = getContrastTextHex(hex);
  const btnHoverBg = hslToHex(h, s, l > 55 ? Math.max(20, l - 8) : Math.min(82, l + 8));
  const textLight = hslToHex(h, Math.min(95, Math.max(s, s > 8 ? 55 : 0)), Math.min(36, l));
  const textDark = hslToHex(h, Math.min(95, Math.max(s, s > 8 ? 65 : 0)), Math.max(68, l));

  return {
    '--cat-hex': hex,
    '--cat-btn-fg': btnFg,
    '--cat-btn-hover': btnHoverBg,
    '--cat-text-light': textLight,
    '--cat-text-dark': textDark,
    '--cat-tint': `rgba(${r}, ${g}, ${b}, 0.12)`,
    '--cat-tint-hover': `rgba(${r}, ${g}, ${b}, 0.2)`,
    '--cat-header-bg': `rgba(${r}, ${g}, ${b}, 0.06)`,
    '--cat-border': `rgba(${r}, ${g}, ${b}, 0.34)`,
    '--cat-ring': `rgba(${r}, ${g}, ${b}, 0.26)`,
  } as CSSProperties;
}

export function pickNextDistinctCategoryColor(existingCount: number): VaultCategoryColor {
  if (existingCount < CATEGORY_COLOR_ORDER.length) {
    return CATEGORY_COLOR_ORDER[existingCount];
  }
  const offset = existingCount - CATEGORY_COLOR_ORDER.length;
  const hue = Math.round((offset * 137.508 + 24) % 360);
  const saturation = 74;
  const lightness = offset % 2 === 0 ? 54 : 62;
  return hslToHex(hue, saturation, lightness);
}
