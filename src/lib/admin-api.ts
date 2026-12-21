import "server-only";
import { z } from "zod";
import { handle } from "./api";
import { requireAdminApi, withAdminContext } from "./auth";
import { revalidateStore } from "./cache";

/**
 * Guard + error handling for every /api/admin/** handler (currentUser().publicMetadata.role === "admin").
 * Successful writes clear the storefront caches so changes show up on the next page view.
 */
export function adminRoute<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return handle(async (...args: A) => {
    const guard = await requireAdminApi();
    if ("response" in guard) return guard.response;
    const res = await withAdminContext(guard.user, () => fn(...args));
    const req = args[0];
    if (req instanceof Request && req.method !== "GET" && res.ok) revalidateStore();
    return res;
  });
}

export async function idParam(ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  return z.coerce.number().int().positive().parse(id);
}

const url = z.string().trim().max(1000);
const slug = z
  .string()
  .trim()
  .min(2)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug can only contain lowercase letters, numbers and hyphens.");

export const VariantInput = z.object({
  id: z.number().int().positive().optional(),
  label: z.string().trim().min(1, "Variant label is required").max(30),
  weightGrams: z.coerce.number().int().min(0).max(100000),
  price: z.coerce.number().int().min(1, "Price must be at least ₹1"),
  compareAtPrice: z.coerce.number().int().min(0).nullable().optional(),
  sku: z.string().trim().min(2, "SKU is required").max(60),
  stock: z.coerce.number().int().min(0),
  /**
   * Stock the editor loaded. When present the server applies (stock - stockBase) as a delta,
   * so an order placed while the editor was open isn't overwritten.
   */
  stockBase: z.coerce.number().int().min(0).optional(),
  sortOrder: z.coerce.number().int().default(0),
});

export const ProductInput = z.object({
  name: z.string().trim().min(2, "Name is required").max(120),
  slug,
  teluguName: z.string().trim().max(120).default(""),
  shortDescription: z.string().trim().max(300).default(""),
  description: z.string().trim().max(5000).default(""),
  categoryId: z.number().int().positive().nullable(),
  images: z.array(url).max(12).default([]),
  ingredients: z.string().trim().max(2000).default(""),
  spiceLevel: z.coerce.number().int().min(0).max(5),
  shelfLife: z.string().trim().max(200).default(""),
  storage: z.string().trim().max(500).default(""),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  isFeatured: z.boolean(),
  isBestseller: z.boolean(),
  isNewArrival: z.boolean(),
  isActive: z.boolean(),
  seoTitle: z.string().trim().max(70, "SEO title should be 70 characters or fewer.").default(""),
  seoDescription: z.string().trim().max(170, "Meta description should be 170 characters or fewer.").default(""),
  seoKeywords: z.array(z.string().trim().min(1).max(60)).max(15).default([]),
  returnsEligible: z.boolean().default(false),
  variants: z.array(VariantInput).min(1, "Add at least one pack size."),
});

export const CategoryInput = z.object({
  name: z.string().trim().min(2).max(80),
  slug,
  description: z.string().trim().max(400).default(""),
  image: url.default(""),
  sortOrder: z.coerce.number().int().default(0),
});

export const CouponInput = z.object({
  code: z
    .string()
    .trim()
    .min(3)
    .max(30)
    .transform((s) => s.toUpperCase())
    .pipe(z.string().regex(/^[A-Z0-9_-]+$/, "Code can only use letters, numbers, - and _")),
  description: z.string().trim().max(200).default(""),
  type: z.enum(["percent", "flat"]),
  value: z.coerce.number().int().min(1),
  minOrder: z.coerce.number().int().min(0).default(0),
  maxDiscount: z.coerce.number().int().min(1).nullable().optional(),
  expiresAt: z.string().trim().nullable().optional(),
  usageLimit: z.coerce.number().int().min(1).nullable().optional(),
  isActive: z.boolean(),
  spinEligible: z.boolean(),
  spinLabel: z.string().trim().max(14).default(""),
  spinWeight: z.coerce.number().int().min(1).max(100).default(1),
});

