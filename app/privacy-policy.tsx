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

export default function PrivacyPolicyScreen() {
  const router = useRouter();

  const handleBack = () => {
    router.back();
  };

  return (
    <ScreenContainer 
      title="Política de Privacidade" 
      onBackPress={handleBack}
      backgroundColor={NexguardColors.white}
    >
      <StatusBar style="dark" />
      
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        <Text style={styles.title}>Política de Privacidade - Nexguard</Text>
        <Text style={styles.lastUpdated}>Última atualização: 03 de agosto de 2025</Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>2.1. Controlador dos dados</Text>
          <Text style={styles.paragraph}>
            O Nexguard é o controlador das informações pessoais coletadas, nos termos da Lei Geral de Proteção de Dados (Lei nº 13.709/2018 - LGPD).
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>2.2. Dados coletados</Text>
          <Text style={styles.paragraph}>
            <Text style={styles.bold}>Dados de cadastro:</Text> nome, e-mail, telefone e outros fornecidos pelo usuário.
          </Text>
          <Text style={styles.paragraph}>
            <Text style={styles.bold}>Dados de localização:</Text> coletamos sua localização em tempo real, inclusive em segundo plano, quando autorizado.
          </Text>
          <Text style={styles.paragraph}>
            <Text style={styles.bold}>Dados de uso:</Text> registros de acesso, interações com notificações e configurações de permissões.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>2.3. Finalidade do tratamento</Text>
          <Text style={styles.paragraph}>
            Possibilitar o funcionamento do aplicativo, incluindo o compartilhamento da sua localização com tutores autorizados.
          </Text>
          <Text style={styles.paragraph}>
            Enviar alertas e notificações relacionados à sua segurança.
          </Text>
          <Text style={styles.paragraph}>
            Cumprir obrigações legais e regulatórias.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>2.4. Base legal</Text>
          <Text style={styles.paragraph}>
            O tratamento de dados pessoais é realizado com base no consentimento do usuário (art. 7º, I, da LGPD) e/ou em hipóteses legais previstas na legislação aplicável.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>2.5. Compartilhamento de dados</Text>
          <Text style={styles.paragraph}>
            Seus dados são compartilhados apenas com tutores previamente autorizados e, quando necessário, com autoridades públicas em casos de risco iminente ou por determinação legal.
          </Text>
          <Text style={styles.paragraph}>
            Não vendemos, alugamos ou comercializamos seus dados pessoais a terceiros.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>2.6. Armazenamento e segurança</Text>
          <Text style={styles.paragraph}>
            Os dados são armazenados em servidores seguros, com criptografia e políticas de acesso restrito.
          </Text>
          <Text style={styles.paragraph}>
            Manteremos seus dados apenas pelo tempo necessário ao cumprimento das finalidades descritas ou exigido por lei.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>2.7. Direitos do titular (LGPD)</Text>
          <Text style={styles.paragraph}>
            Você pode, a qualquer momento:
          </Text>
          <Text style={styles.paragraph}>
            • Solicitar acesso, correção ou exclusão de seus dados pessoais;
          </Text>
          <Text style={styles.paragraph}>
            • Revogar o consentimento concedido;
          </Text>
          <Text style={styles.paragraph}>
            • Solicitar a portabilidade de seus dados;
          </Text>
          <Text style={styles.paragraph}>
            • Obter informações sobre o compartilhamento de dados com terceiros.
          </Text>
          <Text style={styles.paragraph}>
            Para exercer seus direitos, entre em contato pelo e-mail{' '}
            <Text style={styles.email}>privacidade@nexguard.com.br</Text>.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>2.8. Exclusão de conta e dados</Text>
          <Text style={styles.paragraph}>
            O usuário poderá excluir sua conta a qualquer momento pelo aplicativo. A exclusão da conta implicará na exclusão de dados, exceto quando houver obrigação legal de guarda.
          </Text>
        </View>

        <View style={styles.contactSection}>
          <Text style={styles.contactTitle}>📧 Contato para Privacidade</Text>
          <Text style={styles.contactText}>
            Para dúvidas sobre esta política ou exercer seus direitos:
          </Text>
          <Text style={styles.email}>privacidade@nexguard.com.br</Text>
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
  bold: {
    fontWeight: '600',
    color: NexguardColors.gray700,
  },
  email: {
    color: NexguardColors.primary,
    fontWeight: '500',
  },
  contactSection: {
    backgroundColor: NexguardColors.gray100,
    borderRadius: 12,
    padding: 20,
    marginTop: 16,
    alignItems: 'center',
  },
  contactTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: NexguardColors.gray800,
    marginBottom: 8,
  },
  contactText: {
    fontSize: 16,
    color: NexguardColors.gray600,
    textAlign: 'center',
    marginBottom: 8,
  },
});
