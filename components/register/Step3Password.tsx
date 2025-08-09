import React, { forwardRef, useImperativeHandle } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { NexguardColors } from '../../constants/Colors';
import { useInputNavigation } from '../../hooks/useInputNavigation';
import { SignUpDto } from '../../types/api';
import { Input } from '../ui/Input';

interface Step3PasswordProps {
  formData: SignUpDto;
  errors: Partial<SignUpDto>;
  onUpdateField: (field: keyof SignUpDto, value: string) => void;
  onNext: () => void;
}

export interface Step3PasswordRef {
  focusFirstInput: () => void;
}

export const Step3Password = forwardRef<Step3PasswordRef, Step3PasswordProps>(
  ({ formData, errors, onUpdateField, onNext }, ref) => {
    const { createInputRef, handleSubmitEditing, getReturnKeyType } = useInputNavigation();

    // cria refs uma vez só
    const passwordRef = createInputRef('password');
    const confirmRef = createInputRef('confirmPassword');

    useImperativeHandle(ref, () => ({
      focusFirstInput: () => {
        passwordRef.current?.focus();
      },
    }));

    return (
      <View style={styles.container}>
        <Text style={styles.title}>Senha e Confirmação</Text>
        <Text style={styles.description}>
          Crie uma senha segura para proteger sua conta
        </Text>

        <Input
          ref={passwordRef}
          label="Senha"
          placeholder="Mínimo 8 caracteres"
          value={formData.password}
          onChangeText={(text) => onUpdateField('password', text)}
          secureTextEntry
          leftIcon="lock-closed"
          error={errors.password}
          required
          returnKeyType={getReturnKeyType('confirmPassword')}
          onSubmitEditing={handleSubmitEditing('password', 'confirmPassword')}
        />

        <Input
          ref={confirmRef}
          label="Confirmar Senha"
          placeholder="Digite a senha novamente"
          value={formData.confirmPassword}
          onChangeText={(text) => onUpdateField('confirmPassword', text)}
          secureTextEntry
          leftIcon="lock-closed"
          error={errors.confirmPassword}
          required
          returnKeyType="done"
          onSubmitEditing={onNext}
        />

        <View style={styles.termsContainer}>
          <Text style={styles.termsText}>
            Ao criar sua conta, você concorda com nossos{' '}
            <Text style={styles.linkText}>Termos de Uso</Text> e{' '}
            <Text style={styles.linkText}>Política de Privacidade</Text>.
          </Text>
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
  termsContainer: {
    marginTop: 20,
    padding: 15,
    backgroundColor: NexguardColors.gray800,
    borderRadius: 8,
  },
  termsText: {
    fontSize: 12,
    color: NexguardColors.gray400,
    textAlign: 'center',
    lineHeight: 18,
  },
  linkText: {
    color: NexguardColors.primary,
    textDecorationLine: 'underline',
  },
});
