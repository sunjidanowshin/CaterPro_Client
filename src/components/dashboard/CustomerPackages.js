"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import PackageCard from "@/components/public/PackageCard";
import EmptyState from "@/components/ui/EmptyState";
import Icon from "@/components/ui/Icon";
import PageHeader from "@/components/ui/PageHeader";
import Pagination from "@/components/ui/Pagination";
import { PackageCardSkeleton } from "@/components/ui/Skeleton";
import { apiFetch, buildQuery } from "@/lib/api";
import { getItems } from "@/lib/format";

const PAGE_SIZE = 9;

export default function CustomerPackages() {
  const [packages, setPackages] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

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

  useEffect(() => {
    const controller = new AbortController();

    apiFetch("/categories", { auth: false, signal: controller.signal })
      .then((response) => setCategories(getItems(response)))
      .catch(() => setCategories([]));

    return () => controller.abort();
  }, []);

  const query = buildQuery({
    search: debouncedSearch,
    category,
    sort,
    page,
    limit: PAGE_SIZE,
  });

  useEffect(() => {
    const controller = new AbortController();

    async function loadPackages() {
      try {
        const response = await apiFetch(`/packages${query}`, {
          auth: false,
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

        setPackages(items);
        setTotal(responseTotal);
        setPages(Math.max(1, responsePages));
      } catch (fetchError) {
        if (fetchError?.name === "AbortError" || controller.signal.aborted) {
          return;
        }

        setPackages([]);
        setTotal(0);
        setPages(1);
        setError(fetchError.message || "Could not load packages.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadPackages();
    return () => controller.abort();
  }, [query, reloadToken]);

  const hasFilters = Boolean(search.trim() || category || sort);

  function clearFilters() {
    const hasActiveQuery = Boolean(debouncedSearch || category || sort || page !== 1);

    setSearch("");
    setDebouncedSearch("");
    setCategory("");
    setSort("");
    setPage(1);
    setLoading(hasActiveQuery);
    setError("");
  }

  function reloadPackages() {
    setLoading(true);
    setError("");
    setReloadToken((value) => value + 1);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Customer dashboard"
        title="Explore catering packages"
        description="Browse available menus, compare pricing, and open any package to send a booking request."
        action={
          <button
            type="button"
            onClick={reloadPackages}
            className="btn btn-outline btn-primary btn-sm font-medium"
          >
            <Icon name="refresh" className="h-4 w-4" />
            Refresh
          </button>
        }
      />

      <div className="rounded-box border border-base-300 bg-base-100 p-4 shadow-sm sm:p-5">
        <div className="grid gap-3 md:grid-cols-[1.4fr_1fr_1fr_auto]">
          <div>
            <label htmlFor="customer-package-search" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-base-content/55">
              Search
            </label>
            <div className="relative">
              <Icon
                name="search"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-base-content/40"
              />
              <input
                id="customer-package-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by package name..."
                className="input input-primary w-full pl-9"
              />
            </div>
          </div>
          <div>
            <label htmlFor="customer-package-category" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-base-content/55">
              Category
            </label>
            <select
              id="customer-package-category"
              value={category}
              onChange={(event) => {
                setCategory(event.target.value);
                setPage(1);
                setLoading(true);
                setError("");
              }}
              className="select select-primary w-full"
            >
              <option value="">All categories</option>
              {categories.map((item) => (
                <option key={item.id || item._id || item.name} value={item.id || item._id || item.name}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="customer-package-sort" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-base-content/55">
              Sort
            </label>
            <select
              id="customer-package-sort"
              value={sort}
              onChange={(event) => {
                setSort(event.target.value);
                setPage(1);
                setLoading(true);
                setError("");
              }}
              className="select select-primary w-full"
            >
              <option value="">Newest first</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={clearFilters}
              disabled={!hasFilters}
              className="btn btn-ghost w-full font-medium md:w-auto"
            >
              Clear
            </button>
          </div>
        </div>
        <p className="mt-3 border-t border-base-300 pt-3 text-sm text-base-content/60" aria-live="polite">
          {loading
            ? "Loading packages..."
            : error
              ? "Could not load packages"
              : `Showing ${packages.length} of ${total} ${total === 1 ? "package" : "packages"}`}
        </p>
      </div>

      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3"
          >
            {Array.from({ length: 6 }).map((_, index) => (
              <PackageCardSkeleton key={index} />
            ))}
          </motion.div>
        ) : error ? (
          <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <EmptyState
              icon="alert"
              title="We could not load packages"
              description={error}
              actionLabel="Try again"
              onAction={reloadPackages}
            />
          </motion.div>
        ) : packages.length === 0 ? (
          <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <EmptyState
              icon="search"
              title="No packages found"
              description="Try another search or category. New menus are added regularly."
              actionLabel={hasFilters ? "Clear filters" : "Refresh"}
              onAction={hasFilters ? clearFilters : reloadPackages}
            />
          </motion.div>
        ) : (
          <motion.div
            key="results"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3"
          >
            {packages.map((pkg, index) => (
              <PackageCard key={pkg._id || pkg.id || index} pkg={pkg} index={index} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>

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
    </div>
  );
}
