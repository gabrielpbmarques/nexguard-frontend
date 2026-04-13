import { AlertStatus } from "@/types/api";
import { NexguardColors } from "./Colors";

export const alertStatusColors: Record<AlertStatus, string> = {
    aberto: NexguardColors.error,
    em_atendimento: NexguardColors.warning,
    encerrado: NexguardColors.primary_container,
}