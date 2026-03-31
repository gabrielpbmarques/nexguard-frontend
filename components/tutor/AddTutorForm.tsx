import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useRef } from 'react';
import {
    ActivityIndicator,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

import { NexguardColors } from '@/constants/Colors';

interface AddTutorFormProps {
  phone: string;
  message: string;
  isSubmitting: boolean;
  onPhoneChange: (text: string) => void;
  onMessageChange: (text: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}

export const AddTutorForm: React.FC<AddTutorFormProps> = ({
  phone,
  message,
  isSubmitting,
  onPhoneChange,
  onMessageChange,
  onSubmit,
  onClose,
}) => {
  const messageInputRef = useRef<TextInput>(null);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>Adicionar Novo Tutor</Text>
          <Text style={styles.subtitle}>Convide alguém de confiança para sua rede.</Text>
        </View>
        <View style={styles.headerActions}>
          <View style={styles.iconBadge}>
            <MaterialCommunityIcons name="account-plus" size={22} color={NexguardColors.white} />
          </View>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={onClose}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Fechar formulário de adicionar tutor"
          >
            <Ionicons name="close" size={18} color={NexguardColors.on_surface_variant} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.formFieldGroup}>
        <Text style={styles.formLabel}>Telefone</Text>
        <View style={styles.inputWrapper}>
          <Ionicons name="call-outline" size={20} color={NexguardColors.gray500} style={styles.inputIcon} />
          <TextInput
            style={styles.formInput}
            value={phone}
            onChangeText={onPhoneChange}
            placeholder="(11) 99999-9999"
            placeholderTextColor={NexguardColors.outline}
            keyboardType="phone-pad"
            returnKeyType="next"
            onSubmitEditing={() => messageInputRef.current?.focus()}
            blurOnSubmit={false}
          />
        </View>
      </View>

      <View style={styles.formFieldGroup}>
        <Text style={styles.formLabel}>Mensagem de Convite</Text>
        <TextInput
          ref={messageInputRef}
          style={styles.formTextarea}
          value={message}
          onChangeText={onMessageChange}
          placeholder="Oi! Gostaria que você fosse meu tutor no NexGuard para minha segurança."
          placeholderTextColor={NexguardColors.outline}
          multiline
          numberOfLines={3}
          textAlignVertical="top"
          returnKeyType="done"
          onSubmitEditing={onSubmit}
        />
      </View>

      <TouchableOpacity
        onPress={onSubmit}
        disabled={isSubmitting}
        activeOpacity={0.85}
        style={[styles.submitButtonWrapper, isSubmitting && styles.submitButtonWrapperDisabled]}
      >
        <LinearGradient
          colors={[NexguardColors.primary, NexguardColors.primary_container]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.submitButton}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color={NexguardColors.white} />
          ) : (
            <>
              <Text style={styles.submitButtonText}>Enviar Convite</Text>
              <Ionicons name="send" size={18} color={NexguardColors.white} />
            </>
          )}
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: NexguardColors.surface_container_highest + '80',
    borderRadius: 32,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    marginBottom: 24,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: NexguardColors.primary,
  },
  subtitle: {
    fontSize: 14,
    color: NexguardColors.on_surface_variant,
    marginTop: 4,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: NexguardColors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: NexguardColors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: NexguardColors.surface_container_lowest,
    justifyContent: 'center',
    alignItems: 'center',
  },
  formFieldGroup: {
    marginBottom: 16,
    gap: 6,
  },
  formLabel: {
    fontSize: 11,
    fontWeight: 'bold',
    color: NexguardColors.gray500,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginLeft: 4,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: NexguardColors.surface_container_lowest,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  inputIcon: {
    marginLeft: 16,
  },
  formInput: {
    flex: 1,
    paddingVertical: 16,
    paddingLeft: 12,
    paddingRight: 16,
    fontSize: 16,
    fontWeight: '500',
    color: NexguardColors.on_surface,
  },
  formTextarea: {
    backgroundColor: NexguardColors.surface_container_lowest,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    fontWeight: '500',
    color: NexguardColors.on_surface,
    minHeight: 90,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  submitButtonWrapper: {
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 8,
  },
  submitButtonWrapperDisabled: {
    opacity: 0.7,
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
    borderRadius: 12,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '800',
    color: NexguardColors.white,
  },
});