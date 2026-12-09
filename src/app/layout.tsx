import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { Translator } from "@/i18n/Translator";
import { InlineScript } from "@/i18n/InlineScript";
import { bootScript } from "@/i18n/languages";
import { themeBootScript } from "@/lib/theme";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const display = Instrument_Serif({ variable: "--font-display", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });

export const metadata: Metadata = {
  title: { default: "Caspa Studio: build your website with AI, then run your business from it", template: "%s · Caspa Studio" },
  description: "Build your website with AI, then add the tools to run your business. Sell products, take bookings, collect reviews, manage customers and automate your workflows, all from one place.",
};

export const viewport: Viewport = { themeColor: "#f4f4f5", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} ${display.variable} h-full antialiased`}>
      <head>
        {/* Applies the chosen language before the first paint. */}
        <InlineScript html={bootScript()} />
        {/* Applies light or dark mode in the dashboard before the first paint. */}
        <InlineScript html={themeBootScript()} />
      </head>
      <body className="min-h-full font-sans">
        {children}
        <Translator />
      </body>
    </html>
  );
}
