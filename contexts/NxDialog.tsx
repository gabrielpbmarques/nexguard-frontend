// src/components/ui/NxDialog.tsx
import { NexguardColors } from '@/constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import * as React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Button, Dialog, Portal, Text } from 'react-native-paper';

type NxDialogVariant = 'default' | 'success' | 'warning' | 'error' | 'emergency';

type NxDialogProps = {
  visible: boolean;
  title?: string;
  message?: string;
  children?: React.ReactNode;

  confirmText?: string;
  cancelText?: string;
  onConfirm?: () => void;
  onCancel?: () => void;
  loading?: boolean;
  destructive?: boolean;

  dismissable?: boolean;
  variant?: NxDialogVariant;
  icon?: keyof typeof Ionicons.glyphMap;

  /** Ativa o efeito vidro no backdrop (iOS vibe) */
  glass?: boolean;
};

export function NxDialog({
  visible,
  title,
  message,
  children,
  confirmText = 'OK',
  cancelText,
  onConfirm,
  onCancel,
  loading = false,
  destructive = false,
  dismissable = true,
  variant = 'default',
  icon,
  glass = true,
}: NxDialogProps) {
  console.log(variant)
  const palette = getPalette(variant, destructive);

  const chosenIcon =
    icon ??
    (variant === 'success' ? 'checkmark-circle-outline' :
     variant === 'warning' ? 'warning-outline' :
     variant === 'emergency' ? 'alert-circle-outline' :
     variant === 'error'   ? 'close-circle-outline'  :
     'information-circle-outline');

  return (
    <Portal>
      {/* Glass backdrop */}
      {visible && glass && (
        <View pointerEvents="none" style={StyleSheet.absoluteFillObject}>
          <BlurView
            intensity={Platform.OS === 'ios' ? 30 : 20}
            tint="dark"
            style={StyleSheet.absoluteFill}
          />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.25)' }]} />
        </View>
      )}

      <Dialog
        visible={visible}
        onDismiss={dismissable ? onCancel : undefined}
        style={[styles.dialog, { borderColor: palette.border }]}
      >
        <View style={styles.header}>
          <View
            style={[
              styles.iconWrap,
              { backgroundColor: palette.iconBg, borderColor: palette.iconBorder },
            ]}
          >
            <Ionicons name={chosenIcon as any} size={22} color={palette.icon} />
          </View>
          {title ? <Text style={styles.title}>{title}</Text> : null}
        </View>

        {(message || children) && (
          <Dialog.Content style={styles.content}>
            {message ? <Text style={styles.message}>{message}</Text> : null}
            {children}
          </Dialog.Content>
        )}

        {/* Ações custom: espaçadas e responsivas */}
        <View style={styles.actionsRow}>
          {cancelText ? (
            <Button
              mode="text"
              onPress={onCancel}
              disabled={loading}
              textColor={NexguardColors.gray300}
              style={styles.actionBtn}
              contentStyle={styles.actionBtnContent}
            >
              {cancelText}
            </Button>
          ) : null}

          <Button
            mode="contained"
            onPress={onConfirm}
            loading={loading}
            disabled={loading}
            buttonColor={palette.ctaBg}
            textColor={palette.ctaText}
            style={[styles.actionBtn, styles.confirm]}
            contentStyle={styles.actionBtnContent}
          >
            {confirmText}
          </Button>
        </View>
      </Dialog>
    </Portal>
  );
}

/* ===== helpers ===== */

function addAlpha(hex: string, alpha: number) {
  const a = Math.round(alpha * 255);
  const aa = a.toString(16).padStart(2, '0').toUpperCase();
  if (/^#([A-Fa-f0-9]{6})$/.test(hex)) return `${hex}${aa}`;
  return hex;
}

function getPalette(variant: NxDialogVariant, destructive: boolean) {
  const base = {
    border: NexguardColors.gray700,
    icon: NexguardColors.primary,
    iconBg: addAlpha(NexguardColors.primary, 0.12),
    iconBorder: addAlpha(NexguardColors.primary, 0.33),
    ctaBg: destructive ? NexguardColors.error : NexguardColors.primary,
    ctaText: NexguardColors.white,
  };

  if (variant === 'success') {
    return {
      ...base,
      icon: NexguardColors.success,
      iconBg: addAlpha(NexguardColors.success, 0.12),
      iconBorder: addAlpha(NexguardColors.success, 0.33),
      ctaBg: destructive ? NexguardColors.error : NexguardColors.success,
    };
  }
  if (variant === 'warning') {
    return {
      ...base,
      icon: NexguardColors.warning,
      iconBg: addAlpha(NexguardColors.warning, 0.12),
      iconBorder: addAlpha(NexguardColors.warning, 0.33),
      ctaBg: destructive ? NexguardColors.error : NexguardColors.warning,
      ctaText: NexguardColors.text,
    };
  }
  if (variant === 'error') {
    return {
      ...base,
      icon: NexguardColors.error,
      iconBg: addAlpha(NexguardColors.error, 0.12),
      iconBorder: addAlpha(NexguardColors.error, 0.33),
      ctaBg: NexguardColors.error,
    };
  }
  if (variant === 'emergency') {
    return {
      ...base,
      icon: NexguardColors.error,
      iconBg: addAlpha(NexguardColors.error, 0.12),
      iconBorder: addAlpha(NexguardColors.error, 0.33),
      ctaBg: NexguardColors.error,
    };
  }
  return base;
}

/* ===== styles ===== */

const styles = StyleSheet.create({
  dialog: {
    backgroundColor: NexguardColors.gray800,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    paddingTop: 18,
    paddingHorizontal: 20,
  },
  iconWrap: {
    alignSelf: 'center',
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  title: {
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '700',
    color: NexguardColors.white,
    marginBottom: 6,
  },
  content: {
    paddingTop: 0,
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  message: {
    textAlign: 'center',
    fontSize: 17,
    lineHeight: 22,
    color: NexguardColors.gray300,
  },

  // Ações com respiro e sem "espremido"
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    gap: 12,                 // RN 0.71+; se usar <0.71, trocamos por margins
    paddingHorizontal: 16,
    paddingVertical: 12,
  } as any,
  actionBtn: {
    flex: 1,
    minWidth: 120,
    borderRadius: 10,
  },
  actionBtnContent: {
    height: 44,
  },
  confirm: {
    // só espaço visual; cor vem do palette
  },
});
