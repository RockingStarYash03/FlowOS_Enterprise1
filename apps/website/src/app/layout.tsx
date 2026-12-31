import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "FlowOS Enterprise — Quantitative Research & Model Governance Platform",
  description:
    "A unified platform for machine learning research, data intelligence, model governance, and responsible quantitative analysis. Local research environment (SHADOW_ONLY).",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" className={inter.variable} suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        <a href="#main-content" className="fx-skip-link">
          Skip to main content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
