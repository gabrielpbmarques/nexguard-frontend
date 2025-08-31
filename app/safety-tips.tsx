import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { ImageBackground, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ScreenContainer } from '../components/ui/ScreenContainer';
import { NexguardColors } from '../constants/Colors';

export default function SafetyTipsScreen() {
  const router = useRouter();

  return (
    <ScreenContainer
      title="Dicas de Segurança"
      onBackPress={() => router.back()}
      headerBackgroundColor={NexguardColors.secondary}
    >
      <StatusBar style="light" />
      <View style={styles.pageBackground}>
        <ImageBackground
          source={require('../assets/paper/paper-texture.png')}
          resizeMode="cover"
          style={styles.bgImage}
          imageStyle={styles.bgImageStyle}
        >
          <View style={styles.overlay} />
          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            <View style={styles.panel}>
              <Text style={styles.title}>Segurança na Peregrinação</Text>
              <Text style={styles.lead}>
                Estas orientações são voltadas a quem percorre rotas a pé, em vias com tráfego de veículos
                e riscos de atropelamento. Priorize a sua visibilidade, escolha trajetos seguros e mantenha
                contato com pessoas de confiança.
              </Text>

              <View style={styles.divider} />

              <Text style={styles.sectionTitle}>Antes de sair</Text>
              <Text style={styles.paragraph}>
                Planeje o trecho do dia, verifique o clima e informe seu percurso para alguém de confiança.
                Leve água, documento, telefone carregado e itens de identificação.
              </Text>
              <View style={styles.list}>
                <Text style={styles.listItem}>• Defina pontos de descanso e hidratação no caminho.</Text>
                <Text style={styles.listItem}>• Prefira sair em horários de boa visibilidade.</Text>
                <Text style={styles.listItem}>• Se possível, caminhe acompanhado.</Text>
              </View>

              <Text style={styles.sectionTitle}>Durante a caminhada</Text>
              <View style={styles.list}>
                <Text style={styles.listItem}>• Use roupas claras para facilitar a visibilidade.</Text>
                <Text style={styles.listItem}>• Utilize colete ou fitas refletivas ao amanhecer/anoitecer.</Text>
                <Text style={styles.listItem}>• Ande sempre nas áreas demarcadas para evitar acidentes.</Text>
                <Text style={styles.listItem}>• Mantenha-se no sentido contrário aos veículos quando não houver calçada.</Text>
                <Text style={styles.listItem}>• Evite fones de ouvido e distrações que reduzam sua atenção.</Text>
                <Text style={styles.listItem}>• Respeite semáforos, faixas e sinalizações.</Text>
              </View>

              <Text style={styles.sectionTitle}>Trechos de risco</Text>
              <View style={styles.list}>
                <Text style={styles.listItem}>• Pontes, curvas cegas e acostamentos estreitos exigem atenção redobrada.</Text>
                <Text style={styles.listItem}>• Em chuva ou neblina, redobre a visibilidade e considere aguardar melhorar.</Text>
                <Text style={styles.listItem}>• Evite atravessar pistas em locais sem visibilidade ou sem sinalização.</Text>
              </View>

              <Text style={styles.sectionTitle}>Comunicação e ajuda</Text>
              <View style={styles.list}>
                <Text style={styles.listItem}>• Mantenha o compartilhamento de localização ativo no aplicativo.</Text>
                <Text style={styles.listItem}>• Avise tutores e pessoas de confiança sobre mudanças de rota.</Text>
                <Text style={styles.listItem}>• Em situações suspeitas, busque locais movimentados e iluminados.</Text>
              </View>

              <Text style={styles.sectionTitle}>Em emergências</Text>
              <View style={styles.list}>
                <Text style={styles.listItem}>• 190 Polícia • 192 SAMU • 193 Bombeiros.</Text>
                <Text style={styles.listItem}>• Procure um ponto seguro antes de acionar ajuda.</Text>
                <Text style={styles.listItem}>• Mantenha a calma e descreva sua localização com clareza.</Text>
              </View>

              <View style={styles.footerSpace} />
            </View>
          </ScrollView>
        </ImageBackground>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    padding: 16,
  },
  pageBackground: {
    flex: 1,
    backgroundColor: NexguardColors.secondaryDark,
  },
  bgImage: {
    flex: 1,
    justifyContent: 'center',
  },
  bgImageStyle: {
    opacity: 0.15,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(26, 35, 50, 0.45)',
  },
  scrollContent: {
    padding: 16,
    alignItems: 'center',
  },
  panel: {
    width: '100%',
    maxWidth: 900,
    alignSelf: 'center',
    backgroundColor: NexguardColors.white,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: NexguardColors.secondary,
    marginBottom: 8,
  },
  lead: {
    fontSize: 18,
    lineHeight: 26,
    color: NexguardColors.gray700,
  },
  divider: {
    height: 1,
    backgroundColor: NexguardColors.gray200,
    marginVertical: 16,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: NexguardColors.text,
    marginTop: 12,
    marginBottom: 8,
  },
  paragraph: {
    fontSize: 18,
    lineHeight: 26,
    color: NexguardColors.gray700,
    marginBottom: 8,
  },
  list: {
    marginBottom: 12,
  },
  listItem: {
    fontSize: 18,
    lineHeight: 26,
    color: NexguardColors.gray700,
    marginBottom: 6,
  },
  footerSpace: {
    height: 24,
  },
});
