import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";

import { AlertTypeSelector } from "@/components/alert/AlertTypeSelector";
import { AppCard } from "@/components/ui/AppCard";
import { FormContainer } from "@/components/ui/FormContainer";
import { Input } from "@/components/ui/Input";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { StepNavigationFooter } from "@/components/ui/StepNavigationFooter";
import { alertDetailsList } from "@/constants/AlertDetails";
import { NexguardColors } from "@/constants/Colors";
import { emergencyService } from "@/services/EmergencyService";
import { AlertType, CreateAlertDto, ReporterType } from "@/types/api";
import { RecordingPresets, useAudioRecorder } from "expo-audio";
import { useAuth } from "../contexts/AuthContext";
import { useInputNavigation } from "../hooks/useInputNavigation";
import { useMultiStepForm } from "../hooks/useMultiStepForm";

type Step = 1 | 2 | 3;

interface AlertDetails {
  hasLifeRisk: boolean;
  hasPeopleInDanger: boolean;
  seriousInjury: boolean;
  isCriminalPresent: boolean;
  hasWeapons: boolean;
  needsAmbulance: boolean;
  needsFireDepartment: boolean;
}

export default function CreateAlertScreen() {
  const { user } = useAuth();

  const [currentStep, setCurrentStep] = useState<Step>(1);
  const [loading, setLoading] = useState(false);

  const [selectedType, setSelectedType] = useState<AlertType | undefined>(
    undefined
  );
  const [reporterType, setReporterType] = useState<ReporterType>("victim");
  const [alertDetails, setAlertDetails] = useState<AlertDetails>({
    hasLifeRisk: false,
    hasPeopleInDanger: false,
    seriousInjury: false,
    isCriminalPresent: false,
    hasWeapons: false,
    needsAmbulance: false,
    needsFireDepartment: false,
  });
  const [description, setDescription] = useState("");

  const {
    scrollViewRef: multiStepScrollViewRef,
    goToNextStep,
    goToPreviousStep,
  } = useMultiStepForm({
    totalSteps: 3,
    currentStep,
    onStepChange: (step: number) => setCurrentStep(step as Step),
  });

  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);

  const {
    createInputRef,
    getReturnKeyType,
    setScrollViewRef,
    adjustScrollForStep,
    adjustScrollForInput,
  } = useInputNavigation();

  const handleSelectType = (type: AlertType) => {
    setSelectedType(type);
  };

  const handleNext = () => {
    if (currentStep === 1 && !selectedType) {
      Alert.alert("Atenção", "Selecione o tipo de alerta para continuar.", [{ text: "OK" }], { type: 'warning' });
      return;
    }
    if (currentStep < 3) {
      goToNextStep();
      setTimeout(() => adjustScrollForStep(), 120);
    }
  };

  const handleBack = useCallback(() => {
    if (currentStep > 1) goToPreviousStep();
    else router.back();
  }, [currentStep, goToPreviousStep]);

  const handleSubmit = async () => {
    if (!selectedType || !user) {
      Alert.alert("Erro", "Dados incompletos para criar o alerta.", [{ text: "OK" }], { type: 'error' });
      return;
    }

    try {
      setLoading(true);

      await proceedWithAlert();

    } catch {
      Alert.alert("Erro", "Não foi possível criar o alerta. Tente novamente.", [
        { text: "OK" },
      ], { type: 'error' });
      setLoading(false);
    }
  };

  const proceedWithAlert = async () => {
    try {
      const alertData: Partial<CreateAlertDto> = {
        message: description.trim() || `Alerta de ${selectedType}`,
        reporterType,
        alertDetails: {
          type: selectedType!,
          life_in_danger: alertDetails.hasLifeRisk,
          people_in_danger: alertDetails.hasPeopleInDanger,
          serious_injury: alertDetails.seriousInjury,
          criminal_is_present: alertDetails.isCriminalPresent,
          has_weapons: alertDetails.hasWeapons,
          needs_ambulance: alertDetails.needsAmbulance,
          needs_fire_department: alertDetails.needsFireDepartment,
          more_details: description.trim(),
        },
      };

      await emergencyService.triggerEmergency(audioRecorder, null, alertData);
    } finally {
      setLoading(false);
    }
  };

  const toggleDetail = (key: keyof AlertDetails) => {
    setAlertDetails((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      return next;
    });
  };

  const renderReporterTypeSelector = () => (
    <View style={styles.reporterTypeContainer}>
      <Text style={styles.reporterTypeLabel}>Você é uma vítima ou testemunha?</Text>
      <View style={styles.reporterTypeTrack}>
        {(['victim', 'witness'] as ReporterType[]).map((type) => (
          <TouchableOpacity
            key={type}
            style={[
              styles.reporterTypeOption,
              reporterType === type && styles.reporterTypeOptionSelected,
            ]}
            onPress={() => setReporterType(type)}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.reporterTypeOptionText,
                reporterType === type && styles.reporterTypeOptionTextSelected,
              ]}
            >
              {type === 'victim' ? 'Vítima' : 'Testemunha'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );



  const renderStep1 = () => (
    <ScrollView>
      <Text style={styles.stepTitle}>O que está acontecendo?</Text>
      <Text style={styles.stepDescription}>
        Selecione o tipo de ocorrência para priorizarmos o atendimento.
      </Text>
      <AlertTypeSelector
        selectedType={selectedType}
        onSelectType={handleSelectType}
      />
    </ScrollView>
  );

  const renderStep2 = () => (
    <ScrollView>
      <Text style={styles.stepTitle}>Detalhes da Situação</Text>
      <Text style={styles.stepDescription}>
        Marque as opções que se aplicam à situação:
      </Text>

      <View style={styles.detailsGrid}>
        {(alertDetailsList).map(({ key, label, urgent, icon, color }) => (
          <AppCard
            key={key}
            title={label}
            iconName={icon}
            color={color}
            urgent={urgent && alertDetails[key]}
            selected={alertDetails[key]}
            onPress={() => toggleDetail(key)}
            showChevron={false}
            mode="square"
            style={styles.detailsGridItem}
          />
        ))}
      </View>
    </ScrollView>
  );

  const renderStep3 = () => (
    <ScrollView style={{ paddingHorizontal: 12 }}>

      {renderReporterTypeSelector()}

      <Input
        ref={createInputRef("description")}
        label="Descrição da Situação (Opcional)"
        value={description}
        onChangeText={setDescription}
        placeholder="Ex: Assalto em andamento na esquina, dois indivíduos armados, vítima no chão..."
        multiline
        numberOfLines={4}
        style={[styles.descriptionInput]}
        returnKeyType={getReturnKeyType(undefined)}
        onSubmitEditing={() => { }}
        blurOnSubmit={false}
        onFocus={() => adjustScrollForInput('description', 320)}
      />

      <View style={styles.infoContainer}>
        <Ionicons name="information-circle" size={20} color={NexguardColors.primary} style={{ marginTop: 2 }} />
        <Text style={styles.infoText}>
          Suas seleções ajudam os serviços de emergência a priorizar o atendimento e enviar o suporte adequado.
        </Text>
      </View>
    </ScrollView>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <LoadingSpinner />
        <Text style={styles.loadingText}>Enviando alerta...</Text>
      </View>
    );
  }

  const nextLabel = currentStep === 1 ? 'Próximo' : currentStep === 2 ? 'Continuar' : 'Enviar Alerta';

  const footerComponent = (
    <StepNavigationFooter
      currentStep={currentStep}
      totalSteps={3}
      onNext={currentStep === 3 ? handleSubmit : handleNext}
      onBack={handleBack}
      nextLabel={nextLabel}
      loading={currentStep === 3 ? loading : false}
      disabled={currentStep === 3 ? loading : false}
    />
  );

  return (
    <FormContainer style={styles.container} footerComponent={footerComponent} useKeyboardAvoiding={false}
      footerStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0 }}
    >
      <KeyboardAwareScrollView
        innerRef={(ref: any) => {
          if (multiStepScrollViewRef) multiStepScrollViewRef.current = ref;
          setScrollViewRef(ref);
        }}
        enableOnAndroid
        extraHeight={120}
        extraScrollHeight={220}
        keyboardOpeningTime={0}
        enableResetScrollToCoords={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        enableAutomaticScroll
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
        style={styles.content}
      >
        {currentStep === 1 && renderStep1()}
        {currentStep === 2 && renderStep2()}
        {currentStep === 3 && renderStep3()}
      </KeyboardAwareScrollView>
    </FormContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: NexguardColors.gray100 },
  content: { flex: 1 },
  stepTitle: {
    fontSize: 26,
    fontWeight: "bold",
    color: NexguardColors.secondary,
    marginHorizontal: 12,
    textAlign: 'center',
  },
  stepDescription: {
    fontSize: 18,
    color: NexguardColors.gray600,
    lineHeight: 22,
    marginBottom: 24,
    marginHorizontal: 12,
    textAlign: 'center',
  },
  reporterTypeContainer: {
    marginBottom: 24,
  },
  reporterTypeLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: NexguardColors.secondary,
    marginBottom: 16,
  },
  reporterTypeTrack: {
    flexDirection: 'row',
    padding: 6,
    backgroundColor: NexguardColors.surface_container_low,
    borderRadius: 16,
    gap: 8,
  },
  reporterTypeOption: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reporterTypeOptionSelected: {
    backgroundColor: NexguardColors.primary,
    shadowColor: NexguardColors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  reporterTypeOptionText: {
    fontSize: 16,
    color: NexguardColors.gray600,
    fontWeight: '600',
  },
  reporterTypeOptionTextSelected: {
    color: NexguardColors.white,
    fontWeight: '600',
  },
  detailsGrid: {
    paddingHorizontal: 12,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 0,
  },
  detailsGridItem: {
    width: "48%",
    marginBottom: 12,
  },
  detailOption: {
    backgroundColor: NexguardColors.white,
    borderRadius: 12,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 2,
    borderColor: NexguardColors.gray200,
  },
  detailOptionSelected: {
    borderColor: NexguardColors.primary,
    backgroundColor: NexguardColors.primaryLight,
  },
  detailOptionUrgent: {
    borderColor: NexguardColors.error,
    backgroundColor: NexguardColors.errorLight,
  },
  detailOptionContent: { flexDirection: "row", alignItems: "center", flex: 1 },
  detailOptionText: {
    fontSize: 18,
    color: NexguardColors.gray700,
    marginLeft: 12,
    flex: 1,
  },
  detailOptionTextSelected: {
    color: NexguardColors.secondary,
    fontWeight: "600",
  },
  detailOptionTextUrgent: { color: NexguardColors.error, fontWeight: "bold" },
  urgentBadge: {
    backgroundColor: NexguardColors.error,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  urgentText: {
    fontSize: 12,
    fontWeight: "bold",
    color: NexguardColors.white,
    letterSpacing: 0.5,
  },
  descriptionInput: {
    marginBottom: 24,
  },
  infoContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: NexguardColors.surface_container_low,
    borderRadius: 24,
    padding: 24,
    gap: 16,
  },
  infoText: {
    fontSize: 14,
    color: NexguardColors.gray700,
    lineHeight: 20,
    flex: 1,
  },
  footer: {
    padding: 24,
    backgroundColor: NexguardColors.white,
    borderTopWidth: 1,
    borderTopColor: NexguardColors.gray200,
  },
  stepButtonContainer: {
    paddingHorizontal: 12,
    paddingTop: 24,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: NexguardColors.gray100,
  },
  loadingText: { fontSize: 18, color: NexguardColors.gray600, marginTop: 16 },
});
