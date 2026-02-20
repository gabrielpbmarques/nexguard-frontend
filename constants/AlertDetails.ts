import { NexguardColors } from "./Colors";

export const alertDetailsList = [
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
        key: "seriousInjury" as const,
        label: "Vítima em estado grave",
        urgent: true,
        icon: "skull" as const,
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
];