"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import Avatar from "@/components/ui/Avatar";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import Icon from "@/components/ui/Icon";
import Modal from "@/components/ui/Modal";
import PageHeader from "@/components/ui/PageHeader";
import Pagination from "@/components/ui/Pagination";
import StatusBadge from "@/components/ui/StatusBadge";
import { PackageCardSkeleton, TableSkeleton } from "@/components/ui/Skeleton";
import { apiFetch, buildQuery } from "@/lib/api";
import { getEntity, getEntityId, getItems } from "@/lib/format";

const PAGE_SIZE = 9;

function PromoteCustomerModal({ onClose, onPromote, refreshKey }) {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      const nextSearch = search.trim();

      if (nextSearch !== debouncedSearch) {
        setDebouncedSearch(nextSearch);
        setLoading(true);
        setError("");
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [search, debouncedSearch]);

  const query = buildQuery({
    role: "customer",
    search: debouncedSearch,
    page: 1,
    limit: 10,
  });

  useEffect(() => {
    const controller = new AbortController();

    async function loadCustomers() {
      try {
        const response = await apiFetch(`/admin/users${query}`, {
          signal: controller.signal,
        });

        if (controller.signal.aborted) {
          return;
        }

        setCustomers(getItems(response));
      } catch (fetchError) {
        if (fetchError?.name === "AbortError" || controller.signal.aborted) {
          return;
        }

        setCustomers([]);
        setError(fetchError.message || "Could not load customers.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadCustomers();
    return () => controller.abort();
  }, [query, refreshKey, reloadToken]);

  return (
    <Modal
      open
      onClose={onClose}
      title="Promote a customer to manager"
      description="Search for a customer account and promote it so they can create packages and manage bookings."
      size="md"
    >
      <div className="space-y-4">
        <div>
          <label
            htmlFor="promote-customer-search"
            className="mb-1 block text-xs font-semibold uppercase tracking-wide text-base-content/55"
          >
            Search customers
          </label>
          <div className="relative">
            <Icon
              name="search"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-base-content/40"
            />
            <input
              id="promote-customer-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by customer name or email..."
              className="input input-primary w-full pl-9"
            />
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={3} columns={2} />
        ) : error ? (
          <div className="rounded-box border border-error/30 bg-error/10 p-4 text-sm text-error">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setError("");
                setReloadToken((value) => value + 1);
              }}
              className="btn btn-primary btn-xs mt-3 font-medium"
            >
              Try again
            </button>
          </div>
        ) : customers.length === 0 ? (
          <div className="rounded-box border border-dashed border-base-300 bg-base-200/40 p-6 text-center">
            <p className="text-sm font-medium text-base-content">No customers found</p>
            <p className="mt-1 text-xs text-base-content/60">
              {debouncedSearch
                ? "Try a different search term."
                : "Customer accounts will appear here when users register."}
            </p>
          </div>
        ) : (
          <ul className="max-h-80 space-y-2 overflow-y-auto pr-1">
            {customers.map((customer, index) => (
              <motion.li
                key={getEntityId(customer) || index}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="flex items-center justify-between gap-3 rounded-box border border-base-300 bg-base-100 p-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar user={customer} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-base-content">
                      {customer.name || "Unnamed customer"}
                    </p>
                    <p className="truncate text-xs text-base-content/55">
                      {customer.email || "No email"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onPromote(customer)}
                  className="btn btn-primary btn-xs shrink-0 font-medium"
                >
                  Promote
                </button>
              </motion.li>
            ))}
          </ul>
        )}

        <div className="flex justify-end border-t border-base-300 pt-4">
          <button type="button" onClick={onClose} className="btn btn-ghost btn-sm font-medium">
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
}

