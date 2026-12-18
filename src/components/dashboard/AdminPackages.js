"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import Icon from "@/components/ui/Icon";
import PageHeader from "@/components/ui/PageHeader";
import Pagination from "@/components/ui/Pagination";
import StatusBadge from "@/components/ui/StatusBadge";
import { PackageCardSkeleton } from "@/components/ui/Skeleton";
import PackageDetailModal from "@/components/dashboard/PackageDetailModal";
import PackageFormModal from "@/components/dashboard/PackageFormModal";
import { apiFetch, buildQuery } from "@/lib/api";
import {
  formatCurrency,
  getCategoryName,
  getEntity,
  getEntityId,
  getItems,
} from "@/lib/format";

const PAGE_SIZE = 9;

const SORT_OPTIONS = [
  { value: "", label: "Newest first" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
];

export default function AdminPackages() {
  const [packages, setPackages] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [sort, setSort] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editingPackage, setEditingPackage] = useState(null);
  const [viewTarget, setViewTarget] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCategories() {
      try {
        const response = await apiFetch("/categories", {
          auth: false,
          signal: controller.signal,
        });

        if (!controller.signal.aborted) {
          setCategories(getItems(response));
        }
      } catch {
        if (!controller.signal.aborted) {
          setCategories([]);
        }
      }
    }

    loadCategories();
    return () => controller.abort();
  }, []);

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
    status: statusFilter,
    category: categoryFilter,
    sort,
    page,
    limit: PAGE_SIZE,
  });

  useEffect(() => {
    const controller = new AbortController();

    async function loadPackages() {
      try {
        const response = await apiFetch(`/admin/packages${query}`, {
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

  const hasFilters = Boolean(
    search.trim() || statusFilter || categoryFilter || sort,
  );

  function refresh() {
    setLoading(true);
    setError("");
    setReloadToken((value) => value + 1);
  }

  function clearFilters() {
    const changed =
      Boolean(debouncedSearch) || statusFilter || categoryFilter || sort || page !== 1;

    setSearch("");
    setDebouncedSearch("");
    setStatusFilter("");
    setCategoryFilter("");
    setSort("");
    setPage(1);
    setLoading(changed);
    setError("");
  }

  function openEditForm(pkg) {
    setViewTarget(null);
    setEditingPackage(pkg);
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingPackage(null);
  }

  async function handleSubmit(payload) {
    await apiFetch(`/admin/packages/${getEntityId(editingPackage)}`, {
      method: "PATCH",
      body: payload,
    });
    toast.success("Package updated successfully.");
    setFormOpen(false);
    setEditingPackage(null);
    setLoading(true);
    setError("");
    setReloadToken((value) => value + 1);
  }

  async function handleConfirmAction() {
    if (!confirmAction) {
      return;
    }

    const { pkg, type } = confirmAction;
    const packageId = getEntityId(pkg);
    setConfirmLoading(true);

    try {
      if (type === "delete") {
        const response = await apiFetch(`/admin/packages/${packageId}`, {
          method: "DELETE",
        });
        toast.success(response?.message || "Package deleted.");
        setConfirmAction(null);
        setViewTarget(null);
        setLoading(true);
        setError("");
        setReloadToken((value) => value + 1);
      } else {
        const nextStatus = pkg.status === "hidden" ? "available" : "hidden";
        const response = await apiFetch(`/admin/packages/${packageId}`, {
          method: "PATCH",
          body: { status: nextStatus },
        });
        const updated = getEntity(response, "package");

        setPackages((current) =>
          current.map((item) =>
            getEntityId(item) === packageId
              ? updated?.id
                ? updated
                : { ...item, status: nextStatus }
              : item,
          ),
        );
        setViewTarget((current) =>
          current && getEntityId(current) === packageId
            ? updated?.id
              ? updated
              : { ...current, status: nextStatus }
            : current,
        );
        setConfirmAction(null);
        toast.success(
          nextStatus === "hidden"
            ? "Package hidden from customers."
            : "Package is now available to customers.",
        );
      }
    } catch (actionError) {
      toast.error(actionError.message || "Could not update this package.");
    } finally {
      setConfirmLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin dashboard"
        title="All catering packages"
        description="Review, edit, feature, hide, or delete catering packages from every manager."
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
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div>
            <label
              htmlFor="admin-package-search"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-base-content/55"
            >
              Search packages
            </label>
            <div className="relative">
              <Icon
                name="search"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-base-content/40"
              />
              <input
                id="admin-package-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by package name..."
                className="input input-primary w-full pl-9"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-package-status"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-base-content/55"
            >
              Visibility
            </label>
            <select
              id="admin-package-status"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setPage(1);
                setLoading(true);
                setError("");
              }}
              className="select select-primary w-full"
            >
              <option value="">All statuses</option>
              <option value="available">Available</option>
              <option value="hidden">Hidden</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="admin-package-category"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-base-content/55"
            >
              Category
            </label>
            <select
              id="admin-package-category"
              value={categoryFilter}
              onChange={(event) => {
                setCategoryFilter(event.target.value);
                setPage(1);
                setLoading(true);
                setError("");
              }}
              className="select select-primary w-full"
            >
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={getEntityId(category) || category.name} value={category.name}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="admin-package-sort"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-base-content/55"
            >
              Sort
            </label>
            <select
              id="admin-package-sort"
              value={sort}
              onChange={(event) => {
                setSort(event.target.value);
                setPage(1);
                setLoading(true);
                setError("");
              }}
              className="select select-primary w-full"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-base-300 pt-4">
          <p className="text-sm text-base-content/60" aria-live="polite">
            {loading
              ? "Loading packages..."
              : error
                ? "Could not load packages"
                : `Showing ${packages.length} of ${total} ${total === 1 ? "package" : "packages"}`}
          </p>
          <button
            type="button"
            onClick={clearFilters}
            disabled={!hasFilters}
            className="btn btn-ghost btn-sm font-medium"
          >
            Clear filters
          </button>
        </div>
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
              title="Could not load packages"
              description={error}
              actionLabel="Try again"
              onAction={refresh}
            />
          </motion.div>
        ) : packages.length === 0 ? (
          <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <EmptyState
              icon="package"
              title={hasFilters ? "No packages match those filters" : "No packages yet"}
              description={
                hasFilters
                  ? "Try a different search, category, or visibility filter."
                  : "Packages created by catering managers will appear here."
              }
              actionLabel={hasFilters ? "Clear filters" : undefined}
              onAction={hasFilters ? clearFilters : undefined}
            />
          </motion.div>
        ) : (
          <motion.div
            key="results"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3"
          >
            {packages.map((pkg, index) => {
              const image = pkg.image || pkg.imageUrl || "";
              const packageId = getEntityId(pkg);
              const menuCount = Array.isArray(pkg.menuItems) ? pkg.menuItems.length : 0;
              const isHidden = pkg.status === "hidden";

              return (
                <motion.article
                  key={packageId || index}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: Math.min(index * 0.04, 0.2) }}
                  className="flex h-full flex-col overflow-hidden rounded-box border border-base-300 bg-base-100 shadow-sm"
                >
                  <div className="relative h-44 shrink-0 overflow-hidden bg-base-200">
                    {image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={image}
                        alt={pkg.name || "Catering package"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-base-200 to-secondary/20 text-primary">
                        <Icon name="utensils" className="h-10 w-10 opacity-50" />
                      </div>
                    )}
                    <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                      <StatusBadge status={pkg.status || "available"} />
                      {pkg.featured ? (
                        <span className="badge badge-primary border-none text-xs font-medium text-primary-content">
                          Featured
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <span className="badge badge-secondary border-none text-xs font-medium">
                      {getCategoryName(pkg.category)}
                    </span>
                    <h2 className="mt-2 font-serif text-xl font-semibold leading-snug text-base-content">
                      {pkg.name || "Untitled package"}
                    </h2>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-base-content/55">
                      <Icon name="building" className="h-3.5 w-3.5 text-secondary" />
                      {pkg.businessName || pkg.managerName || "CaterPro partner"}
                    </p>
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-base-content/65">
                      {pkg.description || "No description provided."}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-base-content/60">
                      <span className="inline-flex items-center gap-1.5">
                        <Icon name="users" className="h-3.5 w-3.5 text-secondary" />
                        Min {pkg.minGuests || 1} guests
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Icon name="utensils" className="h-3.5 w-3.5 text-secondary" />
                        {menuCount} {menuCount === 1 ? "menu item" : "menu items"}
                      </span>
                    </div>

                    <div className="mt-auto border-t border-base-300 pt-4">
                      <div className="flex items-end justify-between gap-3">
                        <div>
                          <p className="text-[0.68rem] font-medium uppercase tracking-wide text-base-content/50">
                            Price per person
                          </p>
                          <p className="text-lg font-semibold text-primary">
                            {formatCurrency(pkg.pricePerPerson)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setViewTarget(pkg)}
                          className="btn btn-ghost btn-xs font-medium"
                        >
                          <Icon name="eye" className="h-3.5 w-3.5" />
                          View
                        </button>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => openEditForm(pkg)}
                          className="btn btn-outline btn-primary btn-sm font-medium"
                        >
                          <Icon name="edit" className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmAction({
                              pkg,
                              type: "visibility",
                            })
                          }
                          className="btn btn-outline border-base-300 btn-sm font-medium"
                        >
                          <Icon name={isHidden ? "eye" : "eyeOff"} className="h-3.5 w-3.5" />
                          {isHidden ? "Publish" : "Hide"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmAction({ pkg, type: "delete" })}
                          className="btn btn-outline btn-error btn-sm col-span-2 font-medium"
                        >
                          <Icon name="trash" className="h-3.5 w-3.5" />
                          Delete package
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.article>
              );
            })}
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

      {formOpen ? (
        <PackageFormModal
          mode="edit"
          initialPackage={editingPackage}
          categories={categories}
          allowFeatured
          onClose={closeForm}
          onSubmit={handleSubmit}
        />
      ) : null}

      {viewTarget ? (
        <PackageDetailModal
          pkg={viewTarget}
          onClose={() => setViewTarget(null)}
          footer={
            <>
              <button
                type="button"
                onClick={() => setViewTarget(null)}
                className="btn btn-ghost btn-sm font-medium"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => openEditForm(viewTarget)}
                className="btn btn-primary btn-sm font-medium"
              >
                <Icon name="edit" className="h-4 w-4" />
                Edit package
              </button>
            </>
          }
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={
          confirmAction?.type === "delete"
            ? "Delete this package?"
            : confirmAction?.pkg?.status === "hidden"
              ? "Publish this package?"
              : "Hide this package?"
        }
        message={
          confirmAction?.type === "delete"
            ? `This will remove ${
                confirmAction?.pkg?.name || "this package"
              }. If bookings already exist for it, it will be hidden instead of deleted so booking history stays intact.`
            : confirmAction?.pkg?.status === "hidden"
              ? `${
                  confirmAction?.pkg?.name || "This package"
                } will become visible to customers again.`
              : `${
                  confirmAction?.pkg?.name || "This package"
                } will be hidden from customers and the public package list. Existing bookings are not affected.`
        }
        confirmLabel={
          confirmAction?.type === "delete"
            ? "Delete package"
            : confirmAction?.pkg?.status === "hidden"
              ? "Publish package"
              : "Hide package"
        }
        tone={
          confirmAction?.type === "delete" || confirmAction?.pkg?.status !== "hidden"
            ? "error"
            : "primary"
        }
        loading={confirmLoading}
        onConfirm={handleConfirmAction}
        onCancel={() => {
          if (!confirmLoading) {
            setConfirmAction(null);
          }
        }}
      />
    </div>
  );
}
