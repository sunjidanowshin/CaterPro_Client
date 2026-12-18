"use client";

import { useState } from "react";
import Icon from "@/components/ui/Icon";

const SIZE_CLASSES = {
  xs: "h-3.5 w-3.5",
  sm: "h-4 w-4",
  md: "h-5 w-5",
  lg: "h-6 w-6",
};

export function RatingStars({
  rating = 0,
  size = "sm",
  showValue = false,
  count,
  className = "",
}) {
  const numericRating = Math.max(0, Math.min(5, Number(rating) || 0));
  const rounded = Math.round(numericRating);
  const iconClass = SIZE_CLASSES[size] || SIZE_CLASSES.sm;

  return (
    <span
      className={`inline-flex items-center gap-1.5 ${className}`}
      aria-label={`${numericRating.toFixed(1)} out of 5 stars${
        count !== undefined ? ` from ${count} reviews` : ""
      }`}
    >
      <span className="inline-flex items-center gap-0.5 text-secondary" aria-hidden="true">
        {Array.from({ length: 5 }).map((_, index) => (
          <Icon
            key={index}
            name="star"
            className={`${iconClass} ${
              index < rounded ? "fill-current" : "opacity-35"
            }`}
          />
        ))}
      </span>
      {showValue ? (
        <span className="text-xs font-semibold text-base-content">
          {numericRating > 0 ? numericRating.toFixed(1) : "New"}
        </span>
      ) : null}
      {count !== undefined ? (
        <span className="text-xs text-base-content/55">
          ({Number(count) || 0} {Number(count) === 1 ? "review" : "reviews"})
        </span>
      ) : null}
    </span>
  );
}

export function StarRatingInput({
  value = 0,
  onChange,
  disabled = false,
  label = "Your rating",
}) {
  const [hovered, setHovered] = useState(0);
  const activeValue = hovered || Number(value) || 0;

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-base-content/80">{label}</p>
      <div
        className="inline-flex items-center gap-1"
        role="radiogroup"
        aria-label={label}
        onMouseLeave={() => setHovered(0)}
      >
        {Array.from({ length: 5 }).map((_, index) => {
          const starValue = index + 1;
          const selected = starValue <= activeValue;

          return (
            <button
              key={starValue}
              type="button"
              role="radio"
              aria-checked={Number(value) === starValue}
              aria-label={`${starValue} ${starValue === 1 ? "star" : "stars"}`}
              disabled={disabled}
              onClick={() => onChange?.(starValue)}
              onMouseEnter={() => setHovered(starValue)}
              onFocus={() => setHovered(starValue)}
              onBlur={() => setHovered(0)}
              className={`rounded-md p-1 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                selected ? "text-secondary" : "text-base-content/25"
              } ${disabled ? "cursor-not-allowed opacity-60" : "hover:scale-110"}`}
            >
              <Icon
                name="star"
                className={`h-7 w-7 ${selected ? "fill-current" : ""}`}
              />
            </button>
          );
        })}
        <span className="ml-2 text-xs font-medium text-base-content/55">
          {activeValue > 0 ? `${activeValue} / 5` : "Select a rating"}
        </span>
      </div>
    </div>
  );
}
