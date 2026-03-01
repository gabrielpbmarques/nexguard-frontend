/* eslint-disable import/no-named-as-default */
import apiService from '@/services/api';
import { CreateAlertDto } from '@/types/api';
import NetInfo from '@react-native-community/netinfo';
import { Bridgefy, BridgefyEvents, BridgefyOperationMode, BridgefyPropagationProfile, BridgefyTransmissionModeType } from 'bridgefy-react-native';
import React, { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { EmitterSubscription, NativeEventEmitter, NativeModules } from 'react-native';
import { useAuth } from './AuthContext';

interface MeshContextData {
    userId: string | null;
    sendAlert: (alertData: CreateAlertDto) => Promise<void>;
}

interface MeshProviderProps {
    children: ReactNode;
}

const MeshContext = createContext<MeshContextData>({} as MeshContextData);

export const MeshProvider: React.FC<MeshProviderProps> = ({ children }) => {
    const { user } = useAuth();
    const [hasInternet, setHasInternet] = useState(false);
    const bridgefy = new Bridgefy();

    useEffect(() => {
        const unsubscribeNet = NetInfo.addEventListener(state => {
            setHasInternet(state.isConnected?.valueOf()!);
        });

        const subscriptions: EmitterSubscription[] = [];
        const eventEmitter = new NativeEventEmitter(
            NativeModules.BridgefyReactNative
        );

        bridgefy
            .initialize(process.env.EXPO_PUBLIC_BRIDGEFY_API_KEY || '', false, BridgefyOperationMode.HYBRID)
            .then(() => bridgefy.start(
                user?.id || 'anonymous',
                BridgefyPropagationProfile.STANDARD
            ))
            .catch((error) => {
                console.error(error);
            });

        subscriptions.push(
            eventEmitter.addListener(BridgefyEvents.BRIDGEFY_DID_START, (event) => {
                const { data } = event;

                if (hasInternet) {
                    apiService.createAlert(JSON.parse(data))
                        .catch((error) => {
                            console.error(error);
                        });
                }
            })
        );

        subscriptions.push(
            eventEmitter.addListener(
                BridgefyEvents.BRIDGEFY_DID_RECEIVE_DATA,
                (event) => {
                    console.log('Bridgefy received data', event);
                }
            )
        );

        return () => {
            bridgefy.stop();
            unsubscribeNet();
            for (const sub of subscriptions) {
                sub.remove();
            }
        };
    });

    async function sendAlert(alertData: CreateAlertDto) {
        const userId = await bridgefy.currentUserId();
        await bridgefy.send(
            JSON.stringify(alertData),
            {
                type: BridgefyTransmissionModeType.BROADCAST,
                uuid: userId,
            },
        );
    }

    const contextValue: MeshContextData = {
        userId: user?.id || null,
        sendAlert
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
