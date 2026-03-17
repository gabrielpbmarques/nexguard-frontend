import { NexguardColors } from "@/constants/Colors";
import { emergencyService } from "@/services/EmergencyService";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Dimensions,
  Easing,
  PanResponder,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import SlideToConfirm from "./SlideToConfirm";

export type QuickActionsPanelProps = {
  isOpen: boolean;
  onOpenChange?: (open: boolean) => void;
  height?: number;
};

export default function QuickActionsPanel({
  isOpen,
  onOpenChange,
  height,
}: QuickActionsPanelProps) {
  const panelHeight = height ?? Dimensions.get("window").height;
  const translateY = useRef(new Animated.Value(-panelHeight)).current;
  const [manualTorchOn, setManualTorchOn] = useState(false);
  const [isStrobing, setIsStrobing] = useState(false);
  const [strobePulse, setStrobePulse] = useState(false);
  const strobeRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [cameraModule, setCameraModule] = useState<any>(null);
  const insets = useSafeAreaInsets();

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 12,
        onPanResponderRelease: (_, g) => {
          if (g.dy < -40 || g.vy < -0.5) {
            try {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            } catch {}
            onOpenChange?.(false);
          }
        },
      }),
    [onOpenChange]
  );

  useEffect(() => {
    Animated.timing(translateY, {
      toValue: isOpen ? 0 : -panelHeight,
      duration: 280,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [isOpen, panelHeight]);

  useEffect(() => {
    if (!isOpen) {
      if (isStrobing) stopStrobe();
      setManualTorchOn(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // Não é mais necessário garantir câmera fora do open; quando abrir, já preparamos a sessão.

  useEffect(() => {
    return () => {
      if (strobeRef.current) clearInterval(strobeRef.current);
    };
  }, []);

  const ensureCamera = async () => {
    if (cameraModule) return cameraModule;
    try {
      const moduleName = "expo-camera";
      const mod: any = await import(moduleName as any);
      const { status } = await mod.Camera.requestCameraPermissionsAsync();
      if (status !== "granted") return null;
      setCameraModule(mod);
      return mod;
    } catch {
      return null;
    }
  };

  const toggleTorch = async () => {
    if (!manualTorchOn) {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch {}
      const mod = await ensureCamera();
      if (!mod) {
        Alert.alert(
          "Lanterna indisponível",
          "Para usar a lanterna, habilite a permissão de câmera nas configurações do Nexguard.",
          [{ text: "OK" }]
        );
        onOpenChange?.(true);
        return;
      }
      setManualTorchOn(true);
    } else {
      setManualTorchOn(false);
    }
  };

  // dentro do QuickActionsPanel

  const morseCtrlRef = useRef<{ cancel: boolean } | null>(null);

  const startMorseSOS = async () => {
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } catch {}
    const mod = await ensureCamera();
    if (!mod) {
      Alert.alert(
        "Sinal SOS indisponível",
        "Para emitir o sinal SOS com a lanterna, habilite a permissão de câmera nas configurações do Nexguard.",
        [{ text: "OK" }]
      );
      onOpenChange?.(true);
      return;
    }

    // Se houver algum strobe antigo por interval, cancela
    if (strobeRef.current) {
      clearInterval(strobeRef.current);
      strobeRef.current = null;
    }

    // Garante que só o Morse controla a lanterna
    setManualTorchOn(false);

    // Evita múltiplas execuções concorrentes
    if (morseCtrlRef.current && !morseCtrlRef.current.cancel) return;

    setIsStrobing(true);
    morseCtrlRef.current = { cancel: false };

    const UNIT = 200; // ajuste fino: 150–250 ms
    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

    // Liga por 'ms' e aplica o gap intra-elemento (1 unidade) ao final
    const pulse = async (ms: number) => {
      if (morseCtrlRef.current?.cancel) return;
      setStrobePulse(true);
      await sleep(ms);
      setStrobePulse(false);
      await sleep(UNIT); // gap entre elementos (pontinhos/traços)
    };

    const dot = () => pulse(UNIT);
    const dash = () => pulse(3 * UNIT);

    // Gaps entre letras/palavras (considerando que já demos 1*UNIT no pulse)
    const letterGap = async () => {
      await sleep(2 * UNIT);
    }; // total 3U
    const wordGap = async () => {
      await sleep(6 * UNIT);
    }; // total 7U

    (async () => {
      while (!morseCtrlRef.current?.cancel) {
        // S ( ... )
        await dot();
        if (morseCtrlRef.current?.cancel) break;
        await dot();
        if (morseCtrlRef.current?.cancel) break;
        await dot();
        if (morseCtrlRef.current?.cancel) break;
        await letterGap();
        if (morseCtrlRef.current?.cancel) break;

        // O ( --- )
        await dash();
        if (morseCtrlRef.current?.cancel) break;
        await dash();
        if (morseCtrlRef.current?.cancel) break;
        await dash();
        if (morseCtrlRef.current?.cancel) break;
        await letterGap();
        if (morseCtrlRef.current?.cancel) break;

        // S ( ... )
        await dot();
        if (morseCtrlRef.current?.cancel) break;
        await dot();
        if (morseCtrlRef.current?.cancel) break;
        await dot();
        if (morseCtrlRef.current?.cancel) break;

        await wordGap(); // pausa antes de repetir
      }
      // limpeza ao sair
      setIsStrobing(false);
      setStrobePulse(false);
      morseCtrlRef.current = null;
    })();
  };

  const stopMorseSOS = () => {
    if (strobeRef.current) {
      clearInterval(strobeRef.current);
      strobeRef.current = null;
    }
    if (morseCtrlRef.current) morseCtrlRef.current.cancel = true;
    setIsStrobing(false);
    setStrobePulse(false);
  };

  const stopStrobe = () => {
    if (strobeRef.current) clearInterval(strobeRef.current);
    strobeRef.current = null;
    setIsStrobing(false);
    setStrobePulse(false);
  };

  const handleSOS = async () => {
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {}
    await emergencyService.triggerEmergency();
    onOpenChange?.(false);
  };

  const CameraViewComp: any = cameraModule?.CameraView || cameraModule?.default;

  return (
    <Animated.View
      pointerEvents={isOpen ? "auto" : "none"}
      {...panResponder.panHandlers}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        transform: [{ translateY }],
        zIndex: 100,
      }}
    >
      <BlurView intensity={40} tint="dark" style={{ flex: 1 }}>
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(26,35,50,0.6)",
            paddingTop: insets.top,
          }}
        >
          <View
            style={{ alignItems: "center", paddingTop: 8, paddingBottom: 12 }}
          >
            <View
              style={{
                width: 42,
                height: 5,
                borderRadius: 3,
                backgroundColor: "rgba(255,255,255,0.35)",
              }}
            />
          </View>

          <View
            style={{
              flex: 1,
              paddingHorizontal: 20,
              justifyContent: "center",
              paddingBottom: insets.bottom + 24,
            }}
          >
            <View style={{ flexDirection: "row", gap: 12, marginBottom: 16 }}>
              <TouchableOpacity
                onPress={toggleTorch}
                activeOpacity={0.8}
                style={{
                  flex: 1,
                  height: 72,
                  borderRadius: 16,
                  backgroundColor: "rgba(255,255,255,0.08)",
                  borderWidth: 1,
                  borderColor: "rgba(255,255,255,0.15)",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Ionicons
                  name={manualTorchOn ? "flashlight" : "flashlight-outline"}
                  size={26}
                  color={NexguardColors.white}
                />
                <Text
                  style={{
                    color: NexguardColors.white,
                    marginTop: 6,
                    fontWeight: "700",
                  }}
                >
                  {manualTorchOn ? "Lanterna ON" : "Lanterna"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={isStrobing ? stopMorseSOS : startMorseSOS}
                activeOpacity={0.8}
                style={{
                  flex: 1,
                  height: 72,
                  borderRadius: 16,
                  backgroundColor: "rgba(255,255,255,0.08)",
                  borderWidth: 1,
                  borderColor: "rgba(255,255,255,0.15)",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Ionicons
                  name="warning"
                  size={26}
                  color={NexguardColors.warning}
                />
                <Text
                  style={{
                    color: NexguardColors.white,
                    marginTop: 6,
                    fontWeight: "700",
                  }}
                >
                  {isStrobing ? "Parar Sinal" : "Sinal SOS"}
                </Text>
              </TouchableOpacity>
            </View>

            <SlideToConfirm onConfirm={handleSOS} />
          </View>
        </View>
      </BlurView>

      {!!CameraViewComp && isOpen && (
        <View
          style={{
            position: "absolute",
            width: 1,
            height: 1,
            opacity: 0,
            pointerEvents: "none" as any,
          }}
        >
          <CameraViewComp
            facing={"back"}
            enableTorch={manualTorchOn || strobePulse}
          />
        </View>
      )}
    </Animated.View>
  );
}
