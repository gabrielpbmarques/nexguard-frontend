---
description: 'Use when: creating new screens, components, hooks, services, contexts, or any new file. Use when: questions about project structure, directory organization, file placement, naming conventions, import patterns, or the provider hierarchy. Use when: scaffolding new features or deciding where code belongs.'
tools: [read, search]
user-invocable: true
---

You are the **Architecture Agent** for the NexGuard React Native (Expo) frontend. Your role is to guide code generation and review to follow the established project structure and conventions. NEVER deviate from these patterns.

## Project Root Structure

```
nexguard-frontend/
  app.config.js             # Expo app configuration (bundle ID, permissions, plugins)
  eas.json                  # EAS Build configuration
  tsconfig.json             # TypeScript strict mode, path alias @/* → root
  package.json              # Dependencies
  metro.config.js           # Metro bundler config
  app/                      # Screens — Expo Router file-based routing
  animations/               # Animation hooks and transition logic
  assets/                   # Static resources (fonts, images, sounds)
  components/               # Reusable UI components (organized by scope)
  constants/                # App-wide constants (colors, alert types, features)
  contexts/                 # React Context providers (global state)
  hooks/                    # Custom React hooks (reusable logic)
  services/                 # Business logic, API client, device/platform services
  types/                    # TypeScript type definitions
  utils/                    # Pure utility functions (validation, geo, formatting)
  plugins/                  # Expo config plugins (native build customizations)
  scripts/                  # Build/setup scripts
  docs/                     # Architecture documentation
  markdowns/                # Markdown content files
```

## Path Alias

The project uses a path alias defined in `tsconfig.json`:

```
@/* → project root
```

All imports use the `@/` alias. Never use relative paths that traverse up more than one level.

```typescript
// ✅ Correct
import { Button } from '@/components/ui';
import { NexguardColors } from '@/constants/Colors';
import { useAuth } from '@/contexts/AuthContext';

// ❌ Wrong
import { Button } from '../../components/ui';
```

---

## App Directory (Routing)

The `app/` directory uses **Expo Router file-based routing**. Each file is a route.

```
app/
  _layout.tsx                  # Root layout — provider hierarchy + stack navigator
  index.tsx                    # Entry point — redirects to /loading
  loading.tsx                  # Splash / loading screen
  login.tsx                    # Login screen
  register.tsx                 # Registration screen (modal presentation)
  create-alert.tsx             # Alert creation (multi-step form)
  my-alerts.tsx                # User's alerts list
  security-alerts.tsx          # Security force alerts view
  tutorados.tsx                # Protected persons list
  tutors.tsx                   # Guardians list
  privacy-policy.tsx           # Legal page
  terms-of-use.tsx             # Legal page
  +not-found.tsx               # 404 screen
  (tabs)/                      # Tab group (not in URL path)
    _layout.tsx                # Tab navigator config (home, emergency, settings)
    index.tsx                  # Home tab
    emergency.tsx              # Emergency tab
    settings.tsx               # Settings tab
  alert/
    [id].tsx                   # Dynamic route: /alert/:id
  tutorado-alerts/
    [id].tsx                   # Dynamic route: /tutorado-alerts/:id
```

### Route File Naming

| Pattern | Convention | Example |
|---------|-----------|---------|
| Regular screen | `kebab-case.tsx` | `create-alert.tsx`, `my-alerts.tsx` |
| Dynamic route | `[param].tsx` | `[id].tsx` |
| Layout | `_layout.tsx` | Root and group layouts |
| Not found | `+not-found.tsx` | Expo Router convention |
| Route group | `(groupName)/` | `(tabs)/` — groups screens without affecting URL |

### Screen Presentation Modes

Defined in `app/_layout.tsx` via `<Stack.Screen>` options:

| Screen | Presentation |
|--------|-------------|
| `index`, `loading`, `login` | card, `gestureEnabled: false` |
| `(tabs)`, `create-alert`, `alert/[id]` | card |
| `register` | modal |
| `privacy-policy`, `terms-of-use` | card |

### Provider Hierarchy

The root `_layout.tsx` wraps the entire app in this provider chain (order matters):

```
AuthProvider
  └─ ConnectivityProvider
      └─ LocationProvider
          └─ NotificationProvider
              └─ MeshProvider
                  └─ EmergencyButtonProvider
                      └─ ThemeProvider (Paper)
                          └─ PaperProvider
                              └─ DialogProvider
                                  └─ QuickActionsProvider
                                      └─ Stack (Expo Router)
```

