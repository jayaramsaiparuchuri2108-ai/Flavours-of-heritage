import { NextResponse } from "next/server";
import { z } from "zod";
import { handle, readJson } from "@/lib/api";
import { getSettings } from "@/lib/data";
import { contactEmail, sendEmail } from "@/lib/email";

const Body = z.object({
  name: z.string().trim().min(2, "Please share your name.").max(80),
  email: z.email("Please enter a valid email address."),
  phone: z.string().trim().max(20).optional(),
  message: z.string().trim().min(10, "Message should be at least 10 characters.").max(3000),
});

export const POST = handle(async (req: Request) => {
  const data = await readJson(req, Body);
  const settings = await getSettings();
  const to = process.env.ADMIN_NOTIFY_EMAIL || settings.supportEmail;
  const { subject, html } = contactEmail(data);
  const result = await sendEmail({ to, subject, html, replyTo: data.email });
  if ("skipped" in result) return NextResponse.json({ error: "Email isn't configured yet. Please WhatsApp or call us instead." }, { status: 503 });
  if ("error" in result) return NextResponse.json({ error: "We couldn't send your message. Please WhatsApp us instead." }, { status: 502 });
  return NextResponse.json({ ok: true });
});
