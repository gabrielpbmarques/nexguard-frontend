import { NexguardColors } from "@/constants/Colors";
import { Alert } from "@/types/api";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

type Props = {
  alerts: Alert[];
};

export function AlertsSummaryBento({ alerts }: Props) {
  const total = alerts.length;
  const abertos = alerts.filter((a) => a.status === "aberto").length;
  const emCurso = alerts.filter((a) => a.status === "em_atendimento").length;
  const encerrados = alerts.filter((a) => a.status === "encerrado").length;

  const pad = (n: number) => n.toString().padStart(2, "0");

  return (
    <View style={styles.grid}>
      {/* Total Card */}
      <View style={styles.totalCard}>
        <Text style={styles.totalLabel}>Total de Registros</Text>
        <View style={styles.totalRow}>
          <Text style={styles.totalNumber}>{pad(total)}</Text>
          <MaterialCommunityIcons
            name="chart-line"
            size={36}
            color={NexguardColors.primary}
            style={{ opacity: 0.2 }}
          />
        </View>
      </View>

      {/* Sub-cards row */}
      <View style={styles.subRow}>
        <View style={styles.subCard}>
          <View style={styles.dotRow}>
            <View
              style={[styles.dot, { backgroundColor: NexguardColors.warning }]}
            />
            <Text style={styles.subLabel}>Abertos</Text>
          </View>
          <Text style={styles.subNumber}>{pad(abertos)}</Text>
        </View>
        <View style={styles.subCard}>
          <View style={styles.dotRow}>
            <View
              style={[styles.dot, { backgroundColor: NexguardColors.info }]}
            />
            <Text style={styles.subLabel}>Em curso</Text>
          </View>
          <Text style={styles.subNumber}>{pad(emCurso)}</Text>
        </View>
      </View>

      {/* Closed card */}
      <View style={styles.closedCard}>
        <View style={styles.closedLeft}>
          <MaterialCommunityIcons
            name="check-circle"
            size={22}
            color={NexguardColors.primary}
          />
          <Text style={styles.closedLabel}>Encerrados com sucesso</Text>
        </View>
        <Text style={styles.closedNumber}>{pad(encerrados)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    paddingTop: 16,
    gap: 12,
  },
  totalCard: {
    backgroundColor: NexguardColors.surface_container_lowest,
    borderRadius: 24,
    padding: 24,
    borderLeftWidth: 4,
    borderLeftColor: NexguardColors.primary,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  totalLabel: {
    fontSize: 10,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    color: NexguardColors.secondary,
  },
  totalRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    marginTop: 8,
  },
  totalNumber: {
    fontSize: 36,
    fontWeight: "800",
    color: NexguardColors.on_surface,
  },
  subRow: {
    flexDirection: "row",
    gap: 12,
  },
  subCard: {
    flex: 1,
    backgroundColor: NexguardColors.surface_container_lowest,
    borderRadius: 24,
    padding: 20,
    gap: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  dotRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  subLabel: {
    fontSize: 10,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    color: NexguardColors.secondary,
  },
  subNumber: {
    fontSize: 24,
    fontWeight: "700",
    color: NexguardColors.on_surface,
  },
  closedCard: {
    backgroundColor: `${NexguardColors.primary_container}1A`,
    borderRadius: 24,
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  closedLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  closedLabel: {
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    color: NexguardColors.on_surface,
  },
  closedNumber: {
    fontSize: 20,
    fontWeight: "800",
    color: NexguardColors.on_surface,
  },
});
