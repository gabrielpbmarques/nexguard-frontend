import { NexguardColors } from '@/constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Modal from "react-native-modal";

interface AlertDescriptionModalProps {
    visible: boolean;
    description?: string;
    onClose: () => void;
}

export const AlertDescriptionModal: React.FC<AlertDescriptionModalProps> = ({
    visible,
    description,
    onClose,
}) => {
    return (
        <Modal
            isVisible={visible}
            onSwipeComplete={onClose}
            onBackdropPress={onClose}
            onBackButtonPress={onClose}
            swipeDirection="down"
            backdropColor={NexguardColors.black}
            backdropOpacity={0.45}
            style={styles.modalRoot}
        >
            <View style={styles.modalContainer}>
                <View style={styles.modalHandle} />

                <View style={styles.modalHeader}>
                    <Ionicons name="document-text-outline" size={18} color={NexguardColors.secondary} />
                    <Text style={styles.modalTitle}>Descricao do alerta</Text>
                </View>

                <View style={styles.modalDescriptionWrapper}>
                    <ScrollView
                        style={styles.modalDescriptionScroll}
                        contentContainerStyle={styles.modalDescriptionContent}
                        showsVerticalScrollIndicator={false}
                    >
                        <Text style={styles.modalDescriptionText}>{description?.trim()}</Text>
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalRoot: {
        justifyContent: 'flex-end',
        margin: 0,
    },
    modalContainer: {
        width: '100%',
        minHeight: '40%',
        backgroundColor: NexguardColors.background,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 20,
    },
    modalHandle: {
        alignSelf: 'center',
        width: 48,
        height: 5,
        borderRadius: 999,
        backgroundColor: NexguardColors.gray400,
        marginBottom: 14,
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 12,
    },
    modalTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: NexguardColors.secondary,
    },
    modalDescriptionWrapper: {
        borderWidth: 1,
        borderColor: NexguardColors.gray300,
        backgroundColor: NexguardColors.white,
        borderRadius: 12,
        minHeight: 120,
        maxHeight: 'auto',
        marginBottom: 16,
    },
    modalDescriptionScroll: {
        paddingHorizontal: 14,
        paddingVertical: 12,
    },
    modalDescriptionContent: {
        paddingBottom: 8,
    },
    modalDescriptionText: {
        fontSize: 14,
        lineHeight: 22,
        color: NexguardColors.gray800,
        fontWeight: '500',
    },
    modalCloseButton: {
        paddingVertical: 12,
    },
})