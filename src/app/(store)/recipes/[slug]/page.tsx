import { ArrowRight, ChevronRight, Clock, Users } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/json-ld";
import { getProducts, getRecipes } from "@/lib/data";
import { absoluteUrl, breadcrumbLd, isoDuration, metaDescription, pageMetadata, SITE_NAME } from "@/lib/metadata";

type Params = { params: Promise<{ slug: string }> };

async function getRecipe(slug: string) {
  return (await getRecipes()).find((r) => r.slug === slug) ?? null;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const recipe = await getRecipe((await params).slug);
  if (!recipe) notFound(); // before streaming → real HTTP 404
  const t = `${recipe.title} Recipe`;
  return pageMetadata({
    title: t.length <= 37 ? t : recipe.title,
    type: "article",
    path: `/recipes/${recipe.slug}`,
    description: metaDescription(recipe.excerpt, `Ready in ${recipe.prepTime}, serves ${recipe.serves}.`, "An easy Andhra recipe from the Flavours of Heritage kitchen."),
    images: recipe.image ? [{ url: recipe.image, alt: recipe.title }] : undefined,
  });
}

export default async function RecipePage({ params }: Params) {
  const recipe = await getRecipe((await params).slug);
  if (!recipe) notFound();
  const products = (await getProducts()).filter((p) => recipe.productSlugs.includes(p.slug));
  const path = `/recipes/${recipe.slug}`;
  const duration = isoDuration(recipe.prepTime);

  return (
    <>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "Recipe",
            name: recipe.title,
            description: recipe.excerpt || undefined,
            image: recipe.image ? [absoluteUrl(recipe.image)] : undefined,
            author: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
            datePublished: new Date(recipe.createdAt).toISOString().slice(0, 10),
            recipeCategory: recipe.category,
            recipeCuisine: "Andhra, South Indian",
            recipeYield: `${recipe.serves} servings`,
            totalTime: duration,
            recipeIngredient: recipe.ingredients,
            recipeInstructions: recipe.steps.map((text, i) => ({ "@type": "HowToStep", position: i + 1, text })),
            url: absoluteUrl(path),
          },
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Recipes", path: "/recipes" },
            { name: recipe.title, path },
          ]),
        ]}
      />
      <div className="container-x py-6">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-xs text-ink-muted">
          <Link href="/" className="hover:text-maroon">
            Home
          </Link>
          <ChevronRight className="h-3 w-3" aria-hidden />
          <Link href="/recipes" className="hover:text-maroon">
            Recipes
          </Link>
          <ChevronRight className="h-3 w-3" aria-hidden />
          <span className="text-ink" aria-current="page">
            {recipe.title}
          </span>
        </nav>
      </div>

      <article className="container-x pb-20">
        <header className="max-w-3xl">
          <p className="eyebrow">{recipe.category}</p>
          <h1 className="mt-2 font-display text-5xl font-medium leading-[1.02] sm:text-6xl">{recipe.title}</h1>
          {recipe.excerpt && <p className="mt-4 text-lg leading-relaxed text-ink-soft">{recipe.excerpt}</p>}
          <p className="mt-5 flex gap-5 text-sm text-ink-muted">
            <span className="flex items-center gap-1.5">
              <Clock className="h-4 w-4" aria-hidden /> {recipe.prepTime}
            </span>
            <span className="flex items-center gap-1.5">
              <Users className="h-4 w-4" aria-hidden /> Serves {recipe.serves}
            </span>
          </p>
        </header>

        {recipe.image && (
          <div className="relative mt-8 aspect-[16/8] overflow-hidden rounded-[2rem] bg-sand">
            <Image src={recipe.image} alt={recipe.title} fill priority sizes="(min-width:1280px) 1200px, 100vw" className="object-cover" />
          </div>
        )}

        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_1.5fr]">
          <section aria-labelledby="ingredients-heading">
            <h2 id="ingredients-heading" className="font-display text-3xl">
              Ingredients
            </h2>
            <ul className="mt-4 space-y-2.5 text-ink">
              {recipe.ingredients.map((i) => (
                <li key={i} className="flex gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" aria-hidden />
                  {i}
                </li>
              ))}
            </ul>
            {products.length > 0 && (
              <div className="mt-8 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-ink-soft">Made with</h3>
                {products.map((p) => (
                  <Link key={p.slug} href={`/products/${p.slug}`} className="flex items-center justify-between rounded-xl bg-ivory px-4 py-3 text-sm font-semibold ring-1 ring-line hover:text-maroon">
                    {p.name} <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                ))}
              </div>
            )}
          </section>
          <section aria-labelledby="method-heading">
            <h2 id="method-heading" className="font-display text-3xl">
              Method
            </h2>
            <ol className="mt-4 space-y-5">
              {recipe.steps.map((step, i) => (
                <li key={i} className="flex gap-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-maroon font-display text-lg text-cream">{i + 1}</span>
                  <span className="pt-1.5 leading-relaxed text-ink">{step}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <p className="mt-14">
          <Link href="/recipes" className="btn-outline">
            More recipes
          </Link>
        </p>
      </article>
    </>
  );
}
