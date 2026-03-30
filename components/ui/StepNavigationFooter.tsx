import { NexguardColors } from '@/constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
    Platform,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from './Button';

interface StepNavigationFooterProps {
  currentStep: number;
  totalSteps: number;
  onNext: () => void;
  onBack: () => void;
  nextLabel?: string;
  loading?: boolean;
  disabled?: boolean;
}

export const StepNavigationFooter: React.FC<StepNavigationFooterProps> = ({
  currentStep,
  totalSteps,
  onNext,
  onBack,
  nextLabel = 'Próximo',
  loading = false,
  disabled = false,
}) => {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        { paddingBottom: Math.max(insets.bottom, 16) + 8 },
      ]}
    >
      <Button
        title={nextLabel}
        onPress={onNext}
        variant="primary"
        size="large"
        gradient
        fullWidth
        icon="chevron-right"
        iconPosition="right"
        loading={loading}
        disabled={disabled}
        style={styles.nextButton}
        textStyle={styles.nextButtonText}
      />

      <View style={styles.bottomRow}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={onBack}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons
            name="chevron-back"
            size={16}
            color={NexguardColors.secondary}
          />
          <Text style={styles.backButtonText}>VOLTAR</Text>
        </TouchableOpacity>

        <View style={styles.dotsContainer}>
          {Array.from({ length: totalSteps }, (_, i) => i + 1).map((step) => (
            <View
              key={step}
              style={[
                styles.dot,
                step === currentStep && styles.dotActive,
              ]}
            />
          ))}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: NexguardColors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 24,
    ...Platform.select({
      ios: {
        shadowColor: NexguardColors.secondary,
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.06,
        shadowRadius: 24,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  nextButton: {
    borderRadius: 16,
    minHeight: 60,
  },
  nextButtonText: {
    fontWeight: '800',
    fontSize: 18,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 8,
    marginTop: 16,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 8,
    borderRadius: 8,
  },
  backButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: NexguardColors.secondary,
    letterSpacing: 1.5,
  },
  dotsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: NexguardColors.outline_variant,
  },
  dotActive: {
    width: 16,
    height: 6,
    borderRadius: 3,
    backgroundColor: NexguardColors.primary,
  },
});
