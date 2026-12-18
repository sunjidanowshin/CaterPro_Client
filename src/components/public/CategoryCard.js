"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import Icon from "@/components/ui/Icon";
import { getCategoryId, truncate } from "@/lib/format";

export default function CategoryCard({ category, index = 0 }) {
  const id = getCategoryId(category);
  const name = category.name || category.title || "Category";
  const description = category.description || "Explore packages in this category.";
  const count = category.packageCount ?? category.count;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.05, 0.2) }}
      whileHover={{ y: -3 }}
      className="h-full"
    >
      <Link
        href={`/packages?category=${encodeURIComponent(id || name)}`}
        className="flex h-full flex-col rounded-box border border-base-300 bg-base-100 p-5 shadow-sm transition-shadow hover:shadow-lg"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary/20 text-primary">
            <Icon name="utensils" className="h-5 w-5" />
          </div>
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-base-200 text-base-content/60 transition-colors group-hover:bg-primary group-hover:text-primary-content">
            <Icon name="arrowRight" className="h-4 w-4" />
          </span>
        </div>
        <h3 className="mt-4 font-serif text-lg font-semibold text-base-content">{name}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-base-content/60">
          {truncate(description, 90)}
        </p>
        {count !== undefined && count !== null ? (
          <p className="mt-auto pt-4 text-xs font-medium text-secondary">
            {count} {Number(count) === 1 ? "package" : "packages"}
          </p>
        ) : (
          <p className="mt-auto pt-4 text-xs font-medium text-secondary">
            Browse packages
          </p>
        )}
      </Link>
    </motion.div>
  );
}
