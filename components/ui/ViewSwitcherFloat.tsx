import { NexguardColors } from "@/constants/Colors";
import { useContentTopInset } from '@/hooks/useContentInsets';
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import React, { useEffect } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import Animated, {
    Easing,
    interpolateColor,
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from "react-native-reanimated";

interface ViewSwitcherFloatProps {
    selectedView?: 'map' | 'list';
    onSelectView: (view: 'map' | 'list') => void;
}

const TIMING_CONFIG = {
    duration: 280,
    easing: Easing.out(Easing.cubic),
};

const AnimatedIonicons = Animated.createAnimatedComponent(Ionicons);

function AnimatedButton({ isSelected, onPress, iconName, label }: {
    isSelected: boolean;
    onPress: () => void;
    iconName: 'map-outline' | 'list-outline';
    label: string;
}) {
    const progress = useSharedValue(isSelected ? 1 : 0);

    useEffect(() => {
        progress.value = withTiming(isSelected ? 1 : 0, TIMING_CONFIG);
    }, [isSelected, progress]);

    const backgroundStyle = useAnimatedStyle(() => ({
        backgroundColor: interpolateColor(
            progress.value,
            [0, 1],
            ['transparent', NexguardColors.primary]
        ),
    }));

    const textStyle = useAnimatedStyle(() => ({
        color: interpolateColor(
            progress.value,
            [0, 1],
            [NexguardColors.secondary, NexguardColors.white]
        ),
    }));

    const iconStyle = useAnimatedStyle(() => ({
        color: interpolateColor(
            progress.value,
            [0, 1],
            [NexguardColors.secondary, NexguardColors.white]
        ),
    }));

    return (
        <TouchableOpacity onPress={onPress} style={{ flex: 1, height: '100%' }} activeOpacity={0.7}>
            <Animated.View style={[styles.buttonContainer, backgroundStyle]}>
                <AnimatedIonicons
                    name={iconName}
                    size={20}
                    style={iconStyle}
                />
                <Animated.Text style={[styles.buttonText, textStyle]}>{label}</Animated.Text>
            </Animated.View>
        </TouchableOpacity>
    );
}

function ContainerComponent({ children, currentView = 'map', topOffset }: { children: React.ReactNode, currentView?: 'map' | 'list', topOffset: number }) {
    const isGlassAvailable = isLiquidGlassAvailable();

    if (isGlassAvailable) {
        return (
            <GlassView
                style={[styles.glassContainer, { top: topOffset }]}
                glassEffectStyle='clear'
                tintColor={currentView === 'map' ? `${NexguardColors.secondaryLight}50` : `${NexguardColors.secondaryDark}50`}
            >
                {children}
            </GlassView>
        )
    }

    return (
        <View style={[styles.container, { top: topOffset }]}>
            <BlurView
                style={[StyleSheet.absoluteFill]}
                intensity={50}
                tint={currentView === 'map' ? 'light' : 'dark'}
                blurMethod="dimezisBlurView"
            />
            {children}
        </View>
    )
}

export function ViewSwitcherFloat({ selectedView = 'map', onSelectView }: ViewSwitcherFloatProps) {
    const topOffset = useContentTopInset(40);

    return (
        <ContainerComponent currentView={selectedView} topOffset={topOffset}>
            <AnimatedButton
                isSelected={selectedView === 'map'}
                onPress={() => onSelectView('map')}
                iconName="map-outline"
                label="Mapa"
            />
            <AnimatedButton
                isSelected={selectedView === 'list'}
                onPress={() => onSelectView('list')}
                iconName="list-outline"
                label="Lista"
            />
        </ContainerComponent>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        flexDirection: 'row',
        position: 'absolute',
        alignSelf: 'center',
        width: '95%',
        marginHorizontal: 24,
        padding: 4,
        alignItems: 'center',
        justifyContent: 'space-around',
        zIndex: 1000,
        height: 60,
        borderRadius: 30,
        overflow: 'hidden',
    },
    glassContainer: {
        flex: 1,
        flexDirection: 'row',
        position: 'absolute',
        alignSelf: 'center',
        width: '95%',
        marginHorizontal: 24,
        height: 60,
        padding: 4,
        borderRadius: 30,
        alignItems: 'center',
        justifyContent: 'space-around',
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
        paddingHorizontal: 12,
        paddingVertical: 8,
        gap: 8,
    },
    buttonText: {
        fontSize: 18,
        textTransform: 'uppercase',
        fontWeight: 600,
    },
})