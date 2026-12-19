"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import Icon from "@/components/ui/Icon";
import { RatingStars } from "@/components/ui/RatingStars";
import SmartImage from "@/components/ui/SmartImage";
import {
  formatCurrency,
  getCategoryImage,
  getCategoryName,
  getEntityId,
  getManagerName,
  getPackageImage,
  getRatingValue,
  getReviewCount,
  truncate,
} from "@/lib/format";

export default function PackageCard({ pkg, index = 0, categoryImage = "" }) {
  const id = getEntityId(pkg);
  const image = getPackageImage(pkg);
  const imageFallback =
    (typeof categoryImage === "string" ? categoryImage.trim() : "") ||
    getCategoryImage(pkg.category);
  const categoryName = getCategoryName(pkg.category);
  const managerName = getManagerName(pkg.manager);
  const averageRating = getRatingValue(pkg);
  const reviewCount = getReviewCount(pkg);

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.05, 0.25) }}
      whileHover={{ y: -4 }}
      className="group flex h-full flex-col overflow-hidden rounded-box border border-base-300 bg-base-100 shadow-sm transition-shadow hover:shadow-xl"
    >
      <Link
        href={`/packages/${id}`}
        className="relative block aspect-[16/10] w-full shrink-0 overflow-hidden bg-base-200"
      >
        <SmartImage
          src={image}
          fallbackSrc={imageFallback}
          alt={pkg.name || "Catering package"}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          icon="utensils"
          iconClassName="h-12 w-12 opacity-50"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="badge badge-secondary border-none text-xs font-medium shadow-sm">
            {categoryName}
          </span>
          {pkg.featured ? (
            <span className="badge badge-primary border-none text-xs font-medium text-primary-content shadow-sm">
              Featured
            </span>
          ) : null}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-serif text-xl font-semibold leading-snug text-base-content">
            <Link href={`/packages/${id}`} className="transition-colors hover:text-primary">
              {pkg.name || "Untitled package"}
            </Link>
          </h3>
        </div>

        <div className="mt-2">
          <RatingStars
            rating={averageRating}
            size="xs"
            showValue
            count={reviewCount}
          />
        </div>

        <p className="mt-2 flex-1 text-sm leading-relaxed text-base-content/65">
          {truncate(pkg.description, 110) || "A thoughtfully prepared catering package for your next event."}
        </p>

        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-base-content/60">
          <span className="inline-flex items-center gap-1.5">
            <Icon name="users" className="h-3.5 w-3.5 text-secondary" />
            Min {pkg.minGuests || 1} guests
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Icon name="building" className="h-3.5 w-3.5 text-secondary" />
            {truncate(managerName, 26)}
          </span>
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-base-300 pt-4">
          <div>
            <p className="text-[0.68rem] font-medium uppercase tracking-wide text-base-content/50">
              From
            </p>
            <p className="text-lg font-semibold text-primary">
              {formatCurrency(pkg.pricePerPerson)}
              <span className="text-xs font-normal text-base-content/55"> / person</span>
            </p>
          </div>
          <Link
            href={`/packages/${id}`}
            className="btn btn-primary btn-sm font-medium"
          >
            View details
            <Icon name="arrowRight" className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </motion.article>
  );
}
