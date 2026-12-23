"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { toast } from "sonner";
import CategoryCard from "@/components/public/CategoryCard";
import PackageCard from "@/components/public/PackageCard";
import SectionHeading from "@/components/public/SectionHeading";
import Avatar from "@/components/ui/Avatar";
import EmptyState from "@/components/ui/EmptyState";
import Icon from "@/components/ui/Icon";
import { RatingStars } from "@/components/ui/RatingStars";
import { PackageCardSkeleton } from "@/components/ui/Skeleton";
import SmartImage from "@/components/ui/SmartImage";
import { apiFetch } from "@/lib/api";
import { formatCurrency, getCategoryImage, getCategoryName, getItems } from "@/lib/format";

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=1200&q=80";
const HERO_IMAGE_FALLBACK =
  "https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1200&q=80";

const STEPS = [
  {
    icon: "search",
    title: "Explore catering packages",
    text: "Compare menus, fixed per-person pricing, and minimum guest counts from trusted local caterers.",
  },
  {
    icon: "calendar",
    title: "Submit your event requirements",
    text: "Pick your event date, guest count, venue, and any special requests.",
  },
  {
    icon: "check",
    title: "Confirm your quotation",
    text: "Send your request, review the total, and get a clear confirmation from the catering manager.",
  },
  {
    icon: "sparkles",
    title: "Enjoy your event",
    text: "Track preparation and event-day progress from your dashboard, then pay online once the service is complete.",
  },
];

const FEATURES = [
  {
    icon: "shield",
    title: "Verified Catering Partners",
    text: "Our admin team reviews and authorizes every catering business before its packages go live.",
  },
  {
    icon: "package",
    title: "Flexible Catering Packages",
    text: "Browse menus across categories and find a package with the right dishes for your event.",
  },
  {
    icon: "wallet",
    title: "Transparent Pricing",
    text: "Every package shows a fixed price per person and minimum guest count, so totals are clear before you request.",
  },
  {
    icon: "calendar",
    title: "Easy Booking Management",
    text: "Send requests, track confirmations, follow event progress, and keep every update in one dashboard.",
  },
  {
    icon: "check",
    title: "Secure Online Payments",
    text: "Pay the full booking amount online only after the catering service is completed and verified.",
  },
];

