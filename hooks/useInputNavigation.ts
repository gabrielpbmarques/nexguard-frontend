import { ComponentRef, RefObject, useCallback, useRef } from 'react';
import { ScrollView, TextInput, findNodeHandle } from 'react-native';

export interface InputRef {
  focus: () => void;
  blur: () => void;
}

type TextInputRef = ComponentRef<typeof TextInput>;
type ScrollViewRef = ComponentRef<typeof ScrollView>;

export const useInputNavigation = () => {
  const inputRefs = useRef<{ [key: string]: RefObject<TextInputRef | null> }>({});
  const scrollViewRef = useRef<ScrollViewRef | null>(null);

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

  // Configurar referência para o ScrollView
  const setScrollViewRef = useCallback((ref: ScrollViewRef | null) => {
    scrollViewRef.current = ref;
  }, []);

  // Ajustar o scroll para garantir que o input esteja visível
  const adjustScrollForInput = useCallback((fieldName: string, extraOffset: number = 150) => {
    const inputRef = inputRefs.current[fieldName];
    if (inputRef?.current && scrollViewRef.current) {
      // Pequeno atraso para garantir que o teclado esteja visível
      setTimeout(() => {
        const node = findNodeHandle(inputRef.current);
        if (node) {
          // Usar scrollResponderScrollNativeHandleToKeyboard para ajustar o scroll
          // considerando o teclado e o footer
          scrollViewRef.current?.scrollResponderScrollNativeHandleToKeyboard(
            node,
            extraOffset,
            true
          );
        }
      }, 150);
    }
  }, []);
  
  // Função para ajustar o scroll quando o usuário muda de etapa
  const adjustScrollForStep = useCallback((targetFieldName?: string) => {
    if (scrollViewRef.current) {
      // Adicionar um pequeno delay para garantir que a UI foi atualizada
      setTimeout(() => {
        if (targetFieldName) {
          // Se um campo específico foi fornecido, ajustar scroll para ele
          adjustScrollForInput(targetFieldName);
        } else {
          // Scroll para o topo da nova etapa
          scrollViewRef.current?.scrollTo({
            y: 80,
            animated: true
          });
        }
      }, 100);
    }
  }, [adjustScrollForInput]);

  // Focus on the next input field in the sequence
  const focusNextInput = useCallback((currentField: string, nextField?: string) => {
    if (nextField) {
      setTimeout(() => {
        focusInput(nextField);
        adjustScrollForInput(nextField);
      }, 100);
    }
  }, [focusInput, adjustScrollForInput]);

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
    setScrollViewRef,
    adjustScrollForInput,
    adjustScrollForStep,
  };
};
