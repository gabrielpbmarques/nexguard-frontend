import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Platform } from 'react-native';

export const useSafeLayout = () => {
  const insets = useSafeAreaInsets();
  
  // Calculando dimensões dinâmicas
  const statusBarHeight = insets.top;
  const headerHeight = Platform.OS === 'ios' ? 44 : 56; // Altura padrão do header
  const totalHeaderHeight = statusBarHeight + headerHeight;
  
  // Footer das tabs (considerando o botão de emergência)
  const tabBarHeight = 90; // Altura do tab bar com botão de emergência
  const bottomSafeArea = insets.bottom;
  const totalFooterHeight = tabBarHeight + bottomSafeArea;
  
  return {
    // Dimensões individuais
    statusBarHeight,
    headerHeight,
    tabBarHeight,
    bottomSafeArea,
    
    // Dimensões totais
    totalHeaderHeight,
    totalFooterHeight,
    
    // Paddings seguros para conteúdo
    safeContentPadding: {
      paddingTop: totalHeaderHeight + 16, // 16px de margem extra
      paddingBottom: totalFooterHeight + 16, // 16px de margem extra
    },
    
    // Para páginas com header customizado (como profile)
    customHeaderPadding: {
      paddingTop: statusBarHeight + 60 + 16, // Status bar + header customizado + margem
      paddingBottom: 16,
    },
    
    // Para ScrollView content
    scrollContentPadding: {
      paddingBottom: totalFooterHeight + 32, // Margem extra para scroll
    },
    
    // Insets originais
    insets,
  };
};
