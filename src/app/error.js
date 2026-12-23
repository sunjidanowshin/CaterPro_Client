"use client";

import Link from "next/link";
import Icon from "@/components/ui/Icon";

export default function ErrorPage({ error, reset }) {
  return (
    <main className="relative flex flex-1 items-center justify-center overflow-hidden bg-base-200 px-4 py-20 text-center sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-error/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-secondary/15 blur-3xl"
      />

      <div className="relative flex w-full max-w-xl flex-col items-center rounded-box border border-base-300 bg-base-100 p-8 shadow-xl sm:p-10">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-error/10 text-error">
          <Icon name="alert" className="h-8 w-8" />
        </div>
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.22em] text-error">
          Something went wrong
        </p>
        <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight text-primary">
          We could not load this page
        </h1>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-base-content/70">
          An unexpected error occurred while preparing this page. Please try again, or
          head back to the homepage while we get things sorted.
        </p>
        {error?.digest ? (
          <p className="mt-3 font-mono text-xs text-base-content/45">
            Reference: {error.digest}
          </p>
        ) : null}

        <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
          <button
            type="button"
            onClick={() => reset?.()}
            className="btn btn-primary font-medium"
          >
            <Icon name="refresh" className="h-4 w-4" />
            Try again
          </button>
          <Link href="/" className="btn btn-outline btn-primary font-medium">
            <Icon name="home" className="h-4 w-4" />
            Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}
