import { NexguardColors } from "@/constants/Colors";
import { onlineStatusColors } from "@/constants/OnlineStatusColor";
import { timeAgo } from "@/utils/dateUtils";
import React from "react";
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
            <View style={styles.columnWrapper}>
                <View style={styles.wrapper}>
                    <View style={styles.profileIconContainer}>
                        <View style={[
                            styles.profileAvatar,
                            { backgroundColor: onlineStatusColors[onlineStatus] }
                        ]}>
                            <Text style={styles.initial}>
                                {name?.charAt(0).toUpperCase() || 'U'}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.userInfoContainer}>
                        <Text style={styles.userName} numberOfLines={2} ellipsizeMode="tail">
                            {name || 'Usuário'}
                        </Text>
                        <View style={styles.statusContainer}>
                            <View style={styles[onlineStatus === 'online' ? 'onlineIndicator' : 'offlineIndicator']} />
                            <Text style={styles[onlineStatus === 'online' ? 'onlineText' : 'offlineText']}>{onlineStatus}</Text>
                            {(lastUpdate && onlineStatus === 'offline') && <Text style={styles.dateText}>- {timeAgo(lastUpdate)}</Text>}
                        </View>
                    </View>
                </View>
                {hasDivider && <Divider style={styles.divider} />}
            </View>
        </>
    );
}

const styles = StyleSheet.create({
    columnWrapper: {
        flexDirection: 'column',
        gap: 12,
        overflow: 'hidden',
    },
    wrapper: {
        flexDirection: 'row',
        gap: 12,
        alignItems: 'center',
    },
    userInfoContainer: {
        overflow: 'hidden',
        flex: 1,
        minWidth: 0,
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: 4,
    },
    profileAvatar: {
        width: 60,
        height: 60,
        borderRadius: 30,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 4,
        borderColor: NexguardColors.white,
    },
    initial: {
        fontSize: 32,
        fontWeight: 'bold',
        color: NexguardColors.white,
    },
    userName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: NexguardColors.secondary,
        flexShrink: 1,
        maxWidth: '100%',
    },
    statusContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    onlineIndicator: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: NexguardColors.primary_container,
        shadowColor: NexguardColors.primary_container,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.6,
        shadowRadius: 4,
    },
    offlineIndicator: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: NexguardColors.gray600,
        shadowColor: NexguardColors.gray400,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.6,
        shadowRadius: 4,
    },
    profileIconContainer: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: NexguardColors.secondaryLight,
    },
    dateText: {
        fontSize: 14,
        color: NexguardColors.gray500,
    },
    onlineText: {
        fontSize: 14,
        fontWeight: '600',
        color: NexguardColors.primary,
    },
    offlineText: {
        fontSize: 14,
        fontWeight: '600',
        color: NexguardColors.gray600,
    },
    divider: {
        width: '100%',
        height: 1,
        backgroundColor: NexguardColors.gray300,
    },
});