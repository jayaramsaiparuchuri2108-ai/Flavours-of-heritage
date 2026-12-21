import { notFound } from "next/navigation";
import { getRecipes } from "@/lib/data";

/** Runs before streaming starts, so an unknown recipe is a real HTTP 404. */
export default async function RecipeLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!(await getRecipes()).some((r) => r.slug === slug)) notFound();
  return children;
}
