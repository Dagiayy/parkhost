import type { Metadata } from "next";
import { AuthProvider } from "@/context/AuthContext";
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
      <body className="min-h-full flex flex-col font-sans bg-slate-950 text-slate-100 antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
