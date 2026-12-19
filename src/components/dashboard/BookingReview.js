"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import Icon from "@/components/ui/Icon";
import { RatingStars, StarRatingInput } from "@/components/ui/RatingStars";
import { Skeleton } from "@/components/ui/Skeleton";
import { apiFetch } from "@/lib/api";
import { extractReview, formatDate } from "@/lib/format";

export default function BookingReview({ bookingId, booking }) {
  const [review, setReview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const status = String(booking?.status || "").toLowerCase();
  const paymentStatus = String(booking?.paymentStatus || "").toLowerCase();
  const eligible = status === "completed" && paymentStatus === "paid";

  useEffect(() => {
    const controller = new AbortController();

    async function loadReview() {
      try {
        const response = await apiFetch(`/reviews/booking/${bookingId}`, {
          signal: controller.signal,
        });

        if (controller.signal.aborted) {
          return;
        }

        setReview(extractReview(response));
        setLoadError("");
      } catch (error) {
        if (error?.name === "AbortError" || controller.signal.aborted) {
          return;
        }

        if (error?.status !== 404) {
          setLoadError("Your review could not be loaded right now.");
        }
        setReview(null);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadReview();
    return () => controller.abort();
  }, [bookingId]);

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitError("");

    if (rating < 1 || rating > 5) {
      setSubmitError("Please choose a star rating from 1 to 5.");
      return;
    }

    if (comment.trim().length < 5) {
      setSubmitError("Your comment must be at least 5 characters.");
      return;
    }

    if (comment.trim().length > 300) {
      setSubmitError("Your comment must be 300 characters or fewer.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await apiFetch("/reviews", {
        method: "POST",
        body: {
          bookingId,
          rating,
          comment: comment.trim(),
        },
      });
      const created = extractReview(response) || {
        rating,
        comment: comment.trim(),
        createdAt: new Date().toISOString(),
      };

      setReview(created);
      setRating(0);
      setComment("");
      toast.success("Thank you! Your review has been posted.");
    } catch (error) {
      const message = error.message || "Could not post your review. Please try again.";
      setSubmitError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    if (!eligible) {
      return null;
    }

    return (
      <section className="rounded-box border border-base-300 bg-base-100 p-5 shadow-sm sm:p-6">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="mt-3 h-4 w-72" />
        <Skeleton className="mt-5 h-28 w-full" />
      </section>
    );
  }

  if (!review && !eligible) {
    if (status !== "completed") {
      return null;
    }

    return (
      <section className="rounded-box border border-warning/40 bg-warning/10 p-5 shadow-sm sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-warning/20 text-accent">
            <Icon name="star" className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-serif text-xl font-semibold text-base-content">
              Review your experience
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-base-content/70">
              You can review after payment.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="rounded-box border border-base-300 bg-base-100 p-5 shadow-sm sm:p-6"
    >
      {review ? (
        <>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-secondary">
                Your feedback
              </p>
              <h2 className="mt-1 font-serif text-xl font-semibold text-base-content">
                Your review
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-3 py-1 text-xs font-medium text-success">
              <Icon name="check" className="h-3.5 w-3.5" />
              Posted
            </span>
          </div>

          <div className="mt-4 rounded-box bg-base-200/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <RatingStars
                rating={Number(review.rating) || 0}
                size="md"
                showValue
              />
              {review.createdAt ? (
                <span className="text-xs text-base-content/55">
                  {formatDate(review.createdAt)}
                </span>
              ) : null}
            </div>
            <p className="mt-3 text-sm leading-relaxed text-base-content/75">
              {review.comment || "No comment was provided."}
            </p>
          </div>
        </>
      ) : (
        <>
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary/20 text-primary">
              <Icon name="star" className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-serif text-xl font-semibold text-base-content">
                Share your experience
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-base-content/60">
                Your event is complete and paid. Tell other hosts how the food and
                service were.
              </p>
            </div>
          </div>

          {loadError ? (
            <p className="mt-4 rounded-lg bg-warning/15 p-3 text-xs font-medium text-accent">
              {loadError}
            </p>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
            {submitError ? (
              <div
                role="alert"
                className="rounded-lg border border-error/30 bg-error/10 px-3 py-2 text-sm text-error"
              >
                {submitError}
              </div>
            ) : null}

            <StarRatingInput
              value={rating}
              onChange={(value) => {
                setRating(value);
                if (submitError) {
                  setSubmitError("");
                }
              }}
              disabled={submitting}
            />

            <div>
              <label
                htmlFor="booking-review-comment"
                className="mb-1 block text-sm font-medium text-base-content/80"
              >
                Your comment
              </label>
              <textarea
                id="booking-review-comment"
                rows={4}
                value={comment}
                onChange={(event) => {
                  setComment(event.target.value);
                  if (submitError) {
                    setSubmitError("");
                  }
                }}
                disabled={submitting}
                placeholder="What stood out about the menu, presentation, or service?"
                className="textarea textarea-primary w-full"
                minLength={5}
                maxLength={300}
              />
              <p className="mt-1 text-right text-xs text-base-content/45">
                {comment.trim().length}/300 characters (minimum 5)
              </p>
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="btn btn-primary font-medium"
              >
                {submitting ? (
                  <span className="loading loading-spinner loading-sm" />
                ) : (
                  <Icon name="send" className="h-4 w-4" />
                )}
                {submitting ? "Posting review..." : "Post review"}
              </button>
            </div>
          </form>
        </>
      )}
    </motion.section>
  );
}
