import { existsSync } from "node:fs";
import path from "node:path";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { BoxBuilder } from "@/components/home/box-builder";
import { HeroVideo } from "@/components/home/hero-video";
import { CategoryShortcuts, CollectionsGrid, CraftStory, OfferRibbon, ProductTabs, SectionHeading, Testimonials } from "@/components/home/sections";
import { Turntable } from "@/components/home/turntable";
import { Parallax, Reveal } from "@/components/motion/reveal";
import { RecipeBrowser } from "@/components/recipes/recipe-browser";
import { JsonLd } from "@/components/seo/json-ld";
import { getBusinessProfile, getCategories, getFeaturedReviews, getProducts, getRecipes, getSettings } from "@/lib/data";
import { absoluteUrl, DEFAULT_DESCRIPTION, DEFAULT_TITLE, pageMetadata, SITE_NAME } from "@/lib/metadata";
import { SITE_URL } from "@/lib/site";

export const metadata = pageMetadata({ title: DEFAULT_TITLE, absoluteTitle: true, description: DEFAULT_DESCRIPTION, path: "/" });

/** A hero video under /public that isn't there would 404 on every visit — fall back to the image. */
function playableVideo(url: string) {
  if (!url) return "";
  if (/^https:\/\//.test(url)) return url;
  const file = path.join(process.cwd(), "public", decodeURIComponent(url.split("?")[0]));
  return url.startsWith("/") && existsSync(file) ? url : "";
}

export default async function HomePage() {
  const [settings, categories, products, reviews, recipes, business] = await Promise.all([getSettings(), getCategories(), getProducts(), getFeaturedReviews(), getRecipes(), getBusinessProfile()]);

  const featured = products.filter((p) => p.isFeatured);
  const bestSellers = products.filter((p) => p.isBestseller);
  const newArrivals = [...products.filter((p) => p.isNewArrival), ...[...products].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))].filter((p, i, arr) => arr.findIndex((x) => x.id === p.id) === i);
  const boxProducts = [...products].sort((a, b) => b.popularity - a.popularity).filter((p) => p.category?.slug !== "sweets" || p.isBestseller);
  const collections = categories.map((c) => ({ ...c, count: products.filter((p) => p.categoryId === c.id).length }));

  const addr = business.registeredAddress;
  const sameAs = [business.instagramUrl, business.facebookUrl, business.youtubeUrl, business.xUrl, business.googleReviewUrl].filter((u): u is string => Boolean(u && /^https:\/\//.test(u)));
  const siteLd = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      legalName: business.legalName || undefined,
      url: `${SITE_URL}/`,
      logo: { "@type": "ImageObject", url: absoluteUrl("/images/brand/logo.png"), width: 500, height: 500 },
      image: absoluteUrl("/images/hero-kitchen.jpg"),
      description: DEFAULT_DESCRIPTION,
      email: business.supportEmail || undefined,
      telephone: business.phone || undefined,
      address:
        addr.city && addr.state
          ? { "@type": "PostalAddress", streetAddress: [addr.line1, addr.line2].filter(Boolean).join(", ") || undefined, addressLocality: addr.city, addressRegion: addr.state, postalCode: addr.pincode || undefined, addressCountry: "IN" }
          : undefined,
      contactPoint: business.phone ? { "@type": "ContactPoint", telephone: business.phone, email: business.supportEmail || undefined, contactType: "customer service", areaServed: "IN", availableLanguage: ["en", "te"] } : undefined,
      sameAs,
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      inLanguage: "en-IN",
      publisher: { "@id": `${SITE_URL}/#organization` },
      potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/shop?q={search_term_string}` }, "query-input": "required name=search_term_string" },
    },
  ];

  return (
    <>
      <JsonLd data={siteLd} />
      <HeroVideo videoUrl={playableVideo(settings.heroVideoUrl)} imageUrl={settings.heroImageUrl || "/images/hero-kitchen.jpg"} eyebrow={settings.heroEyebrow} title={settings.heroTitle} subtitle={settings.heroSubtitle} />

      <section className="container-x -mt-8 relative z-10">
        <div className="rounded-[1.6rem] bg-cream/95 p-3 shadow-[var(--shadow-soft)] ring-1 ring-line backdrop-blur sm:p-4">
          <CategoryShortcuts categories={categories} />
        </div>
      </section>

      <section className="container-x py-20 sm:py-28" aria-labelledby="collections">
        <SectionHeading eyebrow="Collections" title={<span id="collections">The Andhra pantry, curated</span>} intro="From fiery avakaya to jaggery-rich ariselu — explore the six families of flavour that fill our kitchen." />
        <CollectionsGrid categories={collections} />
      </section>

      <section className="relative overflow-hidden bg-ivory py-20 sm:py-28" aria-labelledby="spotlight">
        <div aria-hidden className="grain absolute inset-0 opacity-60" />
        <div className="container-x relative">
          <SectionHeading eyebrow="On the heritage platter" title={<span id="spotlight">Spin through our signature jars</span>} intro="Tap a jar on the platter or use the arrows — each one tells a story from an Andhra kitchen." />
          <Turntable products={featured.length >= 4 ? featured : products.slice(0, 8)} />
        </div>
      </section>

      <section className="container-x pt-16">
        <OfferRibbon />
      </section>

      <section className="container-x py-20 sm:py-24">
        <ProductTabs bestSellers={bestSellers.length ? bestSellers : products.slice(0, 8)} newArrivals={newArrivals.slice(0, 8)} />
      </section>

      <section id="heritage-box" className="scroll-mt-24 bg-sand/60 py-20 sm:py-28" aria-labelledby="box">
        <div className="container-x">
          <SectionHeading eyebrow="Build your heritage box" title={<span id="box">Fill a platter, gift a tradition</span>} intro="Pick your favourites in 250g jars — watch them land on the platter, then send the whole box to your bag in one tap." />
          <BoxBuilder products={boxProducts} />
        </div>
      </section>

      <section className="container-x py-20 sm:py-28">
        <CraftStory productCount={products.length} categoryCount={categories.length} />
      </section>

      <section className="relative isolate overflow-hidden py-28 text-cream sm:py-36">
        <Parallax className="absolute inset-0 -z-10" offset={80}>
          <div className="relative h-[130%] w-full -translate-y-[12%]">
            <Image src="/images/editorial/heritage-jars-2.jpg" alt="" fill sizes="100vw" className="object-cover" />
          </div>
        </Parallax>
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-maroon-ink/90 via-maroon/70 to-ink/40" />
        <Reveal className="container-x max-w-3xl">
          <p className="eyebrow !text-gold-soft">Festive specials</p>
          <h2 className="mt-3 font-display text-5xl font-medium leading-[1.02] sm:text-6xl">Sankranti sweets, packed with ghee &amp; nostalgia.</h2>
          <p className="mt-5 max-w-xl text-cream/80">Ariselu, chekkalu, boondhi and karappusa — order early, festive batches are made in small quantities.</p>
          <Link href="/shop?category=sweets,kharas" className="btn-gold mt-8">
            Shop festive treats <ArrowRight className="h-4 w-4" />
          </Link>
        </Reveal>
      </section>

      {/* Approved + featured reviews (Google and website), chosen in Admin → Reviews. With none yet, just the invite. */}
      <section className={reviews.length > 0 ? "py-20 sm:py-28" : "py-14"} aria-labelledby="reviews">
        <div className="container-x">
          <SectionHeading
            eyebrow="From our customers"
            title={<span id="reviews">{reviews.length > 0 ? "Letters from our tables" : "Tried our jars?"}</span>}
            intro={reviews.length > 0 ? "Real reviews from people who have ordered from our kitchen." : "Your review helps other families find honest, homemade Andhra food."}
          />
        </div>
        <Testimonials reviews={reviews} googleReviewUrl={business.googleReviewUrl} />
      </section>

      <section className="container-x pb-8" aria-labelledby="recipes">
        <SectionHeading
          align="left"
          eyebrow="Recipes & serving ideas"
          title={<span id="recipes">More ways to love every jar</span>}
          action={
            <Link href="/recipes" className="btn-outline">
              All recipes <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />
        <RecipeBrowser recipes={recipes} products={products.map((p) => ({ slug: p.slug, name: p.name }))} limit={3} />
      </section>
    </>
  );
}
