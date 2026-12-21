import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/layout/page-hero";
import { JsonLd } from "@/components/seo/json-ld";
import { ShopCatalog } from "@/components/shop/shop-catalog";
import { getCategories, getProducts } from "@/lib/data";
import { absoluteUrl, breadcrumbLd, metaDescription, pageMetadata } from "@/lib/metadata";

type Params = { params: Promise<{ category: string }> };

async function load(slug: string) {
  const [categories, products] = await Promise.all([getCategories(), getProducts()]);
  const category = categories.find((c) => c.slug === slug) ?? null;
  return { category, categories, products, inCategory: category ? products.filter((p) => p.categoryId === category.id) : [] };
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { category, inCategory } = await load((await params).category);
  if (!category) notFound(); // before streaming → real HTTP 404
  const title = `Buy ${category.name} Online`.length <= 37 ? `Buy ${category.name} Online` : category.name;
  const description = metaDescription(
    category.description,
    `Shop ${inCategory.length} handmade ${category.name.toLowerCase()} from Flavours of Heritage, made in small batches in Andhra and delivered across India.`,
  );
  const image = category.image || inCategory[0]?.images[0];
  return pageMetadata({ title, description, path: `/shop/${category.slug}`, images: image ? [{ url: image, alt: category.name }] : undefined });
}

export default async function CategoryPage({ params }: Params) {
  const { category, categories, products, inCategory } = await load((await params).category);
  if (!category) notFound();
  const path = `/shop/${category.slug}`;

  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Shop", path: "/shop" },
            { name: category.name, path },
          ]),
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: category.name,
            url: absoluteUrl(path),
            description: category.description || undefined,
            mainEntity: {
              "@type": "ItemList",
              numberOfItems: inCategory.length,
              itemListElement: inCategory.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: absoluteUrl(`/products/${p.slug}`), name: p.name })),
            },
          },
        ]}
      />
      <div className="container-x pt-6">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-xs text-ink-muted">
          <Link href="/" className="hover:text-maroon">
            Home
          </Link>
          <ChevronRight className="h-3 w-3" aria-hidden />
          <Link href="/shop" className="hover:text-maroon">
            Shop
          </Link>
          <ChevronRight className="h-3 w-3" aria-hidden />
          <span className="text-ink" aria-current="page">
            {category.name}
          </span>
        </nav>
      </div>
      <PageHero eyebrow="The Heritage Pantry" title={category.name} intro={category.description || "Small-batch, handmade in Andhra and packed fresh to order."} />
      <section className="container-x py-12">
        <ShopCatalog products={products} categories={categories} initialCategories={[category.slug]} initialQuery="" />
      </section>
    </>
  );
}
