# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

NexGuard is a React Native (Expo SDK 55, **New Architecture disabled**) public-safety / emergency ("SOS") app for Brazil. Its defining trait is **offline-first emergency delivery**: a panic alert must reach responders even with no internet, by relaying over a BLE mesh (Bridgefy) and queuing for later sync. There are two user roles — **citizens** (report emergencies, are protected by guardians) and **security_force** (responders who receive and resolve alerts). **All user-facing copy, error messages, code comments, and most domain enum *values* are Brazilian Portuguese (pt-BR)** — keep new strings in PT.

## Commands

```bash
npm install              # clean install. If you hit ERESOLVE on an SDK patch bump,
                         # rm -rf node_modules package-lock.json && npm install (do NOT use --force/--legacy-peer-deps)
npx expo start           # Metro dev server (use a dev client / simulator, not Expo Go — many native modules)
npx expo run:ios         # local native iOS build + run
npx expo run:android     # local native Android build + run
npm run lint             # = expo lint (ESLint flat config, eslint-config-expo)
npx tsc --noEmit         # typecheck — there is NO typecheck script; run this manually
npx expo install --check # verify all deps match the SDK 55 bundled versions
npx expo prebuild --clean # regenerate ios/ & android/ AND re-apply the custom config plugins (see Native/build)
```

- **There is no test infrastructure** — no `test` script, no jest/detox/vitest. "Verifying a change" means running the app, not a suite.
- **Do not run `npm run reset-project`** — `scripts/reset-project.js` is an unmodified Expo-template leftover that *moves or deletes* `app/`, `components/`, `hooks/`, `constants/`, `scripts/`. It is unrelated to this app.
- **EAS**: profiles in `eas.json` — `development` (dev-client), `preview` (internal, channel `preview`, Android APK), `production` (autoIncrement, channel `production`). `appVersionSource: remote`. iOS submit is configured; **Android submit is not**.

## Architecture

### Provider hierarchy (load-bearing — do not reorder)

`app/_layout.tsx` nests the entire app in this exact order:

```
AuthProvider → UserStatusProvider → ConnectivityProvider → LocationProvider →
NotificationProvider → MeshProvider → EmergencyButtonProvider →
ThemeProvider → PaperProvider → DialogProvider → QuickActionsProvider → <AppContent/>
```

