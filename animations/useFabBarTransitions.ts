import { useCallback } from 'react';
import {
    Easing,
    cancelAnimation,
    runOnJS,
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from 'react-native-reanimated';

type TransitionDirection = 'forward' | 'backward';
type TransitionTarget = 'footer' | 'back';

type TimingConfig = {
    duration: number;
    easing: (value: number) => number;
};

const PAGE_OFFSET = 28;
const ENTRY_OFFSET = 20;

const PAGE_TIMING: TimingConfig = {
    duration: 280,
    easing: Easing.out(Easing.cubic),
};

const ENTRY_TIMING: TimingConfig = {
    duration: 340,
    easing: Easing.out(Easing.cubic),
};

const FOOTER_TIMING: TimingConfig = {
    duration: 220,
    easing: Easing.out(Easing.cubic),
};

export const useFabBarTransitions = () => {
    const containerOpacity = useSharedValue(0);
    const containerTranslateY = useSharedValue(ENTRY_OFFSET);

    const currentPageOpacity = useSharedValue(1);
    const currentPageTranslateX = useSharedValue(0);

    const nextPageOpacity = useSharedValue(1);
    const nextPageTranslateX = useSharedValue(0);

    const footerOpacity = useSharedValue(0);
    const footerTranslateY = useSharedValue(8);

    const backOpacity = useSharedValue(0);
    const backTranslateY = useSharedValue(8);

    const containerAnimatedStyle = useAnimatedStyle(() => ({
        opacity: containerOpacity.value,
        transform: [{ translateY: containerTranslateY.value }],
    }));

    const currentPageAnimatedStyle = useAnimatedStyle(() => ({
        opacity: currentPageOpacity.value,
        transform: [{ translateX: currentPageTranslateX.value }],
    }));

    const nextPageAnimatedStyle = useAnimatedStyle(() => ({
        opacity: nextPageOpacity.value,
        transform: [{ translateX: nextPageTranslateX.value }],
    }));

    const footerAnimatedStyle = useAnimatedStyle(() => ({
        opacity: footerOpacity.value,
        transform: [{ translateY: footerTranslateY.value }],
    }));

    const backAnimatedStyle = useAnimatedStyle(() => ({
        opacity: backOpacity.value,
        transform: [{ translateY: backTranslateY.value }],
    }));

    const animateInitialEntry = useCallback(() => {
        cancelAnimation(containerOpacity);
        cancelAnimation(containerTranslateY);

        containerOpacity.value = 0;
        containerTranslateY.value = ENTRY_OFFSET;

        containerOpacity.value = withTiming(1, ENTRY_TIMING);
        containerTranslateY.value = withTiming(0, ENTRY_TIMING);
    }, [containerOpacity, containerTranslateY]);

    const animatePageTransition = useCallback((
        direction: TransitionDirection,
        onComplete?: () => void,
    ) => {
        const nextOffset = direction === 'forward' ? PAGE_OFFSET : -PAGE_OFFSET;
        const currentOffset = direction === 'forward' ? -PAGE_OFFSET : PAGE_OFFSET;

        cancelAnimation(currentPageOpacity);
        cancelAnimation(currentPageTranslateX);
        cancelAnimation(nextPageOpacity);
        cancelAnimation(nextPageTranslateX);

        currentPageOpacity.value = 1;
        currentPageTranslateX.value = 0;
        nextPageOpacity.value = 0;
        nextPageTranslateX.value = nextOffset;

        currentPageOpacity.value = withTiming(0, PAGE_TIMING);
        currentPageTranslateX.value = withTiming(currentOffset, PAGE_TIMING);

        nextPageTranslateX.value = withTiming(0, PAGE_TIMING);
        nextPageOpacity.value = withTiming(1, PAGE_TIMING, (finished) => {
            if (!finished) {
                return;
            }

            currentPageOpacity.value = 1;
            currentPageTranslateX.value = 0;
            nextPageOpacity.value = 1;
            nextPageTranslateX.value = 0;

            if (onComplete) {
                runOnJS(onComplete)();
            }
        });
    }, [
        currentPageOpacity,
        currentPageTranslateX,
        nextPageOpacity,
        nextPageTranslateX,
    ]);

    const animateVisibility = useCallback((
        target: TransitionTarget,
        visible: boolean,
    ) => {
        const targetOpacity = target === 'footer' ? footerOpacity : backOpacity;
        const targetTranslateY = target === 'footer' ? footerTranslateY : backTranslateY;

        cancelAnimation(targetOpacity);
        cancelAnimation(targetTranslateY);

        targetOpacity.value = withTiming(visible ? 1 : 0, FOOTER_TIMING);
        targetTranslateY.value = withTiming(visible ? 0 : 8, FOOTER_TIMING);
    }, [backOpacity, backTranslateY, footerOpacity, footerTranslateY]);

    return {
        containerAnimatedStyle,
        currentPageAnimatedStyle,
        nextPageAnimatedStyle,
        footerAnimatedStyle,
        backAnimatedStyle,
        animateInitialEntry,
        animatePageTransition,
        animateVisibility,
    };
};

export type FabBarTransitionDirection = TransitionDirection;
