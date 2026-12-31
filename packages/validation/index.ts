/**
 * Shared Zod validation schemas for FlowOS Enterprise forms & API boundaries.
 */
import { z } from "zod";

export const passwordSchema = z
  .string()
  .min(12, "Password must be at least 12 characters")
  .max(128, "Password must be at most 128 characters")
  .refine((v) => /[A-Z]/.test(v), "Include at least one uppercase letter")
  .refine((v) => /[a-z]/.test(v), "Include at least one lowercase letter")
  .refine((v) => /[0-9]/.test(v), "Include at least one digit")
  .refine((v) => /[^A-Za-z0-9]/.test(v), "Include at least one symbol");

export const signupSchema = z.object({
  full_name: z.string().trim().min(2, "Enter your full name").max(120),
  email: z.string().trim().email("Enter a valid work email").max(254),
  job_title: z.string().trim().max(100).optional().default(""),
  password: passwordSchema,
  organization_name: z.string().trim().max(120).optional().default(""),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password").max(128),
});

export const totpCodeSchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit authenticator code"),
});

export const recoveryCodeSchema = z.object({
  code: z.string().trim().min(8, "Enter a valid recovery code").max(32),
});

export const demoRequestSchema = z.object({
  full_name: z.string().trim().min(2, "Full name is required").max(120),
  work_email: z.string().trim().email("Valid work email is required").max(254),
  organization: z.string().trim().min(2, "Organization is required").max(120),
  role_title: z.string().trim().max(100).optional().default(""),
  message: z.string().trim().max(1500).optional().default(""),
});

export const inviteMemberSchema = z.object({
  email: z.string().trim().email("Valid email is required").max(254),
  role: z.enum([
    "org_admin",
    "ml_engineer",
    "quant_researcher",
    "data_engineer",
    "risk_analyst",
    "compliance_officer",
    "enterprise_viewer",
  ]),
});

export const watchlistSchema = z.object({
  name: z.string().trim().min(2).max(80),
  book: z.enum(["growth", "value", "russell"]),
  tickers: z.array(z.string().trim().regex(/^[A-Z0-9.\-]{1,10}$/)).min(1).max(50),
});

/** Safe internal redirect sanitizer to block open redirects. */
export function safeRedirectPath(raw: string | null | undefined, fallback = "/app"): string {
  if (!raw || typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\") || trimmed.includes("://")) {
    return fallback;
  }
  return trimmed;
}