export const RecipeInput = z.object({
  title: z.string().trim().min(2).max(120),
  slug,
  excerpt: z.string().trim().max(400).default(""),
  image: url.default(""),
  category: z.string().trim().min(1).max(40),
  prepTime: z.string().trim().max(30).default(""),
  serves: z.coerce.number().int().min(1).max(50),
  ingredients: z.array(z.string().trim().min(1)).max(40),
  steps: z.array(z.string().trim().min(1)).max(40),
  productSlugs: z.array(z.string().trim()).max(10).default([]),
  isPublished: z.boolean(),
  sortOrder: z.coerce.number().int().default(0),
});

const optionalEmail = z.union([z.literal(""), z.email("Enter a valid email address.")]).default("");
const optionalUrl = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === "" || /^https:\/\/[^\s]+$/.test(v), "Links must start with https://")
  .default("");
const Address = z.object({
  line1: z.string().trim().max(200).default(""),
  line2: z.string().trim().max(200).default(""),
  city: z.string().trim().max(80).default(""),
  state: z.string().trim().max(80).default(""),
  pincode: z
    .string()
    .trim()
    .refine((v) => v === "" || /^[1-9][0-9]{5}$/.test(v), "Pincode must be 6 digits.")
    .default(""),
});

export const ProfileInput = z.object({
  brandName: z.string().trim().min(2, "Brand name is required").max(80),
  legalName: z.string().trim().max(160).default(""),
  tagline: z.string().trim().max(160).default(""),
  ownerName: z.string().trim().max(80).default(""),
  contactPerson: z.string().trim().max(80).default(""),
  supportEmail: z.email("Enter a valid support email."),
  ordersEmail: optionalEmail,
  phone: z.string().trim().max(30).default(""),
  whatsapp: z.string().trim().regex(/^\d{0,15}$/, "WhatsApp number should be digits only, with country code (e.g. 919492715045)."),
  gstin: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine((v) => v === "" || /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v), "GSTIN should be 15 characters, e.g. 37ABCDE1234F1Z5.")
    .default(""),
  fssai: z
    .string()
    .trim()
    .refine((v) => v === "" || /^\d{14}$/.test(v), "FSSAI licence number is 14 digits.")
    .default(""),
  registeredAddress: Address,
  pickupSameAsRegistered: z.boolean().default(true),
  pickupAddress: Address,
  operatingHours: z.string().trim().max(120).default(""),
  websiteUrl: optionalUrl,
  instagramUrl: optionalUrl,
  facebookUrl: optionalUrl,
  youtubeUrl: optionalUrl,
  xUrl: optionalUrl,
  amazonUrl: optionalUrl,
  flipkartUrl: optionalUrl,
  googleBusinessUrl: optionalUrl,
  googleReviewUrl: optionalUrl,
  googlePlaceId: z
    .string()
    .trim()
    .refine((v) => v === "" || /^[A-Za-z0-9_-]{10,300}$/.test(v), "Paste the Place ID (it usually starts with ChIJ), not a link.")
    .default(""),
});

export const STOCK_REASONS = ["restock", "correction", "damaged", "expired", "return", "other"] as const;

export const InventoryInput = z.object({
  changes: z
    .array(
      z.object({
        variantId: z.number().int().positive(),
        mode: z.enum(["set", "delta"]),
        value: z.number().int().min(-100000).max(100000),
      }),
    )
    .min(1, "Nothing to update.")
    .max(500),
  reason: z.enum(STOCK_REASONS),
  note: z.string().trim().max(300).default(""),
});

export const SettingsInput = z.object({
  heroVideoUrl: url.default(""),
  heroImageUrl: url.default(""),
  heroEyebrow: z.string().trim().max(120),
  heroTitle: z.string().trim().min(3).max(140),
  heroSubtitle: z.string().trim().max(400),
  announcements: z.array(z.string().trim().min(1).max(140)).max(10),
  freeShippingThreshold: z.coerce.number().int().min(0),
  shippingFee: z.coerce.number().int().min(0),
  codEnabled: z.boolean(),
  codFee: z.coerce.number().int().min(0),
  whatsappNumber: z.string().trim().regex(/^\d{0,15}$/, "WhatsApp number should be digits only, with country code (e.g. 919492715045)."),
  supportEmail: z.email(),
  supportPhone: z.string().trim().max(30),
  instagramUrl: url.default(""),
});
