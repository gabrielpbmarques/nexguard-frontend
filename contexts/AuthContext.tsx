import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { User } from '../types/api';
import { apiService } from '../services/api';
import { locationService } from '../services/LocationService';

interface AuthContextData {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (userData: Partial<User>) => void;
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
  const [isLoading, setIsLoading] = useState(true);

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
      
      const response = await apiService.login({ email, password });
      
      if (response.data && response.data.token && response.data.user) {
        const { token: authToken, user: userData } = response.data;
        
        // Store authentication data
        await storeAuth(authToken, userData);
        
        // Update state
        setToken(authToken);
        setUser(userData);
        
        // Set token in API service
        apiService.setAuthToken(authToken);
      } else {
        throw new Error('Dados de autenticação inválidos');
      }
    } catch (error: any) {
      console.error('Login error:', error);
      throw error;
    } finally {
      setIsLoading(false);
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

  const contextValue: AuthContextData = {
    user,
    token,
    isLoading,
    isAuthenticated,
    login,
    logout,
    updateUser,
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
