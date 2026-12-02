import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AnalysisProvider } from "@/hooks/useAnalysis";
import { ChatProvider } from "@/hooks/useChat";
import { CompareProvider } from "@/hooks/useCompare";
import { AppShell } from "@/components/AppShell";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "LetterLens — Understand your documents",
  description:
    "Upload a document and let LetterLens explain it in simple language, highlight important deadlines and help you decide your next step.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full">
        <AnalysisProvider>
          <ChatProvider>
            <CompareProvider>
              <AppShell>{children}</AppShell>
            </CompareProvider>
          </ChatProvider>
        </AnalysisProvider>
      </body>
    </html>
  );
}
