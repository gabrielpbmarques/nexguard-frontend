/* eslint-disable react/display-name */
import { NexguardColors } from '@/constants/Colors';
import { SignUpDto } from '@/types/api';
import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Input } from '../ui/Input';

interface Step1PersonalInfoProps {
  formData: SignUpDto;
  errors: Partial<SignUpDto>;
  onUpdateField: (field: keyof SignUpDto, value: string) => void;
  onNext: () => void;
}

export interface Step1PersonalInfoRef {
  focusFirstInput: () => void;
}

export const Step1PersonalInfo = forwardRef<Step1PersonalInfoRef, Step1PersonalInfoProps>(
  ({ formData, errors, onUpdateField, onNext }, ref) => {
    type TextInputRef = React.ComponentRef<typeof TextInput>;
    const nameRef = useRef<TextInputRef>(null);
    const emailRef = useRef<TextInputRef>(null);
    const phoneRef = useRef<TextInputRef>(null);
    const cpfRef = useRef<TextInputRef>(null);
    const birthDateRef = useRef<TextInputRef>(null);

    useImperativeHandle(ref, () => ({
      focusFirstInput: () => {
        nameRef.current?.focus();
      },
    }));

    const handlePhoneChange = (text: string) => {
      let masked = text.replace(/\D/g, '');
      if (masked.length >= 2) masked = '(' + masked.substring(0, 2) + ') ' + masked.substring(2);
      if (masked.length >= 10) masked = masked.substring(0, 10) + '-' + masked.substring(10, 14);
      onUpdateField('phone', masked);
    };

    const handleDocumentChange = (text: string) => {
      let masked = text.replace(/\D/g, '');
      if (masked.length >= 3) masked = masked.substring(0, 3) + '.' + masked.substring(3);
      if (masked.length >= 7) masked = masked.substring(0, 7) + '.' + masked.substring(7);
      if (masked.length >= 11) masked = masked.substring(0, 11) + '-' + masked.substring(11, 13);
      onUpdateField('document', masked);
    };

    const handleBirthDateChange = (text: string) => {
      let masked = text.replace(/\D/g, '');
      if (masked.length >= 2) masked = masked.substring(0, 2) + '/' + masked.substring(2);
      if (masked.length >= 5) masked = masked.substring(0, 5) + '/' + masked.substring(5, 9);
      onUpdateField('birthDate', masked);
    };

    return (
      <View style={styles.container}>
        <Text style={styles.title}>Informações Pessoais</Text>
        <Text style={styles.description}>
          Preencha seus dados pessoais para criar sua conta
        </Text>

        <Input
          label="Nome completo"
          placeholder="Digite seu nome completo"
          value={formData.name}
          onChangeText={(value) => onUpdateField('name', value)}
          error={errors.name}
          ref={nameRef}
          returnKeyType="next"
          blurOnSubmit={false}
          onSubmitEditing={() => emailRef.current?.focus()}
        />

        <Input
          label="E-mail"
          placeholder="Digite seu e-mail"
          value={formData.email}
          onChangeText={(value) => onUpdateField('email', value)}
          error={errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          ref={emailRef}
          returnKeyType="next"
          blurOnSubmit={false}
          onSubmitEditing={() => phoneRef.current?.focus()}
        />

        <Input
          label="Telefone"
          placeholder="(00) 00000-0000"
          value={formData.phone}
          onChangeText={handlePhoneChange}
          error={errors.phone}
          keyboardType="phone-pad"
          ref={phoneRef}
          returnKeyType="next"
          blurOnSubmit={false}
          onSubmitEditing={() => cpfRef.current?.focus()}
          maxLength={15}
        />

        <Input
          label="CPF"
          placeholder="000.000.000-00"
          value={formData.document}
          onChangeText={handleDocumentChange}
          error={errors.document}
          keyboardType="numeric"
          ref={cpfRef}
          returnKeyType="next"
          blurOnSubmit={false}
          onSubmitEditing={() => birthDateRef.current?.focus()}
          maxLength={14}
        />

        <Input
          label="Data de nascimento"
          placeholder="DD/MM/AAAA"
          value={formData.birthDate}
          onChangeText={handleBirthDateChange}
          error={errors.birthDate}
          keyboardType="numeric"
          ref={birthDateRef}
          returnKeyType="done"
          onSubmitEditing={onNext}
          maxLength={10}
        />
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
    fontSize: 18, color: NexguardColors.gray400,
    textAlign: 'center', marginBottom: 30, lineHeight: 22,
  },
});
