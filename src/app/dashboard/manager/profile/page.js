import ProfileForm from "@/components/dashboard/ProfileForm";
import { requireRole } from "@/lib/auth-guard";

export const metadata = {
  title: "Business Profile",
};

export default async function ManagerProfilePage() {
  const session = await requireRole("manager");

  return <ProfileForm role="manager" user={session.user} />;
}
