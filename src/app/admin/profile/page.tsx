import { ProfileManager } from "@/components/admin/profile-manager";
import { hasDatabase } from "@/db";
import { getBusinessProfile } from "@/lib/data";

export const metadata = { title: "Business profile" };

export default async function AdminProfilePage() {
  const profile = await getBusinessProfile();
  return <ProfileManager profile={profile} dbReady={hasDatabase()} />;
}
