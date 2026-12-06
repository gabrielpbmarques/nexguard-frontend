/* eslint-disable react/display-name */
import { NexguardColors } from '@/constants/Colors';
import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';

export interface CodeInputHandle {
  focus: () => void;
}

interface CodeInputProps {
  length: number;
  value: string;
  onChangeText: (text: string) => void;
  style?: ViewStyle;
  disabled?: boolean;
  autoFocus?: boolean;
}

export const CodeInput = forwardRef<CodeInputHandle, CodeInputProps>(
  ({ length, value, onChangeText, style, disabled = false, autoFocus = false }, ref) => {
    const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
    const inputRefs = useRef<(React.ComponentRef<typeof TextInput> | null)[]>([]);

    // Garante o array de refs no tamanho certo
    if (inputRefs.current.length !== length) {
      inputRefs.current = Array.from({ length }, (_, i) => inputRefs.current[i] || null);
    }

    const getFirstEmptyIndex = () => {
      for (let i = 0; i < length; i++) {
        if (!value[i]) return i;
      }
      return 0;
    };

    const focusAt = (index: number) => {
      const clamped = Math.max(0, Math.min(length - 1, index));
      inputRefs.current[clamped]?.focus();
      setFocusedIndex(clamped);
    };

    // Exposição do método imperativo
    useImperativeHandle(ref, () => ({
      focus: () => {
        if (!disabled) {
          focusAt(getFirstEmptyIndex());
        }
      },
    }));

    // Foco automático ao montar / quando autoFocus muda
    useEffect(() => {
      if (autoFocus && !disabled) {
        const t = setTimeout(() => focusAt(getFirstEmptyIndex()), 120);
        return () => clearTimeout(t);
      }
    }, [autoFocus, disabled, value]);

    // Manipula input dos campos individuais
    const handleChangeText = (text: string, index: number) => {
      // Paste/OTP: múltiplos caracteres
      if (text.length > 1) {
        const digits = text.replace(/\D/g, '').slice(0, length);
        onChangeText(digits);

        // Se completou tudo, tira o foco; senão, foca na próxima posição vazia
        if (digits.length === length) {
          inputRefs.current[index]?.blur();
          setFocusedIndex(null);
        } else {
          const nextIdx = digits.length;
          focusAt(nextIdx);
        }
        return;
      }

      // Digitação normal (1 char)
      const newValue = value.split('');
      newValue[index] = text;
      const updatedValue = newValue.join('').slice(0, length);
      onChangeText(updatedValue);

      if (text && index < length - 1) {
        inputRefs.current[index + 1]?.focus();
        setFocusedIndex(index + 1);
      }
    };

    const handleFieldPress = (index: number) => {
      if (!disabled) {
        // Se já tem valor, seleciona para substituir
        if (value[index]) {
          setTimeout(() => inputRefs.current[index]?.setSelection(0, 1), 10);
        }
        focusAt(index);
      }
    };

    const handleKeyPress = (key: string, index: number) => {
      if (key === 'Backspace' && !value[index] && index > 0) {
        inputRefs.current[index - 1]?.focus();
        setFocusedIndex(index - 1);
      }
    };

    const handleFocus = (index: number) => setFocusedIndex(index);
    const handleBlur = () => setFocusedIndex(null);

    return (
      <View style={[styles.container, style]}>
        {Array.from({ length }, (_, index) => (
          <TouchableOpacity
            key={index}
            style={[
              styles.input,
              focusedIndex === index && styles.inputFocused,
              value[index] && styles.inputFilled,
            ]}
            onPress={() => handleFieldPress(index)}
            activeOpacity={0.9}
          >
            <TextInput
              ref={(ref) => { inputRefs.current[index] = ref; }}
              style={styles.inputText}
              value={value[index] || ''}
              onChangeText={(text) => handleChangeText(text, index)}
              onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, index)}
              onFocus={() => handleFocus(index)}
              onBlur={handleBlur}
              keyboardType="number-pad"
              // maxLength permite colar o código inteiro de uma vez
              maxLength={length}
              selectTextOnFocus
              editable={!disabled}
              autoComplete="sms-otp"
              textContentType="oneTimeCode"
            />
          </TouchableOpacity>
        ))}
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    paddingHorizontal: 20,
  },
  input: {
    width: 45,
    height: 55,
    borderWidth: 2,
    borderColor: NexguardColors.gray300,
    borderRadius: 12,
    backgroundColor: NexguardColors.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  inputText: {
    textAlign: 'center',
    fontSize: 22,
    fontWeight: 'bold',
    color: NexguardColors.text,
    width: '100%',
    height: '100%',
  },
  inputFocused: {
    borderColor: NexguardColors.primary,
    backgroundColor: NexguardColors.primaryLight,
  },
  inputFilled: {
    borderColor: NexguardColors.success,
    backgroundColor: NexguardColors.white,
  },
});
