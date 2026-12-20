/**
 * Reports which required env keys are blank or missing in .env.local.
 * Prints key NAMES only — never values.
 *   npm run env:check
 */
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "dotenv";

const REQUIRED = [
  "DATABASE_URL",
  "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY",
  "CLERK_SECRET_KEY",
  "RESEND_API_KEY",
  "EMAIL_FROM",
  "ADMIN_NOTIFY_EMAIL",
] as const;

const file = resolve(process.cwd(), ".env.local");
if (!existsSync(file)) {
  console.log("✗ .env.local not found — copy .env.example to .env.local first.");
  process.exit(1);
}

const env = parse(readFileSync(file));
const missing = REQUIRED.filter((k) => !env[k]?.trim());

console.log(".env.local required keys:");
for (const k of REQUIRED) console.log(`  ${missing.includes(k) ? "✗ blank  " : "✓ set    "} ${k}`);

// Shape checks that reveal nothing about the value itself.
const warnings: string[] = [];
const db = env.DATABASE_URL?.trim();
if (db && !/^postgres(ql)?:\/\//.test(db)) warnings.push("DATABASE_URL should start with postgres:// or postgresql://");
const pk = env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim();
if (pk && !/^pk_(test|live)_/.test(pk)) warnings.push("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY should start with pk_test_ or pk_live_");
const sk = env.CLERK_SECRET_KEY?.trim();
if (sk && !/^sk_(test|live)_/.test(sk)) warnings.push("CLERK_SECRET_KEY should start with sk_test_ or sk_live_");
const rk = env.RESEND_API_KEY?.trim();
if (rk && !rk.startsWith("re_")) warnings.push("RESEND_API_KEY should start with re_");
for (const w of warnings) console.log(`  ! ${w}`);

if (missing.length) {
  console.log(`\n${missing.length} key(s) still blank. Fill them in .env.local, then re-run: npm run env:check`);
  process.exit(1);
}
console.log("\nAll required keys are set.");
