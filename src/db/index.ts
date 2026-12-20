import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

export type DB = NeonHttpDatabase<typeof schema>;

let _db: DB | null = null;

export function hasDatabase() {
  return Boolean(process.env.DATABASE_URL);
}

/** Lazily creates the Neon HTTP client so builds work without DATABASE_URL. */
export function getDb(): DB {
  if (!process.env.DATABASE_URL) {
    throw new DatabaseNotConfiguredError();
  }
  if (!_db) {
    _db = drizzle(neon(process.env.DATABASE_URL), { schema });
  }
  return _db;
}

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super("DATABASE_URL is not set. Add it to .env.local and run `npm run db:push && npm run db:seed`.");
    this.name = "DatabaseNotConfiguredError";
  }
}

export { schema };
