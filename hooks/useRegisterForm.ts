import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';
import { apiService } from '../services/api';
import { SignUpDto, UserType } from '../types/api';

export const useRegisterForm = () => {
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
  const [smsCode, setSmsCode] = useState('');
  const [isSmsSent, setIsSmsSent] = useState(false);
  const [smsVerified, setSmsVerified] = useState(false);
  const [userId, setUserId] = useState<string>('');

  const totalSteps = 4;

  const updateField = (field: keyof SignUpDto, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const validateStep = (step: number): boolean => {
    const newErrors: Partial<SignUpDto> = {};
    let isValid = true;

    switch (step) {
      case 1:
        if (!formData.name.trim()) {
          newErrors.name = 'Nome é obrigatório';
          isValid = false;
        }
        if (!formData.email.trim()) {
          newErrors.email = 'Email é obrigatório';
          isValid = false;
        } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
          newErrors.email = 'Email inválido';
          isValid = false;
        }
        if (!formData.phone.trim()) {
          newErrors.phone = 'Telefone é obrigatório';
          isValid = false;
        }
        if (!formData.document.trim()) {
          newErrors.document = 'CPF é obrigatório';
          isValid = false;
        }
        if (!formData.birthDate.trim()) {
          newErrors.birthDate = 'Data de nascimento é obrigatória';
          isValid = false;
        }
        break;

      case 2:
        if (!formData.zipCode.trim()) {
          newErrors.zipCode = 'CEP é obrigatório';
          isValid = false;
        }
        if (!formData.address.trim()) {
          newErrors.address = 'Endereço é obrigatório';
          isValid = false;
        }
        if (!formData.number.trim()) {
          newErrors.number = 'Número é obrigatório';
          isValid = false;
        }
        if (!formData.city.trim()) {
          newErrors.city = 'Cidade é obrigatória';
          isValid = false;
        }
        if (!formData.state.trim()) {
          newErrors.state = 'Estado é obrigatório';
          isValid = false;
        }
        break;

      case 3:
        if (!formData.password.trim()) {
          newErrors.password = 'Senha é obrigatória';
          isValid = false;
        } else if (formData.password.length < 8) {
          newErrors.password = 'Senha deve ter pelo menos 8 caracteres';
          isValid = false;
        }
        if (!formData.confirmPassword.trim()) {
          newErrors.confirmPassword = 'Confirmação de senha é obrigatória';
          isValid = false;
        } else if (formData.password !== formData.confirmPassword) {
          newErrors.confirmPassword = 'Senhas não coincidem';
          isValid = false;
        }
        break;
    }

    setErrors(newErrors);
    return isValid;
  };

  const nextStep = async () => {
    if (validateStep(currentStep)) {
      if (currentStep === 3) {
        await createUserAccount();
      } else {
        setCurrentStep(prev => Math.min(prev + 1, totalSteps));
      }
    }
  };

  const previousStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const createUserAccount = async () => {
    try {
      setIsLoading(true);
      const registrationData = {
        ...formData,
        phone: formData.phone.replace(/\D/g, ''),
        document: formData.document.replace(/\D/g, ''),
      };

      const response = await apiService.register(registrationData);
      if (response.data?.user?.id) {
        setUserId(response.data.user.id);
        setCurrentStep(4);
        Alert.alert('Sucesso', 'Conta criada! Agora verifique seu telefone.');
      }
    } catch (error: any) {
      Alert.alert('Erro', error.message || 'Erro ao criar conta');
    } finally {
      setIsLoading(false);
    }
  };

  const sendSmsCode = async () => {
    try {
      setIsLoading(true);
      const cleanPhone = formData.phone.replace(/\D/g, '');
      await apiService.sendSms(cleanPhone, userId);
      setIsSmsSent(true);
      Alert.alert('Sucesso', 'Código SMS enviado com sucesso!');
    } catch (error: any) {
      Alert.alert('Erro', error.message || 'Erro ao enviar SMS');
    } finally {
      setIsLoading(false);
    }
  };

  const verifySmsCode = async () => {
    try {
      setIsLoading(true);
      const cleanPhone = formData.phone.replace(/\D/g, '');
      await apiService.verifySms(cleanPhone, smsCode, userId);
      setSmsVerified(true);
      Alert.alert('Sucesso', 'Telefone verificado com sucesso!');
    } catch (error: any) {
      Alert.alert('Erro', error.message || 'Código inválido');
    } finally {
      setIsLoading(false);
    }
  };

  const finishRegistration = async () => {
    if (!smsVerified) {
      Alert.alert('Erro', 'Verifique seu telefone antes de continuar');
      return;
    }

    Alert.alert(
      'Sucesso!',
      'Conta criada e telefone verificado com sucesso! Faça login para continuar.',
      [{ text: 'OK', onPress: () => router.push('/login') }]
    );
  };

  return {
    formData,
    errors,
    isLoading,
    currentStep,
    totalSteps,
    smsCode,
    isSmsSent,
    smsVerified,
    updateField,
    nextStep,
    previousStep,
    setSmsCode,
    sendSmsCode,
    verifySmsCode,
    finishRegistration,
  };
};
