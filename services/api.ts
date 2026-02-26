/**
 * API Service for Nexguard App
 * Centralized HTTP client for communicating with Rota Segura Brasil API
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import {
  AddTutorDto,
  Alert,
  ApiResponse,
  AuthResponse,
  CheckDeviceStatusDto,
  CreateAlertDto,
  CreateUserDeviceDto,
  DeviceStatusResponse,
  ListAlertsDto,
  ListPilgrimagesResponse,
  LoginDto,
  NearbyAlert,
  RegisterDeviceDto,
  RegisterDeviceResponse,
  RegisterEstablishmentDto,
  RegisterResponse,
  RemoveTutorDto,
  RespondTutorInviteDto,
  Route,
  RouteWithCheckpoints,
  SignUpDto,
  TutoradosResponse,
  TutorsResponse,
  UpdateUserLocationDto,
  ValidateTokenResponse
} from '../types/api';

function getApiBaseUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (envUrl) {
    // Replace localhost with 10.0.2.2 for Android emulator
    if (__DEV__ && Platform.OS === 'android') {
      return envUrl.replace('localhost', '10.0.2.2');
    }
    return envUrl;
  }
  return __DEV__ 
    ? 'http://localhost:4000/api' 
    : 'https://your-production-api.com/api';
}

const API_BASE_URL = getApiBaseUrl();

const STORAGE_KEYS = {
  TOKEN: '@nexguard:token',
  USER: '@nexguard:user',
};

class ApiService {
  private baseURL: string;
  private token: string | null = null;

  constructor(baseURL: string = API_BASE_URL) {
    this.baseURL = baseURL;
    
    if (__DEV__) {
      console.log('🔗 API Base URL:', this.baseURL);
    }
  }

  setAuthToken(token: string) {
    this.token = token;
  }

  clearAuthToken() {
    this.token = null;
  }

  isAuthenticated(): boolean {
    return !!this.token;
  }

  async isAuthenticatedWithStorage(): Promise<boolean> {
    try {
      if (!this.token) {
        return false;
      }

      const [storedToken, storedUser] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.TOKEN),
        AsyncStorage.getItem(STORAGE_KEYS.USER),
      ]);

      const hasValidToken = storedToken && storedToken === this.token;
      const hasValidUser = storedUser && JSON.parse(storedUser);
      
      if (!hasValidToken || !hasValidUser) {
        return false;
      }

      try {
        const response = await this.get<ValidateTokenResponse>('/auth/validate');
        const validateData = response.data || (response as any);
        const isBackendValid = validateData?.valid === true;
        
        if (__DEV__) {
          console.log('🔐 Validação de autenticação:', {
            hasToken: !!this.token,
            hasStoredToken: !!storedToken,
            tokensMatch: storedToken === this.token,
            hasStoredUser: !!hasValidUser,
            backendValid: isBackendValid,
            isValid: isBackendValid
          });
        }
        
        if (!isBackendValid) {
          await this.clearAuthData();
          return false;
        }
        
        return true;
      } catch (error: any) {
        await this.clearAuthData();
        return false;
      }
    } catch (error: any) {
      console.error('❌ Erro ao validar autenticação:', error);
      return false;
    }
  }

  private async clearAuthData(): Promise<void> {
    try {
      await Promise.all([
        AsyncStorage.removeItem(STORAGE_KEYS.TOKEN),
        AsyncStorage.removeItem(STORAGE_KEYS.USER),
      ]);
      this.token = null;
    } catch (error: any) {
      console.error('❌ Erro ao limpar dados de autenticação:', error);
    }
  }

  private async request<T>(
    endpoint: string, 
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const url = `${this.baseURL}${endpoint}`;
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    try {
      const requiresAuth = this.token && !endpoint.includes('/auth/') && !endpoint.includes('/register');
      if (requiresAuth) {
        const isValidAuth = await this.isAuthenticatedWithStorage();
        if (!isValidAuth) {
          console.warn('⚠️ Token inválido ou dados de usuário ausentes');
          throw new Error('Sessão inválida - faça login novamente');
        }
      }

      if (__DEV__) {
        console.log(`🚀 ${options.method || 'GET'} ${url}`);
        if (options.body && typeof options.body === 'string') {
          try {
            console.log('📝 Request Body:', JSON.parse(options.body));
          } catch {
            console.log('📝 Request Body:', options.body);
          }
        }
      }

      const response = await fetch(url, {
        ...options,
        headers,
      });

      let data;
      const contentType = response.headers.get('content-type');
      
      if (contentType && contentType.includes('application/json')) {
        try {
          data = await response.json();
        } catch (jsonError) {
          const text = await response.text();
          throw new Error(`Erro ao processar resposta JSON: ${text}`);
        }
      } else {
        const text = await response.text();
        data = { message: text };
      }

      if (__DEV__) {
        console.log(`✅ Response ${response.status}:`, data);
      }

      if (!response.ok) {
        throw new Error(data.message || `HTTP error! status: ${response.status}`);
      }

      return data;
    } catch (error: any) {
      if (__DEV__) {
        console.error('❌ API Request Error:', error);
        console.error('URL:', url);
        console.error('Options:', options);
      }
      
      if (error instanceof Error) {
        if (error.message.includes('JSON Parse error') || error.message.includes('Unexpected token')) {
          throw new Error('Erro de comunicação com o servidor. Tente novamente.');
        }
        if (error.message.includes('Network request failed') || error.message.includes('fetch')) {
          throw new Error('Erro de conexão. Verifique sua internet.');
        }
      }
      
      throw error;
    }
  }

  private async get<T>(endpoint: string): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: 'GET' });
  }
  private async post<T>(endpoint: string, data?: any): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  private async put<T>(endpoint: string, data?: any): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  private async patch<T>(endpoint: string, data?: any): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  private async delete<T>(endpoint: string, data?: any): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'DELETE',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async login(credentials: LoginDto): Promise<AuthResponse> {
    const response = await this.post<any>('/auth/login', credentials);

    const loginData = response.data || response; 
    
    if (loginData.token) {
      this.setAuthToken(loginData.token);
    }
    
    return {
      status: 200,
      message: 'Login realizado com sucesso',
      data: {
        token: loginData.token,
        user: loginData.user,
        has_to_create_device: loginData.has_to_create_device
      }
    } as AuthResponse;
  }

  async register(userData: SignUpDto): Promise<RegisterResponse> {
    const response = await this.post<any>('/sign-up', userData);
    
    const registerData = response.data || response;
    
    return {
      status: 200,
      message: registerData.message || 'Cadastro realizado com sucesso',
      data: {
        message: registerData.message || 'Cadastro realizado com sucesso',
        user: {
          id: registerData.user.id,
          name: registerData.user.name,
          email: registerData.user.email,
          phone: registerData.user.phone,
          role: registerData.user.role,
          status: registerData.user.status,
        }
      }
    } as RegisterResponse;
  }

  async registerDevice(deviceData: RegisterDeviceDto): Promise<RegisterDeviceResponse> {
    if (!this.token) {
      throw new Error('Token de autenticação não encontrado');
    }
    
    const tokenPayload = JSON.parse(atob(this.token.split('.')[1]));
    const userId = tokenPayload.sub;
    
    const payload = {
      userId,
      deviceFingerprint: deviceData.deviceFingerprint,
      deviceType: deviceData.deviceType,
      deviceName: deviceData.deviceName,
      deviceToken: deviceData.deviceToken,
      isVirtualEnvironment: deviceData.isVirtualEnvironment,
    };

    const response = await this.post<any>('/auth/register-device', payload);
    
    const deviceResponse = response.data || response;
    
    return {
      status: 200,
      message: 'Dispositivo registrado com sucesso',
      data: {
        device: deviceResponse.device
      }
    } as RegisterDeviceResponse;
  }

  async verifyEmail(token: string): Promise<ApiResponse> {
    return this.get(`/verify-email?token=${token}`);
  }

  async logout(): Promise<void> {
    this.clearAuthToken();
  }

  async createAlert(alertData: CreateAlertDto): Promise<ApiResponse<Alert>> {
    return this.post<Alert>('/alert', alertData);
  }

  async getAlerts(filters?: ListAlertsDto): Promise<ApiResponse<Alert[]>> {
    let endpoint = '/alert';
    
    if (filters) {
      const params = new URLSearchParams();
      
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          params.append(key, value.toString());
        }
      });
      
      if (params.toString()) {
        endpoint += `?${params.toString()}`;
      }
    }
    
    return this.get<Alert[]>(endpoint);
  }

  async getAlertById(id: string): Promise<ApiResponse<Alert>> {
    return this.get<Alert>(`/alert/${id}`);
  }

  async getAlertsByTutorado(tutoradoId: string): Promise<ApiResponse<Alert[]>> {
    return this.get<Alert[]>(`/alert/by-tutorado/${tutoradoId}`);
  }

  async getNearbyAlerts(): Promise<ApiResponse<NearbyAlert[]>> {
    return this.get<NearbyAlert[]>('/alert/nearby');
  }

  async updateAlertStatus(alertId: string, status: 'em_atendimento' | 'encerrado'): Promise<ApiResponse> {
    return this.patch(`/alert/${alertId}/status`, { status });
  }

  async getMyAlerts(): Promise<ApiResponse<Alert[]>> {
    return this.get<Alert[]>('/alert/user/my-alerts');
  }

  async updateUserLocation(locationData: UpdateUserLocationDto): Promise<ApiResponse> {
    return this.post('/user/update-location', locationData);
  }

  async createUserDevice(deviceData: CreateUserDeviceDto): Promise<ApiResponse> {
    return this.post('/user/devices', deviceData);
  }

  async checkDeviceStatus(deviceData: CheckDeviceStatusDto): Promise<ApiResponse<DeviceStatusResponse>> {
    return this.post('/user/device/status', deviceData);
  }
  
  async unlinkDevice(): Promise<ApiResponse> {
    return this.delete('/user/devices/unlink');
  }

  async getRoutes(): Promise<ApiResponse<Route[]>> {
    return this.get<Route[]>('/routes');
  }

  async getRouteById(id: string): Promise<ApiResponse<RouteWithCheckpoints>> {
    return this.get<RouteWithCheckpoints>(`/routes/${id}`);
  }

  async getRouteCheckpoints(routeId: string, page = 1, limit = 500): Promise<ApiResponse<{ data: any[]; meta: { page: number; limit: number; total: number; totalPages: number } }>> {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    return this.get(`/routes/${routeId}/checkpoints?${params.toString()}`);
  }

  async getRouteShape(routeId: string, full = false): Promise<ApiResponse<{ polyline: string; bbox: [number, number, number, number] | null; points: number; simplified: boolean }>> {
    const params = new URLSearchParams();
    if (full) params.set('full', 'true');
    const qs = params.toString();
    const suffix = qs ? `?${qs}` : '';
    return this.get(`/routes/${routeId}/shape${suffix}`);
  }

  async getUserPilgrimages(): Promise<ListPilgrimagesResponse> {
    const response = await this.get<ListPilgrimagesResponse>('/pilgrimages');
    return (response as any).data || (response as any);
  }

  async getPilgrimage(id: string): Promise<any> {
    const response = await this.get<any>(`/pilgrimages/${id}`);
    return (response as any).data || (response as any);
  }

  async completePilgrimage(input: { route_id: string; distance_total_m?: number; time_total_s?: number; ended_at?: string }): Promise<ApiResponse<{ id: string }>> {
    return this.post('/pilgrimages/complete', input);
  }

  // Installations (new flow)
  async installationsRegister(input: { stable_fingerprint: string; platform: 'ios'|'android'; appVersion: string }): Promise<ApiResponse<{ installationId: string }>> {
    return this.post('/installations/register', input);
  }

  async installationsUpdatePushToken(id: string, input: { pushToken: string; provider: 'apns'|'fcm'|'expo' }): Promise<ApiResponse<{ ok: boolean }>> {
    return this.patch(`/installations/${id}/push-token`, input);
  }

  async sendSms(phone: string, userId?: string): Promise<ApiResponse> {
    return this.post('/auth/send-sms', { phone, userId });
  }

  async verifySms(phone: string, code: string, userId: string): Promise<ApiResponse> {
    return this.post('/auth/verify-sms', { phone, code, userId });
  }

  async addTutor(tutorData: AddTutorDto): Promise<ApiResponse> {
    return this.post('/user/add-tutor', tutorData);
  }

  async getTutors(): Promise<TutorsResponse> {
    const response = await this.get<TutorsResponse>('/user/tutors');
    console.log('🔍 Debug getTutors response:', response);
    
    if (response && typeof response === 'object' && 'tutors' in response) {
      return response as unknown as TutorsResponse;
    }
    
    if (response.data) {
      return response.data as TutorsResponse;
    }
    
    throw new Error('Resposta inválida da API de tutores');
  }

  async respondToTutorInvite(inviteData: RespondTutorInviteDto): Promise<ApiResponse> {
    return this.post('/user/respond-tutor-invite', inviteData);
  }

  async removeTutor(tutorData: RemoveTutorDto): Promise<ApiResponse> {
    return this.delete('/user/tutor', tutorData);
  }

  async getTutorados(): Promise<TutoradosResponse> {
    const response = await this.get<TutoradosResponse>('/user/tutorados');
    console.log('🔍 Debug getTutorados response:', response);
    
    if (response && typeof response === 'object' && 'tutorados' in response) {
      return response as unknown as TutoradosResponse;
    }
    
    if (response.data) {
      return response.data as TutoradosResponse;
    }
    
    throw new Error('Resposta inválida da API de tutorados');
  }

  async registerEstablishment(establishmentData: RegisterEstablishmentDto): Promise<ApiResponse> {
    return this.post('/establishments', establishmentData);
  }

  async getNearbyEstablishments(latitude: number, longitude: number, radius?: number): Promise<ApiResponse> {
    const params = new URLSearchParams({
      latitude: latitude.toString(),
      longitude: longitude.toString(),
    });
    
    if (radius) {
      params.append('radius', radius.toString());
    }
    
    return this.get(`/establishments/nearby?${params.toString()}`);
  }

  async sendNotificationResponse(responseData: {
    userId: string;
    alertId: string;
    actionIdentifier: 'YES' | 'NO';
    userText?: string;
    notificationData?: any;
  }): Promise<ApiResponse> {
    return this.post('/notification/follow-up', responseData);
  }
  
  async healthCheck(): Promise<ApiResponse> {
    return this.get('/health');
  }

  // Subscription
  async getSubscriptionStatus(): Promise<ApiResponse<{ subscription_status: string }>> {
    return this.get<{ subscription_status: string }>('/subscription/status');
  }

  async getNearbyAlertsCount(): Promise<ApiResponse<{ count: number }>> {
    return this.get<{ count: number }>('/alert/nearby/count');
  }
}

export const apiService = new ApiService();
export default apiService;
