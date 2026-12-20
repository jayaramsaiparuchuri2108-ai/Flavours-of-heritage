import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { DatabaseNotConfiguredError } from "@/db";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/** Wraps a route handler so DB-not-configured, validation and unexpected errors become clean JSON. */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (e) {
      if (e instanceof DatabaseNotConfiguredError) return jsonError("The store database isn't connected yet. Please try again later.", 503);
      if (e instanceof z.ZodError) return jsonError(e.issues[0]?.message ?? "Invalid input", 422);
      console.error("[api]", e);
      return jsonError("Something went wrong. Please try again.", 500);
    }
  };
}

export async function readJson<T>(req: Request, schema: z.ZodType<T>): Promise<T> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new z.ZodError([{ code: "custom", message: "Invalid JSON body", path: [], input: undefined }]);
  }
  return schema.parse(body);
}
