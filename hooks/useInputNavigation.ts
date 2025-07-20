import { useRef, useCallback, RefObject } from 'react';
import { TextInput } from 'react-native';

export interface InputRef {
  focus: () => void;
  blur: () => void;
}

export const useInputNavigation = () => {
  const inputRefs = useRef<{ [key: string]: RefObject<TextInput | null> }>({});

  // Create a ref for an input field
  const createInputRef = useCallback((fieldName: string) => {
    if (!inputRefs.current[fieldName]) {
      inputRefs.current[fieldName] = { current: null };
    }
    return inputRefs.current[fieldName];
  }, []);

  // Focus on a specific input field
  const focusInput = useCallback((fieldName: string) => {
    const inputRef = inputRefs.current[fieldName];
    if (inputRef?.current) {
      inputRef.current.focus();
    }
  }, []);

  // Focus on the next input field in the sequence
  const focusNextInput = useCallback((currentField: string, nextField?: string) => {
    if (nextField) {
      setTimeout(() => {
        focusInput(nextField);
      }, 100);
    }
  }, [focusInput]);

  // Handle submit editing (when user presses "next" or "done" on keyboard)
  const handleSubmitEditing = useCallback((currentField: string, nextField?: string) => {
    return () => {
      focusNextInput(currentField, nextField);
    };
  }, [focusNextInput]);

  // Get return key type based on whether there's a next field
  const getReturnKeyType = useCallback((nextField?: string) => {
    return nextField ? 'next' : 'done';
  }, []);

  return {
    createInputRef,
    focusInput,
    focusNextInput,
    handleSubmitEditing,
    getReturnKeyType,
  };
};
