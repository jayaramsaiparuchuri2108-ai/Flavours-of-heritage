/**
 * Drops every table and enum in the `public` schema — but ONLY if every table
 * has zero rows. Use it to clear a half-migrated or legacy-but-empty database
 * before `npm run db:push`. Refuses (and changes nothing) if any row exists.
 *   npm run db:reset-empty -- --yes
 */
import { config } from "dotenv";
import { neon } from "@neondatabase/serverless";

config({ path: ".env.local", quiet: true });

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set in .env.local");
  if (!process.argv.includes("--yes")) {
    console.log("Dry run. Re-run with --yes to drop the empty tables listed below.");
  }
  const sql = neon(url);

  const tables = (await sql.query(
    "select table_name from information_schema.tables where table_schema='public' and table_type='BASE TABLE' order by 1",
  )) as { table_name: string }[];

  let total = 0;
  for (const { table_name } of tables) {
    const [{ n }] = (await sql.query(`select count(*)::int as n from public."${table_name}"`)) as { n: number }[];
    console.log(`  ${table_name}: ${n} rows`);
    total += n;
  }
  if (total > 0) {
    console.log(`\n✗ Refusing: ${total} row(s) exist. Nothing was dropped.`);
    process.exit(1);
  }

  const enums = (await sql.query(
    "select t.typname from pg_type t join pg_namespace n on n.oid=t.typnamespace where t.typtype='e' and n.nspname='public'",
  )) as { typname: string }[];

  if (!process.argv.includes("--yes")) return;

  for (const { table_name } of tables) await sql.query(`drop table if exists public."${table_name}" cascade`);
  for (const { typname } of enums) await sql.query(`drop type if exists public."${typname}" cascade`);
  console.log(`\n✓ Dropped ${tables.length} empty table(s) and ${enums.length} enum(s). Now run: npm run db:push`);
}

main().catch((e) => {
  console.error("✗", String(e?.message ?? e).replace(/postgres\S+/g, "<redacted>"));
  process.exit(1);
});
