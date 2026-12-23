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
import { TableSkeleton } from "@/components/ui/Skeleton";
import { apiFetch, buildQuery } from "@/lib/api";
import { formatDate, getEntityId, getItems } from "@/lib/format";
import { getRoleLabel } from "@/lib/validation";

const PAGE_SIZE = 10;

const ROLE_TABS = [
  { value: "customer", label: "Customers" },
  { value: "manager", label: "Managers" },
  { value: "admin", label: "Admins" },
  { value: "", label: "All users" },
];

const ROLE_OPTIONS = [
  { value: "customer", label: "Customer" },
  { value: "manager", label: "Manager" },
  { value: "admin", label: "Admin" },
];

export default function AdminCustomers() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("customer");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);
  const [roleTarget, setRoleTarget] = useState(null);
  const [savingRole, setSavingRole] = useState(false);
  const [detailUser, setDetailUser] = useState(null);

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
    role: roleFilter,
    page,
    limit: PAGE_SIZE,
  });

  useEffect(() => {
    const controller = new AbortController();

    async function loadUsers() {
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

        setUsers(items);
        setTotal(responseTotal);
        setPages(Math.max(1, responsePages));
      } catch (fetchError) {
        if (fetchError?.name === "AbortError" || controller.signal.aborted) {
          return;
        }

        setUsers([]);
        setTotal(0);
        setPages(1);
        setError(fetchError.message || "Could not load users.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadUsers();
    return () => controller.abort();
  }, [query, reloadToken]);

  const hasFilters = Boolean(search.trim()) || roleFilter !== "customer";

  function refresh() {
    setLoading(true);
    setError("");
    setReloadToken((value) => value + 1);
  }

  function clearFilters() {
    const changed = Boolean(debouncedSearch) || roleFilter !== "customer" || page !== 1;
    setSearch("");
    setDebouncedSearch("");
    setRoleFilter("customer");
    setPage(1);
    setLoading(changed);
    setError("");
  }

  async function handleRoleChange() {
    if (!roleTarget) {
      return;
    }

    setSavingRole(true);

    try {
      await apiFetch(`/admin/users/${getEntityId(roleTarget.user)}/role`, {
        method: "PATCH",
        body: { role: roleTarget.role },
      });
      toast.success(
        `${roleTarget.user.name || "User"} is now ${getRoleLabel(roleTarget.role)}.`,
      );
      setRoleTarget(null);
      setLoading(true);
      setError("");
      setReloadToken((value) => value + 1);
    } catch (roleError) {
      toast.error(roleError.message || "Could not update this user's role.");
    } finally {
      setSavingRole(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin dashboard"
        title="Customers & users"
        description="Search customers, view individual account information, and update account roles across the CaterPro platform."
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
              htmlFor="admin-user-search"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-base-content/55"
            >
              Search users
            </label>
            <div className="relative">
              <Icon
                name="search"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-base-content/40"
              />
              <input
                id="admin-user-search"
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
              onClick={clearFilters}
              disabled={!hasFilters}
              className="btn btn-ghost w-full font-medium sm:w-auto"
            >
              Clear filters
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 border-t border-base-300 pt-4">
          {ROLE_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => {
                if (roleFilter === tab.value) {
                  return;
                }

                setRoleFilter(tab.value);
                setPage(1);
                setLoading(true);
                setError("");
              }}
              className={`btn btn-sm font-medium ${
                roleFilter === tab.value ? "btn-primary" : "btn-outline border-base-300"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-box border border-base-300 bg-base-100 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-base-300 px-4 py-3 text-sm text-base-content/60 sm:px-5">
          <span aria-live="polite">
            {loading
              ? "Loading users..."
              : error
                ? "Could not load users"
                : `Showing ${users.length} of ${total} ${total === 1 ? "user" : "users"}`}
          </span>
          <span className="text-xs">Roles can be changed from the dropdown on each row.</span>
        </div>

        {loading ? (
          <div className="p-4">
            <TableSkeleton rows={5} columns={4} />
          </div>
        ) : error ? (
          <div className="p-4">
            <EmptyState
              icon="alert"
              title="Could not load users"
              description={error}
              actionLabel="Try again"
              onAction={refresh}
            />
          </div>
        ) : users.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon="users"
              title={hasFilters ? "No users match these filters" : "No users found"}
              description={
                hasFilters
                  ? "Try a different search term, role tab, or clear the filters."
                  : "Registered users will appear here as they create accounts."
              }
              actionLabel={hasFilters ? "Clear filters" : undefined}
              onAction={hasFilters ? clearFilters : undefined}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table min-w-[860px]">
              <thead>
                <tr className="border-base-300 text-xs uppercase tracking-wide text-base-content/55">
                  <th>User</th>
                  <th>Current role</th>
                  <th>Status</th>
                  <th>Change role</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user, index) => {
                  const userId = getEntityId(user);
                  const isActive = user.active !== false;

                  return (
                    <motion.tr
                      key={userId || index}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: Math.min(index * 0.03, 0.15) }}
                      className="border-base-300"
                    >
                      <td>
                        <div className="flex items-center gap-3">
                          <Avatar user={user} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-base-content">
                              {user.name || "Unnamed user"}
                            </p>
                            <p className="truncate text-xs text-base-content/55">
                              {user.email || "No email"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-outline border-base-300 text-xs font-medium">
                          {getRoleLabel(user.role)}
                        </span>
                      </td>
                      <td>
                        <StatusBadge status={isActive ? "active" : "inactive"} />
                      </td>
                      <td>
                        <select
                          aria-label={`Change role for ${user.name || "user"}`}
                          value={user.role || "customer"}
                          onChange={(event) => {
                            const nextRole = event.target.value;

                            if (nextRole === user.role) {
                              return;
                            }

                            setRoleTarget({ user, role: nextRole });
                          }}
                          className="select select-bordered select-sm w-full max-w-40 border-base-300"
                        >
                          {ROLE_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={() => setDetailUser(user)}
                          className="btn btn-outline btn-primary btn-xs font-medium"
                          aria-label={`View details for ${user.name || "user"}`}
                        >
                          <Icon name="eye" className="h-3.5 w-3.5" />
                          View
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

      <Modal
        open={Boolean(detailUser)}
        onClose={() => setDetailUser(null)}
        title={detailUser?.name || "User details"}
        description="Account information for this CaterPro user."
        size="md"
      >
        {detailUser ? (
          <div className="space-y-5">
            <div className="flex items-center gap-4 rounded-box border border-base-300 bg-base-200/40 p-4">
              <Avatar user={detailUser} size="lg" />
              <div className="min-w-0">
                <p className="truncate font-serif text-lg font-semibold text-base-content">
                  {detailUser.name || "Unnamed user"}
                </p>
                <p className="truncate text-sm text-base-content/60">
                  {detailUser.email || "No email"}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="badge badge-outline border-base-300 text-xs font-medium">
                    {getRoleLabel(detailUser.role)}
                  </span>
                  <StatusBadge
                    status={detailUser.active !== false ? "active" : "inactive"}
                  />
                </div>
              </div>
            </div>

            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div className="rounded-box border border-base-300 p-3">
                <dt className="text-xs font-semibold uppercase tracking-wide text-base-content/55">
                  User ID
                </dt>
                <dd className="mt-1 break-all font-medium text-base-content">
                  {getEntityId(detailUser) || "—"}
                </dd>
              </div>
              <div className="rounded-box border border-base-300 p-3">
                <dt className="text-xs font-semibold uppercase tracking-wide text-base-content/55">
                  Phone
                </dt>
                <dd className="mt-1 break-words font-medium text-base-content">
                  {detailUser.phone || "Not provided"}
                </dd>
              </div>
              <div className="rounded-box border border-base-300 p-3 sm:col-span-2">
                <dt className="text-xs font-semibold uppercase tracking-wide text-base-content/55">
                  Address
                </dt>
                <dd className="mt-1 break-words font-medium text-base-content">
                  {detailUser.address || "Not provided"}
                </dd>
              </div>
              {detailUser.businessName || detailUser.businessDescription ? (
                <>
                  <div className="rounded-box border border-base-300 p-3">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-base-content/55">
                      Business name
                    </dt>
                    <dd className="mt-1 break-words font-medium text-base-content">
                      {detailUser.businessName || "Not provided"}
                    </dd>
                  </div>
                  <div className="rounded-box border border-base-300 p-3">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-base-content/55">
                      Business description
                    </dt>
                    <dd className="mt-1 break-words font-medium text-base-content">
                      {detailUser.businessDescription || "Not provided"}
                    </dd>
                  </div>
                </>
              ) : null}
              <div className="rounded-box border border-base-300 p-3">
                <dt className="text-xs font-semibold uppercase tracking-wide text-base-content/55">
                  Joined
                </dt>
                <dd className="mt-1 font-medium text-base-content">
                  {formatDate(detailUser.createdAt)}
                </dd>
              </div>
              <div className="rounded-box border border-base-300 p-3">
                <dt className="text-xs font-semibold uppercase tracking-wide text-base-content/55">
                  Last updated
                </dt>
                <dd className="mt-1 font-medium text-base-content">
                  {formatDate(detailUser.updatedAt)}
                </dd>
              </div>
            </dl>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(roleTarget)}
        title="Change this user's role?"
        message={
          roleTarget
            ? `${roleTarget.user.name || "This user"} will be changed from ${getRoleLabel(
                roleTarget.user.role,
              )} to ${getRoleLabel(roleTarget.role)}. Their dashboard access will update immediately.`
            : ""
        }
        confirmLabel="Update role"
        tone="primary"
        loading={savingRole}
        onConfirm={handleRoleChange}
        onCancel={() => {
          if (!savingRole) {
            setRoleTarget(null);
          }
        }}
      />
    </div>
  );
}
