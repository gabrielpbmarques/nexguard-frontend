import { AlertStatus } from "@/types/api";
import { alertStatusColors } from "./AlertStatusColor";
import { NexguardColors } from "./Colors";

export type AlertCardRole = "citizen" | "security_force";

export const alertStatusLabels: Record<AlertStatus, string> = {
  aberto: "Aberto",
  em_atendimento: "Em atendimento",
  encerrado: "Encerrado",
};

export const alertStatusStyles: Record<
  AlertStatus,
  { label: string; color: string }
> = {
  aberto: { label: alertStatusLabels.aberto, color: alertStatusColors.aberto },
  em_atendimento: {
    label: alertStatusLabels.em_atendimento,
    color: alertStatusColors.em_atendimento,
  },
  encerrado: { label: alertStatusLabels.encerrado, color: alertStatusColors.encerrado },
};

export const alertCtaLabelsByStatus: Record<AlertStatus, string> = {
  aberto: "Atender alerta",
  em_atendimento: "Encerrar alerta",
  encerrado: "Ver detalhes",
};

export function getAlertCtaLabel(
  status: AlertStatus | undefined,
  role: AlertCardRole
): string {
  if (role !== "security_force") return "Ver detalhes";
  return alertCtaLabelsByStatus[status || "encerrado"];
}

export function getAlertCtaGradientColors(
  status: AlertStatus | undefined,
  role: AlertCardRole
): readonly [string, string] {
  if (role !== "security_force" || status === "encerrado") {
    return [NexguardColors.primary, NexguardColors.primary] as const;
  }

  if (status === "aberto") {
    return [NexguardColors.error, NexguardColors.warning] as const;
  }

  if (status === "em_atendimento") {
    return [NexguardColors.info, NexguardColors.info] as const;
  }

  return [NexguardColors.primary, NexguardColors.primary] as const;
}

export function formatAlertTimeAgo(value?: string | Date): string | undefined {
  if (!value) return undefined;
  const timezoneOffset = new Date().getTimezoneOffset();
  const date = new Date(value);
  const diffMs = Date.now() - date.getTime() + timezoneOffset * 60 * 1000;
  const seconds = Math.floor(diffMs / 1000);

  if (seconds < 60) return `${seconds}s atrás`;

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m atrás`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h atrás`;

  const days = Math.floor(hours / 24);
  return `${days}d atrás`;
}
