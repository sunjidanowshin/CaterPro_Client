import Link from "next/link";
import { getRoleLabel } from "@/lib/validation";

const ROLE_FEATURES = {
  customer: [
    "Browse catering services and compare menus",
    "Book caterers and track upcoming events",
    "Message caterers and leave reviews",
  ],
  manager: [
    "Manage menus, packages, and pricing",
    "Review incoming booking requests",
    "Coordinate event schedules and availability",
  ],
  admin: [
    "Manage users, roles, and platform access",
    "Approve and support catering partners",
    "Review platform activity and reports",
  ],
};

export default function DashboardPlaceholder({ role, user }) {
  const features = ROLE_FEATURES[role] || [];
  const initials = (user?.name || "CP")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <main className="flex-1 bg-base-200">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:py-12">
        <section className="overflow-hidden rounded-box border border-base-300 bg-base-100 shadow-sm">
          <div className="border-b border-base-300 bg-gradient-to-r from-primary/10 via-base-100 to-secondary/15 p-6 sm:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <div className="avatar">
                  <div className="w-14 rounded-full ring-2 ring-secondary ring-offset-2 ring-offset-base-100">
                    {user?.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={user.image} alt={user.name || "Account avatar"} />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center bg-primary text-lg font-semibold text-primary-content">
                        {initials || "CP"}
                      </span>
                    )}
                  </div>
                </div>
                <div>
                  <p className="text-sm font-medium text-base-content/60">
                    {getRoleLabel(role)} dashboard
                  </p>
                  <h1 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-primary sm:text-3xl">
                    Welcome{user?.name ? `, ${user.name}` : ""}
                  </h1>
                  <p className="mt-1 text-sm text-base-content/65">{user?.email}</p>
                </div>
              </div>

              <span className="badge badge-secondary border-none px-3 py-3 text-xs font-semibold uppercase tracking-[0.16em]">
                {getRoleLabel(user?.role || role)}
              </span>
            </div>
          </div>

          <div className="p-6 sm:p-8">
            <div className="flex flex-col gap-2">
              <span className="badge badge-outline badge-sm w-fit border-primary/30 text-primary">
                Placeholder
              </span>
              <h2 className="font-serif text-xl font-semibold text-base-content">
                Your workspace is being prepared
              </h2>
              <p className="max-w-2xl text-sm leading-relaxed text-base-content/70">
                This area is protected for the {getRoleLabel(role).toLowerCase()} role.
                Features will appear here as CaterPro grows.
              </p>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {features.map((feature) => (
                <article
                  key={feature}
                  className="rounded-box border border-dashed border-base-300 bg-base-200/60 p-4"
                >
                  <div className="mb-3 h-9 w-9 rounded-lg bg-secondary/25" aria-hidden="true" />
                  <h3 className="text-sm font-semibold leading-snug text-base-content">
                    {feature}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-base-content/60">
                    Coming soon
                  </p>
                </article>
              ))}
            </div>

            <div className="mt-8 rounded-box border border-base-300 bg-base-200/50 p-4 sm:flex sm:items-center sm:justify-between sm:gap-4">
              <div>
                <p className="text-sm font-medium text-base-content">
                  Account details
                </p>
                <p className="mt-1 text-xs leading-relaxed text-base-content/65">
                  Name: {user?.name || "Not set"} &middot; Email: {user?.email || "Not set"}{" "}
                  &middot; Role: {getRoleLabel(user?.role || role)}
                </p>
              </div>
              <Link href="/" className="btn btn-outline btn-primary btn-sm mt-3 sm:mt-0">
                Back to home
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
