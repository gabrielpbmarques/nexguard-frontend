import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { ScreenContainer } from '../components/ui/ScreenContainer';
import { NexguardColors } from '../constants/Colors';

export default function TermsOfUseScreen() {
  const router = useRouter();

  const handleBack = () => {
    router.back();
  };

  return (
    <ScreenContainer 
      title="Termos de Uso" 
      onBackPress={handleBack}
      backgroundColor={NexguardColors.white}
    >
      <StatusBar style="dark" />
      
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        <Text style={styles.title}>Termos de Uso - Nexguard</Text>
        <Text style={styles.lastUpdated}>Última atualização: 03 de agosto de 2025</Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>1.1. Aceitação dos Termos</Text>
          <Text style={styles.paragraph}>
            Ao utilizar o aplicativo Nexguard, você declara que leu, entendeu e concorda integralmente com estes Termos de Uso e com a Política de Privacidade. Caso não concorde, não utilize o aplicativo.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>1.2. Descrição do Serviço</Text>
          <Text style={styles.paragraph}>
            O Nexguard é um aplicativo de segurança pessoal que permite o monitoramento de localização em tempo real e o envio/recebimento de alertas de emergência de tutorados e tutores autorizados.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>1.3. Condições de uso</Text>
          <Text style={styles.paragraph}>
            Você deve ter pelo menos 13 anos e plena capacidade civil.
          </Text>
          <Text style={styles.paragraph}>
            O acesso ao aplicativo depende de conexão estável à internet e do correto funcionamento do dispositivo.
          </Text>
          <Text style={styles.paragraph}>
            O usuário se compromete a fornecer informações verdadeiras, completas e atualizadas.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>1.4. Obrigações do usuário</Text>
          <Text style={styles.paragraph}>
            Utilizar o aplicativo apenas para fins lícitos e pessoais.
          </Text>
          <Text style={styles.paragraph}>
            Não manipular, fraudar ou usar indevidamente os recursos de localização, nem repassar acesso indevido a terceiros.
          </Text>
          <Text style={styles.paragraph}>
            Manter as permissões necessárias (localização, notificações, etc.) ativas para funcionamento do app.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>1.5. Limitação de responsabilidade</Text>
          <Text style={styles.paragraph}>
            O Nexguard não substitui serviços oficiais de emergência (polícia, bombeiros, SAMU).
          </Text>
          <Text style={styles.paragraph}>
            Não garantimos que alertas enviados resultarão em atendimento imediato.
          </Text>
          <Text style={styles.paragraph}>
            Não nos responsabilizamos por falhas decorrentes de fatores externos, incluindo perda de sinal GPS, queda de conexão ou mau funcionamento do dispositivo.
          </Text>
          <Text style={styles.paragraph}>
            O usuário é o único responsável por compartilhar corretamente sua localização e por validar os tutores adicionados.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>1.6. Suspensão ou encerramento</Text>
          <Text style={styles.paragraph}>
            Podemos suspender ou encerrar o acesso ao aplicativo em casos de uso indevido, violação destes Termos ou quando exigido por lei.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>1.7. Alterações</Text>
          <Text style={styles.paragraph}>
            Estes Termos poderão ser alterados a qualquer momento. Notificaremos os usuários por meio do aplicativo ou e-mail cadastrado.
          </Text>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: NexguardColors.gray800,
    marginBottom: 8,
    textAlign: 'center',
  },
  lastUpdated: {
    fontSize: 16,
    color: NexguardColors.gray500,
    textAlign: 'center',
    marginBottom: 32,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: NexguardColors.gray800,
    marginBottom: 12,
  },
  paragraph: {
    fontSize: 16,
    color: NexguardColors.gray600,
    lineHeight: 20,
    marginBottom: 8,
  },
});
