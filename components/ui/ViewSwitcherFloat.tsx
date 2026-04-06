import { NexguardColors } from "@/constants/Colors";
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface ViewSwitcherFloatProps {
    selectedView?: 'map' | 'list';
    onSelectView: (view: 'map' | 'list') => void;
}

export function ViewSwitcherFloat({ selectedView = 'map', onSelectView }: ViewSwitcherFloatProps) {
    return (
        <View style={styles.container}>
            <TouchableOpacity
                style={{
                    ...styles.buttonContainer,
                    ...(selectedView === 'map' ? styles.buttonContainerSelected : {})
                }}
                onPress={() => onSelectView('map')}
            >
                <Ionicons
                    name="map-outline"
                    size={20}
                    color={selectedView === 'map' ? NexguardColors.white : NexguardColors.secondary}
                />
                <Text style={{ ...styles.buttonText, ...(selectedView === 'map' ? styles.buttonTextSelected : {}) }}>Mapa</Text>
            </TouchableOpacity>
            <TouchableOpacity
                style={{
                    ...styles.buttonContainer,
                    ...(selectedView === 'list' ? styles.buttonContainerSelected : {})
                }}
                onPress={() => onSelectView('list')}
            >
                <Ionicons
                    name="list-outline"
                    size={20}
                    color={selectedView === 'list' ? NexguardColors.white : NexguardColors.secondary}
                />
                <Text style={{ ...styles.buttonText, ...(selectedView === 'list' ? styles.buttonTextSelected : {}) }}>Lista</Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        flexDirection: 'row',
        position: 'absolute',
        top: 20,
        right: 20,
        width: 240,
        height: 60,
        padding: 4,
        borderRadius: 30,
        alignItems: 'center',
        justifyContent: 'space-around',
        backgroundColor: NexguardColors.surface_light_blue,
        zIndex: 1000,
    },
    buttonContainer: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 30,
        backgroundColor: 'transparent',
        height: '100%',
        paddingHorizontal: 16,
        paddingVertical: 8,
        gap: 8,
    },
    buttonContainerSelected: {
        backgroundColor: NexguardColors.primary,
    },
    buttonText: {
        fontSize: 18,
        textTransform: 'uppercase',
        fontWeight: 600,
        color: NexguardColors.secondary
    },
    buttonIcon: {
        width: 20,
        height: 20,
        color: NexguardColors.secondary,
    },
    buttonTextSelected: {
        color: NexguardColors.white
    },
    buttonIconSelected: {
        color: NexguardColors.white,
    },
})