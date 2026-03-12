/**
 * API Types and Interfaces for Nexguard App
 * Based on the Rota Segura Brasil API DTOs
 */

// User Types (based on user.model.ts)
export type UserRole = 'citizen' | 'security_force' | 'admin' | 'establishment' | 'security_force_central';
export type UserStatus = 'pending' | 'active' | 'inactive';
export type SubscriptionStatus = 'active' | 'inactive';
export type ReporterType = 'victim' | 'witness';

// For compatibility with SignUpDto
export enum UserType {
  CITIZEN = 'citizen',
  SECURITY_FORCE = 'security_force',
  ESTABLISHMENT = 'establishment',
  ADMIN = 'admin'
}

// Authentication DTOs
export interface LoginDto {
  email: string;
  password: string;
  deviceFingerprint?: string;
}

export interface ValidateTokenResponse {
  valid: boolean;
  user: User | null;
}

// Based on sign-up.dto.ts
export interface SignUpDto {
  name: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  document: string;
  documentType: string;
  birthDate: string; // ISO Date string
  zipCode: string;
  address: string;
  city: string;
  state: string;
  number: string;
  country: string;
}

// Based on verify-email.dto.ts
export interface VerifyEmailDto {
  token: string;
}

// User Response Types (based on user.model.ts)
export interface User {
  id: string;
  name: string;
  email: string;
  document: string;
  document_type: string;
  organization_id: string;
  birth_date: Date;
  password_hash: string;
  role: UserRole;
  phone: string;
  status: boolean;
  online_status: 'online' | 'offline';
  last_location_update?: Date | null;
  subscription_status?: SubscriptionStatus;
  has_to_create_device?: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface AuthResponse {
  status: number;
  message: string;
  data: {
    token: string;
    user: User;
    has_to_create_device?: boolean;
  };
}

export interface RegisterResponse {
  status: number;
  message: string;
  data: {
    message: string;
    user: Pick<User, 'id' | 'name' | 'email' | 'phone' | 'role' | 'status'>;
  };
}

// Alert Types (based on alert.model.ts and create-alert.dto.ts)
export type AlertStatus = 'aberto' | 'em_atendimento' | 'encerrado';

export type AlertType = 
  | 'domestic-violence'
  | 'disturbance'
  | 'illegal-event'
  | 'school-security'
  | 'crime-in-progress'
  | 'traffic-accident'
  | 'past-crime'
  | 'urgente'
  | 'unknown';

export interface AlertDetails {
  type: AlertType;
  life_in_danger?: boolean;
  people_in_danger?: boolean;
  criminal_is_present?: boolean;
  serious_injury?: boolean;
  has_weapons?: boolean;
  needs_ambulance?: boolean;
  needs_fire_department?: boolean;
  more_details?: string;
}

// Based on create-alert.dto.ts
export interface CreateAlertDto {
  latitude: number;
  longitude: number;
  status?: AlertStatus;
  alertDetails: AlertDetails;
  message?: string;
  reporterType: ReporterType;
  userId?: string;
}

// Based on alert.model.ts
export interface Alert {
  id?: string;
  user_id: string;
  user_name?: string;
  latitude: number;
  longitude: number;
  address?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  number?: string;
  country?: string;
  alert_details?: AlertDetails;
  status: AlertStatus;
  created_at?: Date | string;
  updated_at?: Date | string;
  resolved_at?: Date;
  priority?: string;
  protocol?: string;
  viewer_role?: UserRole;
}

// Based on list-alerts.dto.ts
export interface ListAlertsDto {
  street?: string;
  zip_code?: string;
  city?: string;
  number?: number;
  state?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  radius_km?: number;
  exclude_my_alerts?: boolean;
}

// Nearby Alerts (anonymized for citizens)
export interface NearbyAlert {
  id: string;
  type: AlertType;
  latitude: number;
  longitude: number;
  status: AlertStatus;
  created_at: string;
}

// Location Types (based on location.model.ts)
export type LocationType = 'igreja' | 'hotel' | 'restaurante' | 'posto_policial';

export interface Location {
  id: string;
  name: string;
  type: LocationType;
  latitude: number;
  longitude: number;
  city: string;
  state: string;
  address: string;
  country: string;
  zip_code: string;
  number: string;
  created_by: string;
  created_at: Date;
  geom?: any; // PostGIS geometry type
}

// Based on update-user-location.dto.ts
export interface UpdateUserLocationDto {
  latitude: number;
  longitude: number;
  accuracy: number;
  altitude: number;
  altitudeAccuracy: number;
  heading: number;
  speed: number;
}

// Based on register-push-notification.dto.ts
export interface RegisterPushNotificationDto {
  device_token: string;
  device_id: string; // Device fingerprint
}

// Based on create-user-device.dto.ts
export interface DeviceInfoDto {
  model: string;
  platform: string;
  os_version: string;
  app_version: string;
  build_number: string;
  timestamp: string;
  timezone: string;
  timezone_offset: string;
  locale: string;
  is_physical_device: boolean;
}

export interface CreateUserDeviceDto {
  device_fingerprint: string;
  device_info: DeviceInfoDto;
  is_virtual_environment: boolean;
  is_updating_device: boolean;
}

export interface RegisterDeviceDto {
  deviceFingerprint: string;
  deviceType: 'android' | 'ios' | 'web';
  deviceName?: string;
  deviceToken?: string;
  isVirtualEnvironment: boolean;
}

export interface RegisterDeviceResponse {
  status: number;
  message: string;
  data: {
    device: {
      id: string;
      device_fingerprint: string;
      device_type: string;
      device_name: string;
      is_active: boolean;
    };
  };
}

// Based on register-establishment.dto.ts
export interface RegisterEstablishmentDto {
  name: string;
  type: LocationType;
  city: string;
  state: string;
  address: string;
  latitude?: number;
  longitude?: number;
  street: string;
  number: string;
  complement?: string;
  zip_code: string;
  contact_phone: string;
  contact_email: string;
}

// Tutor System Types
export type TutorStatus = 'pending' | 'accepted' | 'rejected';

export interface TutorRelation {
  id: string;
  user_id: string;
  tutor_id: string;
  status: TutorStatus;
  invited_by: string;
  message?: string;
  created_at: Date;
  updated_at: Date;
  user?: User;
  tutor?: User;
}

export interface AddTutorDto {
  tutorPhone: string;
  message?: string;
}

export interface RespondTutorInviteDto {
  senderId: string;
  action: 'accept' | 'reject';
}

export interface RemoveTutorDto {
  tutorId: string;
}

export interface RemoveProtectedDto {
  userId: string;
}

export interface TutorSummary {
  id: string;
  tutor: {
    id: string;
    name: string;
    email: string;
  };
  status: string;
  addedAt: string;
}

export interface PendingInvite {
  id: string;
  tutor: {
    id: string;
    name: string;
    email: string;
  };
  message: string;
  sentAt: string;
}

export interface ReceivedInvite {
  id: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
  message: string;
  receivedAt: string;
}

export interface TutorsResponse {
  tutors: TutorSummary[];
  pendingInvites: PendingInvite[];
  summary: {
    totalTutors: number;
    pendingInvitesSent: number;
  };
}

// Tutorados System Types
export interface TutoradoLocation {
  latitude: number;
  longitude: number;
  accuracy?: number;
  updatedAt: string;
}

export interface TutoradoSummary {
  id: string;
  user: {
    id: string;
    name: string;
    email: string;
    phone?: string;
  };
  status: string;
  addedAt: string;
  lastLocation: TutoradoLocation | null;
}

export interface TutoradosResponse {
  tutorados: TutoradoSummary[];
  receivedInvites: ReceivedInvite[];
  summary: {
    totalTutorados: number;
    tutoradosWithLocation: number;
    tutoradosOffline: number;
    pendingInvitesReceived: number;
  };
}

// Device Status Types
export interface CheckDeviceStatusDto {
  device_fingerprint: string;
}

export interface DeviceStatusResponse {
  action: 'allow_login' | 'require_device_link' | 'require_device_reactivation' | 'require_device_replacement';
  modal: {
    show: boolean;
    title?: string;
    message?: string;
    primaryButton?: string;
    secondaryButton?: string;
  };
  device?: {
    id: string;
    name: string;
    last_used: string;
    is_current: boolean;
  };
  existing_devices_count: number;
}

// API Response Generic Type
export interface ApiResponse<T = any> {
  status: number;
  message: string;
  data?: T;
  error?: string;
}

// Routes Types
export interface Route {
  id: string;
  name: string;
  description?: string;
  starts_at_latitude?: number;
  starts_at_longitude?: number;
  ends_at_latitude?: number;
  ends_at_longitude?: number;
  distance?: number;
  elevation_gain_m?: number | null;
  elevation_loss_m?: number | null;
  min_elevation_m?: number | null;
  max_elevation_m?: number | null;
  offline_available?: boolean;
  offline_updated_at?: string;
}

export interface RouteCheckpoint {
  id: string;
  route_id: string;
  order: number;
  latitude: number;
  longitude: number;
  elevation?: number;
  name?: string;
}

export interface RouteWithCheckpoints extends Route {
  checkpoints: RouteCheckpoint[];
}

export type PilgrimageStatus = 'active' | 'paused' | 'completed' | 'cancelled';

export interface PilgrimageSummary {
  id: string;
  user_id: string;
  route_id: string;
  route_name: string;
  started_at: string;
  ended_at?: string;
  status: PilgrimageStatus;
  distance_total_m?: number;
  time_total_s?: number;
}

export interface ListPilgrimagesResponse {
  pilgrimages: PilgrimageSummary[];
}
