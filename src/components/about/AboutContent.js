"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import SectionHeading from "@/components/public/SectionHeading";
import Icon from "@/components/ui/Icon";

const VALUES = [
  {
    icon: "utensils",
    title: "Food first",
    text: "Menus should be clear, generous, and something hosts are proud to serve.",
  },
  {
    icon: "shield",
    title: "Honest planning",
    text: "No vague quotes or hidden surprises. You see the details before you book.",
  },
  {
    icon: "heart",
    title: "Hosts at the center",
    text: "Every feature is shaped around making event planning feel lighter.",
  },
  {
    icon: "award",
    title: "Strong partnerships",
    text: "We help catering teams look their best and run calmer event days.",
  },
];

const STATS = [
  { value: "150+", label: "Events planned" },
  { value: "40+", label: "Catering partners" },
  { value: "12k", label: "Guests served" },
  { value: "4.9/5", label: "Average rating" },
];

export default function AboutContent() {
  return (
    <main className="flex-1 bg-base-100">
      <section className="relative overflow-hidden border-b border-base-300 bg-gradient-to-br from-base-100 via-base-100 to-base-200">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-secondary/20 blur-3xl"
        />
        <div className="relative mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="max-w-3xl"
          >
            <span className="badge badge-secondary border-none px-3 py-3 text-xs font-semibold uppercase tracking-[0.18em]">
              About CaterPro
            </span>
            <h1 className="mt-5 font-serif text-4xl font-semibold leading-tight tracking-tight text-primary sm:text-6xl">
              Making catering feel
              <span className="block text-secondary">warm and worry-free.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-base-content/70 sm:text-lg">
              CaterPro began with a simple idea: finding great food for a gathering
              should feel as enjoyable as the gathering itself. We bring hosts and
              catering teams together in one clear, welcoming place.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <motion.div
            initial={{ opacity: 0, x: -18 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45 }}
          >
            <SectionHeading
              align="left"
              eyebrow="Our story"
              title="Built for the people behind the table"
              description="Planning a menu for fifty guests should not require ten phone calls and a spreadsheet of guesses. CaterPro keeps package details, pricing, and booking updates in one place so hosts can decide with confidence and caterers can focus on the food."
            />
            <div className="mt-6 space-y-3 text-sm leading-relaxed text-base-content/70">
              <p>
                We work with independent caterers and established kitchens alike,
                giving each partner a clean storefront for their menus and a simple
                way to manage requests.
              </p>
              <p>
                For hosts, that means comparing real menus, seeing minimum guest
                counts up front, and tracking every step from request to event day.
              </p>
            </div>
            <Link href="/packages" className="btn btn-primary mt-7 font-medium">
              Explore packages
              <Icon name="arrowRight" className="h-4 w-4" />
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45 }}
            className="grid grid-cols-2 gap-4"
          >
            {STATS.map((stat, index) => (
              <div
                key={stat.label}
                className={`rounded-box border border-base-300 p-5 shadow-sm ${
                  index % 2 === 0 ? "bg-base-200/70" : "bg-base-100"
                }`}
              >
                <p className="font-serif text-3xl font-semibold text-primary">{stat.value}</p>
                <p className="mt-1 text-sm text-base-content/60">{stat.label}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      <section className="bg-base-200 py-16">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <SectionHeading
            eyebrow="What we value"
            title="Small details that make a big difference"
            description="These principles guide how we build CaterPro and how we work with our partners."
          />
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((value, index) => (
              <motion.article
                key={value.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: index * 0.06 }}
                className="flex h-full flex-col rounded-box border border-base-300 bg-base-100 p-5 shadow-sm"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary/20 text-primary">
                  <Icon name={value.icon} className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-serif text-lg font-semibold text-base-content">
                  {value.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-base-content/65">{value.text}</p>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
        <div className="rounded-box bg-primary px-6 py-10 text-primary-content sm:px-10 sm:py-12">
          <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-secondary">
                Let us plan something good
              </p>
              <h2 className="mt-3 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
                Ready to find your next menu?
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-primary-content/80 sm:text-base">
                Browse partner packages, or get in touch if you have a question about
                CaterPro.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/packages" className="btn btn-secondary font-medium">
                Browse packages
              </Link>
              <Link
                href="/contact"
                className="btn btn-outline border-primary-content/40 font-medium text-primary-content hover:border-secondary hover:bg-secondary hover:text-secondary-content"
              >
                Contact us
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
