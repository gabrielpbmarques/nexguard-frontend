import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { NexguardColors } from '../../constants/Colors';
import { Button } from './Button';

interface SubscriptionPaywallProps {
  /** Short headline for the paywall */
  title?: string;
  /** Descriptive text shown below the headline */
  description?: string;
  /** Optional metric to highlight (e.g. "12 ocorrências na sua região") */
  highlight?: string;
  /** Icon name for the highlight section */
  highlightIcon?: keyof typeof MaterialCommunityIcons.glyphMap;
  /** The Stripe Payment Link URL (with client_reference_id already appended) */
  paymentUrl: string;
  /** Label for the CTA button */
  ctaLabel?: string;
}

/**
 * Reusable paywall component shown when a feature requires an active subscription.
 * Opens the Stripe Payment Link in the user's default browser.
 */
export function SubscriptionPaywall({
  title = 'Recurso Premium',
  description = 'Assine o Nexguard para desbloquear este recurso e ter acesso completo.',
  highlight,
  highlightIcon = 'map-marker-radius',
  paymentUrl,
  ctaLabel = 'Assinar agora',
}: SubscriptionPaywallProps) {
  const handleSubscribe = () => {
    Linking.openURL(paymentUrl);
  };

  return (
    <View style={styles.container}>
      {/* Icon */}
      <View style={styles.iconContainer}>
        <MaterialCommunityIcons
          name="shield-lock"
          size={64}
          color={NexguardColors.primary}
        />
      </View>

      {/* Title */}
      <Text style={styles.title}>{title}</Text>

      {/* Highlight metric */}
      {!!highlight && (
        <View style={styles.highlightCard}>
          <MaterialCommunityIcons
            name={highlightIcon}
            size={28}
            color={NexguardColors.warning}
          />
          <Text style={styles.highlightText}>{highlight}</Text>
        </View>
      )}

      {/* Description */}
      <Text style={styles.description}>{description}</Text>

      {/* Benefits list */}
      <View style={styles.benefitsList}>
        <BenefitItem text="Acesso a alertas próximos detalhados" />
        <BenefitItem text="Visualização em tempo real no mapa" />
        <BenefitItem text="Notificações de novos alertas na região" />
      </View>

      {/* CTA */}
      <Button
        title={ctaLabel}
        onPress={handleSubscribe}
        fullWidth
        icon="crown"
        size="large"
        style={styles.ctaButton}
      />

      {/* Security note */}
      <View style={styles.securityNote}>
        <Ionicons name="lock-closed" size={14} color={NexguardColors.gray500} />
        <Text style={styles.securityText}>
          Pagamento seguro via Stripe. Cancele quando quiser.
        </Text>
      </View>
    </View>
  );
}

function BenefitItem({ text }: { text: string }) {
  return (
    <View style={styles.benefitItem}>
      <Ionicons
        name="checkmark-circle"
        size={20}
        color={NexguardColors.primary}
      />
      <Text style={styles.benefitText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  iconContainer: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: `${NexguardColors.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: NexguardColors.secondary,
    textAlign: 'center',
    marginBottom: 12,
  },
  highlightCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: NexguardColors.warningLight,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 12,
    marginBottom: 16,
    width: '100%',
  },
  highlightText: {
    fontSize: 16,
    fontWeight: '600',
    color: NexguardColors.secondary,
    flex: 1,
  },
  description: {
    fontSize: 16,
    color: NexguardColors.gray600,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  benefitsList: {
    width: '100%',
    marginBottom: 28,
    gap: 12,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  benefitText: {
    fontSize: 15,
    color: NexguardColors.secondary,
    flex: 1,
  },
  ctaButton: {
    marginBottom: 16,
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  securityText: {
    fontSize: 13,
    color: NexguardColors.gray500,
  },
});
