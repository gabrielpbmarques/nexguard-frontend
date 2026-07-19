import { NexguardColors } from "@/constants/Colors";
import { User } from "@/types/api";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useCallback, useRef, useState } from "react";
import {
    FlatList,
    LayoutChangeEvent,
    NativeScrollEvent,
    NativeSyntheticEvent,
    StyleSheet,
    Text,
    useWindowDimensions,
    View,
} from "react-native";
import { TutoradoCard } from "./TutoradoCard";

interface TutoradoListProps {
    tutorados: User[];
    onTutoradoPress?: (tutorado: User) => void;
}

/** Fracao da tela que a area rolavel da lista pode ocupar, no maximo. */
const LIST_MAX_HEIGHT_RATIO = 0.36;
/** Piso para telas pequenas: garante ao menos ~2 cards visiveis. */
const LIST_MIN_MAX_HEIGHT = 200;
/** Tolerancia (px) para considerar a lista no topo/fim ao desenhar as bordas. */
const EDGE_THRESHOLD = 8;

const SHEET_BACKGROUND = NexguardColors.surface_container_lowest;
const FADE_TRANSPARENT = 'rgba(255, 255, 255, 0)';

export const TutoradoList: React.FC<TutoradoListProps> = ({ tutorados, onTutoradoPress }) => {
    const { height: windowHeight } = useWindowDimensions();
    const listMaxHeight = Math.max(
        LIST_MIN_MAX_HEIGHT,
        Math.round(windowHeight * LIST_MAX_HEIGHT_RATIO),
    );

    const metricsRef = useRef({ contentHeight: 0, viewportHeight: 0, offset: 0 });
    const [overflowEdges, setOverflowEdges] = useState({ top: false, bottom: false });

    const syncOverflowEdges = useCallback(() => {
        const { contentHeight, viewportHeight, offset } = metricsRef.current;
        const isScrollable = contentHeight > viewportHeight + 1;

        const next = {
            top: isScrollable && offset > EDGE_THRESHOLD,
            bottom: isScrollable && offset + viewportHeight < contentHeight - EDGE_THRESHOLD,
        };

        setOverflowEdges((previous) => (
            previous.top === next.top && previous.bottom === next.bottom ? previous : next
        ));
    }, []);

    const handleListLayout = useCallback((event: LayoutChangeEvent) => {
        metricsRef.current.viewportHeight = event.nativeEvent.layout.height;
        syncOverflowEdges();
    }, [syncOverflowEdges]);

    const handleContentSizeChange = useCallback((_width: number, height: number) => {
        metricsRef.current.contentHeight = height;
        syncOverflowEdges();
    }, [syncOverflowEdges]);

    const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
        metricsRef.current.offset = event.nativeEvent.contentOffset.y;
        syncOverflowEdges();
    }, [syncOverflowEdges]);

    const renderItem = useCallback(({ item }: { item: User }) => (
        <TutoradoCard tutorado={item} onPress={onTutoradoPress} />
    ), [onTutoradoPress]);

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <View style={styles.headerCopy}>
                    <Text style={styles.eyebrow}>Monitoramento</Text>
                    <Text style={styles.title}>Tutorados</Text>
                    <Text style={styles.subtitle}>
                        Selecione um tutorado para abrir detalhes, contato e historico de alertas.
                    </Text>
                </View>

                <View style={styles.countBadge}>
                    <Text style={styles.countText}>{tutorados.length}</Text>
                </View>
            </View>

            <View style={styles.listViewport}>
                <FlatList
                    style={[styles.list, { maxHeight: listMaxHeight }]}
                    data={tutorados}
                    keyExtractor={(item, index) => item?.id || `${index}`}
                    renderItem={renderItem}
                    contentContainerStyle={tutorados.length === 0 ? styles.emptyListContent : styles.listContent}
                    showsVerticalScrollIndicator
                    onLayout={handleListLayout}
                    onContentSizeChange={handleContentSizeChange}
                    onScroll={handleScroll}
                    scrollEventThrottle={16}
                    initialNumToRender={8}
                    maxToRenderPerBatch={8}
                    windowSize={7}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <View style={styles.emptyIconWrap}>
                                <MaterialCommunityIcons name="account-search-outline" size={28} color={NexguardColors.outline} />
                            </View>
                            <Text style={styles.emptyTitle}>Nenhum tutorado encontrado</Text>
                            <Text style={styles.emptyText}>
                                Quando houver tutorados vinculados, eles aparecerao aqui para acompanhamento no mapa.
                            </Text>
                        </View>
                    }
                />

                {overflowEdges.top && (
                    <LinearGradient
                        pointerEvents="none"
                        colors={[SHEET_BACKGROUND, FADE_TRANSPARENT]}
                        style={[styles.fade, styles.fadeTop]}
                    />
                )}

                {overflowEdges.bottom && (
                    <LinearGradient
                        pointerEvents="none"
                        colors={[FADE_TRANSPARENT, SHEET_BACKGROUND]}
                        style={[styles.fade, styles.fadeBottom]}
                    />
                )}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        flexDirection: 'column',
        overflow: 'hidden',
        gap: 18,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: 16,
    },
    headerCopy: {
        flex: 1,
        gap: 4,
    },
    eyebrow: {
        fontSize: 12,
        fontWeight: '700',
        letterSpacing: 1,
        textTransform: 'uppercase',
        color: NexguardColors.primary,
    },
    title: {
        fontSize: 28,
        lineHeight: 32,
        fontWeight: '800',
        color: NexguardColors.on_surface,
    },
    subtitle: {
        fontSize: 14,
        lineHeight: 20,
        color: NexguardColors.on_surface_variant,
    },
    countBadge: {
        minWidth: 40,
        height: 40,
        paddingHorizontal: 12,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: NexguardColors.secondary,
    },
    countText: {
        color: NexguardColors.white,
        fontSize: 16,
        fontWeight: '800',
    },
    listViewport: {
        flexShrink: 1,
        position: 'relative',
    },
    list: {
        flexGrow: 0,
        flexShrink: 1,
    },
    listContent: {
        gap: 14,
        paddingBottom: 12,
    },
    emptyListContent: {
        flexGrow: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 20,
    },
    fade: {
        position: 'absolute',
        left: 0,
        right: 0,
        height: 28,
    },
    fadeTop: {
        top: 0,
    },
    fadeBottom: {
        bottom: 0,
    },
    emptyState: {
        width: '100%',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 20,
        paddingVertical: 28,
        borderRadius: 24,
        backgroundColor: NexguardColors.surface_container_low,
    },
    emptyIconWrap: {
        width: 56,
        height: 56,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: NexguardColors.surface_container_lowest,
        borderWidth: 1,
        borderColor: `${NexguardColors.outline_variant}26`,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: NexguardColors.on_surface,
    },
    emptyText: {
        fontSize: 14,
        textAlign: 'center',
        lineHeight: 20,
        color: NexguardColors.on_surface_variant,
    },
});
