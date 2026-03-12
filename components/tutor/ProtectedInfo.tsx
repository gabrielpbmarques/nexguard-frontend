import { NexguardColors } from "@/constants/Colors";
import { timeAgo } from "@/utils/dateUtils";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface ProtectedInfoProps {
    name: string;
    email: string;
    onlineStatus: 'online' | 'offline';
    lastUpdate?: Date;
}

export const ProtectedInfo: React.FC<ProtectedInfoProps> = ({ name, onlineStatus, lastUpdate = null }) => {
    return (
        <View style={styles.container}>
            <TouchableOpacity style={styles.profileIconContainer} onPress={() => { /* navegação para settings */ }}>
                <View style={styles.profileAvatar}>
                    <Text style={styles.initial}>
                        {name?.charAt(0).toUpperCase() || 'U'}
                    </Text>
                </View>
            </TouchableOpacity>

            <View style={styles.userInfoContainer}>
                <Text style={styles.userNameContainer}>
                    <Text style={styles.userName}>{name || 'Usuário'}</Text>
                </Text>
                <View style={styles.statusContainer}>
                    <View style={styles[onlineStatus === 'online' ? 'onlineIndicator' : 'offlineIndicator']} />
                    <Text style={styles[onlineStatus === 'online' ? 'onlineText' : 'offlineText']}>{onlineStatus}</Text>
                    {(lastUpdate && onlineStatus === 'offline') && <Text style={styles.dateText}>- {timeAgo(lastUpdate)}</Text>}
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    userInfoContainer: {
        flex: 1,
        marginLeft: 16,
    },
    profileAvatar: {
        width: 70,
        height: 70,
        borderRadius: 35,
        backgroundColor: NexguardColors.secondary,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 4,
        borderColor: NexguardColors.white,
    },
    initial: {
        fontSize: 36,
        fontWeight: 'bold',
        color: NexguardColors.white,
    },
    userName: {
        color: NexguardColors.secondary,
        fontWeight: '700',
    },
    dateContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginTop: 4,
    },
    statusContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginTop: 4,
    },
    onlineIndicator: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: NexguardColors.primary,
        shadowColor: NexguardColors.primary,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.6,
        shadowRadius: 4,
        elevation: 2,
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
        elevation: 2,
    },
    profileIconContainer: {
        width: 70,
        height: 70,
        borderRadius: 35,
        backgroundColor: NexguardColors.secondaryLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    userNameContainer: {
        fontSize: 18,
        fontWeight: 'bold',
        color: NexguardColors.white,
        marginBottom: 4,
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
});