export default function AdminManagers() {
  const [managers, setManagers] = useState([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  const [promoteOpen, setPromoteOpen] = useState(false);
  const [promoteRefreshKey, setPromoteRefreshKey] = useState(0);
  const [promoteTarget, setPromoteTarget] = useState(null);
  const [promoting, setPromoting] = useState(false);

  const [activeTarget, setActiveTarget] = useState(null);
  const [toggling, setToggling] = useState(false);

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
    role: "manager",
    search: debouncedSearch,
    page,
    limit: PAGE_SIZE,
  });

  useEffect(() => {
    const controller = new AbortController();

    async function loadManagers() {
      try {
        const response = await apiFetch(`/admin/users${query}`, {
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

        setManagers(items);
        setTotal(responseTotal);
        setPages(Math.max(1, responsePages));
      } catch (fetchError) {
        if (fetchError?.name === "AbortError" || controller.signal.aborted) {
          return;
        }

        setManagers([]);
        setTotal(0);
        setPages(1);
        setError(fetchError.message || "Could not load managers.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadManagers();
    return () => controller.abort();
  }, [query, reloadToken]);

  function refresh() {
    setLoading(true);
    setError("");
    setReloadToken((value) => value + 1);
  }

  function clearSearch() {
    const changed = Boolean(debouncedSearch) || page !== 1;
    setSearch("");
    setDebouncedSearch("");
    setPage(1);
    setLoading(changed);
    setError("");
  }

  async function handlePromote() {
    if (!promoteTarget) {
      return;
    }

    setPromoting(true);

    try {
      await apiFetch(`/admin/users/${getEntityId(promoteTarget)}/role`, {
        method: "PATCH",
        body: { role: "manager" },
      });
      toast.success(`${promoteTarget.name || "Customer"} was promoted to manager.`);
      setPromoteTarget(null);
      setPromoteRefreshKey((value) => value + 1);
      refresh();
    } catch (promoteError) {
      toast.error(promoteError.message || "Could not promote this customer.");
    } finally {
      setPromoting(false);
    }
  }

  async function handleToggleActive() {
    if (!activeTarget) {
      return;
    }

    const userId = getEntityId(activeTarget);
    const nextActive = activeTarget.active === false;

    setToggling(true);

    try {
      const response = await apiFetch(`/admin/users/${userId}/active`, {
        method: "PATCH",
        body: { active: nextActive },
      });
      const updated = getEntity(response, "user");

      setManagers((current) =>
        current.map((manager) =>
          getEntityId(manager) === userId
            ? updated?.id
              ? updated
              : { ...manager, active: nextActive }
            : manager,
        ),
      );
      setActiveTarget(null);
      toast.success(
        nextActive
          ? `${activeTarget.name || "Manager"} has been activated.`
          : `${activeTarget.name || "Manager"} has been deactivated.`,
      );
    } catch (toggleError) {
      toast.error(toggleError.message || "Could not update this manager's status.");
    } finally {
      setToggling(false);
    }
  }

  const activating = activeTarget ? activeTarget.active === false : false;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin dashboard"
        title="Catering managers"
        description="Activate or deactivate manager accounts, or promote an existing customer to a manager."
        action={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={refresh}
              className="btn btn-outline btn-primary btn-sm font-medium"
            >
              <Icon name="refresh" className="h-4 w-4" />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setPromoteOpen(true)}
              className="btn btn-primary btn-sm font-medium"
            >
              <Icon name="plus" className="h-4 w-4" />
              Promote customer
            </button>
          </div>
        }
      />

      <div className="rounded-box border border-base-300 bg-base-100 p-4 shadow-sm sm:p-5">
        <div className="grid gap-3 sm:grid-cols-[1.5fr_auto]">
          <div>
            <label
              htmlFor="admin-manager-search"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-base-content/55"
            >
              Search managers
            </label>
            <div className="relative">
              <Icon
                name="search"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-base-content/40"
              />
              <input
                id="admin-manager-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by name or email..."
                className="input input-primary w-full pl-9"
              />
            </div>
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={clearSearch}
              disabled={!search.trim()}
              className="btn btn-ghost w-full font-medium sm:w-auto"
            >
              Clear search
            </button>
          </div>
        </div>
        <p className="mt-3 border-t border-base-300 pt-3 text-sm text-base-content/60" aria-live="polite">
          {loading
            ? "Loading managers..."
            : error
              ? "Could not load managers"
              : `Showing ${managers.length} of ${total} ${total === 1 ? "manager" : "managers"}`}
        </p>
      </div>

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <PackageCardSkeleton key={index} />
          ))}
        </div>
      ) : error ? (
        <EmptyState
          icon="alert"
          title="Could not load managers"
          description={error}
          actionLabel="Try again"
          onAction={refresh}
        />
      ) : managers.length === 0 ? (
        <EmptyState
          icon="building"
          title={debouncedSearch ? "No managers match that search" : "No managers yet"}
          description={
            debouncedSearch
              ? "Try a different search term or clear the search."
              : "Promote a customer to manager to add the first catering manager."
          }
          actionLabel={debouncedSearch ? "Clear search" : "Promote customer"}
          onAction={debouncedSearch ? clearSearch : () => setPromoteOpen(true)}
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {managers.map((manager, index) => {
            const managerId = getEntityId(manager);
            const isActive = manager.active !== false;

            return (
              <motion.article
                key={managerId || index}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: Math.min(index * 0.04, 0.2) }}
                className="flex h-full flex-col rounded-box border border-base-300 bg-base-100 p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar user={manager} size="md" />
                    <div className="min-w-0">
                      <h2 className="truncate font-serif text-lg font-semibold text-base-content">
                        {manager.name || "Unnamed manager"}
                      </h2>
                      <p className="truncate text-xs text-base-content/55">
                        {manager.email || "No email"}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={isActive ? "active" : "inactive"} />
                </div>

                <div className="mt-4 flex-1 space-y-2 text-sm text-base-content/70">
                  <p className="flex items-start gap-2">
                    <Icon name="building" className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
                    <span className="font-medium text-base-content">
                      {manager.businessName || "Business name not set"}
                    </span>
                  </p>
                  {manager.address ? (
                    <p className="flex items-start gap-2">
                      <Icon name="mapPin" className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
                      <span>{manager.address}</span>
                    </p>
                  ) : null}
                  {manager.phone ? (
                    <p className="flex items-start gap-2">
                      <Icon name="phone" className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
                      <span>{manager.phone}</span>
                    </p>
                  ) : null}
                  {manager.businessDescription ? (
                    <p className="line-clamp-3 text-xs leading-relaxed text-base-content/60">
                      {manager.businessDescription}
                    </p>
                  ) : null}
                </div>

                <div className="mt-5 border-t border-base-300 pt-4">
                  <button
                    type="button"
                    onClick={() => setActiveTarget(manager)}
                    className={`btn btn-sm w-full font-medium ${
                      isActive ? "btn-outline btn-error" : "btn-primary"
                    }`}
                  >
                    <Icon name={isActive ? "ban" : "check"} className="h-4 w-4" />
                    {isActive ? "Deactivate manager" : "Activate manager"}
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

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

      {promoteOpen ? (
        <PromoteCustomerModal
          onClose={() => setPromoteOpen(false)}
          onPromote={(customer) => setPromoteTarget(customer)}
          refreshKey={promoteRefreshKey}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(promoteTarget)}
        title="Promote customer to manager?"
        message={
          promoteTarget
            ? `${promoteTarget.name || "This customer"} will become a catering manager and gain access to the manager dashboard.`
            : ""
        }
        confirmLabel="Promote to manager"
        tone="primary"
        loading={promoting}
        onConfirm={handlePromote}
        onCancel={() => {
          if (!promoting) {
            setPromoteTarget(null);
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(activeTarget)}
        title={activating ? "Activate this manager?" : "Deactivate this manager?"}
        message={
          activeTarget
            ? activating
              ? `${activeTarget.name || "This manager"} will be able to sign in and manage their packages and bookings again.`
              : `${activeTarget.name || "This manager"} will be blocked from signing in and using the manager dashboard until reactivated.`
            : ""
        }
        confirmLabel={activating ? "Activate manager" : "Deactivate manager"}
        tone={activating ? "primary" : "error"}
        loading={toggling}
        onConfirm={handleToggleActive}
        onCancel={() => {
          if (!toggling) {
            setActiveTarget(null);
          }
        }}
      />
    </div>
  );
}
