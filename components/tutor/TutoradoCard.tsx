import { NexguardColors } from "@/constants/Colors";
import { User } from "@/types/api";
import { StyleSheet, Text, View } from "react-native";

interface TutoradoCardProps {
    tutorado: User;
}

export const TutoradoCard: React.FC<TutoradoCardProps> = ({ tutorado }) => {
    return (
        <View key={tutorado.id} style={styles.card}>
            <View style={styles.cardHeader}>
                <View style={styles.avatarContainer}>
                    <Text style={styles.avatarText}>
                        {tutorado.name.charAt(0).toUpperCase()}
                    </Text>
                </View>
                <View style={styles.tutorInfo}>
                    <Text style={styles.tutorName}>{tutorado.name}</Text>
                    <Text style={styles.tutorEmail}>{tutorado.email}</Text>
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: NexguardColors.white,
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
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