# Design 25 — FlowOS Spectrum Design System

## Default Palette (Light-First)

| Token | Value | Usage |
| :--- | :--- | :--- |
| `--fx-royal` | `#2459D9` | Primary brand actions, active navigation, links |
| `--fx-violet` | `#8266ED` | Secondary accents, ML/experiment tags, hero gradients |
| `--fx-aqua` | `#0AB7BA` | Governance locks, trust indicators, success accents |
| `--fx-soft-blue` | `#E8EFFF` | Active nav backgrounds, soft badges, skeleton loaders |
| `--fx-soft-violet` | `#F1EEFF` | Research and experiment highlights |
| `--fx-soft-mint` | `#E4FFF8` | `SHADOW_ONLY` and security status pills |
| `--fx-heading` | `#173B81` | High-contrast primary headings |
| `--fx-surface` | `#FFFFFF` | Cards, dialogs, sidebars, top bar |

An optional secondary dark mode (`[data-theme="dark"]`) is persisted per user via `PATCH /api/enterprise/auth/profile`. Light mode remains the default for all new sessions.

## Accessibility & Motion

- Skip-to-main-content link rendered at root (`layout.tsx`).
- Keyboard-accessible focus rings (`.fx-focus-ring`), Escape dismissal on mega menus, modals, and `Ctrl+K` command palette.
- Respects `@media (prefers-reduced-motion: reduce)`.
- Verified zero horizontal overflow at `1440×900`, `1280×720`, `768×1024`, and `390×844`.
- Source scan directive `@source "../../../../packages";` included in `globals.css` so Tailwind v4 compiles all utility classes from `@flowos/ui` and `@flowos/charts`.
