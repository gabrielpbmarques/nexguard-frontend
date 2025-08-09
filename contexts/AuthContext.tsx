import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { apiService } from '../services/api';
import { deviceService } from '../services/DeviceService';
import { locationService } from '../services/LocationService';
import { User } from '../types/api';

interface AuthContextData {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  deviceStatus: any;
  showDeviceModal: boolean;
  isRegisteringDevice: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  handleDeviceAction: (action: 'link' | 'reactivate' | 'cancel') => Promise<void>;
  updateUser: (userData: Partial<User>) => void;
  isValidSession: () => boolean;
}

const AuthContext = createContext<AuthContextData>({} as AuthContextData);

interface AuthProviderProps {
  children: ReactNode;
}

// Storage keys
const STORAGE_KEYS = {
  TOKEN: '@nexguard:token',
  USER: '@nexguard:user',
};

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [deviceStatus, setDeviceStatus] = useState<any>(null);
  const [showDeviceModal, setShowDeviceModal] = useState(false);
  const [isRegisteringDevice, setIsRegisteringDevice] = useState(false);

  const isAuthenticated = !!user && !!token;

  // Load stored authentication data on app start
  useEffect(() => {
    loadStoredAuth();
  }, []);

  // Update API service token when token changes
  useEffect(() => {
    if (token) {
      apiService.setAuthToken(token);
    } else {
      apiService.clearAuthToken();
    }
  }, [token]);

  const loadStoredAuth = async () => {
    try {
      setIsLoading(true);
      
      const [storedToken, storedUser] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.TOKEN),
        AsyncStorage.getItem(STORAGE_KEYS.USER),
      ]);

      if (storedToken && storedUser) {
        const parsedUser = JSON.parse(storedUser);
        setToken(storedToken);
        setUser(parsedUser);
        apiService.setAuthToken(storedToken);
      }
    } catch (error) {
      console.error('Error loading stored auth:', error);
      // Clear potentially corrupted data
      await clearStoredAuth();
    } finally {
      setIsLoading(false);
    }
  };

  const storeAuth = async (authToken: string, userData: User) => {
    try {
      await Promise.all([
        AsyncStorage.setItem(STORAGE_KEYS.TOKEN, authToken),
        AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(userData)),
      ]);
    } catch (error) {
      console.error('Error storing auth:', error);
      throw new Error('Falha ao salvar dados de autenticação');
    }
  };

  const clearStoredAuth = async () => {
    try {
      await Promise.all([
        AsyncStorage.removeItem(STORAGE_KEYS.TOKEN),
        AsyncStorage.removeItem(STORAGE_KEYS.USER),
      ]);
    } catch (error) {
      console.error('Error clearing stored auth:', error);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      setIsLoading(true);
      
      const deviceFingerprint = await deviceService.generateFingerprint();
      
      const response = await apiService.login({ 
        email, 
        password, 
        deviceFingerprint 
      });
      
      if (response.data) {
        const { token: authToken, user: userData, has_to_create_device } = response.data;
        
        // Sempre armazenar o token e dados do usuário primeiro
        await storeAuth(authToken, userData);
        setToken(authToken);
        setUser(userData);
        apiService.setAuthToken(authToken);
        
        // Se precisa criar dispositivo, mostrar modal
        if (has_to_create_device) {
          console.log('🔄 Usuário precisa registrar dispositivo');
          
          const deviceStatus = {
            action: 'require_device_link',
            modal: {
              show: true,
              title: 'Vincular Dispositivo',
              message: 'Para sua segurança, precisamos vincular este dispositivo à sua conta.',
              primaryButton: 'Vincular Dispositivo',
              secondaryButton: 'Cancelar',
            },
            existing_devices_count: 0
          };
          
          setDeviceStatus(deviceStatus);
          setShowDeviceModal(true);
        } else {
          // Se não precisa criar dispositivo, verificar status
          try {
            const deviceStatusResponse = await apiService.checkDeviceStatus({ 
              device_fingerprint: deviceFingerprint 
            });
            
            if (deviceStatusResponse?.data) {
              const status = deviceStatusResponse.data;
              setDeviceStatus(status);
              
              if (status.modal?.show) {
                setShowDeviceModal(true);
              }
            }
          } catch (deviceError) {
            console.warn('Erro ao verificar status do dispositivo:', deviceError);
          }
        }
      } else {
        throw new Error('Dados de autenticação inválidos');
      }
    } catch (error: any) {
      console.error('❌ Erro no login:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeviceAction = async (action: 'link' | 'reactivate' | 'cancel') => {
    if (action === 'cancel') {
      setShowDeviceModal(false);
      await logout();
      return;
    }
    
    try {
      setIsRegisteringDevice(true);
      const deviceFingerprint = await deviceService.generateFingerprint();
      const isVirtual = false;
      const deviceInfo = await deviceService.getDeviceInfo();
      
      // Usar o endpoint correto para registrar dispositivo
      await apiService.registerDevice({
        deviceFingerprint: deviceFingerprint,
        deviceType: deviceInfo.platform as 'android' | 'ios' | 'web',
        deviceName: deviceInfo.model,
        isVirtualEnvironment: isVirtual
      });
      
      console.log('✅ Dispositivo registrado com sucesso');
      
      setShowDeviceModal(false);
      setDeviceStatus(null);
      
      // Redirecionar para a tela de carregamento após sucesso
      router.replace('/loading');
      
    } catch (error: any) {
      console.error('❌ Erro ao processar ação do dispositivo:', error);
      throw error;
    } finally {
      setIsRegisteringDevice(false);
    }
  };

  const logout = async () => {
    try {
      setIsLoading(true);
      
      // Stop location monitoring when user logs out
      try {
        await locationService.stopLocationMonitoring();
        console.log('🔒 Monitoramento de localização parado no logout');
      } catch (locationError) {
        console.warn('Erro ao parar monitoramento de localização:', locationError);
      }
      

      
      // Clear API service token
      apiService.clearAuthToken();
      
      // Clear stored data
      await clearStoredAuth();
      
      // Clear state
      setToken(null);
      setUser(null);
      setDeviceStatus(null);
      setShowDeviceModal(false);
      setIsRegisteringDevice(false);
      
      // Call logout endpoint if available
      try {
        await apiService.logout();
      } catch (logoutError) {
        console.warn('Logout endpoint error:', logoutError);
        // Continue with logout process even if API call fails
      }
      
    } catch (error) {
      console.error('Logout error:', error);
      // Even if logout fails, clear local data
      setToken(null);
      setUser(null);
    } finally {
      setIsLoading(false);
      
      // Redirect to login screen after state is updated
      setTimeout(() => {
        router.replace('/login');
      }, 100);
    }
  };

  const updateUser = (userData: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...userData };
      setUser(updatedUser);
      
      // Update stored user data
      AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(updatedUser))
        .catch(error => console.error('Error updating stored user:', error));
    }
  };

  const isValidSession = (): boolean => {
    return !!(token && user && isAuthenticated);
  };

  const contextValue: AuthContextData = {
    user,
    token,
    isLoading,
    isAuthenticated,
    deviceStatus,
    showDeviceModal,
    isRegisteringDevice,
    login,
    logout,
    handleDeviceAction,
    updateUser,
    isValidSession,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextData => {
  const context = useContext(AuthContext);
  
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  
  return context;
};
