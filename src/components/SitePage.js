import Link from "next/link";

export default function SitePage({ eyebrow, title, description }) {
  return (
    <main className="relative flex flex-1 items-center justify-center overflow-hidden bg-base-100 px-4 py-16 text-center sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-base-200 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-36 -left-24 h-96 w-96 rounded-full bg-primary/10 blur-3xl"
      />

      <div className="relative flex w-full max-w-2xl flex-col items-center">
        <span className="badge badge-secondary badge-lg border-none px-4 text-xs font-medium uppercase tracking-[0.2em]">
          {eyebrow}
        </span>
        <h1 className="mt-6 font-serif text-4xl font-semibold tracking-tight text-primary sm:text-6xl">
          {title}
        </h1>
        <p className="mt-5 max-w-lg text-base leading-relaxed text-base-content/75 sm:text-lg">
          {description}
        </p>
        <Link href="/" className="btn btn-outline btn-primary mt-8 font-medium">
          Back to home
        </Link>
      </div>
    </main>
  );
}
