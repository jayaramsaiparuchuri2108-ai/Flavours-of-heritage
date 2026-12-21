import type { Metadata } from "next";
import { absoluteUrl, breadcrumbLd, pageMetadata } from "@/lib/metadata";
import { PageHero } from "@/components/layout/page-hero";
import { RecipeBrowser } from "@/components/recipes/recipe-browser";
import { JsonLd } from "@/components/seo/json-ld";
import { getProducts, getRecipes } from "@/lib/data";

export const metadata: Metadata = pageMetadata({
  title: "Andhra Recipes & Serving Ideas",
  path: "/recipes",
  description:
    "Simple Andhra recipes and serving ideas with our pickles, karam podis and masalas, from avakaya annam to podi idli. Quick, comforting meals at home.",
});

export default async function RecipesPage() {
  const [recipes, products] = await Promise.all([getRecipes(), getProducts()]);
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Recipes", path: "/recipes" },
          ]),
          { "@context": "https://schema.org", "@type": "ItemList", itemListElement: recipes.map((r, i) => ({ "@type": "ListItem", position: i + 1, url: absoluteUrl(`/recipes/${r.slug}`) })) },
        ]}
      />
      <PageHero eyebrow="From our table to yours" title="Recipes & serving ideas" intro="Quick, comforting ways to cook with our jars — from avakaya annam to podi idli." />
      <section className="container-x py-14">
        <RecipeBrowser recipes={recipes} products={products.map((p) => ({ slug: p.slug, name: p.name }))} showFilters />
      </section>
    </>
  );
}
