import { ChevronRight, Clock, Leaf, PackageCheck, ShieldCheck, Snowflake, Truck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Reveal } from "@/components/motion/reveal";
import { RatingStars, SpiceMeter } from "@/components/product/product-bits";
import { ProductCard } from "@/components/product/product-card";
import { AddToCartPanel, PincodeChecker, ProductGallery, ReviewForm } from "@/components/product/product-detail-client";
import { getCurrentUser } from "@/lib/auth";
import { JsonLd } from "@/components/seo/json-ld";
import { getBusinessProfile, getProductBySlug, getProductReviews, getProducts, getRedirectSlug, getSettings } from "@/lib/data";
import { absoluteUrl, breadcrumbLd, metaDescription, pageMetadata, SITE_NAME } from "@/lib/metadata";
import { formatDate } from "@/lib/utils";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  // Resolved here (before streaming starts) so missing pages get a real 404 and renamed ones a real 308.
  if (!product) {
    const current = await getRedirectSlug(slug);
    if (current) permanentRedirect(`/products/${current}`);
    notFound();
  }
  const short = `Buy ${product.name} Online`;
  const description = metaDescription(product.seoDescription || product.shortDescription, product.description.split(/(?<=\.)\s/)[0]);
  return {
    // seoTitle is written as a complete <title>, so it skips the layout's "| Flavours of Heritage" template.
    ...pageMetadata({
      title: product.seoTitle || (short.length <= 37 ? short : product.name),
      absoluteTitle: Boolean(product.seoTitle),
      description,
      path: `/products/${product.slug}`,
      images: product.images.slice(0, 4).map((url) => ({ url, alt: product.name })),
    }),
    keywords: product.seoKeywords.length ? product.seoKeywords : undefined,
  };
}

