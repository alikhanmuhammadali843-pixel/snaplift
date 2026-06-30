import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://snaplift.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: "SnapLift — Extract Text from Screenshots",
    template: "%s | SnapLift",
  },
  description:
    "Upload screenshots and instantly extract visible English text. Free online OCR tool — copy, edit, share to WhatsApp/LinkedIn/Gmail, or export as PDF. No sign-up required.",
  keywords: ["OCR", "text extraction", "screenshot to text", "free OCR", "online OCR", "image to text"],
  authors: [{ name: "Ali Khan" }],
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "SnapLift",
    title: "SnapLift — Extract Text from Screenshots",
    description:
      "Upload screenshots and instantly extract visible English text. Copy, edit, share, or export as PDF.",
    url: baseUrl,
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "SnapLift OCR Tool" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "SnapLift — Extract Text from Screenshots",
    description:
      "Upload screenshots and instantly extract visible English text. Copy, edit, share, or export as PDF.",
    images: ["/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-video-preview": -1, "max-image-preview": "large", "max-snippet": -1 },
  },
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }, { url: "/favicon.ico", sizes: "48x48" }],
    shortcut: "/favicon.ico",
  },
  manifest: "/site.webmanifest",
  other: {
    "application-name": "SnapLift",
    "apple-mobile-web-app-title": "SnapLift",
    "apple-mobile-web-app-capable": "yes",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head />
      <body className="min-h-full flex flex-col bg-bg-primary text-fg-primary selection:bg-accent/20">
        <Script id="theme-init" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme:dark)').matches))document.documentElement.classList.add('dark')}catch(e){}` }} />
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-xl focus:bg-accent focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg focus:outline-none">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
