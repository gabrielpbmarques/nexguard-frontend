/**
 * NotificationContext - Gerenciamento de estado das notificações
 * Integrado com AuthContext para registro automático
 */

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { notificationService, NotificationPermissionStatus } from '../services/NotificationService';
import { useAuth } from './AuthContext';

interface NotificationContextData {
  // Estados
  isRegistered: boolean;
  pushToken: string | null;
  deviceId: string | null;
  permissions: NotificationPermissionStatus | null;
  
  // Loading states
  isRequestingPermissions: boolean;
  isRegistering: boolean;
  isUnregistering: boolean;
  isSendingTest: boolean;
  isClearingBadge: boolean;
  
  // Ações
  requestPermissions: () => Promise<NotificationPermissionStatus>;
  registerDevice: () => Promise<boolean>;
  unregisterDevice: () => Promise<void>;
  sendTestNotification: () => Promise<void>;
  sendTestInteractiveNotification: () => Promise<void>;
  clearBadge: () => Promise<void>;
  refreshStatus: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextData>({} as NotificationContextData);

interface NotificationProviderProps {
  children: React.ReactNode;
}

export const NotificationProvider: React.FC<NotificationProviderProps> = ({ children }) => {
  // Estados
  const [isRegistered, setIsRegistered] = useState(false);
  const [pushToken, setPushToken] = useState<string | null>(null);
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [permissions, setPermissions] = useState<NotificationPermissionStatus | null>(null);
  
  // Loading states
  const [isRequestingPermissions, setIsRequestingPermissions] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [isUnregistering, setIsUnregistering] = useState(false);
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [isClearingBadge, setIsClearingBadge] = useState(false);

  // Auth context
  const { user, isAuthenticated } = useAuth();

  /**
   * Atualiza status do serviço
   */
  const refreshStatus = useCallback(async () => {
    try {
      const [currentPermissions, currentToken, currentDeviceId] = await Promise.all([
        notificationService.getPermissionStatus(),
        Promise.resolve(notificationService.getPushToken()),
        Promise.resolve(notificationService.getDeviceId()),
      ]);

      setPermissions(currentPermissions);
      setPushToken(currentToken);
      setDeviceId(currentDeviceId);
      setIsRegistered(!!currentToken && !!currentDeviceId);

      console.log('🔄 Status das notificações atualizado:', {
        permissions: currentPermissions.granted,
        token: !!currentToken,
        deviceId: !!currentDeviceId,
      });
    } catch (error) {
      console.error('❌ Erro ao atualizar status das notificações:', error);
    }
  }, []);

  /**
   * Solicita permissões de notificação
   */
  const requestPermissions = useCallback(async (): Promise<NotificationPermissionStatus> => {
    setIsRequestingPermissions(true);
    
    try {
      console.log('🔐 Solicitando permissões de notificação...');
      const result = await notificationService.requestPermissions();
      
      setPermissions(result);
      console.log(`✅ Permissões ${result.granted ? 'concedidas' : 'negadas'}`);
      
      return result;
    } catch (error) {
      console.error('❌ Erro ao solicitar permissões:', error);
      const errorResult: NotificationPermissionStatus = {
        granted: false,
        canAskAgain: true,
        status: 'undetermined' as any,
      };
      setPermissions(errorResult);
      return errorResult;
    } finally {
      setIsRequestingPermissions(false);
    }
  }, []);

  /**
   * Registra dispositivo para push notifications
   */
  const registerDevice = useCallback(async (): Promise<boolean> => {
    if (!isAuthenticated) {
      console.warn('⚠️ Usuário não autenticado - não é possível registrar notificações');
      return false;
    }

    setIsRegistering(true);
    
    try {
      console.log('📱 Registrando dispositivo para notificações...');
      const token = await notificationService.registerForPushNotifications();
      
      if (token) {
        await refreshStatus();
        console.log('✅ Dispositivo registrado com sucesso');
        return true;
      } else {
        console.warn('⚠️ Falha ao obter push token');
        return false;
      }
    } catch (error) {
      console.error('❌ Erro ao registrar dispositivo:', error);
      return false;
    } finally {
      setIsRegistering(false);
    }
  }, [isAuthenticated, refreshStatus]);

  /**
   * Remove registro do dispositivo
   */
  const unregisterDevice = useCallback(async () => {
    setIsUnregistering(true);
    
    try {
      console.log('🗑️ Removendo registro do dispositivo...');
      await notificationService.unregisterFromPushNotifications();
      await refreshStatus();
      console.log('✅ Registro removido com sucesso');
    } catch (error) {
      console.error('❌ Erro ao remover registro:', error);
    } finally {
      setIsUnregistering(false);
    }
  }, [refreshStatus]);

  /**
   * Envia notificação de teste
   */
  const sendTestNotification = useCallback(async () => {
    setIsSendingTest(true);
    
    try {
      console.log('🧪 Enviando notificação de teste...');
      await notificationService.sendLocalNotification({
        type: 'general',
        title: 'Nexguard - Teste',
        body: 'Suas notificações estão funcionando perfeitamente! 🎉',
        data: { test: true },
      });
      console.log('✅ Notificação de teste enviada');
    } catch (error) {
      console.error('❌ Erro ao enviar notificação de teste:', error);
    } finally {
      setIsSendingTest(false);
    }
  }, []);

  /**
   * Envia notificação interativa de teste
   */
  const sendTestInteractiveNotification = useCallback(async () => {
    setIsSendingTest(true);
    
    try {
      console.log('🧪 Enviando notificação interativa de teste...');
      await notificationService.sendTestInteractiveNotification();
      console.log('✅ Notificação interativa de teste enviada');
    } catch (error) {
      console.error('❌ Erro ao enviar notificação interativa de teste:', error);
    } finally {
      setIsSendingTest(false);
    }
  }, []);

  /**
   * Limpa badge de notificações
   */
  const clearBadge = useCallback(async () => {
    setIsClearingBadge(true);
    
    try {
      await notificationService.clearBadge();
      console.log('✅ Badge limpo');
    } catch (error) {
      console.error('❌ Erro ao limpar badge:', error);
    } finally {
      setIsClearingBadge(false);
    }
  }, []);



  /**
   * Auto-registro quando usuário faz login
   */
  useEffect(() => {
    const handleAutoRegistration = async () => {
      if (isAuthenticated && user && !isRegistered) {
        console.log('🔄 Usuário logado - verificando registro de notificações...');
        
        // Verificar se já tem token salvo
        const existingToken = notificationService.getPushToken();
        
        if (!existingToken) {
          console.log('📱 Registrando automaticamente para notificações...');
          await registerDevice();
        } else {
          console.log('✅ Push token já existe - atualizando status');
          await refreshStatus();
        }
      }
    };

    handleAutoRegistration();
  }, [isAuthenticated, user, isRegistered, registerDevice, refreshStatus]);

  /**
   * Limpa badge quando app volta para foreground
   */
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active' && isRegistered) {
        console.log('📱 App voltou para foreground - limpando badge');
        clearBadge();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    
    return () => {
      subscription?.remove();
    };
  }, [isRegistered, clearBadge]);

  /**
   * Inicialização do contexto
   */
  useEffect(() => {
    const initializeContext = async () => {
      console.log('🔔 Inicializando NotificationContext...');
      await refreshStatus();
    };

    initializeContext();
  }, [refreshStatus]);

  const contextValue: NotificationContextData = {
    // Estados
    isRegistered,
    pushToken,
    deviceId,
    permissions,
    
    // Loading states
    isRequestingPermissions,
    isRegistering,
    isUnregistering,
    isSendingTest,
    isClearingBadge,
    
    // Ações
    requestPermissions,
    registerDevice,
    unregisterDevice,
    sendTestNotification,
    sendTestInteractiveNotification,
    clearBadge,
    refreshStatus,
  };

  return (
    <NotificationContext.Provider value={contextValue}>
      {children}
    </NotificationContext.Provider>
  );
};

/**
 * Hook para usar o contexto de notificações
 */
export const useNotifications = (): NotificationContextData => {
  const context = useContext(NotificationContext);
  
  if (!context) {
    throw new Error('useNotifications deve ser usado dentro de um NotificationProvider');
  }
  
  return context;
};
