import type { Metadata, Viewport } from "next";
import { Geist_Mono, Instrument_Serif, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { InlineScript } from "@/i18n/InlineScript";
import { themeBootScript } from "@/lib/theme";

// Plus Jakarta Sans: modern and friendly, with rounded, open letters, for everything people read and click.
const geistSans = Plus_Jakarta_Sans({ variable: "--font-geist-sans", subsets: ["latin"], display: "swap", weight: ["400", "500", "600", "700", "800"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const display = Instrument_Serif({ variable: "--font-display", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });

export const metadata: Metadata = {
  title: { default: "Maxxe: your business, built smarter", template: "%s · Maxxe" },
  description: "Build it. Run it. Grow it. Create your website with AI, then manage everything your business needs to succeed. From online sales and bookings to customers, reviews and automation. All in one place.",
};

export const viewport: Viewport = { themeColor: "#f4f4f5", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} ${display.variable} h-full antialiased`}>
      <head>
        {/* The site is in English only: forget any language picked before. */}
        <InlineScript html={`try{document.cookie="caspa_lang=;path=/;max-age=0;samesite=lax"}catch(e){}`} />
        {/* Applies light or dark mode in the dashboard before the first paint. */}
        <InlineScript html={themeBootScript()} />
      </head>
      <body className="min-h-full font-sans">
        {children}
      </body>
    </html>
  );
}
