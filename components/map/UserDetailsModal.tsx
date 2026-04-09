import { NexguardColors } from "@/constants/Colors";
import apiService from "@/services/api";
import { formatPhone } from "@/utils/validation";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Linking from "expo-linking";
import React, { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Modal from "react-native-modal";
import { TutoradoAlertsList } from "../alert/TutoradoAlertsList";
import { TutoradoInfo } from "../tutor/TutoradoInfo";

interface UserDetailsModalProps {
    user: {
        id?: string;
        name: string;
        email: string;
        phone: string;
        online_status: 'online' | 'offline';
        last_location_update: Date | null;
    };
    open: boolean;
    onClose: () => void;
}

export const UserDetailsModal: React.FC<UserDetailsModalProps> = ({ user, open, onClose }) => {
    const [showAlertsList, setShowAlertsList] = useState(false);
    const lastUpdate = user.last_location_update ? new Date(user.last_location_update) : undefined;

    useEffect(() => {
        if (!open) {
            setShowAlertsList(false);
        }
    }, [open]);

    const handleAlertListPress = () => {
        if (!user.id) {
            Alert.alert('Alertas', 'Nao foi possivel identificar o tutorado selecionado.');
            return;
        }

        setShowAlertsList(true);
    };

    const handleOpenWhatsApp = async () => {
        const message = 'Oi, percebi que parece que precisa de ajuda. Estou entrando em contato para verificar se esta tudo bem.';
        const sanitizedPhone = user.phone.replace(/\D/g, '');

        if (!sanitizedPhone) {
            Alert.alert('WhatsApp', 'Telefone do tutorado nao disponivel.');
            return;
        }

        const whatsappUrl = `whatsapp://send?phone=${sanitizedPhone}&text=${encodeURIComponent(message)}`;
        const webUrl = `https://wa.me/${sanitizedPhone}?text=${encodeURIComponent(message)}`;

        try {
            const canOpenWhatsApp = await Linking.canOpenURL(whatsappUrl);

            if (canOpenWhatsApp) {
                await Linking.openURL(whatsappUrl);
                return;
            }

            await Linking.openURL(webUrl);
        } catch {
            try {
                await Linking.openURL(webUrl);
            } catch {
                Alert.alert('WhatsApp', 'Nao foi possivel abrir o WhatsApp neste dispositivo.');
            }
        }
    };

    const handleDeleteTutorado = () => {
        Alert.alert(
            'Excluir tutorado',
            'Tem certeza que deseja excluir este tutorado?',
            [
                {
                    text: 'Cancelar',
                    style: 'cancel',
                },
                {
                    text: 'Excluir',
                    style: 'destructive',
                    onPress: async () => {
                        await apiService.removeProtected({ userId: user.id! });
                        onClose();
                    },
                },
            ],
        );
    };

    return (
        <Modal
            isVisible={open}
            onSwipeComplete={onClose}
            onBackdropPress={onClose}
            onBackButtonPress={onClose}
            swipeDirection="down"
            backdropColor={NexguardColors.black}
            backdropOpacity={0.45}
            style={styles.modalRoot}
        >
            <View style={styles.modalContent}>
                <View style={styles.modalHandle} />

                {showAlertsList ? (
                    <View style={styles.alertsContainer}>
                        <View style={styles.alertsHeader}>
                            <Pressable
                                style={({ pressed }) => [
                                    styles.backButton,
                                    pressed && styles.backButtonPressed,
                                ]}
                                onPress={() => setShowAlertsList(false)}
                            >
                                <Ionicons name="arrow-back" size={18} color={NexguardColors.on_surface} />
                            </Pressable>
                            <Text style={styles.alertsTitle}>Alertas do tutorado</Text>
                            <View style={styles.backButtonPlaceholder} />
                        </View>

                        <TutoradoAlertsList
                            tutoradoId={user.id}
                            onBack={() => setShowAlertsList(false)}
                        />
                    </View>
                ) : (
                    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} contentInsetAdjustmentBehavior="automatic">
                        <TutoradoInfo
                            name={user.name}
                            email={user.email}
                            onlineStatus={user.online_status}
                            lastUpdate={lastUpdate}
                            hasDivider={false}
                        />

                        <View style={styles.contactGrid}>
                            <View style={styles.infoCard}>
                                <View style={styles.infoIconBox}>
                                    <Ionicons name="mail-outline" size={20} color={NexguardColors.primary} />
                                </View>
                                <View style={styles.infoCopy}>
                                    <Text style={styles.infoLabel}>E-mail</Text>
                                    <Text style={styles.infoValue} numberOfLines={1}>
                                        {user.email || 'Nao informado'}
                                    </Text>
                                </View>
                            </View>

                            <View style={styles.infoCard}>
                                <View style={styles.infoIconBox}>
                                    <Ionicons name="call-outline" size={20} color={NexguardColors.primary} />
                                </View>
                                <View style={styles.infoCopy}>
                                    <Text style={styles.infoLabel}>Telefone</Text>
                                    <Text style={styles.infoValue} numberOfLines={1}>
                                        {user.phone ? formatPhone(user.phone) : 'Nao informado'}
                                    </Text>
                                </View>
                            </View>
                        </View>

                        <View style={styles.actionGroup}>
                            <Pressable
                                style={({ pressed }) => [
                                    styles.primaryActionButton,
                                    pressed && styles.primaryActionButtonPressed,
                                ]}
                                onPress={handleOpenWhatsApp}
                            >
                                <MaterialCommunityIcons name="whatsapp" size={22} color={NexguardColors.white} />
                                <Text style={styles.primaryActionButtonText}>Enviar WhatsApp</Text>
                            </Pressable>

                            <Pressable
                                style={({ pressed }) => [
                                    styles.secondaryActionButton,
                                    pressed && styles.secondaryActionButtonPressed,
                                ]}
                                onPress={handleAlertListPress}
                            >
                                <MaterialCommunityIcons name="history" size={22} color={NexguardColors.on_surface} />
                                <Text style={styles.secondaryActionButtonText}>Historico de alertas</Text>
                            </Pressable>
                        </View>

                        <View style={styles.dangerZone}>
                            <Pressable
                                style={({ pressed }) => [
                                    styles.deleteAction,
                                    pressed && styles.deleteActionPressed,
                                ]}
                                onPress={handleDeleteTutorado}
                            >
                                <MaterialCommunityIcons name="delete-outline" size={18} color={NexguardColors.error} />
                                <Text style={styles.deleteActionText}>Remover tutorado</Text>
                            </Pressable>
                        </View>
                    </ScrollView>
                )}
            </View>
        </Modal>
    )
}

