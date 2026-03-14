import { NexguardColors } from '@/constants/Colors';
import { ScreenCornerRadius } from '@iotique/react-native-screen-corner-radius';
import React, { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '../ui';

interface FabBarProps {
    children: ReactNode;
    hasFooterActions?: boolean;
    actionDisabled?: boolean;
    actionButtonTitle?: string;
    onClickAction?: () => void;
}

export const FabBar: React.FC<FabBarProps> = ({
    children,
    hasFooterActions = false,
    actionDisabled = false,
    actionButtonTitle,
    onClickAction = () => { },
}) => {
    return (
        <View style={styles.container}>
            {children}
            {
                hasFooterActions && (
                    <View style={styles.footer}>
                        <Button
                            title={actionButtonTitle!}
                            onPress={onClickAction}
                            variant="primary"
                            icon="note-edit"
                            disabled={!actionDisabled}
                            fullWidth
                            style={styles.actionButton}
                            textStyle={styles.actionButtonText}
                        />
                    </View>
                )
            }
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        position: "absolute",
        flex: 1,
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 16,
        minHeight: '35%',
        left: 12,
        right: 12,
        bottom: 12,
        zIndex: 3,
        borderRadius: ScreenCornerRadius - 12,
        backgroundColor: NexguardColors.background,
        paddingHorizontal: 20,
        paddingVertical: 26,
        shadowColor: NexguardColors.gray300,
        shadowOffset: {
            width: 0,
            height: 4,
        },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    footer: {
        width: '100%',
        marginTop: 'auto',
    },
    actionButton: {
        borderColor: NexguardColors.secondary,
        backgroundColor: NexguardColors.secondary,
        paddingVertical: 16,
    },
    actionButtonText: {
        color: NexguardColors.white,
    },
})