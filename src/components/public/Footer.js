"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import Icon from "@/components/ui/Icon";
import Logo from "@/components/ui/Logo";
import { apiFetch } from "@/lib/api";

const QUICK_LINKS = [
  { href: "/", label: "Home" },
  { href: "/packages", label: "Packages" },
  { href: "/about", label: "About Us" },
  { href: "/partner", label: "Become a Partner" },
  { href: "/contact", label: "Contact" },
];

const ACCOUNT_LINKS = [
  { href: "/login", label: "Login" },
  { href: "/register", label: "Register" },
  { href: "/dashboard", label: "Dashboard" },
];

export default function Footer() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [subscribing, setSubscribing] = useState(false);

  async function handleSubscribe(event) {
    event.preventDefault();
    const trimmedEmail = email.trim();

    if (subscribing) {
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      toast.error("Please enter a valid email address.");
      return;
    }

    setSubscribing(true);

    try {
      await apiFetch("/newsletter", {
        method: "POST",
        body: { email: trimmedEmail },
        auth: false,
      });
      setSubscribed(true);
      setEmail("");
      toast.success("You are on the list. Catering inspiration is on its way.");
    } catch (error) {
      toast.error(error.message || "Could not subscribe right now. Please try again.");
    } finally {
      setSubscribing(false);
    }
  }

  return (
    <footer className="mt-auto border-t border-base-300 bg-neutral text-neutral-content">
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_0.7fr_0.7fr_1.2fr]">
          <div>
            <Logo tone="light" size="md" />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-neutral-content/70">
              Thoughtful catering, planned simply. Discover menus, book trusted
              caterers, and manage every event in one place.
            </p>
            <div className="mt-5 flex items-center gap-2">
              <a
                href="https://x.com"
                target="_blank"
                rel="noreferrer"
                aria-label="CaterPro on X"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-content/20 text-neutral-content/80 transition-colors hover:border-secondary hover:text-secondary"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
                </svg>
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                aria-label="CaterPro on Facebook"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-content/20 text-neutral-content/80 transition-colors hover:border-secondary hover:text-secondary"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                  <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06C2 17.08 5.66 21.25 10.44 22v-7.03H7.9v-2.91h2.54V9.85c0-2.52 1.49-3.92 3.78-3.92 1.1 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.78-1.63 1.57v1.89h2.78l-.44 2.91h-2.34V22C18.34 21.25 22 17.08 22 12.06Z" />
                </svg>
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="CaterPro on Instagram"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-content/20 text-neutral-content/80 transition-colors hover:border-secondary hover:text-secondary"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                  <path d="M12 2.16c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.42.56.22.96.48 1.38.9.42.42.68.82.9 1.38.17.42.37 1.06.42 2.23.06 1.27.07 1.65.07 4.84s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.42 2.23-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.42.17-1.06.37-2.23.42-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.42a3.7 3.7 0 0 1-1.38-.9 3.7 3.7 0 0 1-.9-1.38c-.17-.42-.37-1.06-.42-2.23C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85c.05-1.17.25-1.8.42-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.17 1.06-.37 2.23-.42C8.42 2.17 8.8 2.16 12 2.16Zm0 1.8c-3.14 0-3.5.01-4.74.07-1.14.05-1.76.24-2.17.4-.55.21-.94.47-1.35.88-.41.41-.67.8-.88 1.35-.16.41-.35 1.03-.4 2.17-.06 1.24-.07 1.6-.07 4.74s.01 3.5.07 4.74c.05 1.14.24 1.76.4 2.17.21.55.47.94.88 1.35.41.41.8.67 1.35.88.41.16 1.03.35 2.17.4 1.24.06 1.6.07 4.74.07s3.5-.01 4.74-.07c1.14-.05 1.76-.24 2.17-.4.55-.21.94-.47 1.35-.88.41-.41.67-.8.88-1.35.16-.41.35-1.03.4-2.17.06-1.24.07-1.6.07-4.74s-.01-3.5-.07-4.74c-.05-1.14-.24-1.76-.4-2.17a3.6 3.6 0 0 0-.88-1.35 3.6 3.6 0 0 0-1.35-.88c-.41-.16-1.03-.35-2.17-.4-1.24-.06-1.6-.07-4.74-.07Zm0 3.06a4.98 4.98 0 1 1 0 9.96 4.98 4.98 0 0 1 0-9.96Zm0 1.8a3.18 3.18 0 1 0 0 6.36 3.18 3.18 0 0 0 0-6.36Zm5.2-2.14a1.16 1.16 0 1 1-2.32 0 1.16 1.16 0 0 1 2.32 0Z" />
                </svg>
              </a>
            </div>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-secondary">
              Explore
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-neutral-content/70">
              {QUICK_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="transition-colors hover:text-secondary">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-secondary">
              Account
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-neutral-content/70">
              {ACCOUNT_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="transition-colors hover:text-secondary">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-secondary">
              Stay in the loop
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-neutral-content/70">
              Seasonal menus, planning tips, and partner news. No spam.
            </p>
            <form onSubmit={handleSubscribe} className="mt-4 flex flex-col gap-2">
              <label htmlFor="newsletter-email" className="sr-only">
                Email address
              </label>
              <div className="join w-full">
                <input
                  id="newsletter-email"
                  type="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (subscribed) {
                      setSubscribed(false);
                    }
                  }}
                  placeholder="you@example.com"
                  disabled={subscribing}
                  className="input join-item w-full border-neutral-content/20 bg-neutral-content/10 text-sm text-neutral-content placeholder:text-neutral-content/40 focus:border-secondary focus:outline-none"
                  required
                />
                <button
                  type="submit"
                  disabled={subscribing}
                  className="btn btn-secondary join-item btn-sm font-semibold sm:btn-md"
                  aria-label="Subscribe to the newsletter"
                >
                  {subscribing ? (
                    <span className="loading loading-spinner loading-xs" />
                  ) : (
                    <Icon name="send" className="h-4 w-4" />
                  )}
                  <span className="sr-only">Subscribe</span>
                </button>
              </div>
              {subscribed ? (
                <p className="text-xs text-secondary" role="status">
                  Thanks for subscribing. You are on the list.
                </p>
              ) : null}
            </form>

            <div className="mt-6 space-y-2 text-sm text-neutral-content/70">
              <p className="flex items-center gap-2">
                <Icon name="mail" className="h-4 w-4 text-secondary" />
                hello@caterpro.example
              </p>
              <p className="flex items-center gap-2">
                <Icon name="phone" className="h-4 w-4 text-secondary" />
                +1 (555) 010-2040
              </p>
              <p className="flex items-center gap-2">
                <Icon name="mapPin" className="h-4 w-4 text-secondary" />
                Serving your city and beyond
              </p>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-neutral-content/10 pt-6 text-xs text-neutral-content/55 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} CaterPro. All rights reserved.</p>
          <p>Made for memorable gatherings.</p>
        </div>
      </div>
    </footer>
  );
}
