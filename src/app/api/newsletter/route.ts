import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { newsletterSubscribers } from "@/db/schema";
import { handle, readJson } from "@/lib/api";

const Body = z.object({ email: z.email("Please enter a valid email address.").max(200) });

export const POST = handle(async (req: Request) => {
  const { email } = await readJson(req, Body);
  await getDb().insert(newsletterSubscribers).values({ email: email.toLowerCase() }).onConflictDoNothing();
  return NextResponse.json({ ok: true });
});
