import { ComponentRef, useCallback, useRef } from 'react';
import { ScrollView } from 'react-native';

interface UseMultiStepFormProps {
  totalSteps: number;
  currentStep: number;
  onStepChange?: (step: number) => void;
}

export const useMultiStepForm = ({ 
  totalSteps, 
  currentStep, 
  onStepChange 
}: UseMultiStepFormProps) => {
  const scrollViewRef = useRef<ComponentRef<typeof ScrollView>>(null);

  // Scroll to top when step changes
  const scrollToTop = useCallback(() => {
    if (scrollViewRef.current) {
      scrollViewRef.current.scrollTo({ y: 0, animated: true });
    }
  }, []);

  // Navigate to next step with scroll to top
  const goToNextStep = useCallback(() => {
    if (currentStep < totalSteps) {
      const nextStep = currentStep + 1;
      onStepChange?.(nextStep);
      // Small delay to ensure the step content is rendered before scrolling
      setTimeout(() => {
        scrollToTop();
      }, 100);
    }
  }, [currentStep, totalSteps, onStepChange, scrollToTop]);

  // Navigate to previous step with scroll to top
  const goToPreviousStep = useCallback(() => {
    if (currentStep > 1) {
      const prevStep = currentStep - 1;
      onStepChange?.(prevStep);
      setTimeout(() => {
        scrollToTop();
      }, 100);
    }
  }, [currentStep, onStepChange, scrollToTop]);

  // Navigate to specific step with scroll to top
  const goToStep = useCallback((step: number) => {
    if (step >= 1 && step <= totalSteps) {
      onStepChange?.(step);
      setTimeout(() => {
        scrollToTop();
      }, 100);
    }
  }, [totalSteps, onStepChange, scrollToTop]);

  return {
    scrollViewRef,
    scrollToTop,
    goToNextStep,
    goToPreviousStep,
    goToStep,
  };
};
