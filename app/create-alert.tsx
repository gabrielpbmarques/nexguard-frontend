import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
    Alert,
    Linking,
    Platform,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AlertTypeSelector } from "@/components/alert/AlertTypeSelector";
import { AppCard } from "@/components/ui/AppCard";
import { Button } from "@/components/ui/Button";
import { FormContainer } from "@/components/ui/FormContainer";
import { Input } from "@/components/ui/Input";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { alertDetailsList } from "@/constants/AlertDetails";
import { NexguardColors } from "@/constants/Colors";
import { alertDeliveryService } from "@/services/AlertDeliveryService";
import { locationService } from "@/services/LocationService";
import { AlertType, CreateAlertDto, ReporterType } from "@/types/api";
import { useAuth } from "../contexts/AuthContext";
import { useInputNavigation } from "../hooks/useInputNavigation";
import { useKeyboardPadding } from "../hooks/useKeyboardPadding";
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

interface LocationState {
  current: Location.LocationObject | null;
  lastKnown: Location.LocationObject | null;
  isLoading: boolean;
  error: string | null;
}

export default function CreateAlertScreen() {
  const insets = useSafeAreaInsets();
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
  const [locationState, setLocationState] = useState<LocationState>({
    current: null,
    lastKnown: null,
    isLoading: false,
    error: null,
  });

  const {
    scrollViewRef: multiStepScrollViewRef,
    goToNextStep,
    goToPreviousStep,
  } = useMultiStepForm({
    totalSteps: 3,
    currentStep,
    onStepChange: (step: number) => setCurrentStep(step as Step),
  });

  const {
    createInputRef,
    getReturnKeyType,
    setScrollViewRef,
    adjustScrollForStep,
    adjustScrollForInput,
  } = useInputNavigation();

  const bottomPad = useKeyboardPadding(insets.bottom + 16, insets.bottom + 240);

  const updateLocationState = useCallback((updates: Partial<LocationState>) => {
    setLocationState(prev => ({ ...prev, ...updates }));
  }, []);

  const getLocationWithFallback = useCallback(async (priority: 'emergency' | 'normal' = 'emergency'): Promise<Location.LocationObject | null> => {
    updateLocationState({ isLoading: true, error: null });

    try {
      let location = await locationService.getCurrentLocation(priority);

      if (!location) {
        location = await locationService.getLastKnownLocation();
        if (location) {
          console.log('📍 Usando última localização conhecida');
        }
      }

      if (location) {
        updateLocationState({
          current: location,
          lastKnown: location,
          isLoading: false
        });
        return location;
      }

      updateLocationState({
        error: 'Localização não disponível',
        isLoading: false
      });
      return null;

    } catch (error: any) {
      console.error('Erro ao obter localização:', error);
      updateLocationState({
        error: 'Erro ao obter localização',
        isLoading: false
      });
      return null;
    }
  }, [updateLocationState]);

  useEffect(() => {
    getLocationWithFallback('normal');
  }, [getLocationWithFallback]);

  const handleSelectType = (type: AlertType) => {
    setSelectedType(type);
    goToNextStep();
    setTimeout(() => adjustScrollForStep(), 120);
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

  const handleBack = () => {
    if (currentStep > 1) goToPreviousStep();
    else router.back();
  };

  const getBestAvailableLocation = useCallback(async (): Promise<Location.LocationObject | null> => {
    if (locationState.current) {
      const age = Date.now() - locationState.current.timestamp;
      if (age < 300000) {
        return locationState.current;
      }
    }

    if (locationState.lastKnown) {
      const age = Date.now() - locationState.lastKnown.timestamp;
      if (age < 600000) {
        console.log('📍 Usando localização em cache');
        return locationState.lastKnown;
      }
    }

    return await getLocationWithFallback('emergency');
  }, [locationState, getLocationWithFallback]);

  const handleSubmit = async () => {
    if (!selectedType || !user) {
      Alert.alert("Erro", "Dados incompletos para criar o alerta.", [{ text: "OK" }], { type: 'error' });
      return;
    }

    try {
      setLoading(true);

      const currentLocation = await getBestAvailableLocation();

      if (!currentLocation) {
        Alert.alert(
          "Continuar sem GPS?",
          "Não foi possível obter sua localização precisa. O alerta será enviado com localização aproximada.",
          [
            { text: "Cancelar", style: "cancel", onPress: () => setLoading(false) },
            {
              text: "Enviar Alerta",
              style: "default",
              onPress: () => proceedWithAlert(null)
            }
          ],
          { type: 'warning' }
        );
        return;
      }

      await proceedWithAlert(currentLocation);

    } catch (error: any) {
      console.error("Erro ao criar alerta:", error);
      Alert.alert("Erro", "Não foi possível criar o alerta. Tente novamente.", [
        { text: "OK" },
      ], { type: 'error' });
      setLoading(false);
    }
  };

  const proceedWithAlert = async (currentLocation: Location.LocationObject | null) => {
    try {
      const alertData: CreateAlertDto = {
        latitude: currentLocation?.coords.latitude || -15.7942,
        longitude: currentLocation?.coords.longitude || -47.8822,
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

      const deliveryResult = await alertDeliveryService.submitAlert(alertData, {
        attemptMeshWhenOffline: true,
        enqueueOnFailure: true,
      });

      if (deliveryResult.alert?.id) {
        Alert.alert(
          'ALERTA CRIADO',
          'Alerta criado com sucesso. Deseja também ligar para 190?',
          [
            { text: 'Apenas Alerta', style: 'cancel', onPress: () => router.replace("/(tabs)") },
            {
              text: 'Ligar Também',
              style: 'destructive',
              onPress: () => {
                Linking.openURL('tel:190').catch(() => {
                  Alert.alert('Erro', 'Não foi possível fazer a ligação', [{ text: 'OK', onPress: () => router.replace("/(tabs)") }], { type: 'error' });
                });
              }
            }
          ],
          { type: 'emergency' }
        );
        return;
      }

      const queuedMessage = deliveryResult.meshAttempted
        ? 'Sem internet. Seu alerta foi retransmitido pela rede mesh e salvo para sincronização automática quando houver conexão.'
        : 'Sem internet. Seu alerta foi salvo e será enviado automaticamente quando houver conexão.';

      Alert.alert(
        'ALERTA PENDENTE',
        queuedMessage,
        [
          { text: 'OK', onPress: () => router.replace("/(tabs)") }
        ],
        { type: 'warning' }
      );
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
      <Text style={styles.reporterTypeLabel}>Você é:</Text>
      <View style={styles.reporterTypeOptions}>
        {(['victim', 'witness'] as ReporterType[]).map((type) => (
          <TouchableOpacity
            key={type}
            style={[
              styles.reporterTypeOption,
              reporterType === type && styles.reporterTypeOptionSelected,
            ]}
            onPress={() => setReporterType(type)}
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

  const renderLocationStatus = () => {
    if (locationState.isLoading) {
      return (
        <View style={styles.locationStatus}>
          <Ionicons name="location" size={16} color={NexguardColors.warning} />
          <Text style={styles.locationText}>Obtendo localização...</Text>
        </View>
      );
    }

    if (locationState.current) {
      const age = Date.now() - locationState.current.timestamp;
      const isRecent = age < 60000;
      return (
        <View style={styles.locationStatus}>
          <Ionicons
            name="location"
            size={16}
            color={isRecent ? NexguardColors.success : NexguardColors.warning}
          />
          <Text style={[styles.locationText, { color: isRecent ? NexguardColors.success : NexguardColors.warning }]}>
            {isRecent ? 'Localização atual' : 'Localização aproximada'}
          </Text>
        </View>
      );
    }

    if (locationState.lastKnown) {
      return (
        <View style={styles.locationStatus}>
          <Ionicons name="location-outline" size={16} color={NexguardColors.warning} />
          <Text style={styles.locationText}>Localização aproximada disponível</Text>
        </View>
      );
    }

    return (
      <View style={styles.locationStatus}>
        <Ionicons name="navigate" size={16} color={NexguardColors.error} />
        <Text style={[styles.locationText, { color: NexguardColors.error }]}>
          GPS indisponível
        </Text>
      </View>
    );
  };

  const renderStepIndicator = () => (
    <View style={styles.stepIndicator}>
      {[1, 2, 3].map((step) => (
        <View key={step} style={styles.stepContainer}>
          <View
            style={[
              styles.stepCircle,
              currentStep >= step && styles.stepCircleActive,
            ]}
          >
            <Text
              style={[
                styles.stepText,
                currentStep >= step && styles.stepTextActive,
              ]}
            >
              {step}
            </Text>
          </View>
          {step < 3 && (
            <View
              style={[
                styles.stepLine,
                currentStep > step && styles.stepLineActive,
              ]}
            />
          )}
        </View>
      ))}
    </View>
  );

  const renderStep1 = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Tipo de Alerta</Text>
      <Text style={styles.stepDescription}>
        Selecione o tipo de situação que você está reportando:
      </Text>
      <AlertTypeSelector
        selectedType={selectedType}
        onSelectType={handleSelectType}
      />
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContent}>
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
    </View>
  );

  const renderStep3 = () => (
    <View style={{ ...styles.stepContent, paddingHorizontal: 12 }}>
      <Text style={styles.stepTitle}>Descrição do Alerta</Text>
      <Text style={styles.stepDescription}>
        Descreva a situação com detalhes que possam ajudar as autoridades:
      </Text>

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

      {renderLocationStatus()}

      <View style={styles.warningContainer}>
        <Ionicons name="warning" size={20} color={NexguardColors.warning} />
        <Text style={styles.warningText}>
          Ao enviar este alerta, as autoridades competentes serão notificadas
          imediatamente.
        </Text>
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <LoadingSpinner />
        <Text style={styles.loadingText}>Enviando alerta...</Text>
      </View>
    );
  }

  const footerComponent =
    currentStep === 2 ? (
      <Button
        title="Continuar"
        onPress={handleNext}
        variant="primary"
      />
    ) : currentStep === 3 ? (
      <Button
        title={loading ? "Enviando..." : "Enviar Alerta"}
        onPress={handleSubmit}
        variant="primary"
        disabled={loading}
        loading={loading}
      />
    ) : undefined;

  return (
    <FormContainer style={styles.container} footerComponent={footerComponent} useKeyboardAvoiding={false}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <Ionicons name="arrow-back" size={24} color={NexguardColors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Criar Alerta</Text>
        <View style={styles.headerSpacer} />
      </View>

      {renderStepIndicator()}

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
        contentContainerStyle={{ paddingBottom: bottomPad }}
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
  header: {
    backgroundColor: NexguardColors.secondary,
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "ios" ? 60 : 60,
    paddingBottom: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: NexguardColors.secondaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: NexguardColors.white,
  },
  headerSpacer: { width: 40 },

  stepIndicator: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 24,
    backgroundColor: NexguardColors.white,
  },
  stepContainer: { flexDirection: "row", alignItems: "center" },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: NexguardColors.gray300,
    alignItems: "center",
    justifyContent: "center",
  },
  stepCircleActive: { backgroundColor: NexguardColors.primary },
  stepText: { fontSize: 16, fontWeight: "bold", color: NexguardColors.gray600 },
  stepTextActive: { color: NexguardColors.white },
  stepLine: {
    width: 40,
    height: 2,
    backgroundColor: NexguardColors.gray300,
    marginHorizontal: 8,
  },
  stepLineActive: { backgroundColor: NexguardColors.primary },

  content: { flex: 1 },
  stepContent: { paddingHorizontal: 0, paddingVertical: 24 },
  stepTitle: {
    fontSize: 26,
    fontWeight: "bold",
    color: NexguardColors.secondary,
    marginBottom: 8,
    marginHorizontal: 12,
  },
  stepDescription: {
    fontSize: 18,
    color: NexguardColors.gray600,
    lineHeight: 22,
    marginBottom: 24,
    marginHorizontal: 12,
  },

  reporterTypeContainer: {
    marginBottom: 24,
    paddingHorizontal: 12,
  },
  reporterTypeLabel: {
    fontSize: 16,
    color: NexguardColors.gray600,
    marginBottom: 8,
  },
  reporterTypeOptions: {
    flexDirection: "row",
    gap: 12,
  },
  reporterTypeOption: {
    flex: 1,
    backgroundColor: NexguardColors.white,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: NexguardColors.gray200,
  },
  reporterTypeOptionSelected: {
    borderColor: NexguardColors.primary,
    backgroundColor: NexguardColors.primaryLight,
  },
  reporterTypeOptionText: {
    fontSize: 16,
    color: NexguardColors.gray700,
    fontWeight: "500",
  },
  reporterTypeOptionTextSelected: {
    color: NexguardColors.secondary,
    fontWeight: "600",
  },

  locationStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: NexguardColors.gray100,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 16,
  },
  locationText: {
    fontSize: 14,
    color: NexguardColors.gray600,
    marginLeft: 8,
    fontWeight: '500',
  },

  detailsContainer: { gap: 12, paddingHorizontal: 12 },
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

  warningContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: NexguardColors.warningLight,
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: NexguardColors.warning,
    display: 'none',
  },
  warningText: {
    fontSize: 18,
    color: NexguardColors.warning,
    lineHeight: 20,
    marginLeft: 12,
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
