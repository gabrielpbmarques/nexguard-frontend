import { NexguardColors } from "@/constants/Colors";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { IconSymbol } from "../ui/IconSymbol";

interface UserDetailsModalProps {
    user: {
        name: string;
        email: string;
        phone: string;

    };
    open: boolean;
    onClose: () => void;
}

export const UserDetailsModal: React.FC<UserDetailsModalProps> = ({ user, open, onClose }) => {
    return (
        <Modal
            animationType="slide"
            transparent={true}
            visible={open}
            onRequestClose={onClose}
        >
            <View style={styles.container}>
                <View style={styles.modalContent}>
                    <TouchableOpacity
                        onPress={onClose}
                        activeOpacity={0.8}
                        style={styles.modalHeader}
                    >
                        <IconSymbol
                            name="chevron.down"
                            size={18}
                            weight="bold"
                            color={NexguardColors.gray500}
                        />
                    </TouchableOpacity>
                    <Text style={styles.modalTitle}>{user.name}</Text>
                    <Text style={styles.modalText}>{user.email}</Text>
                </View>
            </View>
        </Modal>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'flex-end',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    modalContent: {
        flex: 1,
        maxHeight: '50%',
        width: '95%',
        padding: 20,
        backgroundColor: NexguardColors.white,
        borderRadius: 40,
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
    modalTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 10,
    },
    modalText: {
        fontSize: 16,
    }
})