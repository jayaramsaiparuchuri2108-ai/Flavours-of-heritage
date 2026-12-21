import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { products, reviews } from "@/db/schema";
import { handle, jsonError, readJson } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";

const Body = z.object({
  productId: z.number().int().positive(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(10, "Please write at least 10 characters.").max(1000),
  location: z.string().trim().max(60).optional().default(""),
});

export const POST = handle(async (req: Request) => {
  const user = await getCurrentUser();
  if (!user) return jsonError("Please sign in to write a review.", 401);
  const body = await readJson(req, Body);
  const db = getDb();
  const product = await db.query.products.findFirst({ where: eq(products.id, body.productId) });
  if (!product) return jsonError("Product not found.", 404);
  const name = [user.firstName, user.lastName?.charAt(0)].filter(Boolean).join(" ") || "Verified customer";
  await db.insert(reviews).values({ productId: product.id, userId: user.id, name, location: body.location, rating: body.rating, comment: body.comment, isApproved: false, status: "pending", source: "website" });
  return NextResponse.json({ ok: true, message: "Thank you! Your review will appear once our team approves it." });
});
