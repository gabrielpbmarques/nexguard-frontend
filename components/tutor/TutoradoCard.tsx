import { NexguardColors } from "@/constants/Colors";
import { User } from "@/types/api";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { TutoradoInfo } from "./TutoradoInfo";

interface TutoradoCardProps {
    tutorado: User;
    onPress?: (tutorado: User) => void;
}

export const TutoradoCard: React.FC<TutoradoCardProps> = ({ tutorado, onPress }) => {
    return (
        <View key={tutorado.id} style={styles.card}>
            <TouchableOpacity onPress={() => onPress?.(tutorado)}>
                <TutoradoInfo
                    name={tutorado.name}
                    email={tutorado.email}
                    onlineStatus={tutorado.online_status}
                    lastUpdate={new Date(tutorado.last_location_update!) || undefined}
                    hasDivider={false}
                />
            </TouchableOpacity>
        </View>
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: NexguardColors.white,
        borderRadius: 12,
        padding: 16,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    avatarContainer: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: NexguardColors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    pendingAvatar: {
        backgroundColor: NexguardColors.warning + '20',
    },
    avatarText: {
        fontSize: 20,
        fontWeight: 'bold',
        color: NexguardColors.white,
    },
    tutorInfo: {
        flex: 1,
    },
    tutorName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: NexguardColors.text,
        marginBottom: 4,
    },
    tutorEmail: {
        fontSize: 16,
        color: NexguardColors.gray600,
        marginBottom: 4,
    },
    addedDate: {
        fontSize: 14,
        color: NexguardColors.gray500,
    },
});