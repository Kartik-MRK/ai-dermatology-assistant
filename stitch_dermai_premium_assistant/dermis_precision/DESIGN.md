---
name: Dermis Precision
colors:
  surface: '#131313'
  surface-dim: '#131313'
  surface-bright: '#3a3939'
  surface-container-lowest: '#0e0e0e'
  surface-container-low: '#1c1b1b'
  surface-container: '#201f1f'
  surface-container-high: '#2a2a2a'
  surface-container-highest: '#353534'
  on-surface: '#e5e2e1'
  on-surface-variant: '#bacac5'
  inverse-surface: '#e5e2e1'
  inverse-on-surface: '#313030'
  outline: '#859490'
  outline-variant: '#3c4a46'
  surface-tint: '#3cddc7'
  primary: '#57f1db'
  on-primary: '#003731'
  primary-container: '#2dd4bf'
  on-primary-container: '#00574d'
  inverse-primary: '#006b5f'
  secondary: '#adc6ff'
  on-secondary: '#002e6a'
  secondary-container: '#0566d9'
  on-secondary-container: '#e6ecff'
  tertiary: '#e2d3ff'
  on-tertiary: '#3c0091'
  tertiary-container: '#c9b2ff'
  on-tertiary-container: '#5b22c4'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#62fae3'
  primary-fixed-dim: '#3cddc7'
  on-primary-fixed: '#00201c'
  on-primary-fixed-variant: '#005047'
  secondary-fixed: '#d8e2ff'
  secondary-fixed-dim: '#adc6ff'
  on-secondary-fixed: '#001a42'
  on-secondary-fixed-variant: '#004395'
  tertiary-fixed: '#e9ddff'
  tertiary-fixed-dim: '#d0bcff'
  on-tertiary-fixed: '#23005c'
  on-tertiary-fixed-variant: '#5516be'
  background: '#131313'
  on-background: '#e5e2e1'
  surface-variant: '#353534'
  surface-deep: '#0B0B0B'
  surface-elevated: '#161616'
  surface-glass: rgba(255, 255, 255, 0.03)
  medical-teal: '#2DD4BF'
  diagnostic-blue: '#3B82F6'
  insight-purple: '#8B5CF6'
  critical-red: '#EF4444'
  text-primary: '#F9FAFB'
  text-secondary: '#9CA3AF'
typography:
  display-lg:
    fontFamily: Inter
    fontSize: 48px
    fontWeight: '600'
    lineHeight: 56px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  headline-md:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '500'
    lineHeight: 32px
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  label-md:
    fontFamily: JetBrains Mono
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
    letterSpacing: 0.05em
  label-sm:
    fontFamily: JetBrains Mono
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.05em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base: 4px
  container-max: 1200px
  gutter: 24px
  margin-mobile: 16px
  margin-desktop: 48px
  stack-sm: 8px
  stack-md: 16px
  stack-lg: 32px
---

## Brand & Style

The design system is built on the pillars of **Clinical Authority** and **Futuristic Empathy**. It targets users seeking professional-grade dermatological insights through a medium that feels like a high-end medical instrument rather than a consumer app. 

The visual style is **Futuristic Minimalism**. It utilizes heavy whitespace to reduce cognitive load—essential in a medical context—combined with "Modern Depth" (subtle glassmorphism and layered surfaces). The interface should feel breathable, precise, and hyper-functional. Transitions are purposeful and "weighty," avoiding unnecessary bounce to maintain a serious, trustworthy tone.

## Colors

The palette is optimized for a "Dark Mode First" experience to reduce eye strain and emphasize the high-fidelity imagery of skin scans. 

- **Primary (Medical Teal):** Used for primary actions, active diagnostic states, and "healthy" indicators.
- **Secondary & Tertiary (Blue/Purple):** Reserved for data visualization, AI processing states, and subtle depth gradients.
- **Neutral:** A deep, near-black charcoal provides the foundation, preventing the "true black" OLED smearing while maintaining a premium feel.
- **Functional Colors:** A high-contrast Red is used strictly for diagnostic warnings or urgent medical alerts.

## Typography

This design system utilizes **Inter** for its neutral, highly legible characteristic which mimics the precision of modern OS interfaces. To lean into the "AI/Medical Data" aspect, **JetBrains Mono** is introduced for labels, metadata, and diagnostic coordinates to provide a technical, instrument-like feel.

- **Headlines:** Use tight letter-spacing and semi-bold weights to command authority.
- **Body:** Generous line-height (1.5x) ensures medical information is easy to parse.
- **Labels:** Always uppercase when using the monospaced font to differentiate data points from conversational text.

## Layout & Spacing

The layout follows a **Fluid-Fixed Hybrid** model. Content is centered within a 1200px container on desktop to maintain focus, while utilizing a 12-column grid. 

- **The 8px Rhythm:** All spacing is a multiple of 8px, ensuring mathematical harmony.
- **Negative Space:** Use "aggressive" whitespace between major sections (e.g., 64px or 80px) to separate different diagnostic concerns.
- **Mobile Reflow:** On mobile, margins shrink to 16px, and 12-column grids collapse to a single-column stack with cards taking full width.

## Elevation & Depth

Hierarchy is conveyed through **Tonal Layering** and **Subtle Glassmorphism** rather than traditional heavy shadows.

- **Level 0 (Base):** Deep Charcoal (#0B0B0B).
- **Level 1 (Cards/Sidebar):** Elevated Surface (#161616) with a subtle 1px border (White @ 8% opacity).
- **Level 2 (Overlays/Modals):** Glassmorphic surfaces using a 20px backdrop blur and a semi-transparent fill. This creates the "Arc/Claude" sense of depth.
- **Shadows:** Only used on Level 2 elements. Shadows should be large, very soft (40px-60px blur), and tinted with the Primary Medical Teal at a very low 5% opacity to simulate a glowing diagnostic screen.

## Shapes

The shape language is "Hyper-Softened." While the base unit is `rounded-md` (0.5rem), most container-level elements like cards and scan-previews use `rounded-2xl` (1rem) or `rounded-3xl` (1.5rem).

- **Outer Containers:** 24px (1.5rem) corner radius.
- **Inner Components:** 12px (0.75rem) corner radius.
- **Interactive Elements:** Buttons use a high roundedness (12px) to feel approachable and safe, contrasting with the technical monospaced labels.

## Components

### Buttons
- **Primary:** Solid Medical Teal with black text. No gradient. High-contrast.
- **Secondary:** Ghost style. 1px border (#FFFFFF @ 15%) with a subtle backdrop blur.
- **Action Icons:** Encapsulated in 40x40px soft-rounded squares.

### Medical Data Cards
- Cards must use the Level 1 elevation (#161616).
- Use a 1px top-highlight (linear gradient) to give a "machined" edge look.
- Data points inside cards use JetBrains Mono for the values and Inter for the descriptions.

### Input Fields
- Dark backgrounds with a subtle "inner glow" border when focused.
- Labels are always positioned above the field in `label-sm` (monospaced).

### Diagnostic Chips
- Pill-shaped. 
- Use low-saturation background tints (e.g., Teal @ 10% opacity) with high-saturation text for status indicators (e.g., "Scanning," "Analyzed").

### Scan Viewport
- The primary image container for skin scans. 
- Features a "HUD" (Heads-Up Display) overlay style with glassmorphic controls and monospaced coordinate indicators in the corners.