import { AlertType } from "@/types/api";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { NexguardColors } from "./Colors";

interface AlertTypeOption {
  type: AlertType;
  title: string;
  description: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  color: string;
  urgent?: boolean;
}

const ALERT_TYPE_FALLBACK_LABEL = "Alerta";

export const alertTypeOptions: AlertTypeOption[] = [
  {
    type: 'crime-in-progress',
    title: 'Crime em Andamento',
    description: 'Crime acontecendo agora',
    icon: 'alarm-light',
    color: NexguardColors.error,
    urgent: true,
  },
  {
    type: 'traffic-accident',
    title: 'Acidente de Trânsito',
    description: 'Acidente de trânsito',
    icon: 'car',
    color: NexguardColors.error,
    urgent: true,
  },
  {
    type: 'domestic-violence',
    title: 'Violência Doméstica',
    description: 'Agressão em ambiente familiar',
    icon: 'home-alert',
    color: NexguardColors.error,
    urgent: true,
  },
  {
    type: 'disturbance',
    title: 'Perturbação da Ordem',
    description: 'Barulho excessivo, confusão',
    icon: 'volume-vibrate',
    color: NexguardColors.warning,
  },
  {
    type: 'school-security',
    title: 'Segurança Escolar',
    description: 'Problemas em ambiente escolar',
    icon: 'school',
    color: NexguardColors.info,
  },
  {
    type: 'illegal-event',
    title: 'Evento Ilegal',
    description: 'Atividade suspeita ou ilegal',
    icon: 'calendar-alert',
    color: NexguardColors.warning,
  },
  {
    type: 'past-crime',
    title: 'Crime Passado',
    description: 'Relatar crime que já aconteceu',
    icon: 'timeline-clock-outline',
    color: NexguardColors.gray600,
  },
];

const typeLabelsFromOptions = Object.fromEntries(
  alertTypeOptions.map((option) => [option.type, option.title])
) as Record<Exclude<AlertType, "unknown" | "urgente">, string>;

export const alertTypeLabels: Record<AlertType, string> = {
  ...typeLabelsFromOptions,
  urgente: "Urgente",
  unknown: ALERT_TYPE_FALLBACK_LABEL,
};

export function getAlertTypeLabel(type?: string | null): string {
  if (!type) return ALERT_TYPE_FALLBACK_LABEL;
  return alertTypeLabels[type as AlertType] || ALERT_TYPE_FALLBACK_LABEL;
}