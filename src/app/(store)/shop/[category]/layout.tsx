import { notFound } from "next/navigation";
import { getCategories } from "@/lib/data";

/** Runs before streaming starts, so an unknown category is a real HTTP 404. */
export default async function CategoryLayout({ children, params }: { children: React.ReactNode; params: Promise<{ category: string }> }) {
  const { category } = await params;
  if (!(await getCategories()).some((c) => c.slug === category)) notFound();
  return children;
}
