/**
 * NotificationContext - Contexto robusto para gerenciamento de notificações
 * Versão melhorada com melhor tratamento de erros e sincronização de estado
 */

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import {
  NotificationPermissionStatus,
  notificationService
} from '../services/NotificationService';
import { useAuth } from './AuthContext';

interface NotificationContextData {
  // Estados principais
  isRegistered: boolean;
  pushToken: string | null;
  deviceId: string | null;
  deviceFingerprint: string | null;
  permissions: NotificationPermissionStatus | null;
  backendSynced: boolean;
  
  // Estados de loading
  isRequestingPermissions: boolean;
  isRegistering: boolean;
  isUnregistering: boolean;
  isSendingTest: boolean;
  isClearingBadge: boolean;
  isSyncing: boolean;
  
  // Ações principais
  requestPermissions: () => Promise<NotificationPermissionStatus>;
  registerDevice: () => Promise<boolean>;
  unregisterDevice: () => Promise<void>;
  refreshStatus: () => Promise<void>;
  
  // Ações de teste e utilitários
  sendTestNotification: () => Promise<void>;
  clearBadge: () => Promise<void>;
  forceSyncWithBackend: () => Promise<boolean>;
  
  // Estado de inicialização
  isInitialized: boolean;
  initializationError: string | null;
}

const NotificationContext = createContext<NotificationContextData>({} as NotificationContextData);

interface NotificationProviderProps {
  children: React.ReactNode;
}

