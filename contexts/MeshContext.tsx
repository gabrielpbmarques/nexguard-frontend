import { alertDeliveryService } from '@/services/AlertDeliveryService';
import { CreateAlertDto } from '@/types/api';
import NetInfo from '@react-native-community/netinfo';
import { Bridgefy, BridgefyOperationMode, BridgefyPropagationProfile, BridgefyTransmissionModeType } from 'bridgefy-react-native';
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
    const bridgefyRef = useRef<Bridgefy | null>(null);
    const receiveListenerRef = useRef<{ remove: () => void } | null>(null);

    const getBridgefy = useCallback(() => {
        if (!bridgefyRef.current) {
            bridgefyRef.current = new Bridgefy();
        }

        return bridgefyRef.current;
    }, []);

    useEffect(() => {
        const unsubscribeNet = NetInfo.addEventListener(state => {
            const connected = !!state.isConnected?.valueOf();

            if (connected) {
                void alertDeliveryService.flushPendingAlerts();
            }
        });

        return () => {
            unsubscribeNet();
        };
    }, []);

    useEffect(() => {
        return () => {
            if (receiveListenerRef.current) {
                receiveListenerRef.current.remove();
                receiveListenerRef.current = null;
            }
            if (bridgefyRef.current) {
                bridgefyRef.current.stop().catch(() => {
                    // Ignore cleanup error.
                });
            }

            alertDeliveryService.setMeshSender(null);
        };
    }, []);

    const initializeBridgefy = useCallback(async () => {
        const bridgefy = getBridgefy();
        return bridgefy.initialize(
            process.env.EXPO_PUBLIC_BRIDGEFY_API_KEY || '',
            false,
            BridgefyOperationMode.HYBRID,
        );
    }, [getBridgefy]);

    const startBridgefy = useCallback(async (userId: string) => {
        const bridgefy = getBridgefy();
        return bridgefy.start(
            userId || 'anonymous',
            BridgefyPropagationProfile.STANDARD,
        );
    }, [getBridgefy]);

    const addEventListeners = useCallback(async () => {
        if (receiveListenerRef.current) {
            return;
        }

        const bridgefy = getBridgefy();
        receiveListenerRef.current = bridgefy.onReceiveData(async (event) => {
            console.log("Received data via Bridgefy (callback):", event.data);
            await alertDeliveryService.handleIncomingMeshPayload(event.data);
        });
    }, [getBridgefy]);

    const sendAlert = useCallback(async (alertData: CreateAlertDto) => {
        const bridgefy = getBridgefy();
        const isStarted = await bridgefy.isStarted().catch(() => false);

        if (!isStarted) {
            throw new Error('Mesh nao ativa para envio');
        }

        const currentUserId = await bridgefy.currentUserId();
        await bridgefy.send(
            JSON.stringify(alertData),
            {
                type: BridgefyTransmissionModeType.BROADCAST,
                uuid: currentUserId,
            },
        );
    }, [getBridgefy]);

    const getMeshStatus = useCallback(async (): Promise<boolean> => {
        try {
            if (!bridgefyRef.current) {
                return false;
            }
            return await bridgefyRef.current.isStarted();
        } catch {
            return false;
        }
    }, []);

    const enableMesh = useCallback(async (userId: string): Promise<boolean> => {
        if (!userId) {
            return false;
        }

        setIsMeshLoading(true);
        try {
            const bridgefy = getBridgefy();
            const alreadyStarted = await bridgefy.isStarted().catch(() => false);

            if (!alreadyStarted) {
                const initialized = await bridgefy.isInitialized().catch(() => false);
                if (!initialized) {
                    await initializeBridgefy();
                }
                await startBridgefy(userId);
            }

            await addEventListeners();
            setIsMeshActive(true);
            alertDeliveryService.setMeshSender(sendAlert);
            return true;
        } catch (error) {
            console.error('Error enabling Bridgefy:', error);
            setIsMeshActive(false);
            alertDeliveryService.setMeshSender(null);
            return false;
        } finally {
            setIsMeshLoading(false);
        }
    }, [addEventListeners, getBridgefy, initializeBridgefy, sendAlert, startBridgefy]);

    const disableMesh = useCallback(async (): Promise<boolean> => {
        setIsMeshLoading(true);
        try {
            if (receiveListenerRef.current) {
                receiveListenerRef.current.remove();
                receiveListenerRef.current = null;
            }
            if (bridgefyRef.current) {
                await bridgefyRef.current.stop();
            }
            setIsMeshActive(false);
            alertDeliveryService.setMeshSender(null);
            return true;
        } catch (error) {
            console.error('Error disabling Bridgefy:', error);
            return false;
        } finally {
            setIsMeshLoading(false);
        }
    }, []);

    async function setupBridgefy(userId: string) {
        try {
            console.log("Setup Bridgefy called with userId:", userId);
            await enableMesh(userId);
        } catch (error) {
            console.error("Error setting up Bridgefy:", error);
        }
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
