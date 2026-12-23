import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Kubera – Gomatha Realtors | Interactive 3D Layout",
  description:
    "Real-time photorealistic 3D plotted layout viewer for Kubera by Gomatha Realtors, Chinthalapalem, Kothavalasa Mandal, Vizianagaram Dist. Explore 94 plots with live availability, sun lighting, dimensions, and EMI calculator.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#10141a",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable}`}>
      <body className="font-[family-name:var(--font-inter)] bg-[#10141a] text-[#f4f6f9] overflow-hidden select-none">
        {children}
      </body>
    </html>
  );
}
