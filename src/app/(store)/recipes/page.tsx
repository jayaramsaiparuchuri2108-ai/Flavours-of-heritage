import type { Metadata } from "next";
import { PageHero } from "@/components/layout/page-hero";
import { RecipeBrowser } from "@/components/recipes/recipe-browser";
import { getProducts, getRecipes } from "@/lib/data";

export const metadata: Metadata = { title: "Recipes & serving ideas", description: "Simple Andhra recipes and serving ideas using our pickles, podis and masalas." };

export default async function RecipesPage() {
  const [recipes, products] = await Promise.all([getRecipes(), getProducts()]);
  return (
    <>
      <PageHero eyebrow="From our table to yours" title="Recipes & serving ideas" intro="Quick, comforting ways to cook with our jars — from avakaya annam to podi idli." />
      <section className="container-x py-14">
        <RecipeBrowser recipes={recipes} products={products.map((p) => ({ slug: p.slug, name: p.name }))} showFilters />
      </section>
    </>
  );
}