const styles = StyleSheet.create({
    modalRoot: {
        justifyContent: 'flex-end',
        alignItems: 'center',
        margin: 0,
    },
    modalHandle: {
        alignSelf: 'center',
        width: 48,
        height: 6,
        borderRadius: 999,
        backgroundColor: `${NexguardColors.outline_variant}66`,
    },
    modalContent: {
        gap: 20,
        maxHeight: '78%',
        width: '94%',
        paddingTop: 16,
        paddingHorizontal: 20,
        paddingBottom: 24,
        backgroundColor: NexguardColors.surface_container_lowest,
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        marginBottom: 10,
        overflow: 'hidden',
    },
    scrollContent: {
        gap: 20,
        paddingBottom: 8,
    },
    alertsContainer: {
        minHeight: 360,
        gap: 16,
    },
    alertsHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
    },
    backButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: NexguardColors.surface_container_low,
    },
    backButtonPressed: {
        transform: [{ scale: 0.96 }],
    },
    backButtonPlaceholder: {
        width: 36,
        height: 36,
    },
    alertsTitle: {
        flex: 1,
        textAlign: 'center',
        color: NexguardColors.on_surface,
        fontSize: 18,
        fontWeight: '800',
    },
    contactGrid: {
        gap: 12,
    },
    infoCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        padding: 16,
        borderRadius: 20,
        backgroundColor: NexguardColors.surface_container_low,
    },
    infoIconBox: {
        width: 44,
        height: 44,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: NexguardColors.white,
        shadowColor: NexguardColors.secondary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
        elevation: 2,
    },
    infoCopy: {
        flex: 1,
        minWidth: 0,
        gap: 4,
    },
    infoLabel: {
        color: NexguardColors.outline,
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 1,
        textTransform: 'uppercase',
    },
    infoValue: {
        color: NexguardColors.on_surface,
        fontSize: 15,
        fontWeight: '600',
    },
    actionGroup: {
        gap: 12,
    },
    primaryActionButton: {
        minHeight: 58,
        borderRadius: 22,
        backgroundColor: NexguardColors.primary,
        paddingHorizontal: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        shadowColor: NexguardColors.primary,
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.18,
        shadowRadius: 16,
        elevation: 4,
    },
    primaryActionButtonPressed: {
        transform: [{ scale: 0.985 }],
    },
    primaryActionButtonText: {
        color: NexguardColors.white,
        fontSize: 16,
        fontWeight: '800',
    },
    secondaryActionButton: {
        minHeight: 58,
        borderRadius: 22,
        paddingHorizontal: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        backgroundColor: NexguardColors.surface_container_lowest,
        borderWidth: 1.5,
        borderColor: NexguardColors.outline_variant,
    },
    secondaryActionButtonPressed: {
        transform: [{ scale: 0.985 }],
        backgroundColor: NexguardColors.surface_container_low,
    },
    secondaryActionButtonText: {
        color: NexguardColors.on_surface,
        fontSize: 16,
        fontWeight: '800',
    },
    dangerZone: {
        alignItems: 'center',
        paddingTop: 4,
    },
    deleteAction: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 14,
    },
    deleteActionPressed: {
        backgroundColor: `${NexguardColors.error}12`,
    },
    deleteActionText: {
        color: NexguardColors.error,
        fontSize: 15,
        fontWeight: '700',
    },
})