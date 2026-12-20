import { NextResponse } from "next/server";
import { handle } from "@/lib/api";
import { getProducts } from "@/lib/data";

export const GET = handle(async (req: Request) => {
  const q = new URL(req.url).searchParams.get("q")?.trim().toLowerCase() ?? "";
  const products = await getProducts();
  const terms = q.split(/\s+/).filter(Boolean);
  const scored = products
    .map((p) => {
      const hay = [p.name, p.teluguName, p.shortDescription, p.category?.name ?? "", ...p.tags].join(" ").toLowerCase();
      const score = terms.length === 0 ? p.popularity : terms.reduce((s, t) => s + (p.name.toLowerCase().includes(t) ? 10 : hay.includes(t) ? 3 : -100), 0);
      return { p, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
  return NextResponse.json({
    results: scored.map(({ p }) => ({
      slug: p.slug,
      name: p.name,
      category: p.category?.name ?? "",
      image: p.images[0] ?? "",
      price: Math.min(...p.variants.map((v) => v.price)),
    })),
  });
});
