import { notFound, permanentRedirect } from "next/navigation";
import { getProductBySlug, getRedirectSlug } from "@/lib/data";

/**
 * Checked here, above this route's loading.tsx, so it runs before the response starts streaming:
 * unknown products get a real HTTP 404 and renamed ones a real 308 (no soft 404s for Google).
 */
export default async function ProductLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!(await getProductBySlug(slug))) {
    const current = await getRedirectSlug(slug);
    if (current) permanentRedirect(`/products/${current}`);
    notFound();
  }
  return children;
}
