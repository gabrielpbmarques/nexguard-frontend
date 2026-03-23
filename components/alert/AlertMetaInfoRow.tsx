import { alertDetailsList } from '@/constants/AlertDetails';
import { alertTypeOptions } from '@/constants/AlertTypes';
import { NexguardColors } from '@/constants/Colors';
import { AlertDetails } from '@/types/api';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AlertAudioPlayer } from './AlertAudioPlayer';

interface AlertMetaInfoRowProps {
  createdAt?: string | Date;
  alertType?: string;
  address?: string;
  number?: string;
  city?: string;
  state?: string;
  alertDetails?: AlertDetails;
  audioUrl?: string;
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

export const AlertMetaInfoRow = React.memo(function AlertMetaInfoRow({
  alertType,
  alertDetails,
  audioUrl
}: AlertMetaInfoRowProps) {
  const activeFactors = alertDetailsList
    .filter((factor) => {
      const apiField = apiFieldByDetailKey[factor.key as keyof typeof apiFieldByDetailKey];
      return Boolean(alertDetails?.[apiField]);
    })
    .sort((a, b) => Number(b.urgent) - Number(a.urgent));

  return (
    <View style={styles.container}>
      {audioUrl ? <AlertAudioPlayer audioUrl={audioUrl} /> : null}
      <View style={styles.primaryInfoContainer}>
        <View style={styles.primaryInfoHeader}>
          <View style={styles.primaryInfoIconBadge}>
            <MaterialCommunityIcons name={alertTypeOptions.find(type => type.type === alertType)?.icon || 'alert'} size={16} color={NexguardColors.primary} />
          </View>
          <Text style={styles.sectionTitle}>Agravantes</Text>
        </View>
        <View style={styles.aggravatingContainer}>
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
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: 14,
    flexDirection: 'column',
  },
  primaryInfoContainer: {
    borderWidth: 1,
    borderColor: NexguardColors.gray300,
    borderRadius: 12,
    backgroundColor: NexguardColors.white,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 6,
  },
  primaryInfoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  primaryInfoIconBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: `${NexguardColors.primary}20`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: NexguardColors.secondary,
  },
  primaryInfoValue: {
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
