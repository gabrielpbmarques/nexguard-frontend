import { NexguardColors } from "@/constants/Colors";
import { User } from "@/types/api";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";
import { TutoradoInfo } from "./TutoradoInfo";

interface TutoradoCardProps {
    tutorado: User;
    onPress?: (tutorado: User) => void;
}

export const TutoradoCard: React.FC<TutoradoCardProps> = ({ tutorado, onPress }) => {
    return (
        <Pressable
            key={tutorado.id}
            onPress={() => onPress?.(tutorado)}
            style={({ pressed }) => [
                styles.card,
                pressed && styles.cardPressed,
            ]}
        >
            <View style={styles.cardContent}>
                <View style={styles.infoBlock}>
                    <TutoradoInfo
                        name={tutorado.name}
                        email={tutorado.email}
                        onlineStatus={tutorado.online_status}
                        lastUpdate={tutorado.last_location_update ? new Date(tutorado.last_location_update) : undefined}
                        hasDivider={false}
                    />
                </View>

                <View style={styles.chevronBadge}>
                    <Ionicons name="chevron-forward" size={18} color={NexguardColors.primary} />
                </View>
            </View>
        </Pressable>
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: NexguardColors.surface_container_lowest,
        borderRadius: 24,
        padding: 18,
        borderWidth: 1,
        borderColor: `${NexguardColors.outline_variant}26`,
        shadowColor: NexguardColors.secondary,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.06,
        shadowRadius: 16,
        elevation: 3,
    },
    cardPressed: {
        transform: [{ scale: 0.988 }],
        backgroundColor: NexguardColors.surface_container_low,
    },
    cardContent: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    infoBlock: {
        flex: 1,
    },
    chevronBadge: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: `${NexguardColors.primary}10`,
        alignItems: 'center',
        justifyContent: 'center',
    },
});