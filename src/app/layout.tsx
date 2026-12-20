import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import { CLERK_ROUTES, isClerkConfigured } from "@/lib/clerk-config";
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

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://flavoursofheritage.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: {
    default: "Flavours of Heritage — Artisanal Andhra Pickles, Podis & Sweets",
    template: "%s · Flavours of Heritage",
  },
  description:
    "Handmade Andhra pickles, stone-ground karam podis, masalas and festive sweets — small-batch, cold-pressed, and shipped across India.",
  openGraph: {
    type: "website",
    siteName: "Flavours of Heritage",
    images: ["/images/hero-kitchen.jpg"],
  },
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
