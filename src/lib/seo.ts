import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { slugify } from "./utils";

export type SeoInput = {
  name: string;
  teluguName?: string;
  category?: string;
  shortDescription?: string;
  ingredients?: string;
  packs?: string[];
  tags?: string[];
};

export type SeoResult = { seoTitle: string; seoDescription: string; keywords: string[]; slug: string; source: "ai" | "fallback" };

const BRAND = "Flavours of Heritage";
export const SEO_LIMITS = { title: 60, description: 155, keywords: 10 } as const;

/** Trim to `max` chars on a word boundary, without a dangling separator. */
function clip(text: string, max: number) {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max + 1);
  const i = cut.lastIndexOf(" ");
  return (i > max * 0.6 ? cut.slice(0, i) : t.slice(0, max)).replace(/[\s,;:–—|-]+$/, "");
}

function cleanKeywords(list: string[]) {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const k of list) {
    const v = k.toLowerCase().replace(/\s+/g, " ").trim().slice(0, 60);
    if (v.length >= 3 && !seen.has(v)) {
      seen.add(v);
      out.push(v);
    }
  }
  return out.slice(0, SEO_LIMITS.keywords);
}

/** Deterministic generator — used when no API key is configured or the AI call fails. */
export function fallbackSeo(p: SeoInput): SeoResult {
  const name = p.name.trim();
  const category = (p.category ?? "").trim();
  const catLower = category.toLowerCase();

  const candidates = [`${name} | ${category ? `${category} | ` : ""}${BRAND}`, `${name} | ${BRAND}`, `${name} – Buy Online`, name];
  const seoTitle = clip(candidates.find((c) => c.length <= SEO_LIMITS.title) ?? name, SEO_LIMITS.title);

  // Add whole sentences only while they fit, so the description never ends mid-phrase.
  const lead = (p.shortDescription ?? "").split(/(?<=[.!?])\s/)[0]?.trim();
  const parts = [
    `Buy ${name}${p.teluguName ? ` (${p.teluguName})` : ""} online — handmade${catLower ? ` Andhra ${catLower}` : " in Andhra"} by ${BRAND}.`,
    lead ? (/[.!?]$/.test(lead) ? lead : `${lead}.`) : "",
    p.packs?.length ? `Packs: ${p.packs.join(", ")}.` : "",
    "Pan-India delivery & COD.",
  ].filter(Boolean);
  let desc = clip(parts[0], SEO_LIMITS.description);
  for (const part of parts.slice(1)) if (`${desc} ${part}`.length <= SEO_LIMITS.description) desc = `${desc} ${part}`;
  const seoDescription = desc;

  const n = name.toLowerCase();
  const keywords = cleanKeywords([
    n,
    `buy ${n} online`,
    `${n} price`,
    p.teluguName ?? "",
    catLower ? `andhra ${catLower}` : "",
    catLower ? `homemade ${catLower}` : "",
    catLower,
    ...(p.tags ?? []),
    `${n} near me`,
  ]);
  return { seoTitle, seoDescription, keywords, slug: slugify(name), source: "fallback" };
}

/* ------------------------------------------------------------------ */
/* Claude                                                              */
/* ------------------------------------------------------------------ */

const AiSeo = z.object({
  seoTitle: z.string().describe("Page <title>, at most 60 characters"),
  seoDescription: z.string().describe("Meta description, 130–155 characters"),
  keywords: z.array(z.string()).describe("6–10 lowercase search phrases"),
  slug: z.string().describe("lowercase-hyphenated ASCII URL slug, 2–6 words"),
});

const SYSTEM = `You write search metadata for product pages of ${BRAND}, an Indian direct-to-consumer brand selling handmade Andhra pickles, karam podis, spice powders, sweets and snacks. Shoppers are mostly in India and search in English, sometimes with Telugu words in Latin script (e.g. "avakaya", "gongura pachadi").

For the product you are given, return:
- seoTitle: at most ${SEO_LIMITS.title} characters. Lead with the product name as shoppers would search it. Append " | ${BRAND}" only if it still fits. No ALL CAPS, no emoji.
- seoDescription: 130–${SEO_LIMITS.description} characters, one or two plain sentences that would make a shopper click: what it is, what makes it special (handmade, Andhra recipe, notable ingredients), and a soft call to action. Mention pan-India delivery or COD only if space allows.
- keywords: 6–${SEO_LIMITS.keywords} distinct lowercase phrases real shoppers would type, mixing the product name, category, regional/Telugu names and buying intent ("buy … online"). No brand-only phrases.
- slug: lowercase ASCII words joined by hyphens, 2–6 words, describing the product; no brand name, no stop words, no numbers unless part of the product name.

Only describe what the product data supports. Do not invent ingredients, certifications, awards, prices or discounts, and make no health or medical claims (Indian food-labelling rules prohibit them).`;

let client: Anthropic | null = null;
export function aiSeoConfigured() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

/** Returns null when not configured or on any failure, so callers can fall back. */
export async function aiSeo(p: SeoInput): Promise<SeoResult | null> {
  if (!aiSeoConfigured()) return null;
  client ??= new Anthropic({ timeout: 45_000, maxRetries: 1 });
  try {
    const response = await client.beta.messages.parse({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      // If a safety classifier declines, the API retries on a fallback model inside the same call.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      // Short, well-specified task: low effort keeps it fast and cheap.
      output_config: { effort: "low", format: betaZodOutputFormat(AiSeo) },
      system: SYSTEM,
      messages: [{ role: "user", content: `Product data (JSON):\n${JSON.stringify(p, null, 2)}` }],
    });
    if (response.stop_reason === "refusal" || !response.parsed_output) return null;
    const out = response.parsed_output;
    const fb = fallbackSeo(p);
    return {
      seoTitle: clip(out.seoTitle, SEO_LIMITS.title) || fb.seoTitle,
      seoDescription: clip(out.seoDescription, SEO_LIMITS.description) || fb.seoDescription,
      keywords: cleanKeywords(out.keywords).length ? cleanKeywords(out.keywords) : fb.keywords,
      slug: slugify(out.slug) || fb.slug,
      source: "ai",
    };
  } catch (e) {
    if (e instanceof Anthropic.APIError) console.error(`[seo] Claude API error ${e.status}: ${e.message}`);
    else console.error("[seo] generation failed", e instanceof Error ? e.message : e);
    return null;
  }
}

export async function generateSeo(p: SeoInput): Promise<SeoResult> {
  return (await aiSeo(p)) ?? fallbackSeo(p);
}
