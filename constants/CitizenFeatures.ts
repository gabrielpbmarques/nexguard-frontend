import { Feature } from "@/types/feature";
import { router } from "expo-router";
import { NexguardColors } from "./Colors";

const handleCreateAlert = () => {
    router.push('/create-alert');
};

const handleTutorados = () => {
    router.push('/tutorados' as any);
};

const handleTutors = () => {
    router.push('/tutors' as any);
};

const handleReceivedInvites = () => {
    router.push('/received-invites' as any);
};

const handleMyAlerts = () => {
    router.push('/my-alerts');
};

export const citizenFeatures: Feature[] = [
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
    {
        title: "Convites",
        description: "Aceitar ou recusar convites de tutoria recebidos",
        icon: "account-plus",
        color: NexguardColors.primary,
        onPress: handleReceivedInvites,
        isActive: true,
    },
];