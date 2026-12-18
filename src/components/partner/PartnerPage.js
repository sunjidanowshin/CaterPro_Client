"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { toast } from "sonner";
import Icon from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import { authClient } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";
import { getDashboardPath, normalizeRole } from "@/lib/validation";

const INITIAL_FORM = {
  businessName: "",
  phone: "",
  address: "",
  message: "",
};

const BENEFITS = [
  {
    icon: "package",
    title: "Showcase your menus",
    text: "Publish detailed catering packages with pricing, guest minimums, and full menu items.",
  },
  {
    icon: "calendar",
    title: "Manage requests calmly",
    text: "Review booking requests, accept or decline, and move events through every stage.",
  },
  {
    icon: "shield",
    title: "Built for trust",
    text: "Clear package details and customer reviews help hosts book your business with confidence.",
  },
];

function validateForm(form) {
  const errors = {};

  if (form.businessName.trim().length < 2) {
    errors.businessName = "Please enter your business name.";
  }

  if (!/^[+\d][\d\s()-]{6,19}$/.test(form.phone.trim())) {
    errors.phone = "Enter a valid phone number.";
  }

  if (form.address.trim().length < 5) {
    errors.address = "Please enter your business address.";
  }

  if (form.message.trim().length < 10) {
    errors.message = "Tell us a little about your business (at least 10 characters).";
  }

  return errors;
}

