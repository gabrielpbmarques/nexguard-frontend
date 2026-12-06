import { HeaderHeightContext } from 'expo-router/react-navigation';
import { useContext } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function useContentInsets() {
  const insets = useSafeAreaInsets();
  const headerHeight = useContext(HeaderHeightContext) ?? 0;

  return {
    ...insets,
    top: headerHeight > 0 ? Math.max(insets.top, headerHeight) : insets.top,
  };
}

export function useContentTopInset(extraTop = 16) {
  return useContentInsets().top + extraTop;
}