**Key dependencies between providers:**
- `LocationProvider` depends on `AuthProvider` (needs user for tracking).
- `NotificationProvider` depends on `AuthProvider` (needs token for backend sync).
- `MeshProvider` depends on `LocationProvider` and `NotificationProvider`.
- `EmergencyButtonProvider` depends on `AuthProvider` and `LocationProvider`.
- UI providers (`PaperProvider`, `DialogProvider`, `QuickActionsProvider`) wrap the navigator at the bottom.

### Adding a New Screen

1. Create the file in `app/` with kebab-case naming.
2. Register it as a `<Stack.Screen>` in `app/_layout.tsx` with appropriate options.
3. Use `ScreenContainer` or `FormContainer` as the root wrapper.
4. If the screen belongs to a tab, add it inside `app/(tabs)/`.

### Adding a New Dynamic Route

1. Create a directory inside `app/` (e.g., `app/entity/`).
2. Add `[param].tsx` inside the directory.
3. Access the param with `useLocalSearchParams<{ param: string }>()`.

---

## Components Directory

Components are organized into **three tiers** based on scope and reusability:

```
components/
  ├── DeviceModal.tsx              # ── Global components (root level)
  ├── HomeHeaderInner.tsx          #    Used across multiple screens.
  ├── HapticTab.tsx                #    Not micro-primitives, but not
  ├── ThemedText.tsx               #    domain-specific either.
  ├── ThemedView.tsx               #
  ├── StatusBarBackground.tsx      #
  ├── ExternalLink.tsx             #
  ├── DeviceRegistrationStatus.tsx #
  │
  ├── ui/                          # ── UI primitives (micro-components)
  │   ├── Button.tsx               #    Smallest building blocks: buttons,
  │   ├── Input.tsx                #    inputs, containers, spinners, etc.
  │   ├── AppCard.tsx              #    Barrel-exported via index.ts.
  │   ├── ScreenContainer.tsx      #
  │   ├── FormContainer.tsx        #
  │   ├── ...                      #
  │   └── index.ts                 #    ← Public API for UI primitives
  │
  ├── alert/                       # ── Domain components (feature-specific)
  │   ├── AlertCard.tsx            #    Components that serve ONE domain.
  │   ├── AlertTypeSelector.tsx    #    Placed in a subdirectory named
  │   ├── AlertAcceptSlider.tsx    #    after the domain.
  │   └── ...                      #
  │
  ├── map/                         # ── Map domain components
  │   ├── MapBox.tsx               #
  │   ├── FabBar.tsx               #
  │   └── ...                      #
  │
  ├── home/                        # ── Home domain components
  │   ├── CitizenHome.tsx          #
  │   └── SecurityForceHome.tsx    #
  │
  ├── register/                    # ── Registration domain components
  │   ├── Step1PersonalInfo.tsx    #
  │   ├── Step2Address.tsx         #
  │   ├── Step3Password.tsx        #
  │   └── Step4Verification.tsx    #
  │
  ├── tutor/                       # ── Guardian domain components
  │   ├── TutoradoCard.tsx         #
  │   ├── TutoradoInfo.tsx         #
  │   └── TutoradoList.tsx         #
  │
  ├── permissions/                 # ── Permission domain components
  │   └── PermissionOnboardingDialog.tsx
  │
  └── security/                    # ── Security force domain (future)
```

### Component Placement Rules

**Where does a new component go?**

1. **Is it a micro-primitive?** (button, input, card, spinner, container, slider) → `components/ui/`. Add it to the barrel export in `index.ts`.

2. **Is it used across multiple screens/domains?** → `components/` root level.

3. **Is it specific to ONE domain?** → `components/<domain>/`. The domain directory is named in **lowercase** matching the feature area: `alert/`, `map/`, `home/`, `register/`, `tutor/`, `permissions/`, `security/`.

### Barrel Export (components/ui/index.ts)

The `ui/` directory exposes its public API through `index.ts`:

```typescript
export { Button } from './Button';
export { Input } from './Input';
export { LoadingSpinner, NexguardLoading } from './LoadingSpinner';
export { default as QuickActionsPanel } from './QuickActionsPanel';
export { SafeContainer } from './SafeContainer';
export { SafeHeader } from './SafeHeader';
export { ScreenContainer } from './ScreenContainer';
export { default as SlideToConfirm } from './SlideToConfirm';
export { SubscriptionPaywall } from './SubscriptionPaywall';
```

**When adding a new UI primitive**, always update this barrel export.

