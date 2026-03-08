import { NexguardColors } from '@/constants/Colors';
import { AlertStatus } from '@/types/api';

export function getAlertStatusColor(status: AlertStatus | string): string {
  switch (status) {
    case 'aberto':
      return NexguardColors.error;
    case 'em_atendimento':
      return NexguardColors.warning;
    case 'encerrado':
      return NexguardColors.success;
    default:
      return NexguardColors.gray500;
  }
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const normalized = hex.trim().replace('#', '');
  const full = normalized.length === 3
    ? normalized.split('').map(char => `${char}${char}`).join('')
    : normalized;

  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return null;
  }

  const int = Number.parseInt(full, 16);
  return {
    r: (int >> 16) & 255,
    g: (int >> 8) & 255,
    b: int & 255,
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (value: number) => value.toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export function mixHexColors(colors: string[], fallback = NexguardColors.gray500): string {
  const rgbValues = colors
    .map(hexToRgb)
    .filter((value): value is { r: number; g: number; b: number } => value !== null);

  if (rgbValues.length === 0) {
    return fallback;
  }

  const totals = rgbValues.reduce(
    (acc, current) => ({
      r: acc.r + current.r,
      g: acc.g + current.g,
      b: acc.b + current.b,
    }),
    { r: 0, g: 0, b: 0 }
  );

  return rgbToHex(
    Math.round(totals.r / rgbValues.length),
    Math.round(totals.g / rgbValues.length),
    Math.round(totals.b / rgbValues.length)
  );
}
