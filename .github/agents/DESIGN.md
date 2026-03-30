# Design System Strategy: NexGuard Editorial Safety

## 1. Overview & Creative North Star
**North Star: The Guardian’s Sentinel**

This design system is built on the philosophy of **"The Guardian’s Sentinel"**—an interface that balances the urgency of safety with the calm authority of an editorial publication. We avoid the cluttered, "dashboard" look typical of security apps. Instead, we use high-contrast tonal shifts and intentional white space to guide the user’s eye during high-stress moments.

The system breaks the "template" look through **Tonal Layering**. By moving away from rigid 1px borders and embracing depth through color transitions, we create an experience that feels premium and reliable. The high contrast between the Dark Navy (`on_surface`) headers and the Light Surface content areas creates a clear mental model: "Context/Identity" is at the top, while "Action/Content" lives in the breathing room below.

---

## 2. Colors & Surface Architecture
Our palette is rooted in security and clarity, but its application is editorial.

### Color Tokens (Material Design Convention)
- **Primary:** `#006C51` (High-contrast Green for core actions)
- **Primary Container:** `#4BD9AC` (Vibrant Green for status indicators)
- **Inverse Surface:** `#283140` (The Dark Navy header base)
- **Surface:** `#F9F9FF` (The clean, breathable content background)
- **Error:** `#DC3545` (Critical alerts)
- **Warning Amber:** `#FFC107` (Cautionary status)

### The "No-Line" Rule
**Explicit Instruction:** Do not use 1px solid borders to section content. Boundaries must be defined by background color shifts. Use `surface_container_low` for sections and `surface_container_lowest` for individual cards. This creates a soft, modern hierarchy without the "grid-trap" of traditional boxes.

### Signature Textures & Glassmorphism
- **Floating Headers:** Use the `inverse_surface` color with a 15% opacity and a 20px backdrop blur for floating navigation elements.
- **Gradients:** Use a subtle linear gradient from `primary` to `primary_container` (at a 135-degree angle) for the SOS button and primary CTAs to add a "liquid safety" feel.

---

## 3. Typography
The typography system uses a mix of **Manrope** for authoritative headlines and **Inter** for high-legibility body text.

| Level | Token | Font | Size | Weight | Role |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Display** | `display-md` | Manrope | 2.75rem | Bold | Hero stats or SOS countdowns. |
| **Headline** | `headline-sm`| Manrope | 1.5rem | Bold | Section titles (e.g., "Meus Alertas"). |
| **Title** | `title-sm` | Inter | 1rem | Semibold| Card titles and primary labels. |
| **Body** | `body-lg` | Inter | 1rem | Regular | Descriptions and user input text. |
| **Label** | `label-md` | Inter | 0.75rem | Medium | Metadata and small timestamps. |

**Editorial Note:** Use wide letter-spacing (0.05em) for uppercase `label-md` to provide an "Official" aesthetic to status badges (e.g., "ABERTO" or "ENCERRADO").

---

## 4. Elevation & Depth
Depth is achieved through **Tonal Layering** rather than structural lines.

- **The Layering Principle:** Place a `surface_container_lowest` (#FFFFFF) card on a `surface_container_low` (#F0F3FF) section. This creates a soft "lift" that is easier on the eyes than high-contrast shadows.
- **Ambient Shadows:** For floating elements like the SOS button or floating action buttons, use a shadow with `blur: 24px` and an opacity of 6% using a tinted shadow color (`#1A2332`).
- **The "Ghost Border" Fallback:** If a border is required for accessibility, use the `outline_variant` token at **15% opacity**. Never use 100% opaque borders.
- **Glassmorphism:** Navigation bars and active state overlays should use `surface_container_highest` at 80% opacity with a `backdrop-filter: blur(12px)`.

---

## 5. Components

### Circular SOS Button (Signature Component)
- **Shape:** Full Circle (`rounded-full`).
- **Color:** Linear Gradient (`primary` to `primary_container`).
- **Shadow:** Ambient Shadow (8% opacity, tinted Navy).
- **Behavior:** Needs a 1.5s long-press interaction with a scale-up animation to prevent accidental triggers.

### Cards & Alerts
- **Radius:** `1.5rem` (xl) for main containers; `1rem` (lg) for inner content.
- **Spacing:** Minimum `2rem` (8) padding for editorial breathing room.
- **Constraint:** Forbid divider lines. Separate content using vertical space from the Spacing Scale (typically `1rem` or `1.5rem`).

### Input Fields
- **Style:** Subtle background (`surface_container_high`) with `0.5rem` (md) radius.
- **Interaction:** On focus, the background shifts to `surface_container_lowest` with a "Ghost Border" of 2px in `primary` color.

### Additional Relevant Components:
- **Status Pills:** High-contrast backgrounds with white text. Use `warning` for "Aberto" and `success` for "Encerrado."
- **Audio Pulse:** A specialized card component for audio alerts, using a `surface_container_low` background and a centered play button with `primary` icon color.

---

## 6. Do's and Don'ts

### Do:
- **Do** prioritize the Dark Navy (`inverse_surface`) for top-level headers to anchor the user's focus.
- **Do** use Brazilian Portuguese (pt-BR) with a respectful, calm, and direct tone (e.g., "Crie um alerta" instead of "Faça um alerta").
- **Do** leave generous white space around critical buttons like SOS.

### Don't:
- **Don't** use 1px black or grey borders to separate list items; use a `0.75rem` vertical gap instead.
- **Don't** use "pure" black. Always use the Navy `on_surface` or `inverse_surface` for text to maintain a premium, editorial feel.
- **Don't** stack more than three levels of surface containers. Keep the UI flat and intentional.