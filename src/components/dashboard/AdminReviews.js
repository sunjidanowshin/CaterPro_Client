"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import Avatar from "@/components/ui/Avatar";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import Icon from "@/components/ui/Icon";
import PageHeader from "@/components/ui/PageHeader";
import Pagination from "@/components/ui/Pagination";
import { RatingStars } from "@/components/ui/RatingStars";
import { TableSkeleton } from "@/components/ui/Skeleton";
import { apiFetch, buildQuery } from "@/lib/api";
import { formatDate, getEntityId, getItems } from "@/lib/format";

const PAGE_SIZE = 10;

export default function AdminReviews() {
  const [reviews, setReviews] = useState([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      const nextSearch = search.trim();

      if (nextSearch !== debouncedSearch) {
        setDebouncedSearch(nextSearch);
        setPage(1);
        setLoading(true);
        setError("");
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [search, debouncedSearch]);

  const query = buildQuery({
    search: debouncedSearch,
    page,
    limit: PAGE_SIZE,
  });

  useEffect(() => {
    const controller = new AbortController();

    async function loadReviews() {
      try {
        const response = await apiFetch(`/admin/reviews${query}`, {
          signal: controller.signal,
        });

        if (controller.signal.aborted) {
          return;
        }

        const items = getItems(response);
        const responseTotal = Number(response?.total ?? items.length);
        const responsePages = Number(
          response?.pages ?? Math.max(1, Math.ceil(responseTotal / PAGE_SIZE)),
        );

        setReviews(items);
        setTotal(responseTotal);
        setPages(Math.max(1, responsePages));
        setError("");
      } catch (fetchError) {
        if (fetchError?.name === "AbortError" || controller.signal.aborted) {
          return;
        }

        setReviews([]);
        setTotal(0);
        setPages(1);
        setError(fetchError.message || "Could not load reviews.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadReviews();
    return () => controller.abort();
  }, [query, reloadToken]);

  const hasSearch = Boolean(search.trim());
  const hasActiveSearch = Boolean(debouncedSearch);

  function refresh() {
    setLoading(true);
    setError("");
    setReloadToken((value) => value + 1);
  }

  function clearSearch() {
    const changed = Boolean(search) || Boolean(debouncedSearch) || page !== 1;
    setSearch("");
    setDebouncedSearch("");
    setPage(1);
    setLoading(changed);
    setError("");
  }

  async function handleDelete() {
    if (!deleteTarget) {
      return;
    }

    const id = getEntityId(deleteTarget);

    if (!id) {
      toast.error("This review could not be identified.");
      return;
    }

    const wasLastOnPage = reviews.length <= 1;
    setDeleting(true);

    try {
      await apiFetch(`/admin/reviews/${id}`, { method: "DELETE" });
      toast.success("Review deleted.");
      setDeleteTarget(null);
      setReviews((current) =>
        current.filter((review) => getEntityId(review) !== id),
      );
      setTotal((current) => Math.max(0, current - 1));

      if (wasLastOnPage && page > 1) {
        setPage((current) => Math.max(1, current - 1));
      }

      setLoading(true);
      setError("");
      setReloadToken((value) => value + 1);
    } catch (deleteError) {
      toast.error(deleteError.message || "Could not delete this review.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin dashboard"
        title="Reviews"
        description="Moderate customer feedback across CaterPro packages."
        action={
          <button
            type="button"
            onClick={refresh}
            className="btn btn-outline btn-primary btn-sm font-medium"
          >
            <Icon name="refresh" className="h-4 w-4" />
            Refresh
          </button>
        }
      />

      <div className="rounded-box border border-base-300 bg-base-100 p-4 shadow-sm sm:p-5">
        <div className="grid gap-3 sm:grid-cols-[1.5fr_auto]">
          <div>
            <label
              htmlFor="admin-review-search"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-base-content/55"
            >
              Search reviews
            </label>
            <div className="relative">
              <Icon
                name="search"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-base-content/40"
              />
              <input
                id="admin-review-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by customer, package, or comment..."
                className="input input-primary w-full pl-9"
                maxLength={120}
              />
            </div>
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={clearSearch}
              disabled={!hasSearch && !hasActiveSearch && page === 1}
              className="btn btn-ghost w-full font-medium sm:w-auto"
            >
              Clear search
            </button>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-box border border-base-300 bg-base-100 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-base-300 px-4 py-3 text-sm text-base-content/60 sm:px-5">
          <span aria-live="polite">
            {loading
              ? "Loading reviews..."
              : error
                ? "Could not load reviews"
                : `Showing ${reviews.length} of ${total} ${
                    total === 1 ? "review" : "reviews"
                  }`}
          </span>
          <span className="text-xs">
            Remove reviews that violate CaterPro guidelines.
          </span>
        </div>

        {loading ? (
          <div className="p-4">
            <TableSkeleton rows={5} columns={6} />
          </div>
        ) : error ? (
          <div className="p-4">
            <EmptyState
              icon="alert"
              title="Could not load reviews"
              description={error}
              actionLabel="Try again"
              onAction={refresh}
            />
          </div>
        ) : reviews.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon="star"
              title={hasActiveSearch ? "No reviews match your search" : "No reviews yet"}
              description={
                hasActiveSearch
                  ? "Try a different search term or clear the search box."
                  : "Customer reviews for completed and paid bookings will appear here."
              }
              actionLabel={hasActiveSearch ? "Clear search" : undefined}
              onAction={hasActiveSearch ? clearSearch : undefined}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table min-w-[900px]">
              <thead>
                <tr className="border-base-300 text-xs uppercase tracking-wide text-base-content/55">
                  <th>Customer</th>
                  <th>Package</th>
                  <th>Star rating</th>
                  <th>Comment</th>
                  <th>Date</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {reviews.map((review, index) => {
                  const reviewId = getEntityId(review);
                  const customerName = review.customerName || "Customer";
                  const packageName = review.packageName || "Package";

                  return (
                    <motion.tr
                      key={reviewId || index}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.2,
                        delay: Math.min(index * 0.03, 0.15),
                      }}
                      className="border-base-300"
                    >
                      <td>
                        <div className="flex items-center gap-3">
                          <Avatar
                            user={{
                              name: customerName,
                              image: review.customerImage,
                            }}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-base-content">
                              {customerName}
                            </p>
                            <p className="text-xs text-base-content/50">
                              Customer
                            </p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="font-medium text-base-content/80">
                          {packageName}
                        </span>
                      </td>
                      <td>
                        <RatingStars
                          rating={Number(review.rating) || 0}
                          showValue
                        />
                      </td>
                      <td className="max-w-md whitespace-normal">
                        <p className="text-sm leading-relaxed text-base-content/75">
                          {review.comment || "No comment was provided."}
                        </p>
                      </td>
                      <td className="whitespace-nowrap text-sm text-base-content/60">
                        {formatDate(review.createdAt || review.updatedAt)}
                      </td>
                      <td className="text-right">
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(review)}
                          disabled={!reviewId || deleting}
                          className="btn btn-ghost btn-sm font-medium text-error hover:bg-error/10"
                          aria-label={`Delete review by ${customerName}`}
                        >
                          <Icon name="trash" className="h-4 w-4" />
                          Delete
                        </button>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {!loading && !error && pages > 1 ? (
        <Pagination
          page={page}
          pages={pages}
          onChange={(nextPage) => {
            setPage(nextPage);
            setLoading(true);
            setError("");
          }}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this review?"
        message={
          deleteTarget
            ? `The review by ${
                deleteTarget.customerName || "this customer"
              } for ${
                deleteTarget.packageName || "this package"
              } will be permanently removed.`
            : ""
        }
        confirmLabel="Delete review"
        tone="error"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => {
          if (!deleting) {
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
