import AuthCard from "@/components/AuthCard";
import LoginForm from "@/components/LoginForm";
import { redirectIfAuthenticated } from "@/lib/auth-guard";

export const metadata = {
  title: "Login | CaterPro",
  description: "Log in to your CaterPro account.",
};

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  await redirectIfAuthenticated();

  return (
    <AuthCard
      eyebrow="Welcome back"
      title="Login to CaterPro"
      subtitle="Access your catering dashboard with your email and password or Google account."
    >
      <LoginForm />
    </AuthCard>
  );
}
