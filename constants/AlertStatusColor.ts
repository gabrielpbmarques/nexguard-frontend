import { AlertStatus } from "@/types/api";
import { NexguardColors } from "./Colors";

export const alertStatusColors: Record<AlertStatus, string> = {
    aberto: NexguardColors.warning,
    em_atendimento: NexguardColors.info,
    encerrado: NexguardColors.primary_container,
}