export default function PartnerPage() {
  const { data: session, isPending } = authClient.useSession();
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const user = session?.user;

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
    if (submitError) {
      setSubmitError("");
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitError("");
    const nextErrors = validateForm(form);

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast.error("Please fix the highlighted fields.");
      return;
    }

    setSubmitting(true);

    try {
      await apiFetch("/partner-requests", {
        method: "POST",
        body: {
          businessName: form.businessName.trim(),
          phone: form.phone.trim(),
          address: form.address.trim(),
          message: form.message.trim(),
        },
      });
      setSubmitted(true);
      setForm(INITIAL_FORM);
      setErrors({});
      toast.success("Partner request submitted. Our team will be in touch.");
    } catch (error) {
      const message =
        error.message || "Could not submit your request. Please try again.";
      setSubmitError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex-1 bg-base-200">
      <section className="relative overflow-hidden border-b border-base-300 bg-gradient-to-br from-base-100 via-base-100 to-base-200">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-secondary/20 blur-3xl"
        />
        <div className="relative mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="max-w-3xl"
          >
            <span className="badge badge-secondary border-none px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em]">
              For catering businesses
            </span>
            <h1 className="mt-5 font-serif text-4xl font-semibold leading-tight tracking-tight text-primary sm:text-5xl">
              Become a Catering Partner
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-base-content/70 sm:text-lg">
              Bring your menus to hosts who are planning memorable events. Share
              your business details and our team will review your application.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:py-16">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.08 }}
          className="order-1 lg:order-2"
        >
          {isPending ? (
            <div className="rounded-box border border-base-300 bg-base-100 p-6 shadow-sm sm:p-8">
              <div className="flex items-center gap-3">
                <span className="loading loading-spinner loading-md text-primary" />
                <div>
                  <p className="font-semibold text-base-content">Checking your session...</p>
                  <p className="text-sm text-base-content/60">
                    Please wait while we confirm your account.
                  </p>
                </div>
              </div>
              <div className="mt-6 space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-10 w-36" />
              </div>
            </div>
          ) : !user ? (
            <div className="rounded-box border border-base-300 bg-base-100 p-6 text-center shadow-sm sm:p-8">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-secondary/20 text-primary">
                <Icon name="shield" className="h-7 w-7" />
              </div>
              <h2 className="mt-4 font-serif text-2xl font-semibold text-primary">
                Login required
              </h2>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-base-content/65">
                Create an account or log in first so we can connect this partner
                request to your CaterPro profile.
              </p>
              <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
                <Link href="/login" className="btn btn-primary font-medium">
                  Login to apply
                </Link>
                <Link href="/register" className="btn btn-outline btn-primary font-medium">
                  Create an account
                </Link>
              </div>
            </div>
          ) : submitted ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="rounded-box border border-success/30 bg-base-100 p-6 text-center shadow-sm sm:p-8"
            >
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success/10 text-success">
                <Icon name="check" className="h-8 w-8" />
              </div>
              <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-secondary">
                Request received
              </p>
              <h2 className="mt-1 font-serif text-2xl font-semibold text-primary">
                Thanks for applying!
              </h2>
              <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-base-content/65">
                Your catering partner request has been sent to our admin team.
                We will review your details and follow up using your account email.
              </p>
              <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
                <Link href="/" className="btn btn-primary font-medium">
                  <Icon name="home" className="h-4 w-4" />
                  Back to home
                </Link>
                <Link
                  href={getDashboardPath(normalizeRole(user.role))}
                  className="btn btn-outline btn-primary font-medium"
                >
                  Go to dashboard
                </Link>
              </div>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="btn btn-ghost btn-sm mt-3 font-medium"
              >
                Submit another request
              </button>
            </motion.div>
          ) : (
            <div className="rounded-box border border-base-300 bg-base-100 p-6 shadow-sm sm:p-8">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary/20 text-primary">
                  <Icon name="briefcase" className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-primary">
                    Partner application
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-base-content/60">
                    Applying as <span className="font-medium text-base-content">{user.name || user.email}</span>.
                    Fill in your business details below.
                  </p>
                </div>
              </div>

              {submitError ? (
                <div
                  role="alert"
                  className="mt-5 rounded-lg border border-error/30 bg-error/10 px-3 py-2 text-sm text-error"
                >
                  {submitError}
                </div>
              ) : null}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="partner-business-name"
                    className="mb-1 block text-sm font-medium text-base-content/80"
                  >
                    Business name
                  </label>
                  <input
                    id="partner-business-name"
                    type="text"
                    value={form.businessName}
                    onChange={(event) => updateField("businessName", event.target.value)}
                    disabled={submitting}
                    placeholder="e.g. Hearth &amp; Table Catering"
                    className={`input input-primary w-full ${errors.businessName ? "input-error" : ""}`}
                  />
                  {errors.businessName ? (
                    <p className="mt-1 text-xs text-error">{errors.businessName}</p>
                  ) : null}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="partner-phone"
                      className="mb-1 block text-sm font-medium text-base-content/80"
                    >
                      Phone number
                    </label>
                    <input
                      id="partner-phone"
                      type="tel"
                      value={form.phone}
                      onChange={(event) => updateField("phone", event.target.value)}
                      disabled={submitting}
                      placeholder="+1 (555) 010-2040"
                      className={`input input-primary w-full ${errors.phone ? "input-error" : ""}`}
                    />
                    {errors.phone ? (
                      <p className="mt-1 text-xs text-error">{errors.phone}</p>
                    ) : null}
                  </div>
                  <div>
                    <label
                      htmlFor="partner-address"
                      className="mb-1 block text-sm font-medium text-base-content/80"
                    >
                      Business address
                    </label>
                    <input
                      id="partner-address"
                      type="text"
                      value={form.address}
                      onChange={(event) => updateField("address", event.target.value)}
                      disabled={submitting}
                      placeholder="Street, city, region"
                      className={`input input-primary w-full ${errors.address ? "input-error" : ""}`}
                    />
                    {errors.address ? (
                      <p className="mt-1 text-xs text-error">{errors.address}</p>
                    ) : null}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="partner-message"
                    className="mb-1 block text-sm font-medium text-base-content/80"
                  >
                    About your business
                  </label>
                  <textarea
                    id="partner-message"
                    rows={4}
                    value={form.message}
                    onChange={(event) => updateField("message", event.target.value)}
                    disabled={submitting}
                    placeholder="Tell us about your menus, specialties, and the events you love catering..."
                    className={`textarea textarea-primary w-full ${errors.message ? "textarea-error" : ""}`}
                    maxLength={1500}
                  />
                  {errors.message ? (
                    <p className="mt-1 text-xs text-error">{errors.message}</p>
                  ) : null}
                </div>

                <div className="flex flex-col-reverse gap-2 border-t border-base-300 pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs leading-relaxed text-base-content/50">
                    Our team reviews every application before activating a manager account.
                  </p>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn btn-primary shrink-0 font-medium"
                  >
                    {submitting ? (
                      <span className="loading loading-spinner loading-sm" />
                    ) : (
                      <Icon name="send" className="h-4 w-4" />
                    )}
                    {submitting ? "Submitting..." : "Submit request"}
                  </button>
                </div>
              </form>
            </div>
          )}
        </motion.div>

        <div className="order-2 space-y-4 lg:order-1">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-secondary">
              Why join CaterPro
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-primary sm:text-3xl">
              A calmer way to run catering bookings
            </h2>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-base-content/65">
              We handle the browsing, request tracking, and progress updates so
              your team can focus on the food and the event.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            {BENEFITS.map((benefit, index) => (
              <motion.article
                key={benefit.title}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.3, delay: index * 0.06 }}
                className="flex h-full items-start gap-3 rounded-box border border-base-300 bg-base-100 p-5 shadow-sm transition-shadow hover:shadow-lg"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary/20 text-primary">
                  <Icon name={benefit.icon} className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-semibold text-base-content">{benefit.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-base-content/65">
                    {benefit.text}
                  </p>
                </div>
              </motion.article>
            ))}
          </div>

          <p className="rounded-box border border-base-300 bg-base-100 p-4 text-xs leading-relaxed text-base-content/55">
            Already manage a catering business on CaterPro?{" "}
            <Link href="/login" className="link link-primary font-medium">
              Log in to your manager dashboard
            </Link>
            .
          </p>
        </div>
      </section>
    </main>
  );
}
