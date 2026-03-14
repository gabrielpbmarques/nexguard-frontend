import { NexguardColors } from '@/constants/Colors';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ScreenCornerRadius } from '@iotique/react-native-screen-corner-radius';
import React, { ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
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
}) => {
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

    const footerAction = navigationMode === 'stack' ? currentPage?.footerAction : undefined;
    const showLegacyFooter = navigationMode !== 'stack' && hasFooterActions;
    const showStackFooter = navigationMode === 'stack' && !!footerAction;

    const showBackButton = navigationMode === 'stack'
        && canGoBack
        && currentPage?.showBackButton !== false;

    return (
        <View style={styles.container}>
            <View style={[styles.contentScroll, styles.contentContainer]}>
                {navigationMode === 'stack' ? currentPage?.render(navigation) : children}
            </View>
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
                    <View style={styles.footer}>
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
                    </View>
                )
            }
            {
                navigationMode === 'stack' && showBackButton && (
                    <View style={styles.backFooter}>
                        <Button
                            title="Voltar"
                            onPress={goBack}
                            variant="outlineSecondary"
                            icon="arrow-left"
                            fullWidth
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
        gap: 12,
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
    contentScroll: {
        flex: 1,
    },
    contentContainer: {
        flexGrow: 1,
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 20,
    },
    footer: {
        width: '100%',
        marginTop: 8,
    },
    backFooter: {
        width: '100%',
        marginTop: 8,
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