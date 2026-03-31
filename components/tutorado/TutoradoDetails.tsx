import { NexguardColors } from "@/constants/Colors";
import { User } from "@/types/api";
import { getUserInitials } from "@/utils/getUserInitials";
import { formatPhone } from "@/utils/validation";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { FabBarNavigation } from "../map/FabBar";

interface TutoradoDetailsProps {
    selectedTutorado: User | null;
    handleFocusTutorado: () => void;
    handleOpenWhatsApp: () => void;
    handleDeleteTutorado: () => void;
    navigation: FabBarNavigation;
    selectedTutoradoStatusText?: string;
}

export const TutoradoDetails: React.FC<TutoradoDetailsProps> = ({
    selectedTutorado,
    handleFocusTutorado,
    handleOpenWhatsApp,
    handleDeleteTutorado,
    navigation,
    selectedTutoradoStatusText = '',
}) => {
    if (!selectedTutorado) {
        return null;
    }

    const isOnline = selectedTutorado.online_status === 'online';
    const initials = getUserInitials(selectedTutorado.name);

    return (
        <ScrollView
            style={styles.detailsScroll}
            contentContainerStyle={styles.detailsContent}
            showsVerticalScrollIndicator={false}
        >
            <View style={styles.sheetHandleWrap}>
                <View style={styles.sheetHandle} />
            </View>

            <View style={styles.profileHeaderCard}>
                <View style={styles.profileIdentityRow}>
                    <View style={styles.profileIdentityBlock}>
                        <View style={styles.avatarFrame}>
                            <LinearGradient
                                colors={[NexguardColors.secondary, NexguardColors.secondaryLight]}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={styles.avatarGradient}
                            >
                                <Text style={styles.avatarInitials}>{initials}</Text>
                            </LinearGradient>
                            <View style={[styles.avatarStatusDot, isOnline ? styles.avatarStatusDotOnline : styles.avatarStatusDotOffline]} />
                        </View>

                        <View style={styles.profileCopyBlock}>
                            <Text style={styles.profileName} numberOfLines={2}>
                                {selectedTutorado.name || 'Tutorado'}
                            </Text>

                            <View style={[styles.statusBadge, isOnline ? styles.statusBadgeOnline : styles.statusBadgeOffline]}>
                                <View style={[styles.statusBadgeDot, isOnline ? styles.statusBadgeDotOnline : styles.statusBadgeDotOffline]} />
                                <Text style={[styles.statusBadgeText, isOnline ? styles.statusBadgeTextOnline : styles.statusBadgeTextOffline]}>
                                    {isOnline ? 'ONLINE' : 'OFFLINE'}
                                </Text>
                            </View>

                            <Text style={styles.profileSupportText} numberOfLines={2}>
                                {selectedTutoradoStatusText}
                            </Text>
                        </View>
                    </View>

                    <Pressable
                        style={({ pressed }) => [
                            styles.floatingIconButton,
                            pressed && styles.floatingIconButtonPressed,
                        ]}
                        onPress={handleFocusTutorado}
                    >
                        <MaterialCommunityIcons name='crosshairs-gps' size={22} color={NexguardColors.primary} />
                    </Pressable>
                </View>
            </View>

            <View style={styles.contactGrid}>
                <View style={styles.infoCard}>
                    <View style={styles.infoIconBox}>
                        <Ionicons name='mail-outline' size={20} color={NexguardColors.primary} />
                    </View>
                    <View style={styles.infoCopy}>
                        <Text style={styles.infoLabel}>E-mail</Text>
                        <Text style={styles.infoValue} numberOfLines={1}>
                            {selectedTutorado.email || 'Nao informado'}
                        </Text>
                    </View>
                </View>

                <View style={styles.infoCard}>
                    <View style={styles.infoIconBox}>
                        <Ionicons name='call-outline' size={20} color={NexguardColors.primary} />
                    </View>
                    <View style={styles.infoCopy}>
                        <Text style={styles.infoLabel}>Telefone</Text>
                        <Text style={styles.infoValue} numberOfLines={1}>
                            {selectedTutorado.phone ? formatPhone(selectedTutorado.phone) : 'Nao informado'}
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
                    <MaterialCommunityIcons name='whatsapp' size={22} color={NexguardColors.white} />
                    <Text style={styles.primaryActionButtonText}>Enviar WhatsApp</Text>
                </Pressable>

                <Pressable
                    style={({ pressed }) => [
                        styles.secondaryActionButton,
                        pressed && styles.secondaryActionButtonPressed,
                    ]}
                    onPress={() => navigation.push('alerts')}
                >
                    <MaterialCommunityIcons name='history' size={22} color={NexguardColors.on_surface} />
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
                    <MaterialCommunityIcons name='delete-outline' size={18} color={NexguardColors.error} />
                    <Text style={styles.deleteActionText}>Remover tutorado</Text>
                </Pressable>
            </View>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    sheetPage: {
        flex: 1,
    },
    sheetHandleWrap: {
        alignItems: 'center',
        marginBottom: 20,
    },
    sheetHandle: {
        width: 48,
        height: 6,
        borderRadius: 999,
        backgroundColor: `${NexguardColors.outline_variant}66`,
    },
    detailsScroll: {
        flex: 1,
    },
    detailsContent: {
        width: '100%',
        paddingBottom: 8,
        gap: 24,
    },
    profileHeaderCard: {
        backgroundColor: NexguardColors.surface_container_lowest,
        borderRadius: 28,
        padding: 4,
    },
    profileIdentityRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: 16,
    },
    profileIdentityBlock: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
    },
    avatarFrame: {
        width: 82,
        height: 82,
        borderRadius: 24,
        position: 'relative',
    },
    avatarGradient: {
        flex: 1,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarInitials: {
        color: NexguardColors.white,
        fontSize: 26,
        fontWeight: '800',
        letterSpacing: 0.6,
    },
    avatarStatusDot: {
        position: 'absolute',
        right: -2,
        bottom: -2,
        width: 20,
        height: 20,
        borderRadius: 10,
        borderWidth: 3,
        borderColor: NexguardColors.white,
    },
    avatarStatusDotOnline: {
        backgroundColor: NexguardColors.primary_container,
    },
    avatarStatusDotOffline: {
        backgroundColor: NexguardColors.gray500,
    },
    profileCopyBlock: {
        flex: 1,
        gap: 8,
    },
    profileName: {
        color: NexguardColors.on_surface,
        fontSize: 28,
        lineHeight: 32,
        fontWeight: '800',
        letterSpacing: -0.8,
    },
    statusBadge: {
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 999,
    },
    statusBadgeOnline: {
        backgroundColor: `${NexguardColors.primary_container}33`,
    },
    statusBadgeOffline: {
        backgroundColor: NexguardColors.surface_container_low,
    },
    statusBadgeDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    statusBadgeDotOnline: {
        backgroundColor: NexguardColors.primary,
    },
    statusBadgeDotOffline: {
        backgroundColor: NexguardColors.gray600,
    },
    statusBadgeText: {
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: 1,
    },
    statusBadgeTextOnline: {
        color: NexguardColors.primary,
    },
    statusBadgeTextOffline: {
        color: NexguardColors.on_surface_variant,
    },
    profileSupportText: {
        color: NexguardColors.on_surface_variant,
        fontSize: 14,
        lineHeight: 20,
    },
    floatingIconButton: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: NexguardColors.surface_container_low,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: `${NexguardColors.outline_variant}55`,
    },
    floatingIconButtonPressed: {
        transform: [{ scale: 0.96 }],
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
        backgroundColor: NexguardColors.white,
        alignItems: 'center',
        justifyContent: 'center',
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
        textTransform: 'uppercase',
        letterSpacing: 1,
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
        paddingBottom: 8,
    },
    deleteAction: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingHorizontal: 16,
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
});