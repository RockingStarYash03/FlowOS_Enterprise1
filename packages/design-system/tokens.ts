/**
 * Design 25 — FlowOS Spectrum Design Tokens
 * Bright, clean, colorful enterprise financial research identity.
 */
export const SPECTRUM_COLORS = {
  royalBlue: "#2459D9",
  royalBlueHover: "#1D49B6",
  premiumViolet: "#8266ED",
  aquaTurquoise: "#0AB7BA",
  softBlue: "#E8EFFF",
  softMint: "#E4FFF8",
  softViolet: "#F1EEFF",
  primaryHeading: "#173B81",
  surface: "#FFFFFF",
  surfaceSubtle: "#F7F9FE",
  border: "#DCE5F7",
  borderStrong: "#C3D2F0",
  textBody: "#324565",
  textMuted: "#5F7293",
  success: "#059669",
  successBg: "#ECFDF5",
  warning: "#B45309",
  warningBg: "#FFFBEB",
  danger: "#B91C1C",
  dangerBg: "#FEF2F2",
} as const;

export const SPECTRUM_GRADIENTS = {
  primary: "linear-gradient(135deg, #2459D9 0%, #8266ED 58%, #0AB7BA 100%)",
  subtleHero:
    "radial-gradient(circle at 12% 18%, rgba(36, 89, 217, 0.12), transparent 44%), radial-gradient(circle at 86% 14%, rgba(130, 102, 237, 0.14), transparent 42%), radial-gradient(circle at 70% 82%, rgba(10, 183, 186, 0.12), transparent 44%), linear-gradient(180deg, #F8FAFF 0%, #FFFFFF 100%)",
  softBlueMint: "linear-gradient(135deg, #E8EFFF 0%, #F1EEFF 52%, #E4FFF8 100%)",
  button: "linear-gradient(135deg, #2459D9 0%, #5F5CE6 100%)",
} as const;

export const SPECTRUM_SHADOWS = {
  xs: "0 1px 2px rgba(23, 59, 129, 0.05)",
  sm: "0 4px 14px rgba(23, 59, 129, 0.06)",
  md: "0 12px 32px rgba(36, 89, 217, 0.10)",
  glow: "0 16px 40px rgba(130, 102, 237, 0.18)",
} as const;
