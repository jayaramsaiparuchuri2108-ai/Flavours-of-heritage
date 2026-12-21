import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { reviews } from "@/db/schema";
import { adminRoute } from "@/lib/admin-api";
import { readJson } from "@/lib/api";

const optionalHttps = z
  .string()
  .trim()
  .max(1000)
  .refine((v) => v === "" || /^https:\/\//.test(v), "Links must start with https://")
  .default("");

const Body = z.object({
  name: z.string().trim().min(1, "Enter the reviewer's name.").max(80),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(4000).default(""),
  publishedAt: z
    .string()
    .trim()
    .default("")
    .refine((v) => v === "" || !Number.isNaN(Date.parse(v)), "Enter a valid review date."),
  authorUrl: optionalHttps,
  authorPhotoUrl: optionalHttps,
  isFeatured: z.boolean().default(false),
});

/** Manually add a real review copied from the Google Business Profile (approved on save). */
export const POST = adminRoute(async (req: Request) => {
  const b = await readJson(req, Body);
  const [review] = await getDb()
    .insert(reviews)
    .values({
      source: "google",
      status: "approved",
      isApproved: true,
      isFeatured: b.isFeatured,
      name: b.name,
      rating: b.rating,
      comment: b.comment,
      location: "",
      productId: null,
      authorUrl: b.authorUrl || null,
      authorPhotoUrl: b.authorPhotoUrl || null,
      publishedAt: b.publishedAt ? new Date(b.publishedAt) : null,
    })
    .returning();
  return NextResponse.json({ review });
});
