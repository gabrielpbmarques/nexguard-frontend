/* eslint-disable import/no-named-as-default */
import apiService from '@/services/api';
import { CreateAlertDto } from '@/types/api';
import NetInfo from '@react-native-community/netinfo';
import { Bridgefy, BridgefyOperationMode, BridgefyPropagationProfile, BridgefyTransmissionModeType } from 'bridgefy-react-native';
import React, { createContext, ReactNode, useContext, useEffect, useState } from 'react';

interface MeshContextData {
    sendAlert: (alertData: CreateAlertDto) => Promise<void>;
    setupBridgefy: (userId: string) => Promise<void>;
}

interface MeshProviderProps {
    children: ReactNode;
}

const MeshContext = createContext<MeshContextData>({} as MeshContextData);

export const MeshProvider: React.FC<MeshProviderProps> = ({ children }) => {
    const [hasInternet, setHasInternet] = useState(false);
    const bridgefy = new Bridgefy();

    useEffect(() => {
        const unsubscribeNet = NetInfo.addEventListener(state => {
            setHasInternet(state.isConnected?.valueOf()!);
        });

        return () => {
            unsubscribeNet();
        };
    })

    async function initializeBridgefy() {
        return bridgefy.initialize(process.env.EXPO_PUBLIC_BRIDGEFY_API_KEY || '', false, BridgefyOperationMode.HYBRID)
    }

    async function startBridgefy(userId: string) {
        return bridgefy.start(
            userId || 'anonymous',
            BridgefyPropagationProfile.STANDARD
        )
    }

    async function addEventListeners() {
        bridgefy.onReceiveData(async (event) => {
            console.log("Received data via Bridgefy (callback):", event.data);

            if (hasInternet) {
                await apiService.createAlert(JSON.parse(event.data));
            }
        });
    }

    async function setupBridgefy(userId: string) {
        try {
            console.log("Setup Bridgefy called with userId:", userId);
            await initializeBridgefy();
            console.log("Bridgefy initialized");
            await startBridgefy(userId);
            console.log("Bridgefy started");
            await addEventListeners();
            console.log("Bridgefy event listeners added");
        } catch (error) {
            console.error("Error setting up Bridgefy:", error);
        }
    }

    async function sendAlert(alertData: CreateAlertDto) {
        const currentUserId = await bridgefy.currentUserId();
        await bridgefy.send(
            JSON.stringify(alertData),
            {
                type: BridgefyTransmissionModeType.BROADCAST,
                uuid: currentUserId,
            }
        );
    }

    const contextValue: MeshContextData = {
        sendAlert,
        setupBridgefy,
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
