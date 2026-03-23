import { alertStatusColors } from "@/constants/AlertStatusColor";
import apiService from "@/services/api";
import { AlertStatus } from "@/types/api";
import { useCallback, useState } from "react";
import { SlideToConfirm } from "../ui";

interface AlertAcceptSliderProps {
    alertId: string;
    alertStatus: AlertStatus;
    onStatusUpdate?: (newStatus: AlertStatus) => void;
}

export const AlertAcceptSlider: React.FC<AlertAcceptSliderProps> = ({
    alertId,
    alertStatus,
    onStatusUpdate,
}) => {
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const statusLabels: Record<AlertStatus, string> = {
        'aberto': 'Deslize para atender',
        'em_atendimento': 'Resolver ocorrência',
        'encerrado': 'Alerta encerrado',
    };

    const onConfirm = useCallback(async () => {
        try {
            setLoading(true);

            const response = await apiService.updateAlertStatus(alertId, alertStatus === 'aberto' ? 'em_atendimento' : 'encerrado');
            console.log(response);

            setError(null);
            onStatusUpdate?.((response as unknown as any)?.alert?.status);
        } catch (e: any) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    }, [alertId]);

    return (
        <SlideToConfirm
            label={statusLabels[alertStatus]}
            onConfirm={onConfirm}
            style={{ opacity: loading ? 0.6 : 1 }}
            baseColor={alertStatusColors[alertStatus]}
        />
    );
};