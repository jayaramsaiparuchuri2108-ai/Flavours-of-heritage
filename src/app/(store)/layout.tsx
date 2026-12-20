import { MotionProvider } from "@/components/motion/motion-provider";
import { BrandPreloader } from "@/components/brand/brand-preloader";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { CartProvider } from "@/components/cart/cart-context";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { RouteProgress } from "@/components/layout/route-progress";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { WhatsAppFab } from "@/components/layout/whatsapp-fab";
import { getSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  const publicSettings = {
    freeShippingThreshold: settings.freeShippingThreshold,
    shippingFee: settings.shippingFee,
    codEnabled: settings.codEnabled,
    codFee: settings.codFee,
    whatsappNumber: settings.whatsappNumber,
    supportPhone: settings.supportPhone,
    supportEmail: settings.supportEmail,
  };

  return (
    <MotionProvider>
      <CartProvider settings={publicSettings}>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[90] focus:rounded-full focus:bg-maroon focus:px-4 focus:py-2 focus:text-cream">
          Skip to content
        </a>
        <BrandPreloader />
        <RouteProgress />
        <AnnouncementBar messages={settings.announcements} />
        <SiteHeader />
        <main id="main" className="min-h-[60vh]">
          {children}
        </main>
        <SiteFooter settings={settings} />
        <CartDrawer />
        <WhatsAppFab number={settings.whatsappNumber} />
      </CartProvider>
    </MotionProvider>
  );
}
