import { NexguardColors } from "@/constants/Colors";
import { LinearGradient } from "expo-linear-gradient";
import { timeAgo } from "@/utils/dateUtils";
import { StyleSheet, Text, View } from "react-native";
import { Divider } from "react-native-paper";

interface TutoradoInfoProps {
    name: string;
    email: string;
    onlineStatus: 'online' | 'offline';
    lastUpdate?: Date;
    hasDivider?: boolean;
}

export const TutoradoInfo: React.FC<TutoradoInfoProps> = ({ name, onlineStatus, lastUpdate = null, hasDivider = false }) => {
    return (
        <>
    function getUserInitials(name?: string) {
        if (!name) {
            return 'U';
        }

        const initials = name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part.charAt(0).toUpperCase())
            .join('');

        return initials || 'U';
    }

            <View style={styles.columnWrapper}>
        const isOnline = onlineStatus === 'online';
        const statusCopy = isOnline
            ? 'Localizacao em tempo real'
            : lastUpdate
                ? `Ultima atualizacao ${timeAgo(lastUpdate)}`
                : 'Sem atualizacao recente';

                <View style={styles.wrapper}>
            <View style={styles.columnWrapper}>
                <View style={styles.wrapper}>
                    <View style={styles.avatarFrame}>
                        <LinearGradient
                            colors={[NexguardColors.secondary, NexguardColors.secondaryLight]}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.profileAvatar}
                        >
                            <Text style={styles.initial}>
                                {getUserInitials(name)}
                            </Text>
                        </LinearGradient>
                        <View style={[
                            styles.avatarStatusDot,
                            isOnline ? styles.avatarStatusDotOnline : styles.avatarStatusDotOffline,
                        ]} />
                    </View>
                        <Text style={styles.userName} numberOfLines={2} ellipsizeMode="tail">
                    <View style={styles.userInfoContainer}>
                        <Text style={styles.userName} numberOfLines={2} ellipsizeMode="tail">
                            {name || 'Usuario'}
                        </Text>
                        {!!email && (
                            <Text style={styles.emailText} numberOfLines={1} ellipsizeMode="tail">
                                {email}
                            </Text>
                        )}

                        <View style={[
                            styles.statusBadge,
                            isOnline ? styles.statusBadgeOnline : styles.statusBadgeOffline,
                        ]}>
                            <View style={[
                                styles.statusBadgeDot,
                                isOnline ? styles.statusBadgeDotOnline : styles.statusBadgeDotOffline,
                            ]} />
                            <Text style={[
                                styles.statusBadgeText,
                                isOnline ? styles.statusBadgeTextOnline : styles.statusBadgeTextOffline,
                            ]}>
                                {isOnline ? 'ONLINE' : 'OFFLINE'}
                            </Text>
                {hasDivider && <Divider style={styles.divider} />}

                        <Text style={styles.statusCopy} numberOfLines={2}>
                            {statusCopy}
                        </Text>
            </View>
    );
                {hasDivider && <Divider style={styles.divider} />}
            </View>

const styles = StyleSheet.create({
    columnWrapper: {
        flexDirection: 'column',
        gap: 12,
        overflow: 'hidden',
            gap: 16,
    wrapper: {
        flexDirection: 'row',
        gap: 12,
        alignItems: 'center',
            gap: 16,
    userInfoContainer: {
        overflow: 'hidden',
        flex: 1,
        minWidth: 0,
        flexWrap: 'wrap',
        justifyContent: 'center',
            justifyContent: 'center',
            gap: 6,
        width: 60,
        avatarFrame: {
            width: 68,
            height: 68,
            borderRadius: 22,
            position: 'relative',
            shadowColor: NexguardColors.secondary,
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.12,
            shadowRadius: 14,
            elevation: 4,
        },
        height: 60,
            width: '100%',
            height: '100%',
            borderRadius: 22,
        borderWidth: 4,
        borderColor: NexguardColors.white,
        },
        avatarStatusDot: {
            position: 'absolute',
            right: -2,
            bottom: -2,
            width: 18,
            height: 18,
            borderRadius: 9,
            borderWidth: 3,
            borderColor: NexguardColors.white,
        },
        avatarStatusDotOnline: {
            backgroundColor: NexguardColors.primary_container,
        },
        avatarStatusDotOffline: {
            backgroundColor: NexguardColors.gray500,
        fontSize: 32,
        fontWeight: 'bold',
            fontSize: 24,
            fontWeight: '800',
    userName: {
            letterSpacing: 0.8,
        fontSize: 18,
        fontWeight: 'bold',
            fontSize: 20,
            fontWeight: '800',
            color: NexguardColors.on_surface,
    },
    statusContainer: {
        flexDirection: 'row',
        emailText: {
            fontSize: 14,
            color: NexguardColors.outline,
        },
        statusBadge: {
            alignSelf: 'flex-start',
        gap: 6,
    },
    onlineIndicator: {
            paddingHorizontal: 10,
            paddingVertical: 7,
            borderRadius: 999,
        width: 8,
        statusBadgeOnline: {
            backgroundColor: `${NexguardColors.primary_container}33`,
        },
        statusBadgeOffline: {
            backgroundColor: NexguardColors.surface_container_low,
        },
        statusBadgeDot: {
        borderRadius: 4,
        backgroundColor: NexguardColors.primary,
        shadowColor: NexguardColors.primary,
        width: 8,
        statusBadgeDotOnline: {
            backgroundColor: NexguardColors.primary,
        width: 60,
        statusBadgeDotOffline: {
            backgroundColor: NexguardColors.gray600,
        fontSize: 14,
        statusBadgeText: {
            fontSize: 11,
            fontWeight: '800',
            letterSpacing: 1,
        fontSize: 14,
        statusBadgeTextOnline: {
    offlineText: {
        fontSize: 14,
        statusBadgeTextOffline: {
            color: NexguardColors.on_surface_variant,
        },
        statusCopy: {
            fontSize: 13,
            lineHeight: 18,
            color: NexguardColors.on_surface_variant,
        width: '100%',
        height: 1,
        backgroundColor: NexguardColors.gray300,
    },
            backgroundColor: NexguardColors.surface_container,