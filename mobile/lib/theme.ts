export const colors = {
  // Primary
  primary: "#3b82f6",
  primaryDark: "#2563eb",
  primaryLight: "#93c5fd",

  // Background
  bg: "#0f1623",
  bgCard: "#1a2235",
  bgInput: "#1e2a3a",
  bgHover: "#1f2d42",

  // Text
  textPrimary: "#f1f5f9",
  textSecondary: "#94a3b8",
  textMuted: "#475569",

  // Border
  border: "rgba(255,255,255,0.08)",
  borderLight: "rgba(255,255,255,0.04)",

  // Status
  success: "#22c55e",
  successBg: "rgba(34,197,94,0.12)",
  warning: "#f59e0b",
  warningBg: "rgba(245,158,11,0.12)",
  error: "#ef4444",
  errorBg: "rgba(239,68,68,0.12)",
  info: "#3b82f6",
  infoBg: "rgba(59,130,246,0.12)",

  // Purple (AI)
  purple: "#8b5cf6",
  purpleBg: "rgba(139,92,246,0.12)",
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
};

export const typography = {
  h1: { fontSize: 28, fontWeight: "700" as const, color: "#f1f5f9" },
  h2: { fontSize: 22, fontWeight: "700" as const, color: "#f1f5f9" },
  h3: { fontSize: 18, fontWeight: "600" as const, color: "#f1f5f9" },
  body: { fontSize: 15, fontWeight: "400" as const, color: "#e2e8f0" },
  bodySmall: { fontSize: 13, fontWeight: "400" as const, color: "#94a3b8" },
  caption: { fontSize: 11, fontWeight: "400" as const, color: "#64748b" },
  label: { fontSize: 12, fontWeight: "600" as const, color: "#94a3b8" },
};
