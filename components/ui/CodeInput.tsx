import React, { useRef, useState } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  ViewStyle,
  TouchableOpacity,
} from 'react-native';
import { NexguardColors } from '../../constants/Colors';

interface CodeInputProps {
  length: number;
  value: string;
  onChangeText: (text: string) => void;
  style?: ViewStyle;
  disabled?: boolean;
}

export const CodeInput: React.FC<CodeInputProps> = ({
  length,
  value,
  onChangeText,
  style,
  disabled = false,
}) => {
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const inputRefs = useRef<(TextInput | null)[]>([]);

  // Manipula input dos campos individuais
  const handleChangeText = (text: string, index: number) => {
    // Se o texto tem mais de 1 caractere, é preenchimento automático
    if (text.length > 1) {
      const digits = text.replace(/\D/g, '').slice(0, length);
      onChangeText(digits);
      
      // Blur do campo atual para remover foco após preenchimento completo
      if (digits.length === length) {
        inputRefs.current[index]?.blur();
      }
      return;
    }

    // Comportamento normal para digitação manual
    const newValue = value.split('');
    newValue[index] = text;
    
    const updatedValue = newValue.join('').slice(0, length);
    onChangeText(updatedValue);

    if (text && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };



  // Foca em um campo específico
  const handleFieldPress = (index: number) => {
    if (!disabled) {
      // Se o campo já tem valor, seleciona o texto para substituição
      if (value[index]) {
        setTimeout(() => {
          inputRefs.current[index]?.setSelection(0, 1);
        }, 10);
      }
      inputRefs.current[index]?.focus();
      setFocusedIndex(index);
    }
  };

  const handleKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !value[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleFocus = (index: number) => {
    setFocusedIndex(index);
  };

  const handleBlur = () => {
    setFocusedIndex(null);
  };

  return (
    <View style={[styles.container, style]}>
      {/* Campos visuais */}
      {Array.from({ length }, (_, index) => (
        <TouchableOpacity
          key={index}
          style={[
            styles.input,
            focusedIndex === index && styles.inputFocused,
            value[index] && styles.inputFilled,
          ]}
          onPress={() => handleFieldPress(index)}
        >
          <TextInput
            ref={(ref) => {
              inputRefs.current[index] = ref;
            }}
            style={styles.inputText}
            value={value[index] || ''}
            onChangeText={(text) => handleChangeText(text, index)}
            onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, index)}
            onFocus={() => handleFocus(index)}
            onBlur={handleBlur}
            keyboardType="numeric"
            maxLength={length} // Permite código completo
            selectTextOnFocus
            editable={!disabled}
            autoComplete="sms-otp"
            textContentType="oneTimeCode"
          />
        </TouchableOpacity>
      ))}
    </View>
  );
};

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
    fontSize: 20,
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
