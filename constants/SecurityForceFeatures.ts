import { Feature } from "@/types/feature";
import { router } from "expo-router";
import { NexguardColors } from "./Colors";

const handleCreateAlert = () => {
    router.push('/create-alert');
};

const handleViewAlerts = () => {
    router.push('/security-alerts');
};

const handleTutorados = () => {
    router.push('/tutorados' as any);
};

const handleTutors = () => {
    router.push('/tutors' as any);
};

const handleMyAlerts = () => {
    router.push('/my-alerts');
};

export const securityForceFeatures: Feature[] = [
    {
        title: "Criar Alerta",
        description: "Reportar uma situação suspeita ou crime",
        icon: "alert",
        color: NexguardColors.error,
        onPress: handleCreateAlert,
        urgent: true,
        isActive: true,
    },
    {
        title: "Meus Alertas",
        description: "Acompanhar seus alertas criados",
        icon: "clipboard-list",
        color: NexguardColors.info,
        onPress: handleMyAlerts,
        isActive: true,
    },
    {
        title: "Ver Alertas",
        description: "Acompanhar alertas da sua região",
        icon: "format-list-bulleted",
        color: NexguardColors.info,
        onPress: handleViewAlerts,
        isActive: false,
    },
    {
        title: "Tutorados",
        description: "Acompanhar localização dos tutorados",
        icon: "account-group",
        color: NexguardColors.primary,
        onPress: handleTutorados,
        isActive: true,
    },
    {
        title: "Tutores",
        description: "Visualizar tutores",
        icon: "security-network",
        color: NexguardColors.primary,
        onPress: handleTutors,
        isActive: true,
    },
];