export const NotificationProvider: React.FC<NotificationProviderProps> = ({ children }) => {
  // Estados principais
  const [isRegistered, setIsRegistered] = useState(false);
  const [pushToken, setPushToken] = useState<string | null>(null);
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [deviceFingerprint, setDeviceFingerprint] = useState<string | null>(null);
  const [permissions, setPermissions] = useState<NotificationPermissionStatus | null>(null);
  const [backendSynced, setBackendSynced] = useState(false);
  
  // Estados de loading
  const [isRequestingPermissions, setIsRequestingPermissions] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [isUnregistering, setIsUnregistering] = useState(false);
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [isClearingBadge, setIsClearingBadge] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  
  // Estados de inicialização
  const [isInitialized, setIsInitialized] = useState(false);
  const [initializationError, setInitializationError] = useState<string | null>(null);
  
  // Estado para controlar desativação intencional
  const [userDisabledNotifications, setUserDisabledNotifications] = useState(false);

  const { user, isAuthenticated } = useAuth();

  /**
   * Atualiza o estado do contexto com base no serviço
   */
  const refreshStatus = useCallback(async () => {
    try {
      console.log('🔄 Atualizando status das notificações...');
      
      const [currentPermissions, registrationStatus] = await Promise.all([
        notificationService.getPermissionStatus(),
        notificationService.getRegistrationStatus(),
      ]);

      // Atualizar estados
      setPermissions(currentPermissions);
      setIsRegistered(registrationStatus.isRegistered);
      setPushToken(registrationStatus.pushToken);
      setDeviceId(registrationStatus.deviceId);
      setDeviceFingerprint(registrationStatus.deviceFingerprint);
      setBackendSynced(registrationStatus.backendSynced);

      console.log('✅ Status atualizado:', {
        permissions: currentPermissions.granted,
        isRegistered: registrationStatus.isRegistered,
        hasToken: !!registrationStatus.pushToken,
        backendSynced: registrationStatus.backendSynced,
      });
    } catch (error) {
      console.error('❌ Erro ao atualizar status:', error);
      setInitializationError(error instanceof Error ? error.message : 'Erro desconhecido');
    }
  }, []);

  /**
   * Solicita permissões de notificação
   */
  const requestPermissions = useCallback(async (): Promise<NotificationPermissionStatus> => {
    setIsRequestingPermissions(true);
    
    try {
      console.log('🔐 Solicitando permissões...');
      const result = await notificationService.requestPermissions();
      
      setPermissions(result);
      console.log(`${result.granted ? '✅' : '❌'} Permissões ${result.granted ? 'concedidas' : 'negadas'}`);
      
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
   * Registra o dispositivo para notificações
   */
  const registerDevice = useCallback(async (): Promise<boolean> => {
    if (!isAuthenticated) {
      console.warn('⚠️ Usuário não autenticado - não é possível registrar');
      return false;
    }

    setIsRegistering(true);
    
    try {
      console.log('📱 Registrando dispositivo...');
      const token = await notificationService.registerForPushNotifications();
      
      if (token) {
        setUserDisabledNotifications(false); // Resetar estado quando usuário ativar intencionalmente
        await refreshStatus();
        console.log('✅ Dispositivo registrado com sucesso');
        return true;
      } else {
        console.warn('⚠️ Falha ao registrar dispositivo');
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
   * Remove o registro do dispositivo
   */
  const unregisterDevice = useCallback(async () => {
    setIsUnregistering(true);
    
    try {
      console.log('🗑️ Removendo registro...');
      setUserDisabledNotifications(true); // Marcar que usuário desativou intencionalmente
      await notificationService.unregisterFromPushNotifications();
      await refreshStatus();
      console.log('✅ Registro removido com sucesso');
    } catch (error) {
      console.error('❌ Erro ao remover registro:', error);
      setUserDisabledNotifications(false); // Reverter se houver erro
      throw error; // Re-throw para que o componente possa tratar
    } finally {
      setIsUnregistering(false);
    }
  }, [refreshStatus]);

  /**
   * Força sincronização com o backend
   */
  const forceSyncWithBackend = useCallback(async (): Promise<boolean> => {
    setIsSyncing(true);
    
    try {
      console.log('🔄 Forçando sincronização com backend...');
      const success = await notificationService.forceSyncWithBackend();
      
      if (success) {
        await refreshStatus();
        console.log('✅ Sincronização concluída');
      } else {
        console.warn('⚠️ Falha na sincronização');
      }
      
      return success;
    } catch (error) {
      console.error('❌ Erro na sincronização:', error);
      return false;
    } finally {
      setIsSyncing(false);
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
      console.error('❌ Erro ao enviar teste:', error);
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
   * Inicialização do contexto
   */
  useEffect(() => {
    const initializeContext = async () => {
      try {
        console.log('🔔 Inicializando NotificationContext...');
        setInitializationError(null);
        
        // Aguardar inicialização do serviço
        await notificationService.isServiceInitialized();
        
        // Atualizar status inicial
        await refreshStatus();
        
        setIsInitialized(true);
        console.log('✅ NotificationContext inicializado');
      } catch (error) {
        console.error('❌ Erro na inicialização do contexto:', error);
        setInitializationError(error instanceof Error ? error.message : 'Erro de inicialização');
      }
    };

    initializeContext();
  }, [refreshStatus]);

  /**
   * Registro automático quando usuário faz login
   */
  useEffect(() => {
    const handleAutoRegistration = async () => {
      if (!isInitialized) return;
      
      // Não fazer auto-registro se o usuário desativou intencionalmente
      if (userDisabledNotifications) {
        console.log('⚠️ Auto-registro bloqueado - usuário desativou intencionalmente');
        return;
      }
      
      if (isAuthenticated && user && !isRegistered) {
        console.log('🔄 Usuário logado - verificando registro automático...');
        
        try {
          const registrationStatus = await notificationService.getRegistrationStatus();
          
          if (!registrationStatus.pushToken) {
            console.log('📱 Registrando automaticamente...');
            await registerDevice();
          } else if (!registrationStatus.backendSynced) {
            console.log('🔄 Token existe mas não sincronizado - forçando sync...');
            await forceSyncWithBackend();
          } else {
            console.log('✅ Registro já existe e sincronizado');
            await refreshStatus();
          }
        } catch (error) {
          console.error('❌ Erro no registro automático:', error);
        }
      }
    };

    handleAutoRegistration();
  }, [isAuthenticated, user, isRegistered, isInitialized, userDisabledNotifications, registerDevice, forceSyncWithBackend, refreshStatus]);

  /**
   * Limpar badge quando app volta para foreground
   */
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active' && isRegistered) {
        console.log('📱 App ativo - limpando badge');
        clearBadge();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    
    return () => {
      subscription?.remove();
    };
  }, [isRegistered, clearBadge]);

  /**
   * Sistema de sincronização automática e silenciosa
   * - Retry quando app volta para foreground (detecta rede)
   * - Verificação periódica mais frequente se não sincronizado
   */
  useEffect(() => {
    if (!isRegistered || !isInitialized) return;

    const handleAppStateChange = async (nextAppState: AppStateStatus) => {
      // Quando app volta para foreground, tentar sincronizar se necessário
      if (nextAppState === 'active' && !backendSynced) {
        console.log('📱 App ativo - tentando sincronização automática...');
        try {
          await forceSyncWithBackend();
        } catch (error) {
          console.log('⚠️ Sync automático falhou, tentará novamente em breve');
        }
      }
    };

    // Listener para mudanças de estado do app
    const subscription = AppState.addEventListener('change', handleAppStateChange);

    // Verificação periódica mais frequente se não sincronizado
    const interval = setInterval(async () => {
      if (AppState.currentState === 'active' && !backendSynced) {
        console.log('🔄 Verificação periódica - sync automático...');
        try {
          await forceSyncWithBackend();
        } catch (error) {
          console.log('⚠️ Sync periódico falhou, continuará tentando');
        }
      }
    }, backendSynced ? 10 * 60 * 1000 : 2 * 60 * 1000); // 10min se sincronizado, 2min se não

    return () => {
      subscription?.remove();
      clearInterval(interval);
    };
  }, [isRegistered, isInitialized, backendSynced, forceSyncWithBackend]);

  const contextValue: NotificationContextData = {
    // Estados principais
    isRegistered,
    pushToken,
    deviceId,
    deviceFingerprint,
    permissions,
    backendSynced,
    
    // Estados de loading
    isRequestingPermissions,
    isRegistering,
    isUnregistering,
    isSendingTest,
    isClearingBadge,
    isSyncing,
    
    // Ações
    requestPermissions,
    registerDevice,
    unregisterDevice,
    refreshStatus,
    sendTestNotification,
    clearBadge,
    forceSyncWithBackend,
    
    // Estado de inicialização
    isInitialized,
    initializationError,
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
    throw new Error('useNotifications deve ser usado dentro de NotificationProvider');
  }
  
  return context;
};