function Reveal({ children, delay = 0, className = "" }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45, delay, ease: "easeOut" }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export default function HomePage() {
  const [featured, setFeatured] = useState([]);
  const [categories, setCategories] = useState([]);
  const [featuredReviews, setFeaturedReviews] = useState([]);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [featuredError, setFeaturedError] = useState("");
  const [categoriesError, setCategoriesError] = useState("");
  const [featuredToken, setFeaturedToken] = useState(0);
  const [categoriesToken, setCategoriesToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadFeatured() {
      try {
        const response = await apiFetch("/packages/featured", {
          auth: false,
          signal: controller.signal,
        });

        if (controller.signal.aborted) {
          return;
        }

        setFeatured(getItems(response).slice(0, 6));
      } catch (error) {
        if (error?.name === "AbortError" || controller.signal.aborted) {
          return;
        }

        setFeaturedError(error.message || "Could not load featured packages.");
        toast.error(error.message || "Could not load featured packages.");
      } finally {
        if (!controller.signal.aborted) {
          setFeaturedLoading(false);
        }
      }
    }

    loadFeatured();
    return () => controller.abort();
  }, [featuredToken]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadFeaturedReviews() {
      try {
        const response = await apiFetch("/reviews/featured", {
          auth: false,
          signal: controller.signal,
        });

        if (controller.signal.aborted) {
          return;
        }

        setFeaturedReviews(getItems(response).slice(0, 6));
      } catch (error) {
        if (error?.name === "AbortError" || controller.signal.aborted) {
          return;
        }

        setFeaturedReviews([]);
      }
    }

    loadFeaturedReviews();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCategories() {
      try {
        const response = await apiFetch("/categories", {
          auth: false,
          signal: controller.signal,
        });

        if (controller.signal.aborted) {
          return;
        }

        setCategories(getItems(response).slice(0, 8));
      } catch (error) {
        if (error?.name === "AbortError" || controller.signal.aborted) {
          return;
        }

        setCategoriesError(error.message || "Could not load categories.");
        toast.error(error.message || "Could not load categories.");
      } finally {
        if (!controller.signal.aborted) {
          setCategoriesLoading(false);
        }
      }
    }

    loadCategories();
    return () => controller.abort();
  }, [categoriesToken]);

  return (
    <main className="flex-1 bg-base-100">
      <section className="relative overflow-hidden bg-gradient-to-br from-base-100 via-base-100 to-base-200">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-secondary/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-36 -left-24 h-96 w-96 rounded-full bg-primary/10 blur-3xl"
        />

        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
            className="flex flex-col items-start"
          >
            <span className="badge badge-secondary border-none px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em]">
              Catering made memorable
            </span>
            <h1 className="mt-6 font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-primary sm:text-6xl">
              Great food, planned
              <span className="block text-secondary">without the chaos.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-base-content/70 sm:text-lg">
              CaterPro connects you with thoughtful catering packages, clear pricing,
              and a simple booking experience from first idea to final course.
            </p>

            <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Link href="/packages" className="btn btn-primary btn-lg font-medium shadow-lg shadow-primary/20">
                Explore Catering Services
                <Icon name="arrowRight" className="h-5 w-5" />
              </Link>
              <Link href="/partner" className="btn btn-outline btn-primary btn-lg font-medium">
                Become a Catering Partner
                <Icon name="briefcase" className="h-5 w-5" />
              </Link>
            </div>

            <div className="mt-10 grid w-full max-w-lg grid-cols-3 gap-4 border-t border-base-300 pt-6">
              <div>
                <p className="text-2xl font-semibold text-primary">4.9/5</p>
                <p className="mt-1 text-xs text-base-content/60">Host satisfaction</p>
              </div>
              <div>
                <p className="text-2xl font-semibold text-primary">150+</p>
                <p className="mt-1 text-xs text-base-content/60">Events planned</p>
              </div>
              <div>
                <p className="text-2xl font-semibold text-primary">100%</p>
                <p className="mt-1 text-xs text-base-content/60">Clear pricing</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.12, ease: "easeOut" }}
            className="relative mx-auto w-full max-w-md"
          >
            <div className="rounded-box border border-base-300 bg-base-100 p-6 shadow-2xl">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-secondary">
                    Featured event
                  </p>
                  <h2 className="mt-1 font-serif text-2xl font-semibold text-primary">
                    Garden Wedding
                  </h2>
                </div>
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-secondary/20 text-primary">
                  <Icon name="heart" className="h-5 w-5" />
                </span>
              </div>

              <div className="mt-5 overflow-hidden rounded-xl border border-base-300 bg-base-200">
                <div className="relative aspect-[16/10] w-full">
                  <SmartImage
                    src={HERO_IMAGE}
                    fallbackSrc={HERO_IMAGE_FALLBACK}
                    alt="Catering spread prepared for a special event"
                    className="h-full w-full object-cover"
                    icon="utensils"
                    iconClassName="h-12 w-12 opacity-50"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-neutral/90 via-neutral/45 to-transparent p-4">
                    <p className="font-medium text-neutral-content">Seasonal grazing menu</p>
                    <p className="text-xs text-neutral-content/80">120 guests &middot; 4 courses</p>
                  </div>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                {[
                  { label: "Menu selected", done: true },
                  { label: "Manager confirmed", done: true },
                  { label: "Final guest count", done: false },
                ].map((item) => (
                  <div key={item.label} className="flex items-center justify-between rounded-lg bg-base-200/70 px-3 py-2.5">
                    <span className="text-sm text-base-content/75">{item.label}</span>
                    <span
                      className={`badge border-none text-xs font-medium ${
                        item.done ? "badge-success" : "badge-warning"
                      }`}
                    >
                      {item.done ? "Done" : "In progress"}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5, duration: 0.4 }}
              className="absolute -bottom-5 -left-3 hidden rounded-box border border-base-300 bg-base-100 px-4 py-3 shadow-xl sm:block"
            >
              <p className="text-xs text-base-content/55">Estimated total</p>
              <p className="text-lg font-semibold text-primary">{formatCurrency(4800)}</p>
            </motion.div>
          </motion.div>
        </div>
      </section>

      <section className="bg-base-100 py-16 sm:py-20">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <Reveal className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading
              align="left"
              eyebrow="Handpicked"
              title="Featured packages"
              description="A few favorite menus our hosts are loving right now."
            />
            <Link href="/packages" className="btn btn-outline btn-primary btn-sm shrink-0 font-medium">
              View all packages
              <Icon name="arrowRight" className="h-4 w-4" />
            </Link>
          </Reveal>

          <div className="mt-10">
            {featuredLoading ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <PackageCardSkeleton key={index} />
                ))}
              </div>
            ) : featuredError ? (
              <EmptyState
                icon="alert"
                title="Featured packages are taking a break"
                description={featuredError}
                actionLabel="Try again"
                onAction={() => {
                  setFeaturedLoading(true);
                  setFeaturedError("");
                  setFeaturedToken((value) => value + 1);
                }}
              />
            ) : featured.length === 0 ? (
              <EmptyState
                icon="package"
                title="No featured packages yet"
                description="New partner menus will be featured here soon. Explore all packages in the meantime."
                actionLabel="Browse all packages"
                actionHref="/packages"
              />
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {featured.map((pkg, index) => {
                  const matchedCategory = categories.find(
                    (category) =>
                      getCategoryName(category) === getCategoryName(pkg.category),
                  );

                  return (
                    <PackageCard
                      key={pkg._id || pkg.id || index}
                      pkg={pkg}
                      index={index}
                      categoryImage={getCategoryImage(matchedCategory)}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="bg-base-200 py-16 sm:py-20">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <Reveal>
            <SectionHeading
              eyebrow="Simple by design"
              title="How it works"
              description="From browsing menus to celebrating the day, every step is straightforward."
            />
          </Reveal>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => (
              <Reveal key={step.title} delay={index * 0.08}>
                <article className="relative flex h-full flex-col rounded-box border border-base-300 bg-base-100 p-6 shadow-sm transition-shadow hover:shadow-lg">
                  <div className="flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-content">
                      <Icon name={step.icon} className="h-5 w-5" />
                    </span>
                    <span className="font-serif text-3xl font-semibold text-secondary/70">
                      0{index + 1}
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-semibold text-base-content">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-base-content/65">{step.text}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-base-100 py-16 sm:py-20">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <Reveal>
            <SectionHeading
              eyebrow="Find your flavor"
              title="Popular categories"
              description="Browse menus by occasion, cuisine, or style."
            />
          </Reveal>

          <div className="mt-10">
            {categoriesLoading ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div
                    key={index}
                    className="h-40 animate-pulse rounded-box border border-base-300 bg-base-200/70"
                  />
                ))}
              </div>
            ) : categoriesError ? (
              <EmptyState
                icon="alert"
                title="Categories could not be loaded"
                description={categoriesError}
                actionLabel="Try again"
                onAction={() => {
                  setCategoriesLoading(true);
                  setCategoriesError("");
                  setCategoriesToken((value) => value + 1);
                }}
              />
            ) : categories.length === 0 ? (
              <EmptyState
                icon="utensils"
                title="No categories yet"
                description="Categories will appear here as soon as our team adds them."
                actionLabel="Browse packages"
                actionHref="/packages"
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {categories.map((category, index) => (
                  <CategoryCard
                    key={category._id || category.id || category.name || index}
                    category={category}
                    index={index}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="bg-base-200 py-16 sm:py-20">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <div className="grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr]">
            <Reveal>
              <SectionHeading
                align="left"
                eyebrow="Why CaterPro"
                title="Why Choose CaterPro?"
                description="From verified partners and transparent pricing to secure post-service payments, every detail is built to make planning feel effortless."
              />
            </Reveal>
            <div className="grid gap-4 sm:grid-cols-2">
              {FEATURES.map((feature, index) => (
                <Reveal key={feature.title} delay={index * 0.08}>
                  <article className="flex h-full flex-col rounded-box border border-base-300 bg-base-100 p-5 shadow-sm transition-shadow hover:shadow-lg">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary/20 text-primary">
                      <Icon name={feature.icon} className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 text-base font-semibold text-base-content">
                      {feature.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-base-content/65">
                      {feature.text}
                    </p>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {featuredReviews.length > 0 ? (
        <section className="bg-base-100 py-16 sm:py-20">
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
            <Reveal>
              <SectionHeading
                eyebrow="Kind words"
                title="Loved by hosts and planners"
                description="Real feedback from customers who let CaterPro handle the food."
              />
            </Reveal>

            <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featuredReviews.map((review, index) => {
                const customerName = review.customerName || review.name || "Verified customer";
                const customerImage = review.customerImage || review.image || "";

                return (
                  <Reveal key={review._id || review.id || index} delay={index * 0.08} className="h-full">
                    <figure className="flex h-full flex-col rounded-box border border-base-300 bg-base-100 p-6 shadow-sm transition-shadow hover:shadow-lg">
                      <RatingStars rating={Number(review.rating) || 0} size="sm" />
                      <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-base-content/75">
                        &ldquo;{review.comment || "A wonderful catering experience."}&rdquo;
                      </blockquote>
                      <figcaption className="mt-5 flex items-center gap-3 border-t border-base-300 pt-4">
                        <Avatar
                          user={{ name: customerName, image: customerImage }}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-base-content">{customerName}</p>
                          <p className="truncate text-xs text-base-content/55">
                            {review.packageName || "CaterPro customer"}
                          </p>
                        </div>
                      </figcaption>
                    </figure>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>
      ) : null}

      <section className="bg-base-100 pb-16 sm:pb-20">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <Reveal>
            <div className="relative overflow-hidden rounded-box bg-primary px-6 py-10 text-primary-content sm:px-10 sm:py-12">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-secondary/30 blur-3xl"
              />
              <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
                <div className="max-w-2xl">
                  <span className="badge badge-secondary border-none text-xs font-semibold uppercase tracking-[0.16em]">
                    For caterers
                  </span>
                  <h2 className="mt-4 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
                    Share your menu with the right hosts
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-primary-content/80 sm:text-base">
                    Join CaterPro as a catering partner. Publish packages, manage requests,
                    and keep event details organized in one calm dashboard.
                  </p>
                </div>
                <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                  <Link href="/partner" className="btn btn-secondary font-medium">
                    Become a Catering Partner
                    <Icon name="arrowRight" className="h-4 w-4" />
                  </Link>
                  <Link href="/contact" className="btn btn-outline border-primary-content/40 font-medium text-primary-content hover:border-secondary hover:bg-secondary hover:text-secondary-content">
                    Talk to us
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </main>
  );
}
