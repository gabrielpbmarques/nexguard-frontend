# NexGuard Frontend — Copilot Instructions

This is a React Native (Expo) mobile app using Expo Router, React Native Paper, and Mapbox.

## Agents

- **ARCHITECTURE** (`@ARCHITECTURE`): Delegate when creating new screens, components, hooks, services, contexts, or any new file — or when asking about project structure, directory organization, file placement, naming conventions, import patterns, or the provider hierarchy.
- **UX_UI** (`@UX_UI`): Delegate when designing new screens, creating visual components, choosing colors/spacing/typography/animations, reviewing UI consistency, or translating feature requests into structured UI requirements before code implementation.
- **DESIGN** (`@DESIGN`): Delegate when defining the design system, including color tokens, typography, spacing, elevation, and component styling guidelines. This agent should create a comprehensive design system document that serves as the single source of truth for all visual and interaction design decisions in the project.

## Quick Reference

- **Language**: TypeScript
- **Framework**: React Native with Expo (SDK)
- **Router**: Expo Router (file-based)
- **UI Library**: React Native Paper (PaperProvider)
- **Map**: Mapbox (`@rnmapbox/maps`)
- **State**: React Context (AuthContext, LocationContext, NotificationContext, etc.)
- **Styling**: React Native StyleSheet (inline styles, no CSS-in-JS library)
- **Animations**: React Native Animated API + React Native Reanimated
- **Haptics**: Expo Haptics

## Key Patterns

- Screens live in `app/` following Expo Router file-based conventions.
- Reusable UI primitives are exported from `components/ui/index.ts`.
- Colors are centralized in `constants/Colors.ts` via `NexguardColors`.
- Alert type visuals are defined in `constants/AlertTypes.ts` and `constants/AlertDetails.ts`.
- Screen layouts use `ScreenContainer` (standard) or `FormContainer` (forms with keyboard handling).
- Modals use `react-native-modal` or native `Modal` with consistent backdrop and handle bar patterns.
- Haptic feedback accompanies meaningful interactions (button taps, gesture thresholds, state changes).
- Error messages and UI labels are in Portuguese.
- Provider hierarchy in root layout: Auth → Connectivity → Location → Notification → Mesh → EmergencyButton → Theme → Paper → Dialog → QuickActions.
