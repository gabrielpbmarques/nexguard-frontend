/* eslint-disable react/display-name */
import { NexguardColors } from '@/constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Button } from '../ui/Button';
import type { CodeInputHandle } from '../ui/CodeInput';
import { CodeInput } from '../ui/CodeInput';

interface Step4VerificationProps {
  phone: string;
  smsCode: string;
  isSmsSent: boolean;
  smsVerified: boolean;
  isLoading: boolean;
  onSmsCodeChange: (code: string) => void;
  onSendSms: () => void;
  onVerifySms: () => void;
  onFinish: () => void; // mantido, mas sem usar botão interno
}

export interface Step4VerificationRef {
  focusFirstInput: () => void;
}

export const Step4Verification = forwardRef<Step4VerificationRef, Step4VerificationProps>(
  ({ phone, smsCode, isSmsSent, smsVerified, isLoading, onSmsCodeChange, onSendSms, onVerifySms }, ref) => {
    const codeRef = useRef<CodeInputHandle | null>(null);

    useImperativeHandle(ref, () => ({
      focusFirstInput: () => {
        if (isSmsSent && !smsVerified) codeRef.current?.focus?.();
      },
    }));

    useEffect(() => {
      if (isSmsSent && !smsVerified) {
        const t = setTimeout(() => codeRef.current?.focus?.(), 120);
        return () => clearTimeout(t);
      }
    }, [isSmsSent, smsVerified]);

    const formatPhoneForDisplay = (phoneNumber: string) => {
      const cleaned = phoneNumber.replace(/\D/g, '');
      if (cleaned.length === 11) {
        return `(${cleaned.slice(0, 2)}) ${cleaned.slice(2, 7)}-${cleaned.slice(7)}`;
      }
      return phoneNumber;
    };

    return (
      <View style={styles.container}>
        <Text style={styles.title}>Verificação do Telefone</Text>
        <Text style={styles.description}>
          {!isSmsSent
            ? `Confirme seu número ${formatPhoneForDisplay(phone)} para segurança`
            : `Digite o código enviado para ${formatPhoneForDisplay(phone)}`
          }
        </Text>

        <View style={styles.verificationContainer}>
          {!isSmsSent ? (
            <View style={styles.phoneDisplayContainer}>
              <Ionicons name="call" size={20} color={NexguardColors.primary} />
              <Text style={styles.phoneDisplayText}>{formatPhoneForDisplay(phone)}</Text>
            </View>
          ) : (
            <View style={styles.smsVerificationContainer}>
              <View style={styles.codeInputContainer}>
                <Text style={styles.codeInputLabel}>Código de Verificação</Text>
                <CodeInput
                  ref={codeRef}
                  length={6}
                  value={smsCode}
                  onChangeText={onSmsCodeChange}
                  style={styles.codeInput}
                  disabled={smsVerified}
                  autoFocus
                />
              </View>

              {smsVerified && (
                <View style={styles.verifiedPill}>
                  <Ionicons name="checkmark-circle" size={20} color={NexguardColors.success} />
                  <Text style={styles.verifiedText}>Telefone verificado</Text>
                </View>
              )}
            </View>
          )}

          <View style={styles.buttonsContainer}>
            {!isSmsSent ? (
              <Button
                title="Enviar código por SMS"
                onPress={onSendSms}
                loading={isLoading}
                fullWidth
              />
            ) : !smsVerified ? (
              <>
                <Button
                  title="Verificar código"
                  onPress={onVerifySms}
                  loading={isLoading}
                  disabled={smsCode.length !== 6}
                  fullWidth
                  style={styles.verifyButton}
                />
                <TouchableOpacity
                  style={styles.resendButton}
                  onPress={onSendSms}
                  disabled={isLoading}
                >
                  <Text style={styles.resendButtonText}>Reenviar código</Text>
                </TouchableOpacity>
              </>
            ) : (
              // Nada aqui: quem finaliza é o botão do footer fixo no RegisterScreen
              <View style={{ height: 8 }} />
            )}
          </View>
        </View>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: { flex: 1 },
  title: {
    fontSize: 26, fontWeight: 'bold', color: NexguardColors.white,
    marginBottom: 8, textAlign: 'center',
  },
  description: {
    fontSize: 18, color: NexguardColors.gray400, textAlign: 'center',
    marginBottom: 30, lineHeight: 22,
  },
  verificationContainer: { alignItems: 'center' },
  phoneDisplayContainer: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: NexguardColors.gray800,
    paddingHorizontal: 15, paddingVertical: 12,
    borderRadius: 8, marginBottom: 20,
  },
  phoneDisplayText: {
    fontSize: 18, color: NexguardColors.white, marginLeft: 10, fontWeight: '500',
  },
  smsVerificationContainer: { width: '100%', alignItems: 'center' },
  codeInputContainer: { width: '100%', alignItems: 'center', marginBottom: 16 },
  codeInputLabel: { fontSize: 18, color: NexguardColors.white, marginBottom: 10, fontWeight: '500' },
  codeInput: { marginBottom: 8 },
  verifiedPill: {
    flexDirection: 'row', alignItems: 'center',
    alignSelf: 'center',
    gap: 8 as any,
    borderWidth: 1, borderColor: NexguardColors.success,
    backgroundColor: 'transparent',
    paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 999,
    marginTop: 4,
  },
  verifiedText: { color: NexguardColors.success, fontWeight: '600' },

  buttonsContainer: { width: '100%', marginTop: 12 },
  verifyButton: { marginBottom: 8 },
  resendButton: { alignItems: 'center', paddingVertical: 10 },
  resendButtonText: { fontSize: 16, color: NexguardColors.primary, textDecorationLine: 'underline' },
});
