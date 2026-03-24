import { Feature } from "@/types/feature";
import { router } from "expo-router";
import { NexguardColors } from "./Colors";

const handleViewAlerts = () => {
    router.push('/security-alerts');
};

export const securityForceFeatures: Feature[] = [
    {
        title: "Ver Alertas",
        description: "Acompanhar alertas da sua região",
        icon: "format-list-bulleted",
        color: NexguardColors.info,
        onPress: handleViewAlerts,
        isActive: true,
    },
];