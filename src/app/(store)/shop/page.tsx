import type { Metadata } from "next";
import { PageHero } from "@/components/layout/page-hero";
import { ShopCatalog } from "@/components/shop/shop-catalog";
import { getCategories, getProducts } from "@/lib/data";

export const metadata: Metadata = {
  title: "Shop all pickles, podis & sweets",
  description: "Browse handmade Andhra pickles, karam podis, spice powders, sweets and kharas from Flavours of Heritage.",
};

export default async function ShopPage({ searchParams }: { searchParams: Promise<{ category?: string; q?: string }> }) {
  const sp = await searchParams;
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);
  const initialCategories = (sp.category ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => categories.some((c) => c.slug === s));
  const active = initialCategories.length === 1 ? categories.find((c) => c.slug === initialCategories[0]) : null;

  return (
    <>
      <PageHero eyebrow="The Heritage Pantry" title={active ? active.name : "Shop everything"} intro={active?.description || "Small-batch pickles, podis, masalas and festive sweets — every jar handmade in Andhra and packed fresh to order."} />
      <section className="container-x py-12">
        <ShopCatalog products={products} categories={categories} initialCategories={initialCategories} initialQuery={sp.q ?? ""} />
      </section>
    </>
  );
}
