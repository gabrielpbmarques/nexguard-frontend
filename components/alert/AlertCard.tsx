import { NexguardColors } from "@/constants/Colors"; // usa tua paleta enviada
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useMemo, useRef } from "react";
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

type Severity = "critical" | "high" | "medium" | "low";
type Role = "citizen" | "security_force";
type AlertStatus = "aberto" | "em_atendimento" | "encerrado";

type Props = {
  title?: string;
  subtitle?: string;
  address?: string;
  timeAgo?: string;
  distanceKm?: number;
  tags?: string[];
  severity?: Severity;
  role?: Role;
  alertId?: string;
  alertType?: string;
  status?: AlertStatus;
  createdAt?: string | Date;
  onPress?: () => void;
  onPrimaryAction?: () => void;
  testID?: string;
};

const sevMap = {
  critical: { color: NexguardColors.error, label: "Crítico" },
  high: { color: NexguardColors.warning, label: "Alto" },
  medium: { color: "#F7C948", label: "Médio" }, // tom amarelado médio
  low: { color: NexguardColors.success, label: "Baixo" },
};

export const TYPE_LABELS: Record<string, string> = {
  "crime-in-progress": "Crime em Andamento",
  "domestic-violence": "Violência Doméstica",
  "traffic-accident": "Acidente de Trânsito",
  disturbance: "Perturbação da Ordem",
  "school-security": "Segurança Escolar",
  "illegal-event": "Evento Ilegal",
  "past-crime": "Crime Passado",
  urgente: "Urgente",
  unknown: "Alerta",
};

const STATUS_STYLES: Record<AlertStatus, { label: string; color: string }> = {
  aberto: { label: "Aberto", color: NexguardColors.warning },
  em_atendimento: { label: "Em atendimento", color: NexguardColors.info },
  encerrado: { label: "Encerrado", color: NexguardColors.success },
};

function getTypeLabel(t?: string) {
  if (!t) return "Alerta";
  return TYPE_LABELS[t] || "Alerta";
}

function getSeverityByType(t?: string): Severity {
  switch (t) {
    case "urgente":
      return "critical";
    case "crime-in-progress":
    case "domestic-violence":
    case "traffic-accident":
      return "high";
    case "illegal-event":
    case "school-security":
    case "disturbance":
      return "medium";
    case "past-crime":
    default:
      return "low";
  }
}

function timeAgoFrom(value?: string | Date) {
  if (!value) return undefined;
  const timezoneOffset = new Date().getTimezoneOffset();
  const d = new Date(value);
  const diffMs = Date.now() - +d + timezoneOffset * 60 * 1000;
  const s = Math.floor(diffMs / 1000);
  if (s < 60) return `${s}s atrás`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m atrás`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h atrás`;
  const days = Math.floor(h / 24);
  return `${days}d atrás`;
}

