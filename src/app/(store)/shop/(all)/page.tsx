import type { Metadata } from "next";
import { PageHero } from "@/components/layout/page-hero";
import { JsonLd } from "@/components/seo/json-ld";
import { ShopCatalog } from "@/components/shop/shop-catalog";
import { getCategories, getProducts } from "@/lib/data";
import { breadcrumbLd, NOINDEX, pageMetadata } from "@/lib/metadata";

type Search = { searchParams: Promise<{ category?: string; q?: string }> };

const SHOP_META = pageMetadata({
  title: "Shop Andhra Pickles, Podis & Sweets",
  path: "/shop",
  description: "Browse every Flavours of Heritage jar: homemade Andhra pickles, karam podis, spice powders, sweets and kharas, made in small batches and shipped across India.",
});

export async function generateMetadata({ searchParams }: Search): Promise<Metadata> {
  const sp = await searchParams;
  // Search results and multi-category filter views are thin duplicates of /shop: keep them out of the index.
  if (sp.q?.trim() || sp.category?.trim()) return { ...SHOP_META, alternates: undefined, robots: NOINDEX };
  return SHOP_META;
}

export default async function ShopPage({ searchParams }: Search) {
  const sp = await searchParams;
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);
  const initialCategories = (sp.category ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => categories.some((c) => c.slug === s));

  return (
    <>
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Shop", path: "/shop" }])} />
      <PageHero eyebrow="The Heritage Pantry" title="Shop everything" intro="Small-batch pickles, podis, masalas and festive sweets — every jar handmade in Andhra and packed fresh to order." />
      <section className="container-x py-12">
        <ShopCatalog products={products} categories={categories} initialCategories={initialCategories} initialQuery={sp.q ?? ""} />
      </section>
    </>
  );
}
