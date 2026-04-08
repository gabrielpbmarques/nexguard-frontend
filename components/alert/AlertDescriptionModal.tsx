import { alertDetailsList } from '@/constants/AlertDetails';
import { NexguardColors } from '@/constants/Colors';
import { AlertDetails } from '@/types/api';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Modal from "react-native-modal";

interface AlertDescriptionModalProps {
    visible: boolean;
    description?: string;
    alertDetails?: AlertDetails;
    onClose: () => void;
}

const apiFieldByDetailKey = {
    hasLifeRisk: 'life_in_danger',
    hasPeopleInDanger: 'people_in_danger',
    seriousInjury: 'serious_injury',
    isCriminalPresent: 'criminal_is_present',
    hasWeapons: 'has_weapons',
    needsAmbulance: 'needs_ambulance',
    needsFireDepartment: 'needs_fire_department',
} as const;

export const AlertDescriptionModal: React.FC<AlertDescriptionModalProps> = ({
    visible,
    description,
    alertDetails,
    onClose,
}) => {
    const activeFactors = alertDetailsList
        .filter((factor) => {
            const apiField = apiFieldByDetailKey[factor.key as keyof typeof apiFieldByDetailKey];
            return Boolean(alertDetails?.[apiField]);
        })
        .sort((a, b) => Number(b.urgent) - Number(a.urgent));

    return (
        <Modal
            isVisible={visible}
            onSwipeComplete={onClose}
            onBackdropPress={onClose}
            onBackButtonPress={onClose}
            swipeDirection="down"
            backdropColor={NexguardColors.black}
            backdropOpacity={0.45}
            style={styles.modalRoot}
        >
            <View style={styles.modalContainer}>
                <View style={styles.modalHandle} />

                <View style={styles.modalHeader}>
                    <Ionicons name="document-text-outline" size={18} color={NexguardColors.secondary} />
                    <Text style={styles.modalTitle}>Descrição do alerta</Text>
                </View>

                <ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    contentInsetAdjustmentBehavior="automatic"
                >
                    {activeFactors.length > 0 && (
                        <View style={styles.factorsSection}>
                            <View style={styles.factorsSectionHeader}>
                                <MaterialCommunityIcons name="alert-decagram-outline" size={16} color={NexguardColors.secondary} />
                                <Text style={styles.factorsSectionTitle}>Agravantes</Text>
                            </View>
                            <View style={styles.factorsList}>
                                {activeFactors.map((factor) => (
                                    <View
                                        key={factor.key}
                                        style={[
                                            styles.factorChip,
                                            {
                                                borderColor: `${factor.color}66`,
                                                backgroundColor: `${factor.color}1A`,
                                            },
                                        ]}
                                    >
                                        <MaterialCommunityIcons
                                            name={factor.icon}
                                            size={16}
                                            color={factor.color}
                                        />
                                        <Text style={[styles.factorChipText, { color: factor.color }]} numberOfLines={1}>
                                            {factor.label}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        </View>
                    )}

                    {description?.trim() ? (
                        <View style={styles.modalDescriptionWrapper}>
                            <Text style={styles.modalDescriptionText}>{description.trim()}</Text>
                        </View>
                    ) : null}
                </ScrollView>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalRoot: {
        justifyContent: 'flex-end',
        margin: 0,
    },
    modalContainer: {
        width: '100%',
        minHeight: '40%',
        maxHeight: '80%',
        backgroundColor: NexguardColors.background,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 20,
    },
    modalHandle: {
        alignSelf: 'center',
        width: 48,
        height: 5,
        borderRadius: 999,
        backgroundColor: NexguardColors.gray400,
        marginBottom: 14,
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 12,
    },
    modalTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: NexguardColors.secondary,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        gap: 16,
        paddingBottom: 8,
    },
    factorsSection: {
        gap: 10,
    },
    factorsSectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    factorsSectionTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: NexguardColors.secondary,
    },
    factorsList: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    factorChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        borderWidth: 1,
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 6,
        maxWidth: '100%',
    },
    factorChipText: {
        fontSize: 12,
        fontWeight: '700',
        flexShrink: 1,
    },
    modalDescriptionWrapper: {
        borderWidth: 1,
        borderColor: NexguardColors.gray300,
        backgroundColor: NexguardColors.white,
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 12,
    },
    modalDescriptionText: {
        fontSize: 14,
        lineHeight: 22,
        color: NexguardColors.gray800,
        fontWeight: '500',
    },
})