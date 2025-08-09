import { FormContainer } from '@/components/ui/FormContainer';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useRef, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { Button } from '../components/ui/Button';
import { CodeInput } from '../components/ui/CodeInput';
import { Input } from '../components/ui/Input';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { NexguardColors } from '../constants/Colors';
import { useInputNavigation } from '../hooks/useInputNavigation';
import { apiService } from '../services/api';
import { cepService } from '../services/CepService';
import { SignUpDto, UserType } from '../types/api';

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
  const totalSteps = 4;
  const [smsCode, setSmsCode] = useState('');
  const [isSmsSent, setIsSmsSent] = useState(false);
  const [smsVerified, setSmsVerified] = useState(false);
  const [isLoadingCep, setIsLoadingCep] = useState(false);
  const [userId, setUserId] = useState('');

  // Referência para o ScrollView
  const scrollViewRef = useRef<ScrollView | null>(null);

  const { createInputRef, handleSubmitEditing, getReturnKeyType, setScrollViewRef, adjustScrollForStep, focusInput } = useInputNavigation();

  // Função para obter o primeiro input de cada etapa
  const getFirstInputOfStep = useCallback((step: number): string | null => {
    switch (step) {
      case 1: return 'name';
      case 2: return 'zipCode';
      case 3: return 'password';
      case 4: return null; // Etapa 4 não tem inputs, apenas verificação SMS
      default: return null;
    }
  }, []);

  // Função para voltar ao passo anterior
  const goToPreviousStep = useCallback(() => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      setTimeout(() => {
        scrollViewRef.current?.scrollTo({ y: 0, animated: true });
        // Focar no primeiro input da etapa anterior
        const firstInputOfStep = getFirstInputOfStep(currentStep - 1);
        if (firstInputOfStep) {
          setTimeout(() => {
            focusInput(firstInputOfStep);
          }, 300);
        }
      }, 100);
    }
  }, [currentStep, getFirstInputOfStep, focusInput]);

  const sendSmsCode = async () => {
    if (!formData.phone) {
      Alert.alert('Erro', 'Informe o telefone antes de solicitar o código');
      return;
    }

    setIsLoading(true);
    try {
      const cleanPhone = '55' + formData.phone.replace(/\D/g, '');
      await apiService.sendSms(cleanPhone, userId);
      setIsSmsSent(true);
      Alert.alert('Código Enviado', 'Código de verificação enviado por SMS');
    } catch (error: any) {
      Alert.alert('Erro', error.message || 'Erro ao enviar código SMS');
    } finally {
      setIsLoading(false);
    }
  };

  const verifySmsCode = async () => {
    if (!smsCode || smsCode.length !== 6) {
      Alert.alert('Erro', 'Digite o código de 6 dígitos');
      return;
    }

    setIsLoading(true);
    try {
      const cleanPhone = '55' + formData.phone.replace(/\D/g, '');
      await apiService.verifySms(cleanPhone, smsCode, userId);
      setSmsVerified(true);
    } catch (error: any) {
      Alert.alert('Erro', error.message || 'Código inválido');
    } finally {
      setIsLoading(false);
    }
  };

  const searchCep = async (cep: string) => {
    const cleanCep = cep.replace(/\D/g, '');
    if (cleanCep.length !== 8) return;

    setIsLoadingCep(true);
    try {
      const cepData = await cepService.searchCep(cleanCep);
      if (cepData) {
        setFormData({
          ...formData,
          zipCode: cepService.formatCep(cleanCep),
          address: cepData.logradouro,
          city: cepData.localidade,
          state: cepData.uf
        });
      }
    } catch (error) {
      console.error('Erro ao buscar CEP:', error);
    } finally {
      setIsLoadingCep(false);
    }
  };

  const validateStep = (step: number): boolean => {
    const newErrors: Partial<SignUpDto> = {};

    if (step === 1) {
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
      if (!formData.zipCode) newErrors.zipCode = 'CEP é obrigatório';
      if (!formData.address) newErrors.address = 'Endereço é obrigatório';
      if (!formData.city) newErrors.city = 'Cidade é obrigatória';
      if (!formData.state) newErrors.state = 'Estado é obrigatório';
      if (!formData.number) newErrors.number = 'Número é obrigatório';
    } else if (step === 3) {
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

  const createUserSilently = async () => {
    setIsLoading(true);
    try {
      const dataToSend = cleanFormData(formData);
      const response = await apiService.register(dataToSend);
      
      if (__DEV__) {
        console.log('User created successfully:', response);
      }
      
      setUserId(response.data.user.id);
      setCurrentStep(4);
      
    } catch (error: any) {
      console.error('Create user error:', error);
      Alert.alert(
        'Erro no Cadastro',
        error.message || 'Ocorreu um erro ao criar sua conta. Tente novamente.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleNext = async () => {
    if (currentStep < totalSteps) {
      const isValid = await validateStep(currentStep);
      if (isValid) {
        if (currentStep === 3) {
          await createUserSilently();
          setTimeout(() => {
            adjustScrollForStep();
            // Etapa 4 não tem inputs para focar
          }, 200);
          return;
        }
        setCurrentStep(currentStep + 1);
        setTimeout(() => {
          // Focar no primeiro input da nova etapa e ajustar scroll automaticamente
          const firstInputOfStep = getFirstInputOfStep(currentStep + 1);
          if (firstInputOfStep) {
            adjustScrollForStep(firstInputOfStep);
            setTimeout(() => {
              focusInput(firstInputOfStep);
            }, 300);
          } else {
            adjustScrollForStep();
          }
        }, 200);
      }
    } else {
      if (smsVerified) {
        Alert.alert(
          'Cadastro Finalizado!',
          'Sua conta foi criada e verificada com sucesso.',
          [
            {
              text: 'Ir para Login',
              onPress: () => router.replace('/login'),
            },
          ]
        );
      } else {
        Alert.alert('Verificação Pendente', 'Verifique seu telefone antes de finalizar o cadastro.');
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

  const formatDateToISO = (dateStr: string): string => {
    if (!dateStr) return '';
    if (dateStr.includes('-')) return dateStr;

    const [day, month, year] = dateStr.split('/');
    if (day && month && year && day.length === 2 && month.length === 2 && year.length === 4) {
      return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }

    return dateStr;
  };

  const cleanFormData = (data: SignUpDto): SignUpDto => {
    return {
      ...data,
      phone: data.phone.replace(/\D/g, ''),
      document: data.document.replace(/\D/g, ''),
      birthDate: formatDateToISO(data.birthDate)
    };
  };

  const handleRegister = async () => {
    if (!validateStep(4)) {
      return;
    }

    setIsLoading(true);
    try {
      const dataToSend = cleanFormData(formData);

      const response = await apiService.register(dataToSend);
      if (__DEV__) {
        console.log('Register Response:', response);
      }

      if (response && (response.status === 200 || response.message)) {
        const message = response.data?.message || response.message || 'Cadastro realizado com sucesso!';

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
          let masked = text.replace(/\D/g, '');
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
          let masked = text.replace(/\D/g, '');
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
          let masked = text.replace(/\D/g, '');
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

  const renderStep2 = () => {
    return (
      <View style={styles.stepContent}>
        <Text style={styles.stepTitle}>Endereço</Text>
        <Text style={styles.stepDescription}>
          Informe seu endereço para localização em emergências
        </Text>

        <Input
          ref={createInputRef('zipCode')}
          label="CEP"
          placeholder="00000-000"
          value={formData.zipCode}
          onChangeText={(text) => {
            let maskedCep = text.replace(/\D/g, '');
            if (maskedCep.length > 5) {
              maskedCep = maskedCep.substring(0, 5) + '-' + maskedCep.substring(5, 8);
            }
            setFormData({ ...formData, zipCode: maskedCep });

            const cleanCepForSearch = maskedCep.replace(/\D/g, '');
            if (cleanCepForSearch.length === 8) {
              searchCep(cleanCepForSearch);
            }
          }}
          keyboardType="numeric"
          leftIcon="location"
          error={errors.zipCode}
          required
          returnKeyType={getReturnKeyType('address')}
          onSubmitEditing={handleSubmitEditing('zipCode', 'address')}
          blurOnSubmit={false}
        />

        {isLoadingCep && (
          <View style={styles.loadingContainer}>
            <LoadingSpinner size="small" />
            <Text style={styles.loadingText}>Buscando endereço...</Text>
          </View>
        )}

        <Input
          ref={createInputRef('address')}
          label="Endereço"
          placeholder="Rua, Avenida, etc."
          value={formData.address}
          onChangeText={(text) => setFormData({ ...formData, address: text })}
          leftIcon="home"
          error={errors.address}
          required
          returnKeyType={getReturnKeyType('number')}
          onSubmitEditing={handleSubmitEditing('address', 'number')}
          blurOnSubmit={false}
        />

        <Input
          ref={createInputRef('number')}
          label="Número"
          placeholder="123"
          value={formData.number}
          onChangeText={(text) => setFormData({ ...formData, number: text })}
          keyboardType="numeric"
          leftIcon="keypad"
          error={errors.number}
          required
          returnKeyType={getReturnKeyType('city')}
          onSubmitEditing={handleSubmitEditing('number', 'city')}
          blurOnSubmit={false}
        />

        <Input
          ref={createInputRef('city')}
          label="Cidade"
          placeholder="Nome da cidade"
          value={formData.city}
          onChangeText={(text) => setFormData({ ...formData, city: text })}
          leftIcon="business"
          error={errors.city}
          required
          returnKeyType={getReturnKeyType('state')}
          onSubmitEditing={handleSubmitEditing('city', 'state')}
          blurOnSubmit={false}
        />

        <Input
          ref={createInputRef('state')}
          label="Estado"
          placeholder="SP"
          value={formData.state}
          onChangeText={(text) => setFormData({ ...formData, state: text.toUpperCase() })}
          leftIcon="flag"
          error={errors.state}
          required
          maxLength={2}
          returnKeyType="done"
          onSubmitEditing={() => handleNext()}
        />
      </View>
    );
  };



  const renderStep3 = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Senha e Confirmação</Text>
      <Text style={styles.stepDescription}>
        Crie uma senha segura para proteger sua conta
      </Text>

      <Input
        ref={createInputRef('password')}
        label="Senha"
        placeholder="Mínimo 8 caracteres"
        value={formData.password}
        onChangeText={(text) => setFormData({ ...formData, password: text })}
        secureTextEntry
        leftIcon="lock-closed"
        error={errors.password}
        required
        returnKeyType={getReturnKeyType('confirmPassword')}
        onSubmitEditing={handleSubmitEditing('password', 'confirmPassword')}
        blurOnSubmit={false}
      />

      <Input
        ref={createInputRef('confirmPassword')}
        label="Confirmar Senha"
        placeholder="Digite a senha novamente"
        value={formData.confirmPassword}
        onChangeText={(text) => setFormData({ ...formData, confirmPassword: text })}
        secureTextEntry
        leftIcon="lock-closed"
        error={errors.confirmPassword}
        required
        returnKeyType="done"
        onSubmitEditing={() => handleNext()}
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

  const renderStep4 = () => {
    const formatPhoneForDisplay = (phone: string) => {
      const cleaned = phone.replace(/\D/g, '');
      if (cleaned.length === 11) {
        return `(${cleaned.slice(0, 2)}) ${cleaned.slice(2, 7)}-${cleaned.slice(7)}`;
      }
      return phone;
    };

    return (
      <View style={styles.stepContent}>
        <Text style={styles.stepTitle}>Verificação do Telefone</Text>
        <Text style={styles.stepDescription}>
          {!isSmsSent
            ? `Confirme seu número ${formatPhoneForDisplay(formData.phone)} para segurança`
            : `Digite o código enviado para ${formatPhoneForDisplay(formData.phone)}`
          }
        </Text>

        <View style={styles.phoneVerificationContainer}>
          {!isSmsSent ? (
            <Button
              title="Enviar Código SMS"
              onPress={sendSmsCode}
              loading={isLoading}
              style={styles.sendSmsButton}
            />
          ) : (
            <View style={styles.smsVerificationContainer}>
              <View style={styles.codeInputContainer}>
                <Text style={styles.codeInputLabel}>Código de Verificação</Text>
                <CodeInput
                  length={6}
                  value={smsCode}
                  onChangeText={setSmsCode}
                  style={styles.codeInput}
                  disabled={smsVerified}
                />
              </View>

              {!smsVerified && (
                <View style={styles.smsButtonsContainer}>
                  <Button
                    title="Verificar Código"
                    onPress={verifySmsCode}
                    loading={isLoading}
                    disabled={smsCode.length !== 6}
                    style={styles.verifyButton}
                  />

                  <TouchableOpacity
                    style={styles.resendButton}
                    onPress={sendSmsCode}
                    disabled={isLoading}
                  >
                    <Text style={styles.resendButtonText}>Reenviar</Text>
                  </TouchableOpacity>
                </View>
              )}

              {smsVerified && (
                <View style={styles.verifiedContainer}>
                  <Ionicons name="checkmark-circle" size={24} color={NexguardColors.success} />
                  <Text style={styles.verifiedText}>Telefone verificado!</Text>
                </View>
              )}
            </View>
          )}
        </View>
      </View>
    );
  };

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 1:
        return renderStep1();
      case 2:
        return renderStep2();
      case 3:
        return renderStep3();
      case 4:
        return renderStep4();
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

      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <Ionicons name="arrow-back" size={24} color={NexguardColors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Criar Conta</Text>
        <View style={styles.placeholder} />
      </View>

      {renderStepIndicator()}

      <ScrollView
        ref={(ref) => {
          // Atribuir a referência ao scrollViewRef local
          if (scrollViewRef) {
            scrollViewRef.current = ref;
          }
          // Atribuir a referência ao hook de navegação entre inputs
          setScrollViewRef(ref);
        }}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="interactive"
      >
        {renderCurrentStep()}
      </ScrollView>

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
  keyboardContainer: {
    flex: 1,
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
    marginTop: 20,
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
    backgroundColor: NexguardColors.secondary,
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
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 16,
  },
  loadingText: {
    fontSize: 14,
    color: NexguardColors.gray400,
    marginLeft: 8,
  },
  phoneVerificationContainer: {
    alignItems: 'center',
    marginVertical: 32,
  },

  sendSmsButton: {
    marginTop: 24,
    width: '100%',
  },
  verifyButton: {
    flex: 1,
    marginRight: 12,
  },
  smsVerificationContainer: {
    width: '100%',
    alignItems: 'center',
  },
  codeInputContainer: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 24,
  },
  codeInputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: NexguardColors.white,
    marginBottom: 16,
    textAlign: 'center',
  },
  codeInput: {
    marginTop: 8,
  },
  smsCodeInput: {
    marginBottom: 20,
    width: '100%',
  },
  smsButtonsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginTop: 16,
    marginBottom: 20,
  },
  resendButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: NexguardColors.secondaryLight,
    borderRadius: 8,
    flex: 0.4,
  },
  resendButtonText: {
    color: NexguardColors.primary,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  verifiedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
    borderWidth: 1,
    borderColor: NexguardColors.success,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 24,
    width: '100%',
  },
  verifiedText: {
    color: NexguardColors.success,
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});
