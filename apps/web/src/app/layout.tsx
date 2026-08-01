import type { Metadata } from "next";
import { AuthProvider } from "@/context/AuthContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { ThemeProvider } from "@/context/ThemeContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "ParkHost — Intelligent Parking Platform",
  description: "Enterprise Smart Parking Infrastructure, Spot Booking, Gate Verification, & Settlement Engine",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className="h-full antialiased selection:bg-emerald-500 selection:text-white"
    >
      <body className="min-h-full flex flex-col font-sans bg-slate-950 text-slate-100 dark:bg-slate-950 dark:text-slate-100 antialiased">
        <AuthProvider>
          <LanguageProvider>
            <ThemeProvider>{children}</ThemeProvider>
          </LanguageProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