export function AlertCard({
  title,
  subtitle,
  address,
  timeAgo,
  distanceKm,
  tags = [],
  severity,
  role = "citizen",
  alertId,
  alertType,
  status,
  createdAt,
  onPress,
  onPrimaryAction,
  testID,
}: Props) {
  const router = useRouter();
  const scale = useRef(new Animated.Value(1)).current;
  const computedSeverity = severity ?? getSeverityByType(alertType);
  const sev = useMemo(() => sevMap[computedSeverity], [computedSeverity]);
  const isSecurity = role === "security_force";
  const computedTitle = title ?? getTypeLabel(alertType);
  const computedTimeAgo = timeAgo ?? timeAgoFrom(createdAt);

  const ctaLabelByStatus = {
    aberto: "Atender alerta",
    em_atendimento: "Encerrar alerta",
    encerrado: "Ver detalhes",
  };

  const ctaLabel = isSecurity
    ? ctaLabelByStatus[status || "encerrado"]
    : "Ver detalhes";

  const ctaColors = useMemo(() => {
    if (!isSecurity || status === 'encerrado') return [NexguardColors.primary, NexguardColors.primary] as const;
    if (status === 'aberto') return [NexguardColors.error, NexguardColors.warning] as const;
    if (status === 'em_atendimento') return [NexguardColors.info, NexguardColors.info] as const;
    return [NexguardColors.primary, NexguardColors.primary] as const;
  }, [isSecurity, status]);

  const pressIn = () =>
    Animated.spring(scale, { toValue: 0.985, useNativeDriver: true, speed: 40 }).start();
  const pressOut = () =>
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 20 }).start();

  const handleOpen = () => {
    if (onPress) return onPress();
    if (alertId) router.push(`/alert/${alertId}` as any);
  };

  const handlePrimary = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (onPrimaryAction) return onPrimaryAction();
    if (alertId) router.push(`/alert/${alertId}` as any);
  };

  return (
    <Animated.View style={[styles.wrapper, { transform: [{ scale }] }]} testID={testID}>
      {/* Fundo com gradiente sutil para “papel premium” */}
      <LinearGradient
        colors={[NexguardColors.white, NexguardColors.gray300]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        <View style={styles.border} />
        {/* Header */}
        <View style={styles.headerRow}>
          <View style={styles.titleCol}>
            <View style={[styles.severityDot, { backgroundColor: sev.color }]} />
            <Text style={styles.title} numberOfLines={1}>
              {computedTitle}
            </Text>
          </View>

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={[styles.chip, { borderColor: sev.color }]}>
              <Ionicons name="alert-circle" size={14} color={sev.color} />
              <Text style={[styles.chipText, { color: sev.color }]}>{sev.label}</Text>
            </View>
            {status ? (
              <View style={[styles.chip, { borderColor: STATUS_STYLES[status].color }]}>
                <Ionicons name="radio-button-on" size={12} color={STATUS_STYLES[status].color} />
                <Text style={[styles.chipText, { color: STATUS_STYLES[status].color }]}>
                  {STATUS_STYLES[status].label}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Sub */}
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}

        {/* Meta */}
        <View style={styles.metaRow}>
          {address ? (
            <View style={styles.metaItem}>
              <Ionicons name="location-outline" size={16} color={NexguardColors.gray700} />
              <Text style={styles.metaText} numberOfLines={1}>
                {address}
              </Text>
            </View>
          ) : null}
          <View style={styles.metaRight}>
            {typeof distanceKm === "number" && (
              <View style={styles.metaItem}>
                <Ionicons name="navigate-outline" size={16} color={NexguardColors.gray700} />
                <Text style={styles.metaText}>
                  {distanceKm.toFixed(distanceKm < 10 ? 1 : 0)} km
                </Text>
              </View>
            )}
            {computedTimeAgo ? (
              <View style={[styles.metaItem]}>
                <Ionicons name="time-outline" size={16} color={NexguardColors.gray700} />
                <Text style={styles.metaText}>{computedTimeAgo}</Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Tags */}
        {!!tags.length && (
          <View style={styles.tagsRow}>
            {tags.slice(0, 4).map((t) => (
              <View key={t} style={styles.tag}>
                <Text style={styles.tagText} numberOfLines={1}>
                  {t}
                </Text>
              </View>
            ))}
            {tags.length > 4 && (
              <View style={styles.tagMore}>
                <Text style={styles.tagMoreText}>+{tags.length - 4}</Text>
              </View>
            )}
          </View>
        )}

        {/* Actions */}
        <View style={styles.actionsRow}>
          <Pressable
            onPress={() => {
              Haptics.selectionAsync();
              handleOpen();
            }}
            onPressIn={pressIn}
            onPressOut={pressOut}
            style={({ pressed }) => [styles.secondaryBtn, !isSecurity && styles.fullWidth, pressed && styles.btnPressed]}
            accessibilityRole="button"
            accessibilityLabel="Abrir detalhes do alerta"
          >
            <Ionicons name="information-circle-outline" size={18} color={NexguardColors.secondary} />
            <Text style={styles.secondaryText}>Ver detalhes</Text>
          </Pressable>

          {isSecurity && status !== 'encerrado' ? (
            <Pressable
              onPress={handlePrimary}
              style={({ pressed }) => [styles.primaryBtnBase, pressed && styles.btnPressed]}
              accessibilityRole="button"
              accessibilityLabel={ctaLabel}
            >
              <LinearGradient
                colors={ctaColors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.primaryBtnGradient, { borderColor: NexguardColors.gray300 }]}
              >
                <Ionicons name="flash" size={18} color={NexguardColors.white} />
                <Text style={styles.primaryTextLight}>{ctaLabel}</Text>
              </LinearGradient>
            </Pressable>
          ) : null}
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: 18,
    overflow: "hidden",
    backgroundColor: NexguardColors.white,
    shadowColor: NexguardColors.black,
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
    marginVertical: 8,
  },
  gradient: {
    padding: 14,
    borderRadius: 18,
    position: "relative",
  },
  border: {
    position: "absolute",
    inset: 0,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: NexguardColors.gray200,
    pointerEvents: "none",
  },
  blur: {
    position: "absolute",
    top: -12,
    right: -12,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: NexguardColors.white,
    overflow: "hidden",
  },

  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  titleCol: { flexDirection: "row", alignItems: "center", flex: 1, gap: 8 },
  severityDot: { width: 10, height: 10, borderRadius: 999 },
  title: {
    color: NexguardColors.text,
    fontSize: 18,
    fontWeight: Platform.select({ ios: "600", android: "700" }),
    letterSpacing: 0.2,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
    backgroundColor: NexguardColors.gray100,
  },
  chipText: { fontSize: 12, fontWeight: "600" },

  subtitle: {
    color: NexguardColors.gray700,
    marginTop: 6,
    fontSize: 14,
    lineHeight: 18,
  },

  metaRow: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 6, maxWidth: "80%" },
  metaRight: { flexDirection: "row", alignItems: "center" },
  metaText: { color: NexguardColors.gray700, fontSize: 13 },

  tagsRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12,
  },
  tag: {
    backgroundColor: NexguardColors.gray100,
    borderColor: NexguardColors.gray300,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  tagText: { color: NexguardColors.secondary, fontSize: 12 },
  tagMore: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: NexguardColors.gray300,
    backgroundColor: NexguardColors.gray100,
  },
  tagMoreText: { color: NexguardColors.gray700, fontSize: 12 },

  actionsRow: {
    marginTop: 14,
    flexDirection: "row",
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: NexguardColors.gray300,
    backgroundColor: NexguardColors.white,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  fullWidth: {
    flex: 1,
  },
  secondaryText: {
    color: NexguardColors.secondary,
    fontSize: 15,
    fontWeight: "600",
  },

  primaryBtnBase: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    overflow: "hidden",
  },
  primaryBtnGradient: {
    position: "absolute",
    inset: 0,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    flexDirection: "row",
  },
  primaryTextDark: {
    color: NexguardColors.secondaryDark,
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: 0.2,
  },
  primaryTextLight: {
    color: NexguardColors.white,
    fontSize: 15,
    fontWeight: "900",
    letterSpacing: 0.2,
  },

  btnPressed: { opacity: 0.9 },
});
