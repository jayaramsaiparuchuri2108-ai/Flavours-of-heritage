/** Prints which tables exist in the database and their row counts. Never prints the connection string. */
import { config } from "dotenv";
config({ path: ".env.local" });
config();
import { neon } from "@neondatabase/serverless";

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is missing in .env.local");
  const sql = neon(process.env.DATABASE_URL);
  const tables = (await sql`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name`) as { table_name: string }[];
  if (tables.length === 0) console.log("No tables yet — run `npm run db:push` then `npm run db:seed`.");
  for (const t of tables) {
    const rows = (await sql.query(`SELECT count(*)::int AS n FROM "${t.table_name.replace(/"/g, "")}"`)) as { n: number }[];
    console.log(`${t.table_name.padEnd(28)} ${rows[0]?.n ?? 0}`);
  }
}
main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
