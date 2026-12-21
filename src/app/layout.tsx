import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import { CLERK_ROUTES, isClerkConfigured } from "@/lib/clerk-config";
import { DEFAULT_DESCRIPTION, DEFAULT_OG_IMAGE, DEFAULT_TITLE, SITE_NAME } from "@/lib/metadata";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: DEFAULT_TITLE, template: `%s | ${SITE_NAME}` },
  description: DEFAULT_DESCRIPTION,
  applicationName: SITE_NAME,
  // No canonical here on purpose: every page sets its own self-referencing one (lib/seo.ts).
  openGraph: { type: "website", locale: "en_IN", siteName: SITE_NAME, title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION, images: [DEFAULT_OG_IMAGE] },
  twitter: { card: "summary_large_image", title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION, images: [DEFAULT_OG_IMAGE.url] },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  // Search Console "HTML tag" verification; set GOOGLE_SITE_VERIFICATION in Vercel (just the content="…" value).
  verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION.trim() } : undefined,
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#7A1C24",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const document = (
    <html lang="en-IN" className={`${cormorant.variable} ${jakarta.variable}`} suppressHydrationWarning>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
  if (!isClerkConfigured) return document;
  return (
    <ClerkProvider
      signInUrl={CLERK_ROUTES.signInUrl}
      signUpUrl={CLERK_ROUTES.signUpUrl}
      signInFallbackRedirectUrl={CLERK_ROUTES.afterAuthUrl}
      signUpFallbackRedirectUrl={CLERK_ROUTES.afterAuthUrl}
      appearance={{
        variables: {
          colorPrimary: "#7A1C24",
          colorForeground: "#241612",
          colorPrimaryForeground: "#FAF6F2",
          colorBackground: "#FFFFFF",
          borderRadius: "0.9rem",
          fontFamily: "var(--font-jakarta), system-ui, sans-serif",
        },
      }}
    >
      {document}
    </ClerkProvider>
  );
}
