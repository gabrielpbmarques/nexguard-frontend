/* eslint-disable import/no-named-as-default */
import { alertDeliveryService } from '@/services/AlertDeliveryService';
import { CreateAlertDto } from '@/types/api';
import Bridgefy, {
    BridgefyOperationMode,
    BridgefyPropagationProfile,
    BridgefyTransmissionModeType,
} from 'bridgefy-react-native';
import { Alert } from '@/utils/alert';
import React, { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';

interface MeshContextData {
    sendAlert: (alertData: CreateAlertDto) => Promise<void>;
    setupBridgefy: (userId: string) => Promise<void>;
    isMeshActive: boolean;
    isMeshLoading: boolean;
    enableMesh: (userId: string) => Promise<boolean>;
    disableMesh: () => Promise<boolean>;
    getMeshStatus: () => Promise<boolean>;
}

interface MeshProviderProps {
    children: ReactNode;
}

const MeshContext = createContext<MeshContextData>({} as MeshContextData);

export const MeshProvider: React.FC<MeshProviderProps> = ({ children }) => {
    const [isMeshActive, setIsMeshActive] = useState(false);
    const [isMeshLoading, setIsMeshLoading] = useState(false);
    const [bridgefyInstance] = useState<typeof Bridgefy>(Bridgefy);
    const receiveListenerRef = useRef<{ remove: () => void } | null>(null);

    const stopBridgefySession = useCallback(async () => {
        if (receiveListenerRef.current) {
            receiveListenerRef.current.remove();
            receiveListenerRef.current = null;
        }

        await bridgefyInstance.stop();
        await bridgefyInstance.destroySession();

        alertDeliveryService.setMeshSender(null);
    }, [bridgefyInstance]);

    useEffect(() => {
        return () => {
            stopBridgefySession();
        };
    }, [stopBridgefySession]);

    const initializeBridgefy = useCallback(async () => {
        await bridgefyInstance.destroySession();
        await bridgefyInstance.initialize(
            process.env.EXPO_PUBLIC_BRIDGEFY_API_KEY || '',
            false,
            BridgefyOperationMode.HYBRID,
        ).catch((error) => {
            console.error('Erro ao inicializar Bridgefy:', error);
            throw new Error('Falha na inicialização do modo mesh');
        });
    }, [bridgefyInstance]);

    const startBridgefy = useCallback(async (userId: string) => {
        return bridgefyInstance.start(
            userId || 'anonymous',
            BridgefyPropagationProfile.STANDARD,
        );
    }, [bridgefyInstance]);

    const addEventListeners = useCallback(async () => {
        if (receiveListenerRef.current) {
            return;
        }

        receiveListenerRef.current = bridgefyInstance.onReceiveData(async (event) => {
            await alertDeliveryService.handleIncomingMeshPayload(event.data);
        });
    }, [bridgefyInstance]);

    const sendAlert = useCallback(async (alertData: CreateAlertDto) => {
        const isStarted = await bridgefyInstance.isStarted().catch(() => false);

        if (!isStarted) {
            throw new Error('Mesh nao ativa para envio');
        }

        const currentUserId = await bridgefyInstance.currentUserId();

        await bridgefyInstance.send(
            JSON.stringify({
                ...alertData,
                userId: currentUserId,
            }),
            {
                type: BridgefyTransmissionModeType.BROADCAST,
                uuid: currentUserId,
            },
        );
    }, [bridgefyInstance]);

    const getMeshStatus = useCallback(async (): Promise<boolean> => {
        try {
            return await bridgefyInstance.isStarted();
        } catch {
            return false;
        }
    }, [bridgefyInstance]);

    const enableMesh = useCallback(async (userId: string): Promise<boolean> => {
        if (!userId) {
            return false;
        }

        setIsMeshLoading(true);

        try {
            const alreadyStarted = await bridgefyInstance.isStarted();

            if (!alreadyStarted) {
                const initialized = await bridgefyInstance.isInitialized();

                if (!initialized) await initializeBridgefy();

                await startBridgefy(userId);
            }

            await addEventListeners();

            setIsMeshActive(true);
            alertDeliveryService.setMeshSender(sendAlert);
            return true;
        } catch {
            Alert.alert(
                'Erro ao Ativar Modo Mesh',
                'Não foi possível ativar o modo mesh. Tente novamente.',
                [{ text: 'OK' }],
                { type: 'error' },
            );
            return false;
        } finally {
            setIsMeshLoading(false);
        }
    }, [addEventListeners, initializeBridgefy, sendAlert, startBridgefy, bridgefyInstance]);

    const disableMesh = useCallback(async (): Promise<boolean> => {
        setIsMeshLoading(true);
        try {
            await stopBridgefySession();

            setIsMeshActive(false);

            return true;
        } catch {
            return false;
        } finally {
            setIsMeshLoading(false);
        }
    }, [stopBridgefySession]);

    async function setupBridgefy(userId: string) {
        await enableMesh(userId);
    }

    const contextValue: MeshContextData = {
        sendAlert,
        setupBridgefy,
        isMeshActive,
        isMeshLoading,
        enableMesh,
        disableMesh,
        getMeshStatus,
    };

    return (
        <MeshContext.Provider value={contextValue}>
            {children}
        </MeshContext.Provider>
    );
};

export const useMesh = (): MeshContextData => {
    const context = useContext(MeshContext);

    if (!context) {
        throw new Error('useMesh must be used within an MeshProvider');
    }

    return context;
};
