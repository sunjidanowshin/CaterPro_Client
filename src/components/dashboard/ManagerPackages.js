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
import { formatCurrency, getCategoryName, getEntityId, getItems } from "@/lib/format";

const PAGE_SIZE = 9;

export default function ManagerPackages() {
  const [packages, setPackages] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editingPackage, setEditingPackage] = useState(null);
  const [viewTarget, setViewTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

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
    page,
    limit: PAGE_SIZE,
  });

  useEffect(() => {
    const controller = new AbortController();

    async function loadPackages() {
      try {
        const response = await apiFetch(`/packages/mine${query}`, {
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
        setError(fetchError.message || "Could not load your packages.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadPackages();
    return () => controller.abort();
  }, [query, reloadToken]);

  const hasFilters = Boolean(search.trim() || statusFilter);

  function refreshPackages() {
    setLoading(true);
    setError("");
    setReloadToken((value) => value + 1);
  }

  function clearFilters() {
    const hasActiveQuery = Boolean(debouncedSearch || statusFilter || page !== 1);

    setSearch("");
    setDebouncedSearch("");
    setStatusFilter("");
    setPage(1);
    setLoading(hasActiveQuery);
    setError("");
  }

  function openCreateForm() {
    setEditingPackage(null);
    setFormOpen(true);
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
    if (editingPackage) {
      await apiFetch(`/packages/${getEntityId(editingPackage)}`, {
        method: "PUT",
        body: payload,
      });
      toast.success("Package updated successfully.");
    } else {
      await apiFetch("/packages", { method: "POST", body: payload });
      toast.success("Package created successfully.");
    }

    setFormOpen(false);
    setEditingPackage(null);
    setLoading(true);
    setError("");
    setReloadToken((value) => value + 1);
  }

  async function handleDelete() {
    if (!deleteTarget) {
      return;
    }

    setDeleting(true);

    try {
      const response = await apiFetch(`/packages/${getEntityId(deleteTarget)}`, {
        method: "DELETE",
      });
      toast.success(response?.message || "Package deleted.");
      setDeleteTarget(null);
      setLoading(true);
      setError("");
      setReloadToken((value) => value + 1);
    } catch (deleteError) {
      toast.error(deleteError.message || "Could not delete this package.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Manager dashboard"
        title="My catering packages"
        description="Create and manage your menus, pricing, menu items, and availability."
        action={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={refreshPackages}
              className="btn btn-outline btn-primary btn-sm font-medium"
            >
              <Icon name="refresh" className="h-4 w-4" />
              Refresh
            </button>
            <button
              type="button"
              onClick={openCreateForm}
              className="btn btn-primary btn-sm font-medium"
            >
              <Icon name="plus" className="h-4 w-4" />
              Add package
            </button>
          </div>
        }
      />

      <div className="rounded-box border border-base-300 bg-base-100 p-4 shadow-sm sm:p-5">
        <div className="grid gap-3 sm:grid-cols-[1.4fr_1fr_auto]">
          <div>
            <label
              htmlFor="manager-package-search"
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
                id="manager-package-search"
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
              htmlFor="manager-package-status"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-base-content/55"
            >
              Availability
            </label>
            <select
              id="manager-package-status"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setPage(1);
                setLoading(true);
                setError("");
              }}
              className="select select-primary w-full"
            >
              <option value="">All packages</option>
              <option value="available">Available</option>
              <option value="hidden">Hidden</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={clearFilters}
              disabled={!hasFilters}
              className="btn btn-ghost w-full font-medium sm:w-auto"
            >
              Clear filters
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
              title="Could not load your packages"
              description={error}
              actionLabel="Try again"
              onAction={refreshPackages}
            />
          </motion.div>
        ) : packages.length === 0 ? (
          <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <EmptyState
              icon="package"
              title={hasFilters ? "No packages match those filters" : "No packages yet"}
              description={
                hasFilters
                  ? "Try a different search term or clear the availability filter."
                  : "Create your first catering package with menu items so customers can start booking."
              }
              actionLabel={hasFilters ? "Clear filters" : "Add package"}
              onAction={hasFilters ? clearFilters : openCreateForm}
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
                          View menu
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
                          onClick={() => setDeleteTarget(pkg)}
                          className="btn btn-outline btn-error btn-sm font-medium"
                        >
                          <Icon name="trash" className="h-3.5 w-3.5" />
                          Delete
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
          mode={editingPackage ? "edit" : "create"}
          initialPackage={editingPackage}
          categories={categories}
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
        open={Boolean(deleteTarget)}
        title="Delete this package?"
        message={`This will remove ${
          deleteTarget?.name || "this package"
        }. If the package is linked to existing bookings, it will be hidden instead of deleted so booking history stays intact.`}
        confirmLabel="Delete package"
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
