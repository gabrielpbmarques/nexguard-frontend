import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { FormContainer } from '../components/ui/FormContainer';
import { NexguardColors } from '../constants/Colors';
import { apiService } from '../services/api';
import { SignUpDto, UserType } from '../types/api';
import { useMultiStepForm } from '../hooks/useMultiStepForm';
import { useInputNavigation } from '../hooks/useInputNavigation';

export default function RegisterScreen() {
  const router = useRouter();
  const [formData, setFormData] = useState<SignUpDto>({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    document: '',
    documentType: 'CPF',
    birthDate: '',
    zipCode: '',
    address: '',
    city: '',
    state: '',
    number: '',
    country: 'Brasil',
    userType: UserType.CITIZEN,
  });
  const [errors, setErrors] = useState<Partial<SignUpDto>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 3;

  // Multi-step form hook
  const { scrollViewRef, goToNextStep, goToPreviousStep } = useMultiStepForm({
    totalSteps,
    currentStep,
    onStepChange: setCurrentStep,
  });

  // Input navigation hook
  const { createInputRef, handleSubmitEditing, getReturnKeyType } = useInputNavigation();

  const validateStep = (step: number): boolean => {
    const newErrors: Partial<SignUpDto> = {};

    if (step === 1) {
      // Personal Information
      if (!formData.name) newErrors.name = 'Nome é obrigatório';
      if (!formData.email) {
        newErrors.email = 'Email é obrigatório';
      } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
        newErrors.email = 'Email inválido';
      }
      if (!formData.phone) {
        newErrors.phone = 'Telefone é obrigatório';
      } else if (formData.phone.replace(/\D/g, '').length !== 11) {
        newErrors.phone = 'Telefone deve ter 11 dígitos';
      }
      
      if (!formData.document) {
        newErrors.document = 'CPF é obrigatório';
      } else if (formData.document.replace(/\D/g, '').length !== 11) {
        newErrors.document = 'CPF deve ter 11 dígitos';
      }
      if (!formData.birthDate) newErrors.birthDate = 'Data de nascimento é obrigatória';
    } else if (step === 2) {
      // Address Information
      if (!formData.zipCode) newErrors.zipCode = 'CEP é obrigatório';
      if (!formData.address) newErrors.address = 'Endereço é obrigatório';
      if (!formData.city) newErrors.city = 'Cidade é obrigatória';
      if (!formData.state) newErrors.state = 'Estado é obrigatório';
      if (!formData.number) newErrors.number = 'Número é obrigatório';
    } else if (step === 3) {
      // Password and Terms
      if (!formData.password) {
        newErrors.password = 'Senha é obrigatória';
      } else if (formData.password.length < 8) {
        newErrors.password = 'Senha deve ter pelo menos 8 caracteres';
      }
      if (!formData.confirmPassword) {
        newErrors.confirmPassword = 'Confirmação de senha é obrigatória';
      } else if (formData.password !== formData.confirmPassword) {
        newErrors.confirmPassword = 'Senhas não coincidem';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      if (currentStep < totalSteps) {
        goToNextStep();
      } else {
        handleRegister();
      }
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      goToPreviousStep();
    } else {
      router.back();
    }
  };

  // Função para converter data DD/MM/AAAA para ISO 8601
  const formatDateToISO = (dateStr: string): string => {
    if (!dateStr) return '';
    
    // Se já estiver no formato ISO, retorna como está
    if (dateStr.includes('-')) return dateStr;
    
    // Converte DD/MM/AAAA para AAAA-MM-DD
    const [day, month, year] = dateStr.split('/');
    if (day && month && year && day.length === 2 && month.length === 2 && year.length === 4) {
      return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }
    
    return dateStr;
  };

  // Função para remover máscaras dos campos
  const cleanFormData = (data: SignUpDto): SignUpDto => {
    return {
      ...data,
      phone: data.phone.replace(/\D/g, ''), // Remove máscara do telefone
      document: data.document.replace(/\D/g, ''), // Remove máscara do CPF
      birthDate: formatDateToISO(data.birthDate)
    };
  };

  const handleRegister = async () => {
    if (!validateStep(3)) {
      return;
    }

    setIsLoading(true);
    try {
      // Preparar dados limpos (sem máscaras) para envio
      const dataToSend = cleanFormData(formData);
      
      const response = await apiService.register(dataToSend);
      
      // Log para debug
      if (__DEV__) {
        console.log('Register Response:', response);
      }
      
      if (response && (response.status === 200 || response.message)) {
        const message = response.data?.message || response.message || 'Cadastro realizado com sucesso!';
        
        // Determinar título e ação baseado na mensagem
        const isEmailVerificationNeeded = message.toLowerCase().includes('verify');
        const title = isEmailVerificationNeeded ? 'Verifique seu Email' : 'Cadastro Realizado!';
        
        Alert.alert(
          title,
          message,
          [
            {
              text: 'Ir para Login',
              onPress: () => router.replace('/login'),
            },
          ]
        );
      } else {
        // Caso a resposta não seja reconhecida
        console.warn('Unexpected response format:', response);
        Alert.alert(
          'Cadastro Realizado',
          'Sua conta foi criada. Você pode fazer login agora.',
          [
            {
              text: 'Ir para Login',
              onPress: () => router.replace('/login'),
            },
          ]
        );
      }
    } catch (error: any) {
      console.error('Register error:', error);
      Alert.alert(
        'Erro no Cadastro',
        error.message || 'Ocorreu um erro ao criar sua conta. Tente novamente.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsLoading(false);
    }
  };

  const renderStepIndicator = () => (
    <View style={styles.stepIndicator}>
      {Array.from({ length: totalSteps }, (_, index) => (
        <View key={index} style={styles.stepContainer}>
          <View
            style={[
              styles.stepCircle,
              index + 1 <= currentStep && styles.stepCircleActive,
            ]}
          >
            <Text
              style={[
                styles.stepText,
                index + 1 <= currentStep && styles.stepTextActive,
              ]}
            >
              {index + 1}
            </Text>
          </View>
          {index < totalSteps - 1 && (
            <View
              style={[
                styles.stepLine,
                index + 1 < currentStep && styles.stepLineActive,
              ]}
            />
          )}
        </View>
      ))}
    </View>
  );

  const renderStep1 = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Informações Pessoais</Text>
      <Text style={styles.stepDescription}>
        Preencha seus dados pessoais para criar sua conta
      </Text>

      <Input
        ref={createInputRef('name')}
        label="Nome Completo"
        placeholder="Digite seu nome completo"
        value={formData.name}
        onChangeText={(text) => setFormData({ ...formData, name: text })}
        leftIcon="person"
        error={errors.name}
        required
        returnKeyType={getReturnKeyType('email')}
        onSubmitEditing={handleSubmitEditing('name', 'email')}
        blurOnSubmit={false}
      />

      <Input
        ref={createInputRef('email')}
        label="Email"
        placeholder="Digite seu email"
        value={formData.email}
        onChangeText={(text) => setFormData({ ...formData, email: text })}
        keyboardType="email-address"
        autoCapitalize="none"
        leftIcon="mail"
        error={errors.email}
        required
        returnKeyType={getReturnKeyType('phone')}
        onSubmitEditing={handleSubmitEditing('email', 'phone')}
        blurOnSubmit={false}
      />

      <Input
        ref={createInputRef('phone')}
        label="Telefone"
        placeholder="(11) 99999-9999"
        value={formData.phone}
        onChangeText={(text) => {
          // Máscara de telefone (11) 99999-9999
          let masked = text.replace(/\D/g, ''); // Remove não dígitos
          if (masked.length >= 2) {
            masked = '(' + masked.substring(0, 2) + ') ' + masked.substring(2);
          }
          if (masked.length >= 10) {
            masked = masked.substring(0, 10) + '-' + masked.substring(10, 14);
          }
          setFormData({ ...formData, phone: masked });
        }}
        keyboardType="phone-pad"
        leftIcon="call"
        error={errors.phone}
        required
        maxLength={15}
        returnKeyType={getReturnKeyType('document')}
        onSubmitEditing={handleSubmitEditing('phone', 'document')}
        blurOnSubmit={false}
      />

      <Input
        ref={createInputRef('document')}
        label="CPF"
        placeholder="000.000.000-00"
        value={formData.document}
        onChangeText={(text) => {
          // Máscara de CPF 000.000.000-00
          let masked = text.replace(/\D/g, ''); // Remove não dígitos
          if (masked.length >= 3) {
            masked = masked.substring(0, 3) + '.' + masked.substring(3);
          }
          if (masked.length >= 7) {
            masked = masked.substring(0, 7) + '.' + masked.substring(7);
          }
          if (masked.length >= 11) {
            masked = masked.substring(0, 11) + '-' + masked.substring(11, 13);
          }
          setFormData({ ...formData, document: masked });
        }}
        keyboardType="numeric"
        leftIcon="card"
        error={errors.document}
        required
        maxLength={14}
        returnKeyType={getReturnKeyType('birthDate')}
        onSubmitEditing={handleSubmitEditing('document', 'birthDate')}
        blurOnSubmit={false}
      />

      <Input
        ref={createInputRef('birthDate')}
        label="Data de Nascimento"
        placeholder="DD/MM/AAAA"
        value={formData.birthDate}
        onChangeText={(text) => {
          // Aplicar máscara DD/MM/AAAA
          let masked = text.replace(/\D/g, ''); // Remove não dígitos
          if (masked.length >= 2) {
            masked = masked.substring(0, 2) + '/' + masked.substring(2);
          }
          if (masked.length >= 5) {
            masked = masked.substring(0, 5) + '/' + masked.substring(5, 9);
          }
          setFormData({ ...formData, birthDate: masked });
        }}
        leftIcon="calendar"
        error={errors.birthDate}
        required
        keyboardType="numeric"
        maxLength={10}
        returnKeyType="done"
        onSubmitEditing={() => handleNext()}
      />
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Endereço</Text>
      <Text style={styles.stepDescription}>
        Informe seu endereço para melhor localização
      </Text>

      <Input
        label="CEP"
        placeholder="00000-000"
        value={formData.zipCode}
        onChangeText={(text) => setFormData({ ...formData, zipCode: text })}
        keyboardType="numeric"
        leftIcon="location"
        error={errors.zipCode}
        required
      />

      <Input
        label="Endereço"
        placeholder="Rua, Avenida, etc."
        value={formData.address}
        onChangeText={(text) => setFormData({ ...formData, address: text })}
        leftIcon="home"
        error={errors.address}
        required
      />

      <Input
        label="Número"
        placeholder="123"
        value={formData.number}
        onChangeText={(text) => setFormData({ ...formData, number: text })}
        keyboardType="numeric"
        error={errors.number}
        required
      />

      <Input
        label="Cidade"
        placeholder="Digite sua cidade"
        value={formData.city}
        onChangeText={(text) => setFormData({ ...formData, city: text })}
        leftIcon="business"
        error={errors.city}
        required
      />

      <Input
        label="Estado"
        placeholder="SP"
        value={formData.state}
        onChangeText={(text) => setFormData({ ...formData, state: text })}
        autoCapitalize="characters"
        error={errors.state}
        required
      />
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Senha e Confirmação</Text>
      <Text style={styles.stepDescription}>
        Crie uma senha segura para proteger sua conta
      </Text>

      <Input
        label="Senha"
        placeholder="Mínimo 8 caracteres"
        value={formData.password}
        onChangeText={(text) => setFormData({ ...formData, password: text })}
        secureTextEntry
        leftIcon="lock-closed"
        error={errors.password}
        required
      />

      <Input
        label="Confirmar Senha"
        placeholder="Digite a senha novamente"
        value={formData.confirmPassword}
        onChangeText={(text) => setFormData({ ...formData, confirmPassword: text })}
        secureTextEntry
        leftIcon="lock-closed"
        error={errors.confirmPassword}
        required
      />

      <View style={styles.termsContainer}>
        <Text style={styles.termsText}>
          Ao criar sua conta, você concorda com nossos{' '}
          <Text style={styles.linkText}>Termos de Uso</Text> e{' '}
          <Text style={styles.linkText}>Política de Privacidade</Text>
        </Text>
      </View>
    </View>
  );

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 1:
        return renderStep1();
      case 2:
        return renderStep2();
      case 3:
        return renderStep3();
      default:
        return renderStep1();
    }
  };

  const footerComponent = (
    <Button
      title={currentStep === totalSteps ? 'Criar Conta' : 'Próximo'}
      onPress={handleNext}
      loading={isLoading}
      disabled={isLoading}
      fullWidth
    />
  );

  return (
    <FormContainer
      style={styles.container}
      footerComponent={footerComponent}
    >
      <StatusBar style="light" backgroundColor={NexguardColors.secondary} />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <Ionicons name="arrow-back" size={24} color={NexguardColors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Criar Conta</Text>
        <View style={styles.placeholder} />
      </View>

      {renderStepIndicator()}

      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {renderCurrentStep()}
      </ScrollView>

      {/* Loading Overlay */}
      {isLoading && (
        <View style={styles.loadingOverlay}>
          <LoadingSpinner
            size="large"
            color={NexguardColors.primary}
            text="Criando sua conta..."
          />
        </View>
      )}
    </FormContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: NexguardColors.secondary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: NexguardColors.secondaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: NexguardColors.white,
  },
  placeholder: {
    width: 40,
  },
  stepIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    marginBottom: 32,
  },
  stepContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: NexguardColors.gray600,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleActive: {
    backgroundColor: NexguardColors.primary,
  },
  stepText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: NexguardColors.white,
  },
  stepTextActive: {
    color: NexguardColors.secondary,
  },
  stepLine: {
    width: 40,
    height: 2,
    backgroundColor: NexguardColors.gray600,
    marginHorizontal: 8,
  },
  stepLineActive: {
    backgroundColor: NexguardColors.primary,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: NexguardColors.white,
    marginBottom: 8,
  },
  stepDescription: {
    fontSize: 16,
    color: NexguardColors.gray400,
    marginBottom: 32,
    lineHeight: 22,
  },
  termsContainer: {
    marginTop: 24,
    padding: 16,
    backgroundColor: NexguardColors.secondaryLight,
    borderRadius: 8,
  },
  termsText: {
    fontSize: 14,
    color: NexguardColors.gray400,
    textAlign: 'center',
    lineHeight: 20,
  },
  linkText: {
    color: NexguardColors.primary,
    fontWeight: '500',
  },
  footer: {
    padding: 24,
    paddingBottom: 40,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: NexguardColors.backdrop,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
