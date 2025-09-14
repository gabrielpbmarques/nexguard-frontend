import * as React from 'react';
import { Alert } from 'react-native';
import { NxDialog } from './NxDialog';

export type DialogVariant = 'default' | 'success' | 'warning' | 'error' | 'emergency';

export type DialogOptions = {
  title?: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm?: () => void;
  onCancel?: () => void;
  loading?: boolean;
  variant?: DialogVariant;
  /** Alias para variant, útil quando vindo do Alert.alert options.type */
  type?: DialogVariant;
  destructive?: boolean;
  dismissable?: boolean;
  /** Segue a semântica do Alert.alert: se false, não permite fechar tocando fora/back e mostra apenas OK */
  cancelable?: boolean;
};

type DialogContextValue = {
  show: (opts: DialogOptions) => void;
};

const DialogContext = React.createContext<DialogContextValue | undefined>(undefined);

export function DialogProvider({ children }: { children: React.ReactNode }) {
  const [visible, setVisible] = React.useState(false);
  const [opts, setOpts] = React.useState<DialogOptions>({});

  const show = React.useCallback((options: DialogOptions) => {
    setOpts(options);
    setVisible(true);
  }, []);

  const handleCancel = React.useCallback(() => {
    setVisible(false);
    opts.onCancel?.();
  }, [opts]);

  const handleConfirm = React.useCallback(() => {
    setVisible(false);
    opts.onConfirm?.();
  }, [opts]);

  function inferVariant(title?: string, buttons?: Array<{ style?: 'cancel' | 'destructive' | 'default' }>): DialogVariant {
    const t = (title || '').toLowerCase();
    if (
        t.includes('emergência') ||
        t.includes('urgente')
    ) return 'emergency';
    if (t.includes('erro') || t.includes('error') || t.includes('falha')) return 'error';
    if (t.includes('aten') || t.includes('warn') || t.includes('cuidado')) return 'warning';
    if (
        t.includes('sucesso') ||
        t.includes('ok') ||
        t.includes('pronto') ||
        t.includes('feito') ||
        t.includes('✅') ||
        t.includes('atualizado') ||
        t.includes('criado')
    ) return 'success';
    if (buttons && buttons.some(b => b.style === 'destructive')) return 'error';
    return 'default';
  }

  React.useEffect(() => {
    const original = Alert.alert;
    (Alert as any).alert = (
      title: string,
      message?: string,
      buttons?: Array<{ text?: string; onPress?: () => void; style?: 'cancel' | 'destructive' | 'default' }>,
      options?: { cancelable?: boolean; onDismiss?: () => void; userInterfaceStyle?: 'light' | 'dark'; type?: DialogVariant | string } | any
    ) => {
      const explicitVariant = (options?.type && ['default','success','warning','error','emergency'].includes(String(options.type))
        ? String(options.type)
        : undefined) as DialogVariant | undefined;

      const resolvedVariant = explicitVariant || inferVariant(title, buttons);
      const isCancelable = options?.cancelable !== false;

      if (!buttons || buttons.length === 0) {
        show({
          title,
          message,
          confirmText: 'OK',
          cancelText: undefined,
          onConfirm: undefined,
          dismissable: isCancelable,
          cancelable: isCancelable,
          variant: resolvedVariant,
          type: explicitVariant,
        });
        return;
      }

      // Se cancelable: false, mostramos apenas o botão de confirmação (primeiro não-cancel)
      if (options?.cancelable === false) {
        const confirmBtnOnly = buttons.find(b => b.style !== 'cancel') || buttons[0];
        show({
          title,
          message,
          confirmText: confirmBtnOnly.text || 'OK',
          cancelText: undefined,
          onConfirm: confirmBtnOnly.onPress,
          dismissable: false,
          cancelable: false,
          destructive: confirmBtnOnly.style === 'destructive',
          variant: resolvedVariant,
          type: explicitVariant,
        });
        return;
      }

      if (buttons.length === 1) {
        const b = buttons[0];
        show({
          title,
          message,
          confirmText: b.text || 'OK',
          cancelText: undefined,
          onConfirm: b.onPress,
          dismissable: isCancelable,
          cancelable: isCancelable,
          destructive: b.style === 'destructive',
          variant: resolvedVariant,
          type: explicitVariant,
        });
        return;
      }

      const cancelBtn = buttons.find(b => b.style === 'cancel') || buttons[0];
      const confirmBtn = buttons.find(b => b.style !== 'cancel') || buttons[1] || buttons[0];
      show({
        title,
        message,
        confirmText: confirmBtn.text || 'OK',
        cancelText: cancelBtn.text || 'Cancelar',
        onConfirm: confirmBtn.onPress,
        onCancel: cancelBtn.onPress,
        dismissable: isCancelable,
        cancelable: isCancelable,
        destructive: confirmBtn.style === 'destructive',
        variant: resolvedVariant,
        type: explicitVariant,
      });
    };
    return () => {
      (Alert as any).alert = original;
    };
  }, [show]);

  const value = React.useMemo(() => ({ show }), [show]);

  return (
    <DialogContext.Provider value={value}>
      {children}
      <NxDialog
        visible={visible}
        title={opts.title}
        message={opts.message}
        confirmText={opts.confirmText}
        cancelText={opts.cancelable === false ? undefined : opts.cancelText}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
        loading={!!opts.loading}
        variant={(opts.variant || opts.type || 'default') as any}
        destructive={!!opts.destructive}
        dismissable={
          opts.dismissable === undefined
            ? (opts.cancelable === undefined ? true : !!opts.cancelable)
            : !!opts.dismissable
        }
      />
    </DialogContext.Provider>
  );
}

export function useDialog() {
  const ctx = React.useContext(DialogContext);
  if (!ctx) throw new Error('useDialog must be used within DialogProvider');
  return ctx;
}
