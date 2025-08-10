import * as React from 'react';
import { Alert } from 'react-native';
import { NxDialog } from './NxDialog';

export type DialogVariant = 'default' | 'success' | 'warning' | 'error';

export type DialogOptions = {
  title?: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm?: () => void;
  onCancel?: () => void;
  loading?: boolean;
  variant?: DialogVariant;
  destructive?: boolean;
  dismissable?: boolean;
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
    console.log('inferVariant', title, buttons);
    if (buttons && buttons.some(b => b.style === 'destructive')) return 'error';
    const t = (title || '').toLowerCase();
    if (t.includes('erro') || t.includes('error') || t.includes('falha')) return 'error';
    if (t.includes('aten') || t.includes('warn') || t.includes('cuidado')) return 'warning';
    if (
        t.includes('sucesso') ||
        t.includes('ok') ||
        t.includes('pronto') ||
        t.includes('feito') ||
        t.includes('✅') ||
        t.includes('atualizado')
    ) return 'success';
    return 'default';
  }

  React.useEffect(() => {
    const original = Alert.alert;
    (Alert as any).alert = (
      title: string,
      message?: string,
      buttons?: Array<{ text?: string; onPress?: () => void; style?: 'cancel' | 'destructive' | 'default' }>,
      _options?: any
    ) => {
      if (!buttons || buttons.length === 0) {
        show({ title, message, confirmText: 'OK', cancelText: undefined, onConfirm: undefined, dismissable: true, variant: inferVariant(title) });
        return;
      }
      if (buttons.length === 1) {
        const b = buttons[0];
        show({ title, message, confirmText: b.text || 'OK', cancelText: undefined, onConfirm: b.onPress, dismissable: true, destructive: b.style === 'destructive', variant: inferVariant(title, buttons) });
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
        dismissable: true,
        destructive: confirmBtn.style === 'destructive',
        variant: inferVariant(title, buttons)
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
        cancelText={opts.cancelText}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
        loading={!!opts.loading}
        variant={opts.variant || 'default'}
        destructive={!!opts.destructive}
        dismissable={opts.dismissable !== false}
      />
    </DialogContext.Provider>
  );
}

export function useDialog() {
  const ctx = React.useContext(DialogContext);
  if (!ctx) throw new Error('useDialog must be used within DialogProvider');
  return ctx;
}
