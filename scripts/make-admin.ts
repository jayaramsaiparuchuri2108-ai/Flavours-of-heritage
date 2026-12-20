/**
 * Grants admin access: sets publicMetadata.role = "admin" on the Clerk user with this email.
 *   npm run make-admin -- you@example.com
 */
import { config } from "dotenv";
config({ path: ".env.local" });
config();
import { createClerkClient } from "@clerk/nextjs/server";

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) throw new Error("Usage: npm run make-admin -- you@example.com");
  if (!process.env.CLERK_SECRET_KEY) throw new Error("CLERK_SECRET_KEY is missing in .env.local");
  const clerk = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });
  const { data } = await clerk.users.getUserList({ emailAddress: [email] });
  if (data.length === 0) throw new Error(`No Clerk user with email ${email}. Sign up on the site first.`);
  for (const u of data) {
    await clerk.users.updateUserMetadata(u.id, { publicMetadata: { ...u.publicMetadata, role: "admin" } });
    console.log(`✓ ${email} (${u.id}) is now an admin. Sign out and back in if /admin still redirects.`);
  }
}
main().catch((e) => {
  console.error("✗", e instanceof Error ? e.message : e);
  process.exit(1);
});
