import {
  Alert as RNAlert,
  type AlertButton,
  type AlertOptions,
  type AlertType,
} from 'react-native';

export type AlertVariant =
  | 'default'
  | 'success'
  | 'warning'
  | 'error'
  | 'emergency'
  | (string & {});

export type NxAlertOptions = AlertOptions & {
  type?: AlertVariant;
};

/**
 * Wrapper tipado sobre `Alert` do React Native compativel com a opcao `type`
 * injetada em tempo de execucao pelo `DialogContext`.
 */
export const Alert = {
  alert(
    title: string | null | undefined,
    message?: string | null | undefined,
    buttons?: AlertButton[],
    options?: NxAlertOptions,
  ): void {
    RNAlert.alert(title, message, buttons, options as AlertOptions);
  },
  prompt(
    title: string | null | undefined,
    message?: string | null | undefined,
    callbackOrButtons?: ((text: string) => void) | AlertButton[] | null,
    type?: AlertType | null,
    defaultValue?: string,
    keyboardType?: string,
    options?: AlertOptions,
  ): void {
    RNAlert.prompt(
      title,
      message,
      callbackOrButtons,
      type,
      defaultValue,
      keyboardType,
      options,
    );
  },
};
