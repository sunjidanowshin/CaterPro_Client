"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import PackageCard from "@/components/public/PackageCard";
import EmptyState from "@/components/ui/EmptyState";
import Icon from "@/components/ui/Icon";
import Pagination from "@/components/ui/Pagination";
import { PackageCardSkeleton } from "@/components/ui/Skeleton";
import { apiFetch, buildQuery } from "@/lib/api";
import { getCategoryImage, getCategoryName, getItems } from "@/lib/format";

const PAGE_SIZE = 9;

const SORT_OPTIONS = [
  { value: "", label: "Recommended" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
];

export default function PackagesBrowser() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialCategory = searchParams.get("category") || "";
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [debouncedSearch, setDebouncedSearch] = useState(searchParams.get("search") || "");
  const [category, setCategory] = useState(initialCategory);
  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") || "");
  const [sort, setSort] = useState(searchParams.get("sort") || "");
  const [page, setPage] = useState(Math.max(1, Number(searchParams.get("page")) || 1));

  const [categories, setCategories] = useState([]);
  const [packages, setPackages] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  const hasFilters = Boolean(
    search.trim() || category || minPrice || maxPrice || sort,
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      const nextSearch = search.trim();

      if (nextSearch !== debouncedSearch) {
        setDebouncedSearch(nextSearch);
        setPage(1);
        setLoading(true);
        setError("");
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [search, debouncedSearch]);

  useEffect(() => {
    const controller = new AbortController();

    apiFetch("/categories", { auth: false, signal: controller.signal })
      .then((response) => setCategories(getItems(response)))
      .catch((fetchError) => {
        if (fetchError?.name !== "AbortError") {
          setCategories([]);
        }
      });

    return () => controller.abort();
  }, []);

  const query = buildQuery({
    search: debouncedSearch,
    category,
    minPrice,
    maxPrice,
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
        setError("");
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

  useEffect(() => {
    const query = buildQuery({
      search: debouncedSearch,
      category,
      minPrice,
      maxPrice,
      sort,
      page: page > 1 ? page : "",
    });
    router.replace(`/packages${query}`, { scroll: false });
  }, [debouncedSearch, category, minPrice, maxPrice, sort, page, router]);

  function clearFilters() {
    const hasActiveQuery = Boolean(
      debouncedSearch || category || minPrice || maxPrice || sort || page !== 1,
    );

    setSearch("");
    setDebouncedSearch("");
    setCategory("");
    setMinPrice("");
    setMaxPrice("");
    setSort("");
    setPage(1);
    setLoading(hasActiveQuery);
    setError("");
    toast.success("Filters cleared.");
  }

  function handleRetry() {
    setLoading(true);
    setError("");
    setReloadToken((value) => value + 1);
  }

  const categoryOptions = useMemo(
    () =>
      categories.map((item) => ({
        id: item._id || item.id || item.name,
        name: item.name || item.title || "Category",
      })),
    [categories],
  );

  return (
    <main className="flex-1 bg-base-200">
      <section className="border-b border-base-300 bg-gradient-to-br from-base-100 via-base-100 to-base-200">
        <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="max-w-2xl"
          >
            <span className="badge badge-secondary border-none px-3 py-3 text-xs font-semibold uppercase tracking-[0.18em]">
              Catering packages
            </span>
            <h1 className="mt-5 font-serif text-4xl font-semibold tracking-tight text-primary sm:text-5xl">
              Find the right menu for your gathering
            </h1>
            <p className="mt-4 text-base leading-relaxed text-base-content/70">
              Search by name, filter by category and budget, and compare menus side by
              side. Every result comes straight from our catering partners.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.08 }}
          className="rounded-box border border-base-300 bg-base-100 p-4 shadow-sm sm:p-5"
        >
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="lg:col-span-3">
              <label
                htmlFor="package-search"
                className="mb-1 block text-xs font-semibold uppercase tracking-wide text-base-content/60"
              >
                Search
              </label>
              <div className="relative">
                <Icon
                  name="search"
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-base-content/40"
                />
                <input
                  id="package-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search packages..."
                  className="input input-primary w-full pl-9"
                />
              </div>
            </div>

            <div className="lg:col-span-3">
              <label
                htmlFor="package-category"
                className="mb-1 block text-xs font-semibold uppercase tracking-wide text-base-content/60"
              >
                Category
              </label>
              <select
                id="package-category"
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
                {categoryOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <label
                htmlFor="package-min-price"
                className="mb-1 block text-xs font-semibold uppercase tracking-wide text-base-content/60"
              >
                Min price
              </label>
              <input
                id="package-min-price"
                type="number"
                min="0"
                value={minPrice}
                onChange={(event) => {
                  setMinPrice(event.target.value);
                  setPage(1);
                  setLoading(true);
                  setError("");
                }}
                placeholder="0"
                className="input input-primary w-full"
              />
            </div>

            <div className="lg:col-span-2">
              <label
                htmlFor="package-max-price"
                className="mb-1 block text-xs font-semibold uppercase tracking-wide text-base-content/60"
              >
                Max price
              </label>
              <input
                id="package-max-price"
                type="number"
                min="0"
                value={maxPrice}
                onChange={(event) => {
                  setMaxPrice(event.target.value);
                  setPage(1);
                  setLoading(true);
                  setError("");
                }}
                placeholder="Any"
                className="input input-primary w-full"
              />
            </div>

            <div className="lg:col-span-2">
              <label
                htmlFor="package-sort"
                className="mb-1 block text-xs font-semibold uppercase tracking-wide text-base-content/60"
              >
                Sort
              </label>
              <select
                id="package-sort"
                value={sort}
                onChange={(event) => {
                  setSort(event.target.value);
                  setPage(1);
                  setLoading(true);
                  setError("");
                }}
                className="select select-primary w-full"
                aria-label="Sort packages"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-3 border-t border-base-300 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-base-content/65" aria-live="polite">
              {loading ? (
                "Loading packages..."
              ) : error ? (
                "Could not load packages"
              ) : (
                <>
                  Showing{" "}
                  <span className="font-semibold text-base-content">{packages.length}</span>{" "}
                  of <span className="font-semibold text-base-content">{total}</span>{" "}
                  {total === 1 ? "package" : "packages"}
                </>
              )}
            </p>
            <button
              type="button"
              onClick={clearFilters}
              disabled={!hasFilters}
              className="btn btn-ghost btn-sm font-medium"
            >
              <Icon name="refresh" className="h-4 w-4" />
              Clear filters
            </button>
          </div>
        </motion.div>

        <div className="mt-8">
          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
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
                  onAction={handleRetry}
                />
              </motion.div>
            ) : packages.length === 0 ? (
              <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <EmptyState
                  icon="search"
                  title="No packages match those filters"
                  description="Try widening your price range, choosing another category, or clearing your search."
                  actionLabel={hasFilters ? "Clear filters" : "Reload"}
                  onAction={hasFilters ? clearFilters : handleRetry}
                />
              </motion.div>
            ) : (
              <motion.div
                key="results"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
              >
                {packages.map((pkg, index) => {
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
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {!loading && !error && pages > 1 ? (
          <div className="mt-10">
            <Pagination
              page={page}
              pages={pages}
              onChange={(nextPage) => {
                setPage(nextPage);
                setLoading(true);
                setError("");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          </div>
        ) : null}
      </section>
    </main>
  );
}
