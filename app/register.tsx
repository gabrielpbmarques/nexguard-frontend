import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useRef } from 'react';
import {
  KeyboardAvoidingView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui';
import {
  Step1PersonalInfo,
  Step1PersonalInfoRef,
} from '../components/register/Step1PersonalInfo';
import {
  Step2Address,
  Step2AddressRef,
} from '../components/register/Step2Address';
import {
  Step3Password,
  Step3PasswordRef,
} from '../components/register/Step3Password';
import {
  Step4Verification,
  Step4VerificationRef,
} from '../components/register/Step4Verification';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { NexguardColors } from '../constants/Colors';
import { useKeyboardPadding } from '../hooks/useKeyboardPadding';
import { useRegisterForm } from '../hooks/useRegisterForm';

function RegisterScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const {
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
  } = useRegisterForm();

  // padding fechado = 20 + safe area; aberto = 0
  const bottomPad = useKeyboardPadding(20 + insets.bottom, 0);

  const scrollViewRef = useRef<KeyboardAwareScrollView | null>(null);
  const step1Ref = useRef<Step1PersonalInfoRef>(null);
  const step2Ref = useRef<Step2AddressRef>(null);
  const step3Ref = useRef<Step3PasswordRef>(null);
  const step4Ref = useRef<Step4VerificationRef>(null);

  const handleStepChange = (newStep: number) => {
    setTimeout(() => {
      switch (newStep) {
        case 1: step1Ref.current?.focusFirstInput(); break;
        case 2: step2Ref.current?.focusFirstInput(); break;
        case 3: step3Ref.current?.focusFirstInput(); break;
        case 4: step4Ref.current?.focusFirstInput(); break;
      }
    }, 80);
  };

  const handleNext = () => { const s = currentStep + 1; nextStep(); handleStepChange(s); };
  const handlePrevious = () => { const s = currentStep - 1; previousStep(); handleStepChange(s); };

  const renderStepIndicator = () => (
    <View style={styles.stepIndicator}>
      {Array.from({ length: totalSteps }, (_, index) => (
        <View key={index} style={styles.stepItem}>
          <View style={[styles.stepCircle, index + 1 <= currentStep && styles.stepCircleActive]}>
            <Text style={[styles.stepText, index + 1 <= currentStep && styles.stepTextActive]}>
              {index + 1}
            </Text>
          </View>
          {index < totalSteps - 1 && (
            <View style={[styles.stepLine, index + 1 < currentStep && styles.stepLineActive]} />
          )}
        </View>
      ))}
    </View>
  );

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 1: return (<Step1PersonalInfo ref={step1Ref} formData={formData} errors={errors} onUpdateField={updateField} onNext={handleNext} />);
      case 2: return (<Step2Address ref={step2Ref} formData={formData} errors={errors} onUpdateField={updateField} onNext={handleNext} />);
      case 3: return (<Step3Password ref={step3Ref} formData={formData} errors={errors} onUpdateField={updateField} onNext={handleNext} />);
      case 4: return (
        <Step4Verification
          ref={step4Ref}
          phone={formData.phone}
          smsCode={smsCode}
          isSmsSent={isSmsSent}
          smsVerified={smsVerified}
          isLoading={isLoading}
          onSmsCodeChange={setSmsCode}
          onSendSms={sendSmsCode}
          onVerifySms={verifySmsCode}
          onFinish={finishRegistration}
        />
      );
      default: return null;
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={undefined} keyboardVerticalOffset={0}>
      <StatusBar style="light" />

      <KeyboardAwareScrollView
        innerRef={(ref: any) => { scrollViewRef.current = ref; }}
        enableOnAndroid
        extraHeight={60}
        extraScrollHeight={40}          // menor pra evitar “gap”
        keyboardOpeningTime={0}
        enableResetScrollToCoords={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPad }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton}
            onPress={currentStep > 1 ? handlePrevious : () => router.back()}>
            <Ionicons name="arrow-back" size={24} color={NexguardColors.white} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Criar Conta</Text>
          <View style={styles.placeholder} />
        </View>

        {renderStepIndicator()}
        {renderCurrentStep()}
      </KeyboardAwareScrollView>

      <View style={[styles.fixedFooter, { paddingBottom: insets.bottom || 10 }]}>
        {currentStep > 1 && (
          <Button
            title="Voltar"
            onPress={handlePrevious}
            variant="outline"
            style={{ flex: 1, marginRight: 8 }}
            disabled={isLoading}
          />
        )}

        {/* decide ação e rótulo */}
        {currentStep < totalSteps ? (
          <Button
            title="Próximo"
            onPress={handleNext}
            style={{ flex: 2 }}
            disabled={isLoading}
          />
        ) : (
          <Button
            title="Finalizar"
            onPress={finishRegistration}
            style={{ flex: 2 }}
            disabled={isLoading || !smsVerified}
          />
        )}
      </View>

      {isLoading && (
        <View style={styles.loadingOverlay}>
          <LoadingSpinner size="large" color={NexguardColors.primary} text="Processando..." />
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: NexguardColors.secondary, paddingBottom: 40 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 15, backgroundColor: NexguardColors.secondary,
  },
  backButton: { padding: 5 },
  headerTitle: { fontSize: 18, fontWeight: '600', color: NexguardColors.white },
  placeholder: { width: 34 },

  stepIndicator: {
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    paddingVertical: 20, paddingHorizontal: 20, backgroundColor: NexguardColors.secondary,
  },
  stepItem: { flexDirection: 'row', alignItems: 'center' },
  stepCircle: {
    width: 30, height: 30, borderRadius: 15, backgroundColor: NexguardColors.gray600,
    justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: NexguardColors.gray600,
  },
  stepCircleActive: { backgroundColor: NexguardColors.primary, borderColor: NexguardColors.primary },
  stepText: { fontSize: 14, fontWeight: '600', color: NexguardColors.white },
  stepTextActive: { color: NexguardColors.white },
  stepLine: { width: 40, height: 2, backgroundColor: NexguardColors.gray600, marginHorizontal: 10 },
  stepLineActive: { backgroundColor: NexguardColors.primary },

  scrollContent: { flexGrow: 1, paddingHorizontal: 20, paddingBottom: 20 },

  footer: { marginTop: 24, alignItems: 'center' },
  footerActions: {
    marginTop: 24,
    marginBottom: 8,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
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
  footerTextContainer: {
    flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center',
    paddingHorizontal: 12,
  },
  fixedFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: NexguardColors.secondary,
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: NexguardColors.gray700,
  },
  footerText: { fontSize: 12, color: NexguardColors.gray500, textAlign: 'center', lineHeight: 18 },
  linkText: { color: NexguardColors.primary, fontWeight: '500' },

  loadingOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'center', alignItems: 'center', zIndex: 1000,
  },
});

export default RegisterScreen;
