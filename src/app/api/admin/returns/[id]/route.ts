import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { returns } from "@/db/schema";
import { adminRoute, idParam } from "@/lib/admin-api";
import { jsonError, readJson } from "@/lib/api";
import { returnStatusEmail, sendEmail } from "@/lib/email";
import { getSettings } from "@/lib/data";
import { RETURN_RESOLUTIONS, RETURN_STATUS_LABEL, RETURN_TRANSITIONS } from "@/lib/returns";

const Body = z.object({
  status: z.enum(["requested", "approved", "rejected", "received", "resolved"]),
  resolution: z.enum(["", "replacement", "refund", "store_credit"]).default(""),
  adminNote: z.string().trim().max(1000).default(""),
  customerNote: z.string().trim().max(500).default(""),
  notify: z.boolean().default(true),
});

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = adminRoute(async (req: Request, ctx: Ctx) => {
  const id = await idParam(ctx);
  const body = await readJson(req, Body);
  const db = getDb();
  const current = await db.query.returns.findFirst({ where: eq(returns.id, id) });
  if (!current) return jsonError("Return request not found", 404);

  const changing = body.status !== current.status;
  if (changing && !RETURN_TRANSITIONS[current.status].includes(body.status)) {
    return jsonError(`A ${RETURN_STATUS_LABEL[current.status].toLowerCase()} request can't move to ${RETURN_STATUS_LABEL[body.status].toLowerCase()}.`, 422);
  }
  if (body.status === "resolved" && !body.resolution) return jsonError("Choose how the request was resolved (replacement, refund or store credit).", 422);

  const history = [...current.statusHistory];
  if (changing || body.customerNote) history.push({ status: body.status, at: new Date().toISOString(), note: body.customerNote || undefined });

  const [updated] = await db
    .update(returns)
    .set({ status: body.status, resolution: body.resolution, adminNote: body.adminNote, statusHistory: history, updatedAt: new Date() })
    .where(eq(returns.id, id))
    .returning();

  if (body.notify && (changing || body.customerNote)) {
    const settings = await getSettings();
    const mail = returnStatusEmail({
      returnNumber: updated.returnNumber,
      orderNumber: updated.orderNumber,
      customerName: updated.customerName,
      email: updated.email,
      description: updated.description,
      items: updated.items,
      statusLabel: RETURN_STATUS_LABEL[updated.status],
      resolutionLabel: RETURN_RESOLUTIONS.find((r) => r.value === updated.resolution)?.label,
      note: body.customerNote,
    });
    await sendEmail({ to: updated.email, subject: mail.subject, html: mail.html, replyTo: settings.supportEmail });
  }
  return NextResponse.json({ return: updated });
});
