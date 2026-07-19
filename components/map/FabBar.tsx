import { useFabBarTransitions } from '@/animations/useFabBarTransitions';
import { NexguardColors } from '@/constants/Colors';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DimensionValue, LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Button } from '../ui';

type FabBarAction = {
    title: string;
    onPress: () => void;
    disabled?: boolean;
    icon?: keyof typeof MaterialCommunityIcons.glyphMap;
};

export type FabBarNavigation = {
    push: (pageId: string) => void;
    replace: (pageId: string) => void;
    goBack: () => void;
    reset: (pageId?: string) => void;
    currentPageId: string | null;
    canGoBack: boolean;
};

export type FabBarPage = {
    id: string;
    title?: string;
    render: (navigation: FabBarNavigation) => ReactNode;
    showBackButton?: boolean;
    footerAction?: FabBarAction;
};

interface FabBarProps {
    children?: ReactNode;
    hasFooterActions?: boolean;
    actionDisabled?: boolean;
    actionButtonTitle?: string;
    onClickAction?: () => void;
    navigationMode?: 'static' | 'stack';
    pages?: FabBarPage[];
    initialPageId?: string;
    onPageChange?: (pageId: string) => void;
    onNavigationReady?: (navigation: FabBarNavigation) => void;
    onHeightChange?: (height: number) => void;
    stackBottomAccessory?: ReactNode;
    /**
     * Altura maxima da folha, como fracao (0-1) da area disponivel do mapa.
     * Impede que conteudos longos (listas) empurrem a folha para fora da tela
     * e garante que o mapa continue visivel.
     *
     * Use apenas em paginas cujo conteudo rola (listas). Sem area rolavel o
     * conteudo excedente fica cortado e inacessivel, por isso o padrao e nao
     * limitar a altura.
     */
    maxHeightRatio?: number;
}