Order is a real contract: `AuthProvider` is outermost because `LocationProvider`/`NotificationProvider` call `useAuth()`; `DialogProvider` must be inside `PaperProvider` (NxDialog uses Paper's Portal). Every `useX()` hook throws if used outside its provider.

### Routing & the auth gate (Expo Router, file-based)

There is **no router-level auth guard**. `app/index.tsx` unconditionally `<Redirect href="/loading"/>`; `app/loading.tsx` is the real gate — it reads `useAuth()` and `router.replace()`s to `/(tabs)` or `/login`. To force a re-evaluation, navigate to `/loading` (see `AuthContext`, `login.tsx`). Every navigable screen must be registered as a `<Stack.Screen>` in `app/_layout.tsx` for correct header/presentation. Role-based UX (citizen vs security_force) is decided *inside screens* by reading `user.role` (e.g. `app/(tabs)/index.tsx` renders `<CitizenHome/>` vs `<SecurityForceHome/>`), not via separate route trees. Deep links use scheme `nexguardfrontend://` but inbound routing is **imperative** — notification taps call `router.push('/alert/<id>')` in `NotificationContext` + `_layout.tsx`, not a linking prefix map.

> The middle `emergency` tab is a fake (`app/(tabs)/emergency.tsx` returns an empty `<View/>`); its `tabPress` is `preventDefault`'d and the SOS button is the tab's `tabBarIcon` (`EmergencyButton`). SOS logic lives in `EmergencyButtonContext`, never on that screen.

### Services layer & the "service-as-event-bus" pattern

`services/*.ts` are framework-free **singletons** (`export const xService = new XService()`). They never import React. **Contexts wire them together at runtime** by injecting callbacks — so reading a service in isolation is misleading; always read its companion context:

- `apiService.setOnUnauthorizedCallback(logout)` ← `AuthContext`
- `connectivityService.updateFromNetInfo(...)` ← `ConnectivityContext` (the service does **not** subscribe to NetInfo itself)
- `alertDeliveryService.setMeshSender(sendAlert)` ← `MeshContext` (mesh is the offline transport; without this, offline alerts only queue)
- `audioSyncService` subscribes to `alertDeliveryService`'s synced-events in its own constructor

`services/api.ts` is a hand-rolled `fetch` wrapper — **no axios, no interceptors**. Add endpoints as methods on `ApiService`. Two backend envelope shapes are tolerated everywhere via the `const data = response.data || response` idiom — always unwrap that way. `CepService` (viacep.com.br postal-code lookup) is the deliberate exception that bypasses `apiService`.

### The emergency / SOS pipeline (the core domain)

**Single funnel: every SOS goes through `emergencyService.triggerEmergency()`** — the 3 callers are the 5-tap charge button (`EmergencyButtonContext`, `MAX_CHARGE=5`), the slide-to-confirm panel (`QuickActionsPanel`), and the manual form (`app/create-alert.tsx`). Never create alerts any other way.

Flow: resolve location (current → last-known) → check `connectivityService.hasInternetAccess()` →
- **online** → `alertDeliveryService.submitAlert` → `apiService.createAlert` (POST `/alert`)
- **offline** → best-effort Bridgefy BLE **broadcast** to nearby peers **AND** always enqueue a `PendingAlert` to AsyncStorage (`@nexguard:alerts:pending`, exponential backoff). A receiving peer with internet forwards it via `handleIncomingMeshPayload`.

**`clientAlertId` (client-generated UUID) is the idempotency key** threaded through the pending-alert queue, both audio queues, mesh payloads, and the synced-event that back-fills `serverAlertId` onto queued audio. Always propagate it; dedup of mesh-relayed duplicates relies on the backend honoring it. Audio is **chunked** (4s × up to 15 chunks via `handleChunkedRecording`, requires background recording), uploaded incrementally online or queued offline (`AudioSyncService`).

**Queues drain only on the offline→online edge in `ConnectivityContext`** (`flushPendingAlerts` + `syncPendingAudios`). Note: `services/AlertSyncTask.ts` defines a background-fetch sync task but **is never imported, so background sync does NOT run** — if the app is killed before reconnect, queues flush only when foregrounded. (By contrast, `LocationService` *does* register `background-location-task` at import, so background location is live — don't assume all background tasks are dead.)

### Real-time, push & alert resolution

- The **socket.io** client (`hooks/useSecurityForceWebSocket.ts`, `/notifications` namespace) is the **only** socket usage and connects **only for `role === 'security_force'`**. Citizens rely on Expo Push. JWT for the handshake is read **fresh from AsyncStorage** (`@nexguard:token`), not from `apiService`.
- `NotificationContext` merges WebSocket + Push into one dedup pipeline (`processedRealtimeEventsRef`, WebSocket wins) and fans events out to screen subscribers via `onNewAlert`/`onAlertStatusUpdate`. **Status-reactive UI should subscribe to these callbacks, not re-poll `getAlertById`.**
- **Alert resolution is role-asymmetric and lives in `components/alert/AlertActionButtons.tsx`, not a service.** Only security_force can transition an alert: "Accept" → `assignCopToAlert` (POST `/alert/assign-alert`); "Recusar" → `declineAlert` (POST `/alert/:id/decline`). Citizens see a read-only `AlertStatusStepperCompact`. **Three endpoints mutate alert status** — `assignCopToAlert`, `updateAlertStatus` (PATCH `/alert/:id/status`), `declineAlert` — and it's easy to pick the wrong one: `updateAlertStatus` is only referenced by the **dead** `AlertAcceptSlider.tsx`.

### Guardian (tutor / tutorado) graph

Two directions, two screens, **two different backend controllers** — don't conflate:
- `app/tutors.tsx` — "who protects me": invite a tutor by phone (`/user/add-tutor`), list via `getTutors` (`/user/tutors`).
- `app/tutorados.tsx` — "who I protect": `getProtected` → **`/guardian/protected`** (not `/user/*`), 10s polling, drills into a tutorado's alert history (`/alert/by-tutorado/:id`).
- `app/received-invites.tsx` — accept/reject invites via `respondToTutorInvite({senderId, action})` (keyed by **`senderId`**, not invite id). Not registered as a `<Stack.Screen>`.

### Data & persistence

- **No on-device SQLite/ORM.** `typeorm` is a phantom dependency — its only use is `import { FeatureCollection } from 'typeorm'` in `services/api.ts` (a GeoJSON type; the correct source is `@types/geojson`). For structured local data, follow the existing pattern: a JSON array under one AsyncStorage key managed by a service singleton.
- **AsyncStorage** holds all non-sensitive state under the **`@nexguard:`** key namespace (token, user JSON, offline queues, location/push toggles). Keys are re-declared in multiple files (e.g. `@nexguard:token` in both `api.ts` and `AuthContext`) — renaming requires grepping `@nexguard:`.
- **`expo-secure-store` is used ONLY in `services/DeviceService.ts`** for hardware identity (raw device id, fingerprint, installation id; underscore keys + legacy colon-key migration). **The JWT auth token is in plaintext AsyncStorage, NOT the keychain** — deliberate, but note it for security-sensitive changes.
- The token lives in **three places that must stay in sync**: `apiService.token` (memory), AsyncStorage, and the socket handshake (reads AsyncStorage directly). `isAuthenticatedWithStorage()` **fails open** — a non-401 network error returns `true` (stays logged in offline).
- Domain types in `types/api.ts` mirror the backend contract — keep field names **snake_case** (`user_id`, `created_at`) and Portuguese enum values (`AlertStatus = 'aberto'|'em_atendimento'|'encerrado'`).

### UI / design system

- **`NexguardColors` in `constants/Colors.ts` is the single source of truth** (MD3-style tokens). Import it and reference tokens by name; do not hardcode hex.
- **Dark mode is intentionally non-functional.** `app/_layout.tsx` passes the **light** theme in *both* branches of its light/dark ternaries and `StatusBar` is hardcoded `style="light"`. The Expo-template theming path (`useThemeColor`, `useColorScheme`, `ThemedText`/`ThemedView`, `Colors.light/dark`) is **dead** (`ThemedText` is only used in `+not-found.tsx`). Don't wire `useColorScheme` into components.
- **Alert visuals are data, not code branches** — type icon/color/label from `constants/AlertTypes.ts` (`getAlertTypeLabel`), detail booleans from `AlertDetails.ts`, status colors from `AlertStatusColor.ts`, status labels/CTAs/relative-time (role-aware) from `AlertPresentation.ts`. Add a new alert type/status by editing these maps. (Note `AlertType` has `urgente`/`unknown` that are deliberately absent from `alertTypeOptions` and special-cased.)
- **Layout**: `SafeContainer` (safe-area padding) and `FormContainer` (keyboard-avoiding body + fixed footer). Both use `useContentInsets()` (folds in nav header height) — prefer it over raw `useSafeAreaInsets`. **There is no `ScreenContainer`.**
- **Forms** are built the `hooks/useRegisterForm.ts` way (local `formData`/`errors`/`currentStep`, manual `validateStep` with PT messages, toast feedback). The generic `hooks/useForm.ts` is **dead** — don't use it.
- `components/ui/index.ts` is a **partial** barrel — `AppCard`, `FormContainer`, `CodeInput`, `EmergencyButton`, etc. must be imported by full path.
- `react-native-paper` is used sparingly and always **wrapped + restyled** with `NexguardColors` (see `NxDialog`). `DialogContext` **monkey-patches global `Alert.alert`** at runtime to render the custom `NxDialog`, inferring a variant from Portuguese keywords in the title — this is why a native `Alert.alert` call renders custom UI.

### Native / build

- **No `app.json`** — all config is dynamic in `app.config.js` (`({ config }) => ({ ...config, ... })`); always spread `config`/`config.ios`/`config.android` before overriding.
- **`newArchEnabled: false`** is intentional and several plugins depend on it. `ios/` and `android/` are **committed**, so the four `plugins/` only re-apply on `expo prebuild --clean` (a normal `eas build` does not run them; a clean prebuild overwrites manual native edits):
  - `add-maven-proxy.js` — injects the Bridgefy maven repo (mesh SDK resolution).
  - `add-syntax-desugar.js` — Android core-library desugaring (a native dep uses `java.time`).
  - `force-okhttp4.js` — pins OkHttp 4.12.0 because 5.x removed `okhttp3.internal.Util` that the **legacy bridge** still references. **Coupled to `newArchEnabled:false`** — re-evaluate if New Arch is ever enabled.
  - `ios-app-delegate-fixes.js` — `withDangerousMod` that rewrites `AppDelegate.swift` with line-exact regexes; an SDK upgrade that changes the template will silently no-op these and break the iOS build.
- **Two unrelated widget systems**: iOS SwiftUI `SosWidget` (`widgets/SosWidget.tsx`, transpiled via the `'widget'` directive + `@expo/ui/swift-ui`) and Android `react-native-android-widget` (only a leftover `Test` demo). The iOS widget is **display-only** — no `AppIntent`/deep link wires it to `emergencyService`. The iOS widget bundle also registers an ActivityKit `WidgetLiveActivity` that no JS references.
- **OTA**: `expo-updates`, `checkOnLaunch: ALWAYS`, hardcoded `runtimeVersion: "1.0.0"`; an update reaches a build only if runtimeVersion **and** channel match.

## Conventions & landmines

- **Env**: build-time secrets via `process.env.EXPO_PUBLIC_*` (used: `EXPO_PUBLIC_API_BASE_URL`, `EXPO_PUBLIC_BRIDGEFY_API_KEY`, `EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN`). Declared-but-unused: `EXPO_PUBLIC_EAS_PROJECT_ID` (projectId is hardcoded in `app.config.js` `extra` and read via `Constants`), `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY`, `EXPO_PUBLIC_STRIPE_PAYMENT_LINK_URL`. Both `api.ts` and the socket hook fall back to placeholder `https://your-production-api.com` and apply the `__DEV__ && Android` `localhost→10.0.2.2` rewrite; the socket hook additionally strips trailing `/api`.
- **Dead/inert code to not copy**: `services/AlertSyncTask.ts`, `hooks/useForm.ts`, `components/alert/AlertAcceptSlider.tsx`, `components/ui/SubscriptionPaywall.tsx` (a full paywall layer — `AuthContext.hasActiveSubscription`, `user.subscription_status`, the Stripe env var — exists but is wired to **nothing**; no screen paywalls anything), the Expo-template theming files, `scripts/reset-project.js`.
- **Docs**: `docs/real-time-notifications.md` is a Portuguese **plan**, not a spec — its WS event names (`new-alert`) are **stale** vs the shipped `new-alert-nearby`/`alert-status-updated`/`audio_chunk_received`. `markdowns/EXPO_WEBHOOK.md` is about EAS CI build webhooks, unrelated to in-app notifications.
- `metro.config.js` sets `keep_fnames` in the minifier (function names survive release builds) — load-bearing for error reporting; don't remove.
