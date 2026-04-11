import { NexguardColors } from '@/constants/Colors';
import { Text, VStack } from '@expo/ui/swift-ui';
import { font, foregroundStyle } from '@expo/ui/swift-ui/modifiers';
import { createWidget } from 'expo-widgets';
import React from 'react';
import { StyleSheet, View } from 'react-native';

const SosWidget = () => {
    'widget';
    return (
        <VStack>
            <View style={styles.container}>
                <View style={styles.widgetButton}>
                    <Text modifiers={[font({ weight: 'bold', size: 24 }), foregroundStyle(NexguardColors.white)]}>
                        SOS
                    </Text>
                </View>
            </View>
        </VStack>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: NexguardColors.white,
        padding: 16,
    },
    widgetButton: {
        width: 88,
        height: 88,
        borderRadius: 44,
        justifyContent: 'center',
        shadowColor: NexguardColors.error,
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.25,
        shadowRadius: 24,
        borderWidth: 4,
        borderColor: NexguardColors.surface,
    },
    widgetButtonText: {
        color: NexguardColors.white,
        fontSize: 16,
        fontWeight: 'bold',
        textAlign: 'center',
        textTransform: 'uppercase',
    },
})

export default createWidget('SosWidget', SosWidget);

