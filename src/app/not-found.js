import Link from "next/link";
import Icon from "@/components/ui/Icon";

export default function NotFound() {
  return (
    <main className="relative flex flex-1 items-center justify-center overflow-hidden bg-base-100 px-4 py-20 text-center sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-base-200 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-36 -left-24 h-96 w-96 rounded-full bg-secondary/15 blur-3xl"
      />

      <div className="relative flex w-full max-w-2xl flex-col items-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-secondary/20 text-primary">
          <Icon name="utensils" className="h-8 w-8" />
        </div>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.24em] text-secondary">
          Error 404
        </p>
        <h1 className="mt-3 font-serif text-5xl font-semibold tracking-tight text-primary sm:text-7xl">
          This table is empty
        </h1>
        <p className="mt-5 max-w-md text-base leading-relaxed text-base-content/70">
          The page you are looking for may have moved, or the link may be incomplete.
          Let us help you find your way back to the good stuff.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/" className="btn btn-primary font-medium">
            <Icon name="home" className="h-4 w-4" />
            Back to home
          </Link>
          <Link href="/packages" className="btn btn-outline btn-primary font-medium">
            Browse packages
          </Link>
        </div>
      </div>
    </main>
  );
}
