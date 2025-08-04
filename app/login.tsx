import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { NexguardColors } from '../constants/Colors';
import { useAuth } from '../contexts/AuthContext';
import { LoginDto } from '../types/api';

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const [formData, setFormData] = useState<LoginDto>({
    email: '',
    password: '',
  });
  const [errors, setErrors] = useState<Partial<LoginDto>>({});
  const [isLoading, setIsLoading] = useState(false);

  const validateForm = (): boolean => {
    const newErrors: Partial<LoginDto> = {};

    // Email validation
    if (!formData.email) {
      newErrors.email = 'Email é obrigatório';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email inválido';
    }

    // Password validation
    if (!formData.password) {
      newErrors.password = 'Senha é obrigatória';
    } else if (formData.password.length < 8) {
      newErrors.password = 'Senha deve ter pelo menos 8 caracteres';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = async () => {
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    try {
      await login(formData.email, formData.password);
      
      // Navigation will be handled by the auth context
      // The loading screen will redirect to tabs when authenticated
      router.replace('/loading');
    } catch (error: any) {
      console.error('Login error:', error);
      Alert.alert(
        'Erro no Login',
        error.message || 'Ocorreu um erro ao fazer login. Tente novamente.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = () => {
    Alert.alert(
      'Recuperar Senha',
      'Funcionalidade em desenvolvimento. Entre em contato com o suporte.',
      [{ text: 'OK' }]
    );
  };

  const handleRegister = () => {
    router.push('/register');
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar style="light" backgroundColor={NexguardColors.secondary} />
      
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header with Logo */}
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <Image 
              source={require('@/assets/images/logo_no_background.png')} 
              style={styles.mainLogo}
              resizeMode="contain"
            />
          </View>
          <Text style={styles.tagline}>PROTEÇÃO DE PRÓXIMO NÍVEL</Text>
          <Text style={styles.subtitle}>
            Faça login para acessar o sistema de segurança
          </Text>
        </View>

        {/* Login Form */}
        <View style={styles.formContainer}>
          <Input
            label="Email"
            placeholder="Digite seu email"
            value={formData.email}
            onChangeText={(text) => setFormData({ ...formData, email: text })}
            keyboardType="email-address"
            autoCapitalize="none"
            leftIcon="mail"
            error={errors.email}
            required
          />

          <Input
            label="Senha"
            placeholder="Digite sua senha"
            value={formData.password}
            onChangeText={(text) => setFormData({ ...formData, password: text })}
            secureTextEntry
            leftIcon="lock-closed"
            error={errors.password}
            required
          />

          <TouchableOpacity
            style={styles.forgotPasswordContainer}
            onPress={handleForgotPassword}
          >
            <Text style={styles.forgotPasswordText}>
              Esqueceu sua senha?
            </Text>
          </TouchableOpacity>

          <Button
            title="Entrar"
            onPress={handleLogin}
            loading={isLoading}
            disabled={isLoading}
            fullWidth
            style={styles.loginButton}
          />

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>ou</Text>
            <View style={styles.dividerLine} />
          </View>

          <Button
            title="Criar Nova Conta"
            onPress={handleRegister}
            variant="outline"
            fullWidth
            disabled={isLoading}
          />
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <View style={styles.footerTextContainer}>
            <Text style={styles.footerText}>Ao fazer login, você concorda com nossos </Text>
            <TouchableOpacity onPress={() => router.push('/terms-of-use')}>
              <Text style={styles.linkText}>Termos de Uso</Text>
            </TouchableOpacity>
            <Text style={styles.footerText}> e </Text>
            <TouchableOpacity onPress={() => router.push('/privacy-policy')}>
              <Text style={styles.linkText}>Política de Privacidade</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Loading Overlay */}
      {isLoading && (
        <View style={styles.loadingOverlay}>
          <LoadingSpinner
            size="large"
            color={NexguardColors.primary}
            text="Fazendo login..."
          />
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: NexguardColors.secondary,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 20,
  },
  logoContainer: {
    alignItems: 'center',
  },
  mainLogo: {
    width: 180,
    height: 180,
  },
  tagline: {
    fontSize: 12,
    color: NexguardColors.primary,
    letterSpacing: 1,
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 16,
    color: NexguardColors.gray400,
    textAlign: 'center',
    lineHeight: 22,
  },
  formContainer: {
    flex: 1,
  },
  forgotPasswordContainer: {
    alignSelf: 'flex-end',
    marginBottom: 24,
  },
  forgotPasswordText: {
    fontSize: 14,
    color: NexguardColors.primary,
    fontWeight: '500',
  },
  loginButton: {
    marginBottom: 24,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: NexguardColors.gray600,
  },
  dividerText: {
    fontSize: 14,
    color: NexguardColors.gray400,
    marginHorizontal: 16,
  },
  footer: {
    marginTop: 32,
    alignItems: 'center',
  },
  footerTextContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: NexguardColors.gray500,
    textAlign: 'center',
    lineHeight: 18,
  },
  linkText: {
    color: NexguardColors.primary,
    fontWeight: '500',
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