export const FabBar: React.FC<FabBarProps> = ({
    children,
    hasFooterActions = false,
    actionDisabled = false,
    actionButtonTitle,
    onClickAction = () => { },
    navigationMode = 'static',
    pages = [],
    initialPageId,
    onPageChange,
    onNavigationReady,
    onHeightChange,
    stackBottomAccessory,
    maxHeightRatio,
}) => {
    const {
        containerAnimatedStyle,
        currentPageAnimatedStyle,
        nextPageAnimatedStyle,
        footerAnimatedStyle,
        backAnimatedStyle,
        animateInitialEntry,
        animatePageTransition,
        animateVisibility,
    } = useFabBarTransitions();

    const pageMap = useMemo(() => {
        return new Map(pages.map((page) => [page.id, page]));
    }, [pages]);

    const initialStackPageId = useMemo(() => {
        if (initialPageId && pageMap.has(initialPageId)) {
            return initialPageId;
        }

        return pages[0]?.id ?? null;
    }, [initialPageId, pageMap, pages]);

    const [stack, setStack] = useState<string[]>(() => (
        initialStackPageId ? [initialStackPageId] : []
    ));

    useEffect(() => {
        if (navigationMode !== 'stack') {
            return;
        }

        if (!initialStackPageId) {
            setStack([]);
            return;
        }

        const currentPageId = stack[stack.length - 1];

        if (!currentPageId || !pageMap.has(currentPageId)) {
            setStack([initialStackPageId]);
        }
    }, [initialStackPageId, navigationMode, pageMap, stack]);

    const currentPageId = navigationMode === 'stack'
        ? (stack[stack.length - 1] ?? initialStackPageId)
        : null;

    const currentPage = currentPageId ? pageMap.get(currentPageId) : undefined;
    const canGoBack = stack.length > 1;

    const [renderedPageId, setRenderedPageId] = useState<string | null>(currentPageId);
    const [outgoingPageId, setOutgoingPageId] = useState<string | null>(null);
    const previousStackLengthRef = useRef(stack.length);
    const lastReportedHeightRef = useRef<number>(0);

    const push = useCallback((pageId: string) => {
        if (!pageMap.has(pageId)) {
            return;
        }

        setStack((previous) => [...previous, pageId]);
    }, [pageMap]);

    const replace = useCallback((pageId: string) => {
        if (!pageMap.has(pageId)) {
            return;
        }

        setStack((previous) => {
            if (previous.length === 0) {
                return [pageId];
            }

            return [...previous.slice(0, -1), pageId];
        });
    }, [pageMap]);

    const goBack = useCallback(() => {
        setStack((previous) => (previous.length > 1 ? previous.slice(0, -1) : previous));
    }, []);

    const reset = useCallback((pageId?: string) => {
        const targetPageId = pageId ?? initialStackPageId;

        if (!targetPageId || !pageMap.has(targetPageId)) {
            return;
        }

        setStack([targetPageId]);
    }, [initialStackPageId, pageMap]);

    const navigation: FabBarNavigation = useMemo(() => ({
        push,
        replace,
        goBack,
        reset,
        currentPageId,
        canGoBack,
    }), [push, replace, goBack, reset, currentPageId, canGoBack]);

    useEffect(() => {
        if (navigationMode !== 'stack' || !currentPageId || !onPageChange) {
            return;
        }

        onPageChange(currentPageId);
    }, [currentPageId, navigationMode, onPageChange]);

    useEffect(() => {
        if (navigationMode !== 'stack' || !onNavigationReady) {
            return;
        }

        onNavigationReady(navigation);
    }, [navigation, navigationMode, onNavigationReady]);

    useEffect(() => {
        animateInitialEntry();
    }, [animateInitialEntry]);

    useEffect(() => {
        if (navigationMode !== 'stack') {
            return;
        }

        if (!currentPageId) {
            setRenderedPageId(null);
            setOutgoingPageId(null);
            previousStackLengthRef.current = stack.length;
            return;
        }

        if (!renderedPageId) {
            setRenderedPageId(currentPageId);
            previousStackLengthRef.current = stack.length;
            return;
        }

        if (currentPageId === renderedPageId) {
            previousStackLengthRef.current = stack.length;
            return;
        }

        const direction = stack.length < previousStackLengthRef.current
            ? 'backward'
            : 'forward';

        previousStackLengthRef.current = stack.length;
        setOutgoingPageId(renderedPageId);
        setRenderedPageId(currentPageId);

        animatePageTransition(direction, () => {
            setOutgoingPageId(null);
        });
    }, [
        animatePageTransition,
        currentPageId,
        navigationMode,
        renderedPageId,
        stack.length,
    ]);

    const renderedPage = renderedPageId ? pageMap.get(renderedPageId) : undefined;
    const outgoingPage = outgoingPageId ? pageMap.get(outgoingPageId) : undefined;

    const visiblePage = navigationMode === 'stack'
        ? (renderedPage ?? currentPage)
        : currentPage;

    const footerAction = navigationMode === 'stack' ? visiblePage?.footerAction : undefined;
    const showLegacyFooter = navigationMode !== 'stack' && hasFooterActions;
    const showStackFooter = navigationMode === 'stack' && !!footerAction;

    const showBackButton = navigationMode === 'stack'
        && canGoBack
        && visiblePage?.showBackButton !== false;

    useEffect(() => {
        animateVisibility('footer', showStackFooter);
    }, [animateVisibility, showStackFooter]);

    useEffect(() => {
        animateVisibility('back', showBackButton);
    }, [animateVisibility, showBackButton]);

    const handleContainerLayout = useCallback((event: LayoutChangeEvent) => {
        if (!onHeightChange) {
            return;
        }

        const nextHeight = Math.round(event.nativeEvent.layout.height);

        if (nextHeight <= 0 || nextHeight === lastReportedHeightRef.current) {
            return;
        }

        lastReportedHeightRef.current = nextHeight;
        onHeightChange(nextHeight);
    }, [onHeightChange]);

    const maxHeightStyle = useMemo(() => {
        if (maxHeightRatio === undefined) {
            return undefined;
        }

        const ratio = Math.min(Math.max(maxHeightRatio, 0.2), 1);
        const maxHeight = `${Math.round(ratio * 100)}%` as DimensionValue;

        return { maxHeight };
    }, [maxHeightRatio]);

    return (
        <Animated.View
            style={[styles.container, maxHeightStyle, containerAnimatedStyle]}
            onLayout={handleContainerLayout}
        >
            <View style={[styles.contentScroll, styles.contentContainer]}>
                {navigationMode === 'stack' ? (
                    <View style={styles.stackViewport}>
                        {
                            outgoingPage && (
                                <Animated.View
                                    pointerEvents="none"
                                    style={[styles.stackPageOverlay, currentPageAnimatedStyle]}
                                >
                                    {outgoingPage.render(navigation)}
                                </Animated.View>
                            )
                        }
                        {
                            visiblePage && (
                                <Animated.View
                                    style={[
                                        styles.stackPageContent,
                                        outgoingPage ? nextPageAnimatedStyle : undefined,
                                    ]}
                                >
                                    {visiblePage.render(navigation)}
                                </Animated.View>
                            )
                        }
                    </View>
                ) : children}
            </View>
            {
                navigationMode === 'stack' && stackBottomAccessory && (
                    <View style={styles.stackAccessoryContainer}>
                        {stackBottomAccessory}
                    </View>
                )
            }
            {
                showLegacyFooter && (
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
            {
                showStackFooter && footerAction && (
                    <Animated.View style={[styles.footer, footerAnimatedStyle]}>
                        <Button
                            title={footerAction.title}
                            onPress={footerAction.onPress}
                            variant="primary"
                            icon={footerAction.icon}
                            disabled={footerAction.disabled}
                            fullWidth
                            style={styles.actionButton}
                            textStyle={styles.actionButtonText}
                        />
                    </Animated.View>
                )
            }
            {
                navigationMode === 'stack' && showBackButton && (
                    <Animated.View style={[styles.backFooter, backAnimatedStyle]}>
                        <Button
                            title="Voltar"
                            onPress={goBack}
                            variant="outlineSecondary"
                            icon="arrow-left"
                            fullWidth
                        />
                    </Animated.View>
                )
            }
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    container: {
        position: "absolute",
        flex: 1,
        flexDirection: 'column',
        gap: 32,
        bottom: 0,
        right: 0,
        left: 0,
        zIndex: 3,
        paddingHorizontal: 24,
        paddingTop: 32,
        paddingBottom: 24,
        borderTopLeftRadius: 40,
        borderTopRightRadius: 40,
        backgroundColor: NexguardColors.surface_container_lowest,
        shadowColor: '#1A2332',
        shadowOffset: {
            width: 0,
            height: -8,
        },
        shadowOpacity: 0.12,
        shadowRadius: 40,
    },
    contentScroll: {
        // A folha se ajusta ao conteudo (flexGrow: 0) mas encolhe quando atinge
        // a altura maxima, cedendo espaco para o rodape em vez de estourar.
        flexGrow: 0,
        flexShrink: 1,
        flexBasis: 'auto',
    },
    contentContainer: {
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 32,
    },
    stackViewport: {
        flex: 1,
        width: '100%',
        position: 'relative',
        overflow: 'hidden',
    },
    stackPageOverlay: {
        ...StyleSheet.absoluteFill,
        width: '100%',
        flex: 1,
        flexDirection: 'column',
        gap: 32,
    },
    stackPageContent: {
        width: '100%',
        flex: 1,
        flexDirection: 'column',
        gap: 32,
    },
    footer: {
        width: '100%',
    },
    backFooter: {
        width: '100%',
    },
    stackAccessoryContainer: {
        width: '100%',
    },
    actionButton: {
        borderColor: NexguardColors.primary,
        backgroundColor: NexguardColors.primary,
        borderRadius: 16,
        paddingVertical: 18,
    },
    actionButtonText: {
        color: NexguardColors.white,
        fontWeight: '700',
        fontSize: 16,
    },
})