/**
 * API Service for Nexguard App
 * Centralized HTTP client for communicating with Rota Segura Brasil API
 */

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
  LoginDto,
  NearbyAlert,
  RegisterDeviceDto,
  RegisterDeviceResponse,
  RegisterEstablishmentDto,
  RegisterPushNotificationDto,
  RegisterResponse,
  RemoveTutorDto,
  RespondTutorInviteDto,
  SignUpDto,
  TutoradosResponse,
  TutorsResponse,
  UpdateUserLocationDto
} from '../types/api';

// API Configuration
const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || (
  __DEV__ 
    ? 'http://localhost:3000/api' // Development fallback
    : 'https://your-production-api.com/api' // Production fallback
);

// Timeout configuration for network requests
const REQUEST_TIMEOUT = 10000; // 10 seconds

class ApiService {
  private baseURL: string;
  private token: string | null = null;

  constructor(baseURL: string = API_BASE_URL) {
    this.baseURL = baseURL;
    
    // Log da configuração da API em desenvolvimento
    if (__DEV__) {
      console.log('🔗 API Base URL:', this.baseURL);
    }
  }

  // Set authentication token
  setAuthToken(token: string) {
    this.token = token;
  }

  // Clear authentication token
  clearAuthToken() {
    this.token = null;
  }

  // Check if user is authenticated
  isAuthenticated(): boolean {
    return !!this.token;
  }

  // Generic HTTP request method
  private async request<T>(
    endpoint: string, 
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const url = `${this.baseURL}${endpoint}`;
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    // Add authorization header if token exists
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    try {
      // Log da requisição em desenvolvimento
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

      // Log da resposta em desenvolvimento
      if (__DEV__) {
        console.log(`✅ Response ${response.status}:`, data);
      }

      if (!response.ok) {
        throw new Error(data.message || `HTTP error! status: ${response.status}`);
      }

      return data;
    } catch (error) {
      if (__DEV__) {
        console.error('❌ API Request Error:', error);
        console.error('URL:', url);
        console.error('Options:', options);
      }
      
      // Melhorar mensagem de erro para o usuário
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

  // GET request
  private async get<T>(endpoint: string): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: 'GET' });
  }

  // POST request
  private async post<T>(endpoint: string, data?: any): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  // PUT request
  private async put<T>(endpoint: string, data?: any): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  // DELETE request
  private async delete<T>(endpoint: string, data?: any): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'DELETE',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  // Authentication Methods
  async login(credentials: LoginDto): Promise<AuthResponse> {
    const response = await this.post<any>('/auth/login', credentials);

    console.log(response);
    
    // A API retorna os dados diretamente na resposta
    // Estrutura real: { token, user, expiresAt }
    const loginData = response.data || response; // Fallback para diferentes estruturas
    
    if (loginData.token) {
      this.setAuthToken(loginData.token);
    }
    
    // Adaptar para o formato esperado pelo cliente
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
    
    // A API retorna um objeto simples com message
    // Estrutura real: { message: "Registration successful..." }
    const registerData = response.data || response;
    
    // Adaptar para o formato esperado pelo cliente
    return {
      status: 200,
      message: registerData.message || 'Cadastro realizado com sucesso',
      data: {
        message: registerData.message || 'Cadastro realizado com sucesso'
      }
    } as RegisterResponse;
  }

  async registerDevice(deviceData: RegisterDeviceDto): Promise<RegisterDeviceResponse> {
    // Obter userId do token atual
    if (!this.token) {
      throw new Error('Token de autenticação não encontrado');
    }
    
    // Decodificar o token para obter o userId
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
    // If you have a logout endpoint on the server, call it here
    // await this.post('/auth/logout');
  }

  // Alert Methods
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

  async getNearbyAlerts(): Promise<ApiResponse<NearbyAlert[]>> {
    return this.get<NearbyAlert[]>('/alert/nearby');
  }

  // User Methods
  async updateUserLocation(locationData: UpdateUserLocationDto): Promise<ApiResponse> {
    return this.post('/user/update-location', locationData);
  }

  async registerPushNotification(notificationData: RegisterPushNotificationDto): Promise<ApiResponse> {
    return this.post('/user/devices/push-token', notificationData);
  }

  async unregisterPushNotification(deviceId: string): Promise<ApiResponse> {
    return this.delete(`/user/devices/${deviceId}/push-token`);
  }

  async createUserDevice(deviceData: CreateUserDeviceDto): Promise<ApiResponse> {
    return this.post('/user/devices', deviceData);
  }

  async checkDeviceStatus(deviceData: CheckDeviceStatusDto): Promise<ApiResponse<DeviceStatusResponse>> {
    return this.post('/user/device/status', deviceData);
  }

  // SMS Methods
  async sendSms(phone: string, userId?: string): Promise<ApiResponse> {
    return this.post('/auth/send-sms', { phone, userId });
  }

  async verifySms(phone: string, code: string): Promise<ApiResponse> {
    return this.post('/auth/verify-sms', { phone, code });
  }

  // Tutor Methods
  async addTutor(tutorData: AddTutorDto): Promise<ApiResponse> {
    return this.post('/user/add-tutor', tutorData);
  }

  async getTutors(): Promise<TutorsResponse> {
    const response = await this.get<TutorsResponse>('/user/tutors');
    console.log('🔍 Debug getTutors response:', response);
    
    // Se a resposta já é o objeto direto (sem wrapper .data)
    if (response && typeof response === 'object' && 'tutors' in response) {
      return response as unknown as TutorsResponse;
    }
    
    // Se tem wrapper .data
    if (response.data) {
      return response.data as TutorsResponse;
    }
    
    // Fallback
    throw new Error('Resposta inválida da API de tutores');
  }

  async respondToTutorInvite(inviteData: RespondTutorInviteDto): Promise<ApiResponse> {
    return this.post('/user/respond-tutor-invite', inviteData);
  }

  async removeTutor(tutorData: RemoveTutorDto): Promise<ApiResponse> {
    return this.delete('/user/tutor', tutorData);
  }

  // Tutorados Methods
  async getTutorados(): Promise<TutoradosResponse> {
    const response = await this.get<TutoradosResponse>('/user/tutorados');
    console.log('🔍 Debug getTutorados response:', response);
    
    // Se a resposta já é o objeto direto (sem wrapper .data)
    if (response && typeof response === 'object' && 'tutorados' in response) {
      return response as unknown as TutoradosResponse;
    }
    
    // Se tem wrapper .data
    if (response.data) {
      return response.data as TutoradosResponse;
    }
    
    // Fallback
    throw new Error('Resposta inválida da API de tutorados');
  }

  // Establishment Methods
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

  // Notification Methods
  async sendNotificationResponse(responseData: {
    userId: string;
    alertId: string;
    actionIdentifier: 'YES' | 'NO';
    userText?: string;
    notificationData?: any;
  }): Promise<ApiResponse> {
    return this.post('/notification/follow-up', responseData);
  }
  
  // Health check
  async healthCheck(): Promise<ApiResponse> {
    return this.get('/health');
  }
}

// Export singleton instance
export const apiService = new ApiService();
export default apiService;
