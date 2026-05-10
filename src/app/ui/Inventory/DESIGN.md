---
name: Trading ERP Design System
colors:
  surface: '#fbf8fc'
  surface-dim: '#dbd9dc'
  surface-bright: '#fbf8fc'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f5f3f6'
  surface-container: '#efedf0'
  surface-container-high: '#e9e7eb'
  surface-container-highest: '#e4e2e5'
  on-surface: '#1b1b1e'
  on-surface-variant: '#44474e'
  inverse-surface: '#303033'
  inverse-on-surface: '#f2f0f3'
  outline: '#75777f'
  outline-variant: '#c5c6cf'
  surface-tint: '#4e5e81'
  primary: '#031635'
  on-primary: '#ffffff'
  primary-container: '#1a2b4b'
  on-primary-container: '#8293b8'
  inverse-primary: '#b6c6ef'
  secondary: '#545f72'
  on-secondary: '#ffffff'
  secondary-container: '#d5e0f7'
  on-secondary-container: '#586377'
  tertiary: '#231400'
  on-tertiary: '#ffffff'
  tertiary-container: '#3e2700'
  on-tertiary-container: '#b08d5b'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d8e2ff'
  primary-fixed-dim: '#b6c6ef'
  on-primary-fixed: '#081b3a'
  on-primary-fixed-variant: '#364768'
  secondary-fixed: '#d8e3fa'
  secondary-fixed-dim: '#bcc7dd'
  on-secondary-fixed: '#111c2c'
  on-secondary-fixed-variant: '#3c475a'
  tertiary-fixed: '#ffddb1'
  tertiary-fixed-dim: '#e8c08a'
  on-tertiary-fixed: '#291800'
  on-tertiary-fixed-variant: '#5d4217'
  background: '#fbf8fc'
  on-background: '#1b1b1e'
  surface-variant: '#e4e2e5'
typography:
  h1:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.02em
  h2:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.01em
  h3:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
    letterSpacing: 0em
  body-base:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
    letterSpacing: 0em
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
    letterSpacing: 0em
  data-mono:
    fontFamily: jetbrainsMono
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 18px
    letterSpacing: 0em
  label-bold:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '700'
    lineHeight: 16px
    letterSpacing: 0.05em
  label-subtle:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  base: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  gutter: 12px
  margin: 20px
---

## Brand & Style

This design system is engineered for high-stakes enterprise environments where data density and clarity are paramount. The brand personality is **authoritative, precise, and dependable**, mirroring the structural integrity of platforms like SAP and Zoho while adopting a modern, streamlined aesthetic.

The visual style is **Corporate Modern**, characterized by:
- **High-Density Utility:** Maximizing screen real estate to reduce scrolling in complex trading workflows.
- **Structural Rigidity:** Clear visual anchoring through consistent borders and subtle tonal layering.
- **Professional Restraint:** A focus on functional aesthetics over decorative elements to minimize cognitive load during multi-hour usage sessions.

## Colors

The palette is anchored in a deep corporate blue to evoke trust and stability. 

- **Primary Deep Blue:** Used for global navigation, primary actions, and brand identification.
- **Secondary Slate:** Employed for iconography, secondary text, and auxiliary UI elements.
- **Background Tones:** A cool light gray base prevents eye fatigue, while pure white is reserved for high-priority "workspace" surfaces like data tables and form containers.
- **Semantic Logic:** Standardized Green (Success), Red (Danger), and Orange (Warning) follow international trading standards for immediate status recognition.
- **Neutral Dividers:** A specific slate-based border color (#e2e8f0) is used to define cell boundaries and section headers without creating visual noise.

## Typography

The typography system utilizes **Inter** for its exceptional legibility in small sizes and high-density environments. 

- **Data Presentation:** For numeric values in trading tables, use a 13px base size to allow for more rows per viewport.
- **Hierarchy:** Strong weight contrast (Semi-bold 600 vs Regular 400) is used to differentiate between labels and user-inputted data.
- **Monospacing:** A secondary monospaced font is recommended for transaction IDs and SKU codes to ensure character alignment and prevent "jumping" during data updates.

## Layout & Spacing

The design system employs a **Fluid Grid** model with a condensed 4px baseline shift to accommodate "ERP-scale" information.

- **Sidebar:** A collapsible left-hand navigation (240px expanded, 64px collapsed) maximizes horizontal space for large data tables.
- **The 12-Column Grid:** Layouts follow a standard 12-column grid, but allow for nested "Card" layouts where internal padding is reduced to 12px or 16px to maintain density.
- **Sticky Elements:** Global search and primary action bars are pinned to the top of the viewport to ensure critical tools remain accessible during deep-scroll data entry.

## Elevation & Depth

To maintain a professional and clean look, elevation is achieved primarily through **Low-Contrast Outlines** and **Tonal Layers** rather than heavy shadows.

- **Surface Tiers:** The main background is `#f7fafc`. Workspace cards use a pure white background with a 1px `#e2e8f0` border.
- **Shadows:** Use a single, subtle "Ambient Shadow" for floating menus or modals (0px 4px 6px -1px rgba(0, 0, 0, 0.1)).
- **Interactive State:** Hovering over a table row should trigger a slight background tint (`#edf2f7`) rather than an elevation change to keep the layout stable.

## Shapes

The shape language is **Soft (0.25rem / 4px)**. This minimal rounding provides a modern feel while maintaining the structural, grid-aligned "boxiness" expected in enterprise software.

- **Standard Elements:** Buttons, input fields, and status badges use the 4px radius.
- **Large Containers:** Cards and modals may use up to 8px (rounded-lg) to subtly soften the overall UI, but should never exceed this to avoid a "consumer-grade" or overly casual appearance.

## Components

- **High-Density Tables:** Rows are set to a 32px height. Cell padding is horizontal-only (8px-12px) to pack data. Sort icons and filter triggers are integrated directly into the header row.
- **Multi-Section Forms:** Use "Section Groups" with sticky headers for long entry forms. Labels are placed above inputs to maximize field width.
- **Status Badges:** Compact, pill-shaped indicators with low-saturation background tints and high-saturation text (e.g., Light Green bg with Dark Green text).
- **Primary Buttons:** Solid Deep Blue (#1a2b4b) with white text. Secondary buttons use a Slate border with no fill.
- **Input Fields:** 1px border with a 32px height. Focused states use a 1px primary blue stroke and a subtle blue outer glow (2px).
- **Collapsible Sidebar:** Uses icons-only in collapsed mode with tooltips, and a nested tree structure in expanded mode for module navigation (e.g., Inventory > Warehouse > Stock Moves).