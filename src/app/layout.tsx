import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { Translator } from "@/i18n/Translator";
import { InlineScript } from "@/i18n/InlineScript";
import { bootScript } from "@/i18n/languages";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const display = Instrument_Serif({ variable: "--font-display", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });

export const metadata: Metadata = {
  title: { default: "Caspa Studio: AI website builder", template: "%s · Caspa Studio" },
  description: "Create, redesign, publish and manage beautiful websites using AI, all from one dashboard.",
};

export const viewport: Viewport = { themeColor: "#f6f6f8", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} ${display.variable} h-full antialiased`}>
      <head>
        {/* Applies the chosen language before the first paint. */}
        <InlineScript html={bootScript()} />
      </head>
      <body className="min-h-full font-sans">
        {children}
        <Translator />
      </body>
    </html>
  );
}
