"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Avatar from "@/components/ui/Avatar";
import EmptyState from "@/components/ui/EmptyState";
import Icon from "@/components/ui/Icon";
import { RatingStars } from "@/components/ui/RatingStars";
import { Skeleton } from "@/components/ui/Skeleton";
import { apiFetch } from "@/lib/api";
import { formatDate, getItems } from "@/lib/format";

function ReviewCard({ review, index }) {
  const customerName =
    review.customerName ||
    review.userName ||
    review.name ||
    review.customer?.name ||
    review.user?.name ||
    "Verified customer";
  const customerImage =
    review.customerImage ||
    review.userImage ||
    review.customer?.image ||
    review.user?.image ||
    "";
  const comment = review.comment || review.text || review.review || "";
  const rating = Number(review.rating) || 0;

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.05, 0.2) }}
      className="flex h-full flex-col rounded-box border border-base-300 bg-base-100 p-5 shadow-sm transition-shadow hover:shadow-lg"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar
            user={{ name: customerName, image: customerImage }}
            size="sm"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-base-content">
              {customerName}
            </p>
            {review.createdAt ? (
              <p className="text-xs text-base-content/50">
                {formatDate(review.createdAt)}
              </p>
            ) : null}
          </div>
        </div>
        <RatingStars rating={rating} size="xs" />
      </div>
      <p className="mt-4 flex-1 text-sm leading-relaxed text-base-content/75">
        &ldquo;{comment || "No comment was provided."}&rdquo;
      </p>
      {review.packageName ? (
        <p className="mt-4 border-t border-base-300 pt-3 text-xs font-medium text-base-content/55">
          {review.packageName}
        </p>
      ) : null}
    </motion.article>
  );
}

export default function PackageReviews({
  packageId,
  initialRating = 0,
  initialCount = 0,
}) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadReviews() {
      try {
        const response = await apiFetch(`/reviews/package/${packageId}`, {
          auth: false,
          signal: controller.signal,
        });

        if (controller.signal.aborted) {
          return;
        }

        setReviews(getItems(response));
      } catch (fetchError) {
        if (fetchError?.name === "AbortError" || controller.signal.aborted) {
          return;
        }

        if (fetchError?.status === 404) {
          setReviews([]);
        } else {
          setError(fetchError.message || "Could not load reviews.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadReviews();
    return () => controller.abort();
  }, [packageId, reloadToken]);

  const computedAverage = reviews.length
    ? reviews.reduce((sum, review) => sum + (Number(review.rating) || 0), 0) /
      reviews.length
    : 0;
  const averageRating = Number(initialRating) > 0 ? Number(initialRating) : computedAverage;
  const reviewCount = Math.max(Number(initialCount) || 0, reviews.length);

  return (
    <section className="mt-10 rounded-box border border-base-300 bg-base-100 p-6 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-secondary">
            Guest feedback
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold text-primary">
            Reviews
          </h2>
        </div>
        {reviewCount > 0 ? (
          <div className="rounded-box bg-base-200/70 px-4 py-3">
            <RatingStars
              rating={averageRating}
              size="md"
              showValue
              count={reviewCount}
            />
          </div>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-sm text-base-content/55">
            <Icon name="star" className="h-4 w-4 text-secondary" />
            No reviews yet
          </span>
        )}
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {Array.from({ length: 2 }).map((_, index) => (
              <div
                key={index}
                className="rounded-box border border-base-300 bg-base-100 p-5"
              >
                <div className="flex items-center gap-3">
                  <Skeleton className="h-9 w-9 rounded-full" />
                  <div className="space-y-2">
                    <Skeleton className="h-3.5 w-28" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                </div>
                <Skeleton className="mt-4 h-4 w-full" />
                <Skeleton className="mt-2 h-4 w-4/5" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="rounded-box border border-dashed border-base-300 p-8 text-center">
            <p className="text-sm text-base-content/65">{error}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setError("");
                setReloadToken((value) => value + 1);
              }}
              className="btn btn-outline btn-primary btn-sm mt-3 font-medium"
            >
              Try again
            </button>
          </div>
        ) : reviews.length === 0 ? (
          <EmptyState
            icon="star"
            title="No reviews yet"
            description="Reviews from customers who booked this package will appear here."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {reviews.map((review, index) => (
              <ReviewCard
                key={review._id || review.id || `${review.rating}-${index}`}
                review={review}
                index={index}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
