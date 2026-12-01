# ChatCraft Domain Glossary

Shared domain language for ChatCraft's deepened modules and seams. Keep module names and seams aligned with these terms.

## Core Modules

- **Theme Schema** (`src/types/themeSchema.ts`, `src/types/theme.ts`): Single source of truth for theme enum tuples, derived union types, and numeric clamp bounds shared across sanitization, CSS emission, and UI controls.
- **Surface & Text FX** (`src/engine/css/layoutAndTypography.ts`): Pure CSS primitive builders for card and element surfaces (background fill, patterns, gradients, corner radii, shadow presets, backdrop blur) and typography effects (multi-ring text outline, glow, gradient text).
- **Composer Domain** (`src/engine/composer/`): Pure state model and 2D geometry module for the Freeform Card Composer—owns element defaults, mutations, pruning, card/element visibility, cross-tab sync, and magnetic snap calculation.
- **Card Composer CSS** (`src/engine/css/cardComposer.ts`): Pure CSS emitter for per-card freeform layouts, dynamic CSS Anchor Positioning (`anchor-scope` / `anchor-name` / `position-anchor`), and element motions.
- **Preview Iframe** (`src/components/preview/previewIframeEngine.ts`): Pure YouTube Live Chat mock DOM builder, iframe `srcDoc` factory, and the single security seam for Google Fonts `@import` allowlisting and style injection.
- **Theme Workspace** (`src/workspace/`): Headless theme document controller and React Context owning active config, baseline diffing, undo/redo history, automatic composer sync, preset CRUD, built-in overrides, favorites, and JSON/URL import-export behind a substitutable **Storage Adapter**.
- **Studio Commands** (`src/workspace/studioCommands.ts`): Declarative command and keyboard shortcut registry unifying global `keydown` dispatch and the Command Palette UI.
