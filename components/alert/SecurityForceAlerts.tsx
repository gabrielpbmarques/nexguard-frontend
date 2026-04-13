import { NexguardColors } from "@/constants/Colors";
import { useContentTopInset } from '@/hooks/useContentInsets';
import apiService from "@/services/api";
import { locationService } from "@/services/LocationService";
import { NearbyAlert } from "@/types/api";
import { LocationObject } from "expo-location";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { LoadingSpinner } from "../ui";
import { SecurityForceAlertCard } from "./SecurityForceAlertCard";

export function SecurityForceAlerts() {
    const topInset = useContentTopInset(120);
    const [loading, setLoading] = useState(true);
    const [loadingAlerts, setLoadingAlerts] = useState(true);
    const [loadingLocation, setLoadingLocation] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [alerts, setAlerts] = useState<NearbyAlert[]>([]);
    const [currentLocation, setCurrentLocation] = useState<LocationObject | null>(null);

    useEffect(() => {
        (async () => {
            try {
                const response = await apiService.getNearbyAlerts(false);
                setAlerts(response.data as unknown as NearbyAlert[]);
            } catch (err) {
                setError("Erro ao carregar os alertas. Tente novamente mais tarde.");
            } finally {
                setLoadingAlerts(false);
            }
        })();
    }, []);

    useEffect(() => {
        (async () => {
            try {
                const loc = await locationService.getLastKnownLocation();
                setCurrentLocation(loc);
            } catch (err) {
                setError("Erro ao carregar a localização. Tente novamente mais tarde.");
            } finally {
                setLoadingLocation(false);
            }
        })();
    }, []);

    useEffect(() => {
        if (!loadingAlerts && !loadingLocation) {
            setLoading(false);
        }
    }, [
        loadingAlerts,
        loadingLocation
    ]);

    if (loading) {
        return (
            <View style={styles.center}>
                <LoadingSpinner />
            </View>
        );
    }

    if (error) {
        return (
            <View style={styles.center}>
                <Text style={styles.errorText}>{error}</Text>
                <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
                    <Text style={styles.backButtonText}>Voltar</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <ScrollView
            style={styles.content}
            contentContainerStyle={[styles.scrollContent, { paddingTop: topInset }]}
            showsVerticalScrollIndicator={false}
            contentInsetAdjustmentBehavior="never"
        >
            {alerts.map(alert => (
                <SecurityForceAlertCard key={alert.id} alert={alert} currentLocation={currentLocation?.coords!} />
            ))}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    content: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: 140,
        paddingHorizontal: 12,
        backgroundColor: NexguardColors.background,
        gap: 16,
    },
    center: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
    },
    errorText: {
        color: NexguardColors.error,
        fontSize: 16,
        marginBottom: 16,
        textAlign: 'center',
    },
    backButton: {
        paddingHorizontal: 12,
        paddingVertical: 10,
        backgroundColor: NexguardColors.primary,
        borderRadius: 8,
    },
    backButtonText: {
        color: NexguardColors.white,
        fontWeight: '600',
        textAlign: 'center',
    },
})