import { Ionicons } from '@expo/vector-icons';
import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { NexguardColors } from '../../constants/Colors';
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
    onFinish: () => void;
}

export interface Step4VerificationRef {
    focusFirstInput: () => void;
}

export const Step4Verification = forwardRef<Step4VerificationRef, Step4VerificationProps>(
    ({
        phone,
        smsCode,
        isSmsSent,
        smsVerified,
        isLoading,
        onSmsCodeChange,
        onSendSms,
        onVerifySms,
        onFinish
    }, ref) => {
        // Tenta focar o CodeInput (dependendo de como seu componente expõe o foco)
        const codeRef = useRef<CodeInputHandle | null>(null);

        useImperativeHandle(ref, () => ({
            focusFirstInput: () => {
                if (isSmsSent && !smsVerified) {
                    codeRef.current?.focus?.();
                }
            },
        }));

        // Se SMS acabou de ser enviado, tenta focar automaticamente o CodeInput
        useEffect(() => {
            if (isSmsSent && !smsVerified) {
                // pequena graça pro teclado subir bonitinho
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
                            <Text style={styles.phoneDisplayText}>
                                {formatPhoneForDisplay(phone)}
                            </Text>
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
                                <View style={styles.verifiedContainer}>
                                    <Ionicons name="checkmark-circle" size={24} color={NexguardColors.success} />
                                    <Text style={styles.verifiedText}>Telefone verificado com sucesso!</Text>
                                </View>
                            )}
                        </View>
                    )}

                    <View style={styles.buttonsContainer}>
                        {!isSmsSent ? (
                            <Button
                                title="Enviar Código SMS"
                                onPress={onSendSms}
                                loading={isLoading}
                                style={styles.sendSmsButton}
                            />
                        ) : (
                            <>
                                {!smsVerified ? (
                                    <>
                                        <Button
                                            title="Verificar Código"
                                            onPress={onVerifySms}
                                            loading={isLoading}
                                            disabled={smsCode.length !== 6}
                                            style={styles.verifyButton}
                                        />
                                        <TouchableOpacity
                                            style={styles.resendButton}
                                            onPress={onSendSms}
                                            disabled={isLoading}
                                        >
                                            <Text style={styles.resendButtonText}>Reenviar Código</Text>
                                        </TouchableOpacity>
                                    </>
                                ) : (
                                    <Button
                                        title="Finalizar Cadastro"
                                        onPress={onFinish}
                                        loading={isLoading}
                                        style={styles.finishButton}
                                    />
                                )}
                            </>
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
        fontSize: 24,
        fontWeight: 'bold',
        color: NexguardColors.white,
        marginBottom: 8,
        textAlign: 'center',
    },
    description: {
        fontSize: 16,
        color: NexguardColors.gray400,
        textAlign: 'center',
        marginBottom: 30,
        lineHeight: 22,
    },
    verificationContainer: { alignItems: 'center' },
    phoneDisplayContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: NexguardColors.gray800,
        paddingHorizontal: 15,
        paddingVertical: 12,
        borderRadius: 8,
        marginBottom: 20,
    },
    phoneDisplayText: {
        fontSize: 16,
        color: NexguardColors.white,
        marginLeft: 10,
        fontWeight: '500',
    },
    smsVerificationContainer: {
        width: '100%',
        alignItems: 'center',
    },
    codeInputContainer: {
        width: '100%',
        alignItems: 'center',
        marginBottom: 20,
    },
    codeInputLabel: {
        fontSize: 16,
        color: NexguardColors.white,
        marginBottom: 10,
        fontWeight: '500',
    },
    codeInput: { marginBottom: 10 },
    verifiedContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: NexguardColors.success,
        paddingHorizontal: 20,
        paddingVertical: 15,
        borderRadius: 8,
        marginBottom: 20,
    },
    verifiedText: {
        fontSize: 16,
        color: NexguardColors.white,
        marginLeft: 10,
        fontWeight: '600',
    },
    buttonsContainer: { width: '100%' },
    sendSmsButton: { marginTop: 10 },
    verifyButton: { marginBottom: 10 },
    resendButton: { alignItems: 'center', paddingVertical: 12 },
    resendButtonText: { fontSize: 16, color: NexguardColors.primary, textDecorationLine: 'underline' },
    finishButton: { backgroundColor: NexguardColors.success },
});