export default async function ProductPage({ params }: Params) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) {
    // Old URL after a slug change → permanent (308) redirect keeps links and search rankings.
    const current = await getRedirectSlug(slug);
    if (current) permanentRedirect(`/products/${current}`);
    notFound();
  }

  const [reviews, all, user, business, settings] = await Promise.all([getProductReviews(product.id, product.slug), getProducts(), getCurrentUser(), getBusinessProfile(), getSettings()]);
  const related = all.filter((p) => p.id !== product.id && p.categoryId === product.categoryId).slice(0, 4);
  const fill = related.length < 4 ? all.filter((p) => p.id !== product.id && !related.includes(p)).slice(0, 4 - related.length) : [];

  const path = `/products/${product.slug}`;
  const url = absoluteUrl(path);
  const shippingRate = (price: number) => (settings.freeShippingThreshold > 0 && price >= settings.freeShippingThreshold ? 0 : settings.shippingFee);
  // Ratings and reviews come only from real, approved reviews of this product; omitted when there are none.
  const productLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${url}#product`,
    name: product.name,
    description: product.seoDescription || product.shortDescription || product.description,
    image: product.images.map(absoluteUrl),
    sku: product.variants[0]?.sku || product.slug,
    url,
    category: product.category?.name,
    brand: { "@type": "Brand", name: SITE_NAME },
    offers: product.variants.map((v) => ({
      "@type": "Offer",
      name: `${product.name} – ${v.label}`,
      sku: v.sku || `${product.slug}-${v.id}`,
      url,
      price: v.price.toFixed(2),
      priceCurrency: "INR",
      itemCondition: "https://schema.org/NewCondition",
      availability: v.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      seller: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
      shippingDetails: {
        "@type": "OfferShippingDetails",
        shippingRate: { "@type": "MonetaryAmount", value: shippingRate(v.price), currency: "INR" },
        shippingDestination: { "@type": "DefinedRegion", addressCountry: "IN" },
      },
    })),
    ...(product.reviewCount > 0 && reviews.length > 0
      ? {
          aggregateRating: { "@type": "AggregateRating", ratingValue: (product.rating / 10).toFixed(1), reviewCount: product.reviewCount, bestRating: 5, worstRating: 1 },
          review: reviews.slice(0, 10).map((r) => ({
            "@type": "Review",
            author: { "@type": "Person", name: r.name },
            datePublished: new Date(r.publishedAt ?? r.createdAt).toISOString().slice(0, 10),
            reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5, worstRating: 1 },
            reviewBody: r.comment || undefined,
          })),
        }
      : {}),
  };
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Shop", path: "/shop" },
    ...(product.category ? [{ name: product.category.name, path: `/shop/${product.category.slug}` }] : []),
    { name: product.name, path },
  ];

  return (
    <>
      <JsonLd data={[productLd, breadcrumbLd(crumbs)]} />
      <div className="container-x py-6">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-xs text-ink-muted">
          <Link href="/" className="hover:text-maroon">
            Home
          </Link>
          <ChevronRight className="h-3 w-3" />
          <Link href="/shop" className="hover:text-maroon">
            Shop
          </Link>
          {product.category && (
            <>
              <ChevronRight className="h-3 w-3" />
              <Link href={`/shop/${product.category.slug}`} className="hover:text-maroon">
                {product.category.name}
              </Link>
            </>
          )}
          <ChevronRight className="h-3 w-3" />
          <span className="text-ink" aria-current="page">
            {product.name}
          </span>
        </nav>
      </div>

      <section className="container-x grid gap-10 pb-16 lg:grid-cols-2 lg:gap-16">
        <Reveal className="lg:sticky lg:top-28 lg:self-start">
          <ProductGallery images={product.images} name={product.name} />
        </Reveal>

        <Reveal delay={0.1}>
          <p className="eyebrow">{product.category?.name}</p>
          <h1 className="mt-2 font-display text-5xl font-medium leading-[1.02] sm:text-6xl">{product.name}</h1>
          {product.teluguName && <p className="mt-1 text-xl text-gold">{product.teluguName}</p>}
          <div className="mt-4 flex flex-wrap items-center gap-5">
            {product.reviewCount > 0 && <RatingStars rating={product.rating} count={product.reviewCount} size="md" />}
            {product.spiceLevel > 0 && <SpiceMeter level={product.spiceLevel} />}
          </div>
          <p className="mt-6 text-lg leading-relaxed text-ink-soft">{product.shortDescription}</p>

          <div className="mt-8">
            <AddToCartPanel product={product} />
          </div>

          <ul className="mt-8 grid grid-cols-2 gap-3 text-sm">
            {[
              { Icon: Leaf, t: "No preservatives" },
              { Icon: ShieldCheck, t: "Leak-proof packing" },
              { Icon: Truck, t: "Pan-India delivery" },
              { Icon: PackageCheck, t: "COD available" },
            ].map(({ Icon, t }) => (
              <li key={t} className="flex items-center gap-2.5 rounded-xl bg-ivory px-3 py-2.5 ring-1 ring-line">
                <Icon className="h-4 w-4 text-maroon" aria-hidden /> {t}
              </li>
            ))}
          </ul>

          <div className="mt-6">
            <PincodeChecker />
          </div>

          <div className="mt-8 divide-y divide-line rounded-2xl border border-line bg-ivory">
            <Detail title="The story" open>
              <p>{product.description}</p>
            </Detail>
            <Detail title="Ingredients">
              <p>{product.ingredients}</p>
            </Detail>
            <Detail title="Storage & shelf life">
              <p className="flex items-start gap-2">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-gold" /> {product.shelfLife}
              </p>
              <p className="mt-2 flex items-start gap-2">
                <Snowflake className="mt-0.5 h-4 w-4 shrink-0 text-gold" /> {product.storage}
              </p>
            </Detail>
            <Detail title="Food safety & licence">
              <p className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <span>
                  FSSAI Reg. No. <strong className="font-semibold text-ink">{business.fssai}</strong>
                  <span className="block text-ink-muted">Registered with the Food Safety and Standards Authority of India under the FSS Act, 2006.</span>
                </span>
              </p>
            </Detail>
          </div>
        </Reveal>
      </section>

      <section className="border-t border-line bg-ivory/60 py-16" aria-labelledby="reviews-heading">
        <div className="container-x grid gap-10 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <p className="eyebrow">Reviews</p>
            <h2 id="reviews-heading" className="mt-2 font-display text-4xl">
              What customers say
            </h2>
            {product.reviewCount > 0 ? (
              <div className="mt-4 flex items-center gap-4">
                <span className="font-display text-6xl font-semibold text-maroon">{(product.rating / 10).toFixed(1)}</span>
                <div>
                  <RatingStars rating={product.rating} size="md" />
                  <p className="mt-1 text-sm text-ink-muted">
                    Based on {product.reviewCount} {product.reviewCount === 1 ? "review" : "reviews"}
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-ink-muted">No ratings yet. Tried this jar? Your review helps other families choose.</p>
            )}
            <div className="mt-8">
              <ReviewForm productId={product.id} signedIn={!!user} />
            </div>
          </div>
          <ul className="space-y-4">
            {reviews.length === 0 && <li className="card p-6 text-sm text-ink-muted">No reviews yet — be the first to share yours.</li>}
            {reviews.map((r) => (
              <li key={r.id} className="card p-6">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-maroon font-display text-lg text-cream">{r.name.charAt(0)}</span>
                    <div>
                      <p className="text-sm font-semibold">{r.name}</p>
                      <p className="text-xs text-ink-muted">
                        {r.location ? `${r.location} · ` : ""}
                        {formatDate(r.createdAt)}
                      </p>
                    </div>
                  </div>
                  <RatingStars rating={r.rating} />
                </div>
                <p className="mt-4 leading-relaxed text-ink-soft">{r.comment}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container-x py-16" aria-labelledby="related-heading">
        <h2 id="related-heading" className="mb-8 font-display text-4xl">
          You may also love
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {[...related, ...fill].map((p) => (
            <ProductCard key={p.id} product={p} idPrefix="related" />
          ))}
        </div>
      </section>
    </>
  );
}

function Detail({ title, children, open }: { title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details className="group px-5 py-4" open={open}>
      <summary className="flex cursor-pointer list-none items-center justify-between font-semibold text-ink [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronRight className="h-4 w-4 transition-transform group-open:rotate-90" aria-hidden />
      </summary>
      <div className="mt-3 text-sm leading-relaxed text-ink-soft">{children}</div>
    </details>
  );
}
