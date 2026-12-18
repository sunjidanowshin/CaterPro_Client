import Link from "next/link";
import { getServerSession } from "@/lib/auth-guard";
import { getDashboardPath } from "@/lib/validation";

export const metadata = {
  title: "Unauthorized | CaterPro",
  description: "You do not have permission to view this page.",
};

export const dynamic = "force-dynamic";

export default async function UnauthorizedPage() {
  let session = null;

  try {
    session = await getServerSession();
  } catch {
    session = null;
  }

  return (
    <main className="relative flex flex-1 items-center justify-center overflow-hidden bg-base-200 px-4 py-16 sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-error/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -left-24 h-80 w-80 rounded-full bg-secondary/15 blur-3xl"
      />

      <div className="relative w-full max-w-lg rounded-box border border-base-300 bg-base-100 p-8 text-center shadow-xl sm:p-10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-error/10 text-error">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth="1.7"
            stroke="currentColor"
            className="h-7 w-7"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z"
            />
          </svg>
        </div>

        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-error">
          403 &middot; Access denied
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-primary">
          You are not authorized
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-base-content/70">
          This page is only available to a different account role. If you think this is a
          mistake, contact a CaterPro administrator.
        </p>

        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/" className="btn btn-outline btn-primary font-medium">
            Back to home
          </Link>
          {session?.user ? (
            <Link
              href={getDashboardPath(session.user.role)}
              className="btn btn-primary font-medium"
            >
              Go to my dashboard
            </Link>
          ) : (
            <Link href="/login" className="btn btn-primary font-medium">
              Login
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}