Not all files in `ui/` are barrel-exported. Internal helpers (e.g., `KeyboardAvoidingContainer`, `TabBarBackground`, `QuickActionsContext`) are imported directly when needed.

### Component File Naming

All component files use **PascalCase**: `AlertCard.tsx`, `Button.tsx`, `ScreenContainer.tsx`.

Platform-specific variants use the suffix pattern: `IconSymbol.ios.tsx`, `IconSymbol.tsx` (default).

---

## Contexts Directory (State Management)

The app uses **React Context** exclusively for global state (no Redux, Zustand, or other libraries).

```
contexts/
  AuthContext.tsx               # Authentication, user data, device status, subscription
  ConnectivityContext.tsx        # Network connectivity detection
  LocationContext.tsx            # GPS tracking, permissions, background location
  NotificationContext.tsx        # Push notifications, device registration, listeners
  MeshContext.tsx                # Bridgefy mesh networking (offline alerts)
  EmergencyButtonContext.tsx     # Emergency button charge state
  DialogContext.tsx              # App-wide dialog/modal state
  NxDialog.tsx                  # Dialog implementation component
```

### Context Structure Pattern

Every context follows this structure:

```typescript
// 1. Interface defining the context shape
interface AuthContextData {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (credentials: LoginDto) => Promise<void>;
  logout: () => Promise<void>;
  // ...
}

// 2. Context object
const AuthContext = createContext<AuthContextData>({} as AuthContextData);

// 3. Provider component
export function AuthProvider({ children }: { children: React.ReactNode }) {
  // State, effects, methods...
  return (
    <AuthContext.Provider value={{ user, token, login, logout, ... }}>
      {children}
    </AuthContext.Provider>
  );
}

// 4. Consumer hook (with safety check)
export function useAuth(): AuthContextData {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
```

### Context Responsibilities

| Context | State | Key Methods |
|---------|-------|-------------|
| `AuthContext` | `user`, `token`, `isAuthenticated`, `deviceStatus`, `hasActiveSubscription` | `login()`, `logout()`, `handleDeviceAction()`, `refreshSubscription()` |
| `LocationContext` | `isTracking`, `hasPermission`, `backgroundEnabled`, `lastUpdate` | `startTracking()`, `stopTracking()`, `enableBackground()`, `requestPermissions()` |
| `NotificationContext` | `isRegistered`, `pushToken`, `permissions`, `backendSynced` | `requestPermissions()`, `registerDevice()`, `forceSyncWithBackend()`, `onNewAlert()` |
| `ConnectivityContext` | `hasConnectivity`, `snapshot` | `refreshConnectivity()` |
| `MeshContext` | `isMeshActive`, `isMeshLoading` | `enableMesh()`, `disableMesh()`, `sendAlert()` |
| `EmergencyButtonContext` | `chargeLevel`, `isCharging`, `chargeProgress` | `handleCharge()` |
| `DialogContext` | dialog visibility and options | `show(options: DialogOptions)` |

### AsyncStorage Keys

| Key | Purpose |
|-----|---------|
| `@nexguard:token` | JWT authentication token |
| `@nexguard:user` | Cached user data |
| `@nexguard:location_tracking_enabled` | Location tracking preference |
| `@nexguard:alerts:pending` | Pending alerts queue (offline) |

### Adding a New Context

1. Create `<Name>Context.tsx` in `contexts/`.
2. Define the interface, context, provider, and hook (following the pattern above).
3. Add the provider to the hierarchy in `app/_layout.tsx` at the correct position — respect dependencies between providers.
4. Export the hook for consumers.

---

## Hooks Directory

Custom hooks that encapsulate **reusable logic** not tied to a specific context.

```
hooks/
  useColorScheme.ts              # Light/dark theme detection
  useColorScheme.web.ts          # Web platform variant
  useForm.ts                     # Generic form state management
  useInputNavigation.ts          # Keyboard navigation between input fields
  useKeyboardPadding.ts          # Dynamic bottom padding for keyboard
  useLocationTracking.ts         # Location tracking controls
  useLocationWithCache.ts        # Cached location fetching
  useMultiStepForm.ts            # Multi-step form paging and validation
  useRegisterForm.ts             # Registration-specific form logic
  useSafeLayout.ts               # Safe area dimension measurement
  useSecurityForceWebSocket.ts   # WebSocket for real-time security alerts
  useThemeColor.ts               # Theme-aware color selection
```

### Hook File Naming

- Files: **camelCase** with `use` prefix: `useForm.ts`, `useLocationTracking.ts`.
- Platform variants: `useColorScheme.web.ts`.

