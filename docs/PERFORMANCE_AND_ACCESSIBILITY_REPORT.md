# Performance & Accessibility Report

- **Next.js 16.5.3 Build Performance:** Full production compilation of 51 routes completed in `5.3s` (TypeScript verification `2.9s`, static prerendering `853ms`).
- **Default Experience Weight:** Original lightweight SVG artwork (`HeroIllustration.tsx`) and interactive SVG charts (`@flowos/charts`) eliminate heavy third-party charting/illustration bundles.
- **Accessibility Controls:**
  - Root skip-to-main-content link (`.fx-skip-link`).
  - Semantic landmarks (`<header>`, `<nav>`, `<main id="main-content">`, `<aside>`, `<footer>`).
  - Visible high-contrast keyboard focus rings (`.fx-focus-ring`).
  - `aria-label`, `aria-expanded`, `role="dialog"`, `aria-modal`, `role="alert"`, and Escape-key dismissal across mega menus, modals, and `Ctrl+K` command palette.
  - `@media (prefers-reduced-motion: reduce)` honored globally in `spectrum.css`.
- **Responsive Design:** Verified zero horizontal scroll across `390px`, `768px`, `1280px`, and `1440px`.
