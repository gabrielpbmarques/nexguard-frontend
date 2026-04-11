import * as Haptics from 'expo-haptics';
import React, { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';

import { emergencyService } from '@/services/EmergencyService';
import { RecordingPresets, useAudioRecorder } from 'expo-audio';

interface EmergencyButtonContextData {
    isCharging: boolean;
    chargeLevel: number;
    chargeProgress: number;
    isLoading: boolean;
    isRecording: boolean;
    handleCharge: () => void;
}

interface EmergencyProviderProps {
    children: ReactNode;
}

const EmergencyButtonContext = createContext<EmergencyButtonContextData>({} as EmergencyButtonContextData);

export function EmergencyButtonProvider({ children }: EmergencyProviderProps) {
    const [chargeLevel, setChargeLevel] = useState(0);
    const [isLoading, setIsLoading] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const dischargeTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
    const dischargeInterval = useRef<ReturnType<typeof setInterval> | null>(null);
    const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);

    const MAX_CHARGE = 5;
    const DISCHARGE_DELAY = 1000;
    const DISCHARGE_SPEED = 50;

    const startDischarge = () => {
        if (dischargeTimeout.current) clearTimeout(dischargeTimeout.current);
        if (dischargeInterval.current) clearInterval(dischargeInterval.current);

        dischargeTimeout.current = setTimeout(() => {
            dischargeInterval.current = setInterval(() => {
                setChargeLevel(prev => {
                    const newLevel = prev - 0.1;
                    if (newLevel <= 0) {
                        if (dischargeInterval.current) clearInterval(dischargeInterval.current);
                        return 0;
                    }
                    return newLevel;
                });
            }, DISCHARGE_SPEED);
        }, DISCHARGE_DELAY);
    };

    const handleEmergencyActivation = async () => {
        setIsLoading(true);
        try {
            await emergencyService.triggerEmergency(audioRecorder);
        } finally {
            setIsLoading(false);
            setChargeLevel(0);
        }
    };

    const handleCharge = () => {
        if (isLoading) return;

        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

        if (dischargeTimeout.current) clearTimeout(dischargeTimeout.current);
        if (dischargeInterval.current) clearInterval(dischargeInterval.current);

        let shouldTriggerEmergency = false;

        setChargeLevel(prev => {
            const newLevel = Math.min(prev + 1, MAX_CHARGE);
            if (newLevel === MAX_CHARGE) {
                shouldTriggerEmergency = true;
                return 0;
            } else {
                startDischarge();
            }

            return newLevel;
        });

        if (shouldTriggerEmergency) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            void handleEmergencyActivation();
        }
    };

    useEffect(() => {
        const unsubscribe = emergencyService.subscribeRecordingState(setIsRecording);

        return () => {
            unsubscribe();
        };
    }, []);

    useEffect(() => {
        return () => {
            if (dischargeTimeout.current) clearTimeout(dischargeTimeout.current);
            if (dischargeInterval.current) clearInterval(dischargeInterval.current);
        };
    }, []);

    const contextValue: EmergencyButtonContextData = {
        chargeLevel,
        handleCharge,
        chargeProgress: chargeLevel / MAX_CHARGE,
        isLoading,
        isRecording,
        isCharging: chargeLevel > 0,
    };

    return (
        <EmergencyButtonContext.Provider value={contextValue}>
            {children}
        </EmergencyButtonContext.Provider>
    );
}


export function useEmergencyButton(): EmergencyButtonContextData {
    const context = useContext(EmergencyButtonContext);

    if (!context) {
        throw new Error('useEmergencyButton deve ser usado dentro de um EmergencyProvider');
    }

    return context;
}