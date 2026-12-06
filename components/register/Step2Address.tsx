import { NexguardColors } from '@/constants/Colors';
import { cepService } from '@/services/CepService';
import { SignUpDto } from '@/types/api';
import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Input } from '../ui/Input';
import { LoadingSpinner } from '../ui/LoadingSpinner';

interface Step2AddressProps {
  formData: SignUpDto;
  errors: Partial<SignUpDto>;
  onUpdateField: (field: keyof SignUpDto, value: string) => void;
  onNext: () => void;
}

export interface Step2AddressRef {
  focusFirstInput: () => void;
}

export const Step2Address = forwardRef<Step2AddressRef, Step2AddressProps>(
  ({ formData, errors, onUpdateField, onNext }, ref) => {
    const [isLoadingCep, setIsLoadingCep] = useState(false);

    type TextInputRef = React.ComponentRef<typeof TextInput>;
    const cepRef = useRef<TextInputRef>(null);
    const streetRef = useRef<TextInputRef>(null);
    const numberRef = useRef<TextInputRef>(null);
    const cityRef = useRef<TextInputRef>(null);
    const stateRef = useRef<TextInputRef>(null);

    useImperativeHandle(ref, () => ({
      focusFirstInput: () => {
        cepRef.current?.focus();
      },
    }));

    const searchCep = async (cep: string) => {
      try {
        setIsLoadingCep(true);
        const addressData = await cepService.searchCep(cep);
        if (addressData) {
          onUpdateField('address', addressData.logradouro || '');
          onUpdateField('city', addressData.localidade || '');
          onUpdateField('state', addressData.uf || '');
          setTimeout(() => numberRef.current?.focus(), 80);
        }
      } catch {
      } finally {
        setIsLoadingCep(false);
      }
    };

    const handleZipCodeChange = (text: string) => {
      let maskedCep = text.replace(/\D/g, '');
      if (maskedCep.length > 5) maskedCep = maskedCep.substring(0, 5) + '-' + maskedCep.substring(5, 8);
      onUpdateField('zipCode', maskedCep);

      const cleanCepForSearch = maskedCep.replace(/\D/g, '');
      if (cleanCepForSearch.length === 8) {
        searchCep(cleanCepForSearch);
      }
    };

    return (
      <View style={styles.container}>
        <Text style={styles.title}>Endereço</Text>
        <Text style={styles.description}>
          Informe seu endereço para localização em emergências
        </Text>

        <Input
          ref={cepRef}
          label="CEP"
          placeholder="00000-000"
          value={formData.zipCode}
          onChangeText={handleZipCodeChange}
          keyboardType="numeric"
          leftIcon="location"
          error={errors.zipCode}
          required
          returnKeyType="next"
          blurOnSubmit={false}
          onSubmitEditing={() => streetRef.current?.focus()}
        />

        {isLoadingCep && (
          <View style={styles.loadingContainer}>
            <LoadingSpinner size="small" />
            <Text style={styles.loadingText}>Buscando endereço...</Text>
          </View>
        )}

        <Input
          ref={streetRef}
          label="Endereço"
          placeholder="Rua, Avenida, etc."
          value={formData.address}
          onChangeText={(text) => onUpdateField('address', text)}
          leftIcon="home"
          error={errors.address}
          required
          returnKeyType="next"
          blurOnSubmit={false}
          onSubmitEditing={() => numberRef.current?.focus()}
        />

        <Input
          ref={numberRef}
          label="Número"
          placeholder="123"
          value={formData.number}
          onChangeText={(text) => onUpdateField('number', text)}
          keyboardType="numeric"
          leftIcon="keypad"
          error={errors.number}
          required
          returnKeyType="next"
          blurOnSubmit={false}
          onSubmitEditing={() => cityRef.current?.focus()}
        />

        <Input
          ref={cityRef}
          label="Cidade"
          placeholder="Nome da cidade"
          value={formData.city}
          onChangeText={(text) => onUpdateField('city', text)}
          leftIcon="business"
          error={errors.city}
          required
          returnKeyType="next"
          blurOnSubmit={false}
          onSubmitEditing={() => stateRef.current?.focus()}
        />

        <Input
          ref={stateRef}
          label="Estado"
          placeholder="SP"
          value={formData.state}
          onChangeText={(text) => onUpdateField('state', text.toUpperCase())}
          leftIcon="flag"
          error={errors.state}
          required
          maxLength={2}
          returnKeyType="done"
          onSubmitEditing={onNext}
        />
      </View>
    );
  }
);

Step2Address.displayName = 'Step2Address';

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
  loadingContainer: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 10,
  },
  loadingText: { fontSize: 16, color: NexguardColors.gray400, marginLeft: 10 },
});