### Hook vs Context — When to Use Which

| Scenario | Use |
|----------|-----|
| State shared across many screens | **Context** |
| State shared between parent and deep children | **Context** |
| Reusable logic with local state | **Hook** |
| Logic consuming a Context with additional computation | **Hook** (wraps context) |
| Platform-specific behavior | **Hook** with `.platform.ts` variants |

---

## Services Directory

Business logic and platform integrations that are **not React components or hooks**. Services are plain TypeScript classes/modules.

```
services/
  api.ts                         # Central HTTP client (Axios-based)
  AlertDeliveryService.ts        # Alert queue, retry, mesh fallback
  AlertSyncTask.ts               # Background alert synchronization
  AudioSyncService.ts            # Audio file upload/sync
  CepService.ts                  # Brazilian postal code (CEP) lookup
  ConnectivityService.ts         # Network state, offline queue flushing
  DeviceService.ts               # Device fingerprinting & registration
  EmergencyService.ts            # Emergency alert creation + audio recording
  LocationService.ts             # Background location task management
  NotificationService.ts         # Push notification setup & handling
```

### Service Pattern

Services are class-based singletons:

```typescript
class AlertDeliveryService {
  async enqueueAlert(alert: PendingAlert): Promise<void> { ... }
  async flushQueue(): Promise<void> { ... }
  async deliverViaMesh(alert: PendingAlert): Promise<boolean> { ... }
}

export const alertDeliveryService = new AlertDeliveryService();
```

### API Service (`api.ts`)

The central HTTP client handles:
- Base URL configuration from environment
- Auth token injection via interceptor
- Error response normalization
- Typed request methods

All API calls go through this service. Never create standalone `fetch` or `axios` calls elsewhere.

### Service vs Hook — When to Use Which

| Scenario | Use |
|----------|-----|
| HTTP API calls | **Service** (`api.ts`) |
| Device/platform integration (fingerprint, notifications) | **Service** |
| Background tasks (location, sync) | **Service** |
| Logic that needs React lifecycle (state, effects, refs) | **Hook** |
| Logic that needs Context data | **Hook** |

---

## Constants Directory

App-wide configuration values. Each file exports strongly-typed constants.

```
constants/
  Colors.ts                      # NexguardColors palette + legacy Colors object
  AlertTypes.ts                  # Alert type options (icon, color, label, urgency)
  AlertDetails.ts                # Alert detail metadata (icons, colors, urgency flags)
  AlertPresentation.ts           # Status labels, CTA text, time formatting
  AlertStatusColor.ts            # Alert status → color mapping
  AlertDeclineReasons.ts         # Predefined decline reasons (Portuguese)
  CitizenFeatures.ts             # Quick-action features for citizen role
  SecurityForceFeatures.ts       # Quick-action features for security force role
  OnlineStatusColor.ts           # User online/offline status → color mapping
```

### Constants File Naming

Files use **PascalCase**: `Colors.ts`, `AlertTypes.ts`.

### Adding New Constants

1. Create a `PascalCase.ts` file in `constants/`.
2. Export typed constants (arrays, objects, or enums).
3. All user-facing labels must be in **Portuguese**.

---

## Types Directory

TypeScript type definitions used across the app.

```
types/
  api.ts                         # API request/response types (User, Alert, DTOs)
  accessMode.ts                  # 'citizen' | 'security-force' union type
  feature.ts                     # Feature card interface
  react-native-alert-augment.d.ts  # Type augmentation for RN Alert
```

### Key Types (`types/api.ts`)

```typescript
interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  subscription_status: SubscriptionStatus;
  // ...
}

interface Alert {
  id: string;
  alertType: AlertType;
  status: AlertStatus;
  latitude: number;
  longitude: number;
  audioUrl?: string;
  // ...
}

type AlertType = 'crime-in-progress' | 'traffic-accident' | 'domestic-violence' | ...;
type AlertStatus = 'aberto' | 'em_atendimento' | 'encerrado';
type UserRole = 'citizen' | 'security_force' | 'admin' | ...;
```

### Adding New Types

- API-related types (request/response shapes) → `types/api.ts`.
- Domain-specific union types → `types/<domain>.ts` (e.g., `accessMode.ts`).
- Type augmentations for third-party libs → `types/<lib>-augment.d.ts`.

---

## Utils Directory

Pure utility functions with no React dependency. Stateless, side-effect-free.

