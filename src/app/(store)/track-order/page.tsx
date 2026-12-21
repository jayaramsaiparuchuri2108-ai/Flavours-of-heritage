import type { Metadata } from "next";
import { NOINDEX } from "@/lib/metadata";
import { PageHero } from "@/components/layout/page-hero";
import { TrackOrderForm } from "@/components/orders/track-order-form";

export const metadata: Metadata = { title: "Track your order", robots: NOINDEX };

export default async function TrackOrderPage({ searchParams }: { searchParams: Promise<{ order?: string; contact?: string }> }) {
  const sp = await searchParams;
  return (
    <>
      <PageHero eyebrow="Order status" title="Track your order" intro="Enter your order ID (from your confirmation email) and the email or phone number you used at checkout." />
      <section className="container-x py-12">
        <TrackOrderForm initialOrder={sp.order ?? ""} initialContact={sp.contact ?? ""} />
      </section>
    </>
  );
}
