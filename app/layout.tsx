import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { SITE_NAME, SITE_URL } from "@/lib/site";

// One family. design.md is explicit: strictly no sans-serif, one typeface for
// labels, prose, digits and headings alike. This is a terminal, and a terminal
// has one face.
//
// It was three for a while - Geist, then Open Sans, with Cormorant and later
// Source Serif carrying display. A serif masthead over a page of monospace
// numbers reads as a newspaper about a terminal rather than as the terminal.
const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

const DESCRIPTION =
  "Computational Mathematics. Sixty-second games for mental arithmetic and probability, generated from a seed so anyone can play the run you played.";

// `metadataBase` is what turns a relative image path into the absolute URL a
// chat app needs to unfurl a link. The default card is the site's own; a
// shared score replaces it with that score (app/share).
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_NAME,
  description: DESCRIPTION,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: DESCRIPTION,
    images: [{ url: "/api/og", width: 1200, height: 630, alt: "CMQuant" }],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: DESCRIPTION,
    images: ["/api/og"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-surface text-primary">{children}</body>
    </html>
  );
}
