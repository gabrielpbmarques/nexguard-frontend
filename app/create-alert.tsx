import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AlertTypeSelector } from "../components/AlertTypeSelector";
import { Button } from "../components/ui/Button";
import { FormContainer } from "../components/ui/FormContainer";
import { Input } from "../components/ui/Input";
import { LoadingSpinner } from "../components/ui/LoadingSpinner";
import { NexguardColors } from "../constants/Colors";
import { useAuth } from "../contexts/AuthContext";
import { useInputNavigation } from "../hooks/useInputNavigation";
import { useKeyboardPadding } from "../hooks/useKeyboardPadding";
import { useMultiStepForm } from "../hooks/useMultiStepForm";
import { apiService } from "../services/api";
import { AlertType, CreateAlertDto } from "../types/api";

type Step = 1 | 2 | 3;

interface AlertDetails {
  hasLifeRisk: boolean;
  hasPeopleInDanger: boolean;
  isCriminalPresent: boolean;
  hasWeapons: boolean;
  needsAmbulance: boolean;
  needsFireDepartment: boolean;
}

export default function CreateAlertScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const [currentStep, setCurrentStep] = useState<Step>(1);
  const [loading, setLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);

  // Form data
  const [selectedType, setSelectedType] = useState<AlertType | undefined>(
    undefined
  );
  const [alertDetails, setAlertDetails] = useState<AlertDetails>({
    hasLifeRisk: false,
    hasPeopleInDanger: false,
    isCriminalPresent: false,
    hasWeapons: false,
    needsAmbulance: false,
    needsFireDepartment: false,
  });
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState<Location.LocationObject | null>(
    null
  );

  // Multi-step form
  const {
    scrollViewRef: multiStepScrollViewRef,
    goToNextStep,
    goToPreviousStep,
  } = useMultiStepForm({
    totalSteps: 3,
    currentStep,
    onStepChange: (step: number) => setCurrentStep(step as Step),
  });

  // Input navigation (scroll helper)
  const {
    createInputRef,
    getReturnKeyType,
    setScrollViewRef,
    adjustScrollForStep,
  } = useInputNavigation();

  // padding inferior dinâmico (fecha: footer+safe; abre: só safe)
  const bottomPad = useKeyboardPadding(insets.bottom + 16, insets.bottom);

  useEffect(() => {
    getCurrentLocation();
  }, []);

  const getCurrentLocation = async () => {
    try {
      setLocationLoading(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Permissão Necessária",
          "É necessário permitir o acesso à localização para criar alertas precisos.",
          [{ text: "OK" }]
        );
        return;
      }
      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      setLocation(currentLocation);
    } catch (error) {
      console.error("Erro ao obter localização:", error);
      Alert.alert(
        "Erro de Localização",
        "Não foi possível obter sua localização. Tente novamente.",
        [{ text: "OK" }]
      );
    } finally {
      setLocationLoading(false);
    }
  };

  const handleNext = () => {
    if (currentStep === 1 && !selectedType) {
      Alert.alert("Atenção", "Selecione o tipo de alerta para continuar.");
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

  const handleSubmit = async () => {
    if (!selectedType || !location || !user) {
      Alert.alert("Erro", "Dados incompletos para criar o alerta.");
      return;
    }
    try {
      setLoading(true);
      const alertData: CreateAlertDto = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        message: description.trim() || `Alerta de ${selectedType}`,
        alertDetails: {
          type: selectedType,
          life_in_danger: alertDetails.hasLifeRisk,
          people_in_danger: alertDetails.hasPeopleInDanger,
          criminal_is_present: alertDetails.isCriminalPresent,
          more_details: description.trim(),
        },
      };
      await apiService.createAlert(alertData);
      Alert.alert(
        "Alerta Criado!",
        "Seu alerta foi enviado com sucesso. As autoridades foram notificadas.",
        [{ text: "OK", onPress: () => router.replace("/(tabs)") }]
      );
    } catch (error) {
      console.error("Erro ao criar alerta:", error);
      Alert.alert("Erro", "Não foi possível criar o alerta. Tente novamente.", [
        { text: "OK" },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const toggleDetail = (key: keyof AlertDetails) => {
    setAlertDetails((prev) => ({ ...prev, [key]: !prev[key] }));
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
        onSelectType={setSelectedType}
      />
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Detalhes da Situação</Text>
      <Text style={styles.stepDescription}>
        Marque as opções que se aplicam à situação:
      </Text>

      <View style={styles.detailsContainer}>
        {[
          {
            key: "hasLifeRisk" as const,
            label: "Há risco de vida",
            urgent: true,
          },
          {
            key: "hasPeopleInDanger" as const,
            label: "Pessoas em perigo",
            urgent: true,
          },
          {
            key: "isCriminalPresent" as const,
            label: "Criminoso ainda presente",
            urgent: true,
          },
          {
            key: "hasWeapons" as const,
            label: "Presença de armas",
            urgent: true,
          },
          {
            key: "needsAmbulance" as const,
            label: "Necessita ambulância",
            urgent: false,
          },
          {
            key: "needsFireDepartment" as const,
            label: "Necessita bombeiros",
            urgent: false,
          },
        ].map(({ key, label, urgent }) => (
          <TouchableOpacity
            key={key}
            style={[
              styles.detailOption,
              alertDetails[key] && styles.detailOptionSelected,
              urgent && alertDetails[key] && styles.detailOptionUrgent,
            ]}
            onPress={() => toggleDetail(key)}
          >
            <View style={styles.detailOptionContent}>
              <Ionicons
                name={alertDetails[key] ? "checkbox" : "square-outline"}
                size={24}
                color={
                  alertDetails[key]
                    ? urgent
                      ? NexguardColors.error
                      : NexguardColors.primary
                    : NexguardColors.gray400
                }
              />
              <Text
                style={[
                  styles.detailOptionText,
                  alertDetails[key] && styles.detailOptionTextSelected,
                  urgent && alertDetails[key] && styles.detailOptionTextUrgent,
                ]}
              >
                {label}
              </Text>
            </View>
            {urgent && (
              <View style={styles.urgentBadge}>
                <Text style={styles.urgentText}>URGENTE</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderStep3 = () => (
    <View style={{...styles.stepContent, paddingHorizontal: 12}}>
      <Text style={styles.stepTitle}>Descrição do Alerta</Text>
      <Text style={styles.stepDescription}>
        Descreva a situação com detalhes que possam ajudar as autoridades:
      </Text>

      <Input
        ref={createInputRef("description")}
        label="Descrição da Situação"
        value={description}
        onChangeText={setDescription}
        placeholder="Ex: Assalto em andamento na esquina, dois indivíduos armados, vítima no chão..."
        multiline
        numberOfLines={4}
        style={styles.descriptionInput}
        returnKeyType={getReturnKeyType(undefined)} // não navega pra outro campo
        onSubmitEditing={() => {}} // evita fechar teclado com “Done”
        blurOnSubmit={false}
      />

      <View style={styles.locationContainer}>
        <View style={styles.locationHeader}>
          <Ionicons name="location" size={20} color={NexguardColors.primary} />
          <Text style={styles.locationTitle}>Localização</Text>
        </View>

        {locationLoading ? (
          <View style={styles.locationLoading}>
            <LoadingSpinner size="small" />
            <Text style={styles.locationLoadingText}>
              Obtendo localização...
            </Text>
          </View>
        ) : location ? (
          <View style={styles.locationInfo}>
            <Text style={styles.locationText}>
              Lat: {location.coords.latitude.toFixed(6)}
            </Text>
            <Text style={styles.locationText}>
              Lng: {location.coords.longitude.toFixed(6)}
            </Text>
            <Text style={styles.locationAccuracy}>
              Precisão: ±{Math.round(location.coords.accuracy || 0)}m
            </Text>
          </View>
        ) : (
          <TouchableOpacity
            style={styles.locationRetry}
            onPress={getCurrentLocation}
          >
            <Ionicons name="refresh" size={16} color={NexguardColors.primary} />
            <Text style={styles.locationRetryText}>Tentar novamente</Text>
          </TouchableOpacity>
        )}
      </View>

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
    currentStep < 3 ? (
      <Button
        title="Continuar"
        onPress={handleNext}
        disabled={currentStep === 1 && !selectedType}
      />
    ) : (
      <Button
        title="Enviar Alerta"
        onPress={handleSubmit}
        variant="primary"
        disabled={!location || loading}
      />
    );

  return (
    <FormContainer style={styles.container} footerComponent={footerComponent}>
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
        extraHeight={60}
        extraScrollHeight={40}
        keyboardOpeningTime={0}
        enableResetScrollToCoords={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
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
    fontSize: 18,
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
  stepText: { fontSize: 14, fontWeight: "bold", color: NexguardColors.gray600 },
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
    fontSize: 24,
    fontWeight: "bold",
    color: NexguardColors.secondary,
    marginBottom: 8,
    marginHorizontal: 12,
  },
  stepDescription: {
    fontSize: 16,
    color: NexguardColors.gray600,
    lineHeight: 22,
    marginBottom: 24,
    marginHorizontal: 12,
  },

  detailsContainer: { gap: 12, paddingHorizontal: 12 },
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
    fontSize: 16,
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
    fontSize: 10,
    fontWeight: "bold",
    color: NexguardColors.white,
    letterSpacing: 0.5,
  },

  descriptionInput: { marginBottom: 24 },

  locationContainer: {
    backgroundColor: NexguardColors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  locationHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  locationTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: NexguardColors.secondary,
    marginLeft: 8,
  },
  locationLoading: { flexDirection: "row", alignItems: "center" },
  locationLoadingText: {
    fontSize: 14,
    color: NexguardColors.gray600,
    marginLeft: 8,
  },
  locationInfo: { gap: 4 },
  locationText: {
    fontSize: 14,
    color: NexguardColors.gray700,
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
  },
  locationAccuracy: {
    fontSize: 12,
    color: NexguardColors.gray500,
    marginTop: 4,
  },
  locationRetry: { flexDirection: "row", alignItems: "center" },
  locationRetryText: {
    fontSize: 14,
    color: NexguardColors.primary,
    marginLeft: 8,
    fontWeight: "600",
  },

  warningContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: NexguardColors.warningLight,
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: NexguardColors.warning,
  },
  warningText: {
    fontSize: 14,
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

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: NexguardColors.gray100,
  },
  loadingText: { fontSize: 16, color: NexguardColors.gray600, marginTop: 16 },
});
