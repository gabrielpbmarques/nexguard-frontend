import { NexguardColors } from "@/constants/Colors";
import apiService from "@/services/api";
import { ScreenCornerRadius } from '@iotique/react-native-screen-corner-radius';
import * as Linking from "expo-linking";
import React, { useEffect, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import Modal from "react-native-modal";
import { Divider } from "react-native-paper";
import { TutoradoAlertsList } from "../alert/TutoradoAlertsList";
import { ProtectedInfo } from "../tutor/ProtectedInfo";
import { AppCard } from "../ui/AppCard";
import { Button } from "../ui/Button";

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

                <ProtectedInfo
                    name={user.name}
                    email={user.email}
                    onlineStatus={user.online_status}
                    lastUpdate={user.last_location_update || undefined}
                />

                <Divider style={styles.modalDivider} />

                {showAlertsList ? (
                    <TutoradoAlertsList
                        tutoradoId={user.id}
                        onBack={() => setShowAlertsList(false)}
                    />
                ) : (
                    <>
                        <View style={styles.actionsRow}>
                            <View style={styles.actionCard}>
                                <AppCard
                                    mode="square"
                                    iconName="bell-alert-outline"
                                    color={NexguardColors.warning}
                                    title="Alertas"
                                    showChevron={false}
                                    onPress={handleAlertListPress}
                                />
                            </View>

                            <View style={styles.actionCard}>
                                <AppCard
                                    mode="square"
                                    iconName="whatsapp"
                                    color={NexguardColors.success}
                                    title="WhatsApp"
                                    showChevron={false}
                                    onPress={handleOpenWhatsApp}
                                />
                            </View>
                        </View>

                        <View style={styles.deleteButtonContainer}>
                            <Button
                                title="Excluir tutorado"
                                onPress={handleDeleteTutorado}
                                variant="primary"
                                icon="delete-outline"
                                fullWidth
                                style={styles.deleteButton}
                                textStyle={styles.deleteButtonText}
                            />
                        </View>
                    </>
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
        height: 5,
        borderRadius: 999,
        backgroundColor: NexguardColors.gray400,
        marginBottom: 16,
    },
    modalContent: {
        flex: 1,
        maxHeight: '50%',
        width: '95%',
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 20,
        backgroundColor: NexguardColors.background,
        borderRadius: ScreenCornerRadius - 10,
        alignItems: 'center',
        marginBottom: 10,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
        width: '100%',
    },
    modalDivider: {
        width: '100%',
        height: 1,
        backgroundColor: NexguardColors.gray300,
        marginBottom: 24,
        marginTop: 24,
    },
    modalTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 10,
    },
    modalText: {
        fontSize: 16,
    },
    actionsRow: {
        width: '100%',
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 16,
        gap: 12,
    },
    actionCard: {
        flex: 1,
        marginBottom: 0,
    },
    deleteButtonContainer: {
        width: '100%',
        marginTop: 'auto',
        marginBottom: 16,
    },
    deleteButton: {
        borderColor: NexguardColors.error,
        backgroundColor: NexguardColors.error,
        paddingVertical: 16,
    },
    deleteButtonText: {
        color: NexguardColors.white,
    },
})