/**
 * Nexguard App Color Palette
 * Material Design token system aligned with the NexGuard Design System.
 * Reference: .github/agents/DESIGN.md
 *
 * Primary:           #006C51 (High-contrast Green — core actions)
 * Primary Container: #4BD9AC (Vibrant Green — status indicators)
 * Inverse Surface:   #283140 (Dark Navy — headers)
 * Surface:           #F9F9FF (Content background)
 */

export const NexguardColors = {
  // ── Primary ─────────────────────────────────────────────────────
  primary: '#006C51',
  primaryDark: '#005A43',
  primaryLight: '#008965',
  primary_container: '#4BD9AC',
  on_primary: '#FFFFFF',
  on_primary_container: '#002117',

  // ── Secondary (Navy) ────────────────────────────────────────────
  secondary: '#283140',
  secondaryLight: '#3A4556',
  secondaryDark: '#1A2332',

  // ── Surface Architecture ────────────────────────────────────────
  surface: '#F9F9FF',
  surface_container_lowest: '#FFFFFF',
  surface_container_low: '#F0F3FF',
  surface_container: '#E8ECF6',
  surface_container_high: '#E0E4EE',
  surface_container_highest: '#D8DCE6',
  surface_light_blue: '#DFE8FD',

  // ── On Surface ──────────────────────────────────────────────────
  on_surface: '#283140',
  on_surface_variant: '#44474F',

  // ── Inverse ─────────────────────────────────────────────────────
  inverse_surface: '#283140',
  inverse_on_surface: '#F0F3FF',

  // ── Outline ─────────────────────────────────────────────────────
  outline: '#74777F',
  outline_variant: '#C4C6D0',

  // ── Neutral ─────────────────────────────────────────────────────
  white: '#FFFFFF',
  background: '#F9F9FF',
  text: '#283140',

  // ── Neutral Variants (Navy-tinted) ──────────────────────────────
  gray100: '#F0F3FF',
  gray200: '#E8ECF6',
  gray300: '#D8DCE6',
  gray400: '#C4C6D0',
  gray500: '#9498A5',
  gray600: '#74777F',
  gray700: '#44474F',
  gray800: '#343A40',
  gray900: '#283140',

  // ── Status ──────────────────────────────────────────────────────
  success: '#28A745',
  warning: '#FFC107',
  warningLight: '#FFF3CD',
  error: '#DC3545',
  errorLight: '#F8D7DA',
  info: '#17A2B8',

  // ── Transparency ────────────────────────────────────────────────
  overlay: 'rgba(40, 49, 64, 0.8)',
  backdrop: 'rgba(40, 49, 64, 0.5)',

  // ── System (shadows & native backdrop only — never for text) ───
  black: '#000000',
};

const tintColorLight = NexguardColors.primary;
const tintColorDark = NexguardColors.white;

export const Colors = {
  light: {
    text: NexguardColors.on_surface,
    background: NexguardColors.surface_container_lowest,
    tint: tintColorLight,
    icon: NexguardColors.outline,
    tabIconDefault: NexguardColors.outline,
    tabIconSelected: tintColorLight,
    card: NexguardColors.surface_container_lowest,
    border: NexguardColors.surface_container,
    notification: NexguardColors.primary,
  },
  dark: {
    text: NexguardColors.white,
    background: NexguardColors.secondary,
    tint: tintColorDark,
    icon: NexguardColors.outline_variant,
    tabIconDefault: NexguardColors.outline_variant,
    tabIconSelected: tintColorDark,
    card: NexguardColors.secondaryLight,
    border: NexguardColors.on_surface_variant,
    notification: NexguardColors.primary,
  },
};
