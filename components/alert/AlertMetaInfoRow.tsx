import { alertDetailsList } from '@/constants/AlertDetails';
import { getAlertTypeLabel } from '@/constants/AlertTypes';
import { NexguardColors } from '@/constants/Colors';
import { AlertDetails } from '@/types/api';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface AlertMetaInfoRowProps {
  createdAt?: string | Date;
  alertType?: string;
  address?: string;
  number?: string;
  city?: string;
  state?: string;
  alertDetails?: AlertDetails;
}

const apiFieldByDetailKey = {
  hasLifeRisk: 'life_in_danger',
  hasPeopleInDanger: 'people_in_danger',
  seriousInjury: 'serious_injury',
  isCriminalPresent: 'criminal_is_present',
  hasWeapons: 'has_weapons',
  needsAmbulance: 'needs_ambulance',
  needsFireDepartment: 'needs_fire_department',
} as const;

function formatDate(value?: string | Date) {
  if (!value) {
    return '--';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '--';
  }

  return date.toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

function formatAddress(address?: string, number?: string, city?: string, state?: string) {
  const parts = [address, number, city, state].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : 'Endereco nao informado';
}

export const AlertMetaInfoRow = React.memo(function AlertMetaInfoRow({
  createdAt,
  alertType,
  address,
  number,
  city,
  state,
  alertDetails,
}: AlertMetaInfoRowProps) {
  const activeFactors = alertDetailsList
    .filter((factor) => {
      const apiField = apiFieldByDetailKey[factor.key as keyof typeof apiFieldByDetailKey];
      return Boolean(alertDetails?.[apiField]);
    })
    .sort((a, b) => Number(b.urgent) - Number(a.urgent));

  return (
    <View style={styles.container}>
      <View style={styles.addressContainer}>
        <View style={styles.addressHeader}>
          <Ionicons name="location-outline" size={18} color={NexguardColors.secondary} />
          <Text style={styles.sectionTitle}>Local da ocorrencia</Text>
        </View>
        <Text style={styles.addressValue} numberOfLines={3}>
          {formatAddress(address, number, city, state)}
        </Text>
      </View>

      <View style={styles.secondaryInfoContainer}>
        <View style={styles.secondaryInfoItem}>
          <Ionicons name="alert-circle-outline" size={16} color={NexguardColors.secondary} />
          <View style={styles.secondaryInfoTextGroup}>
            <Text style={styles.secondaryLabel}>Tipo</Text>
            <Text style={styles.secondaryValue} numberOfLines={1}>
              {getAlertTypeLabel(alertType)}
            </Text>
          </View>
        </View>

        <View style={styles.secondaryInfoItem}>
          <Ionicons name="time-outline" size={16} color={NexguardColors.secondary} />
          <View style={styles.secondaryInfoTextGroup}>
            <Text style={styles.secondaryLabel}>Registrado em</Text>
            <Text style={styles.secondaryValue} numberOfLines={1}>
              {formatDate(createdAt)}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.aggravatingContainer}>
        <View style={styles.aggravatingHeader}>
          <Ionicons name="warning-outline" size={18} color={NexguardColors.error} />
          <Text style={styles.sectionTitle}>Agravantes</Text>
        </View>

        {activeFactors.length > 0 ? (
          <View style={styles.factorsList}>
            {activeFactors.map((factor) => (
              <View
                key={factor.key}
                style={[
                  styles.factorChip,
                  {
                    borderColor: `${factor.color}66`,
                    backgroundColor: `${factor.color}1A`,
                  },
                ]}
              >
                <MaterialCommunityIcons
                  name={factor.icon}
                  size={16}
                  color={factor.color}
                />
                <Text style={[styles.factorChipText, { color: factor.color }]} numberOfLines={1}>
                  {factor.label}
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={styles.emptyFactorsText}>Nenhum agravante informado.</Text>
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: 14,
    flexDirection: 'column',
  },
  addressContainer: {
    borderWidth: 1,
    borderColor: NexguardColors.gray300,
    borderRadius: 12,
    backgroundColor: NexguardColors.white,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 6,
  },
  addressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 13,
    color: NexguardColors.gray700,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  addressValue: {
    fontSize: 18,
    lineHeight: 25,
    color: NexguardColors.secondary,
    fontWeight: '700',
  },
  secondaryInfoContainer: {
    gap: 10,
  },
  secondaryInfoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  secondaryInfoTextGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  secondaryLabel: {
    fontSize: 13,
    color: NexguardColors.gray700,
    fontWeight: '600',
  },
  secondaryValue: {
    fontSize: 14,
    color: NexguardColors.secondary,
    fontWeight: '600',
    flexShrink: 1,
  },
  aggravatingContainer: {
    gap: 8,
  },
  aggravatingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  factorsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  factorChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    maxWidth: '100%',
  },
  factorChipText: {
    fontSize: 12,
    fontWeight: '700',
    flexShrink: 1,
  },
  emptyFactorsText: {
    fontSize: 13,
    color: NexguardColors.gray700,
    fontWeight: '500',
  },
});
