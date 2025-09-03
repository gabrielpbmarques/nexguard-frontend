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
import { AppCard } from "../components/ui/AppCard";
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
import { locationService } from "../services/LocationService";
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
  } = useInputNavigation();

  const bottomPad = useKeyboardPadding(insets.bottom + 16, insets.bottom);

  useEffect(() => {
    getCurrentLocation();
  }, []);

  const handleSelectType = (type: AlertType) => {
    setSelectedType(type);
    goToNextStep();
    setTimeout(() => adjustScrollForStep(), 120);
  };

  const getCurrentLocation = async () => {
    try {
      const currentLocation = await locationService.getCurrentLocation();
      if (currentLocation) {
        setLocation(currentLocation);
      } else {
        Alert.alert(
          "Erro de Localização",
          "Não foi possível obter sua localização. Verifique se o GPS está ativado e as permissões foram concedidas.",
          [
            { 
              text: "Tentar Novamente", 
              onPress: () => getCurrentLocation() 
            },
            { 
              text: "Continuar Sem GPS", 
              style: "destructive",
              onPress: () => {
                Alert.alert(
                  "Atenção",
                  "Sem localização, o alerta será menos preciso. Deseja continuar?",
                  [
                    { text: "Cancelar", style: "cancel" },
                    { 
                      text: "Continuar", 
                      onPress: () => setLocation({ 
                        coords: { latitude: 0, longitude: 0, accuracy: 0, altitude: 0, altitudeAccuracy: 0, heading: 0, speed: 0 }, 
                        timestamp: Date.now() 
                      } as Location.LocationObject)
                    }
                  ]
                );
              }
            }
          ]
        );
      }
    } catch (error) {
      console.error("Erro ao obter localização:", error);
      Alert.alert(
        "Erro de Localização",
        "Não foi possível obter sua localização. Tente novamente.",
        [{ text: "OK" }]
      );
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
    if (!selectedType || !user) {
      Alert.alert("Erro", "Dados incompletos para criar o alerta.");
      return;
    }
    
    try {
      setLoading(true);
      
      // Obter localização atual (pode usar cache)
      let currentLocation = location;
      if (!currentLocation) {
        currentLocation = await locationService.getCurrentLocation();
      }
      
      if (!currentLocation) {
        Alert.alert(
          "Localização Necessária",
          "Não foi possível obter sua localização. O alerta será enviado sem coordenadas precisas.",
          [
            { text: "Cancelar", style: "cancel", onPress: () => setLoading(false) },
            { 
              text: "Enviar Assim Mesmo", 
              style: "destructive",
              onPress: () => {
                // Usar coordenadas padrão (centro do Brasil)
                currentLocation = {
                  coords: { latitude: -15.7942, longitude: -47.8822, accuracy: 0, altitude: 0, altitudeAccuracy: 0, heading: 0, speed: 0 },
                  timestamp: Date.now()
                } as Location.LocationObject;
                proceedWithAlert(currentLocation);
              }
            }
          ]
        );
        return;
      }
      
      await proceedWithAlert(currentLocation);
      
    } catch (error) {
      console.error("Erro ao criar alerta:", error);
      Alert.alert("Erro", "Não foi possível criar o alerta. Tente novamente.", [
        { text: "OK" },
      ]);
      setLoading(false);
    }
  };
  
  const proceedWithAlert = async (currentLocation: Location.LocationObject) => {
    try {
      const alertData: CreateAlertDto = {
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
        message: description.trim() || `Alerta de ${selectedType}`,
        alertDetails: {
          type: selectedType!,
          life_in_danger: alertDetails.hasLifeRisk,
          people_in_danger: alertDetails.hasPeopleInDanger,
          criminal_is_present: alertDetails.isCriminalPresent,
          has_weapons: alertDetails.hasWeapons,
          needs_ambulance: alertDetails.needsAmbulance,
          needs_fire_department: alertDetails.needsFireDepartment,
          more_details: description.trim(),
        },
      };
      
      await apiService.createAlert(alertData);
      
      Alert.alert(
        "Alerta Criado!",
        "Seu alerta foi enviado com sucesso. As autoridades foram notificadas.",
        [{ text: "OK", onPress: () => router.replace("/(tabs)") }]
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
        {(
          [
            {
              key: "hasLifeRisk" as const,
              label: "Há risco de vida",
              urgent: true,
              icon: "heart-pulse" as const,
              color: NexguardColors.error,
            },
            {
              key: "hasPeopleInDanger" as const,
              label: "Pessoas em perigo",
              urgent: true,
              icon: "account-group-outline" as const,
              color: NexguardColors.error,
            },
            {
              key: "isCriminalPresent" as const,
              label: "Criminoso presente",
              urgent: true,
              icon: "account-alert" as const,
              color: NexguardColors.error,
            },
            {
              key: "hasWeapons" as const,
              label: "Presença de armas",
              urgent: true,
              icon: "pistol" as const,
              color: NexguardColors.warning,
            },
            {
              key: "needsAmbulance" as const,
              label: "Necessita ambulância",
              urgent: false,
              icon: "ambulance" as const,
              color: NexguardColors.info,
            },
            {
              key: "needsFireDepartment" as const,
              label: "Necessita bombeiros",
              urgent: false,
              icon: "fire-truck" as const,
              color: NexguardColors.warning,
            },
          ]
        ).map(({ key, label, urgent, icon, color }) => (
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
    <View style={{...styles.stepContent, paddingHorizontal: 12}}>
      <Text style={styles.stepTitle}>Descrição do Alerta</Text>
      <Text style={styles.stepDescription}>
        Descreva a situação com detalhes que possam ajudar as autoridades:
      </Text>

      <Input
        ref={createInputRef("description")}
        label="Descrição da Situação (Opcional)"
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
