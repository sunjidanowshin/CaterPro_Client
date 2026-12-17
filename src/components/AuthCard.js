import Link from "next/link";

export default function AuthCard({ eyebrow, title, subtitle, children, footer }) {
  return (
    <main className="relative flex flex-1 items-center justify-center overflow-hidden bg-base-200 px-4 py-12 sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-secondary/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -left-20 h-80 w-80 rounded-full bg-primary/10 blur-3xl"
      />

      <div className="relative w-full max-w-md">
        <div className="rounded-box border border-base-300 bg-base-100 p-6 shadow-xl sm:p-8">
          <div className="mb-6 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm font-semibold text-primary"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-content">
                CP
              </span>
              CaterPro
            </Link>
            {eyebrow ? (
              <span className="badge badge-secondary badge-sm mt-4 block w-fit mx-auto border-none px-3 text-[0.7rem] font-medium uppercase tracking-[0.18em]">
                {eyebrow}
              </span>
            ) : null}
            <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-primary">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-2 text-sm leading-relaxed text-base-content/70">
                {subtitle}
              </p>
            ) : null}
          </div>

          {children}
        </div>

        {footer ? (
          <div className="mt-4 text-center text-sm text-base-content/70">{footer}</div>
        ) : null}
      </div>
    </main>
  );
}