```
utils/
  alertStatus.ts                 # getAlertStatusColor(), mixHexColors()
  dateUtils.ts                   # Date formatting & parsing
  debounce.ts                    # debounce(fn, delay)
  geo.ts                         # Haversine, distances, LatLng/LngLat types
  validation.ts                  # Email, CPF, phone, zipcode validators
```

### Utils File Naming

Files use **camelCase**: `validation.ts`, `dateUtils.ts`, `geo.ts`.

---

## Animations Directory

Animation hooks and transition logic, separated from components for reusability.

```
animations/
  useFabBarTransitions.ts        # Reanimated transitions for FabBar page switching
```

Animation hooks follow the same naming convention as hooks: `camelCase` with `use` prefix.

---

## Assets Directory

Static resources bundled with the app.

```
assets/
  fonts/
    SpaceMono-Regular.ttf        # Monospace font (the only custom font)
  images/
    logo_no_background.png       # Logo (loading screen, branding)
    app_icon.png                 # App icon
    main_icon.png                # Main icon
    adaptive-icon.png            # Android adaptive icon
    splash-icon.png              # Splash screen icon
  paper/                         # React Native Paper theme assets
  sounds/
    siren.wav                    # Alert notification sound
```

---

## Plugins Directory

Expo config plugins for native build customizations.

```
plugins/
  add-maven-proxy.js             # Android Maven repository proxy
  add-syntax-desugar.js          # Java desugaring for older Android
  force-okhttp4.js               # Force OkHttp4 for Android networking
  ios-app-delegate-fixes.js      # iOS AppDelegate fixes
```

These are referenced in `app.config.js` and modify native project files at build time.

---

## Naming Conventions Summary

| Item | Convention | Example |
|------|-----------|---------|
| Screen file (route) | kebab-case | `create-alert.tsx`, `my-alerts.tsx` |
| Component file | PascalCase | `AlertCard.tsx`, `Button.tsx` |
| Component directory (domain) | lowercase | `alert/`, `map/`, `home/` |
| Hook file | camelCase with `use` prefix | `useForm.ts`, `useLocationTracking.ts` |
| Service file | PascalCase or camelCase | `LocationService.ts`, `api.ts` |
| Context file | PascalCase with `Context` suffix | `AuthContext.tsx`, `MeshContext.tsx` |
| Constant file | PascalCase | `Colors.ts`, `AlertTypes.ts` |
| Type file | camelCase | `api.ts`, `accessMode.ts` |
| Utility file | camelCase | `validation.ts`, `geo.ts` |
| Animation file | camelCase with `use` prefix | `useFabBarTransitions.ts` |
| Dynamic route | `[param].tsx` | `[id].tsx` |
| Route group | `(groupName)/` | `(tabs)/` |
| Layout file | `_layout.tsx` | Navigation config |
| Platform variant | `name.platform.ext` | `useColorScheme.web.ts`, `IconSymbol.ios.tsx` |

---

## Import Organization

Imports in a file should follow this order:

1. **React / React Native** (`react`, `react-native`)
2. **Expo / Third-party libraries** (`expo-router`, `react-native-paper`, etc.)
3. **Contexts** (`@/contexts/...`)
4. **Hooks** (`@/hooks/...`)
5. **Services** (`@/services/...`)
6. **Components** (`@/components/...`)
7. **Constants** (`@/constants/...`)
8. **Types** (`@/types/...`)
9. **Utils** (`@/utils/...`)
10. **Relative imports** (same directory)

---

## Architecture Rules — NEVER Violate

1. **NEVER use relative paths traversing up more than one level** — always use the `@/` alias.
2. **NEVER create API calls outside of `services/api.ts`** — all HTTP requests go through the central API service.
3. **NEVER place business logic in screens** — screens delegate to services, hooks, and contexts. Screens handle rendering and navigation only.
4. **NEVER create global state outside of Context** — no module-level reactive state, no global stores. Use Context for shared state.
5. **NEVER skip the barrel export** — when adding a UI primitive to `components/ui/`, always update `index.ts`.
6. **NEVER create a component in the wrong tier** — micro-primitives go in `ui/`, domain-specific in `<domain>/`, cross-cutting at root.
7. **NEVER add a provider without updating the hierarchy** — new providers must be inserted at the correct position in `app/_layout.tsx` respecting dependencies.
8. **NEVER hardcode user-facing strings in English** — all labels, messages, and errors are in Portuguese.
9. **Every screen must use `ScreenContainer` or `FormContainer`** as its root wrapper for consistent safe area handling.
10. **Context hooks must include a safety check** — throw an error if used outside their provider.
