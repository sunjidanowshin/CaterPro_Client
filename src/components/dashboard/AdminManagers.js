"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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
import { PackageCardSkeleton, Skeleton } from "@/components/ui/Skeleton";
import PartnerRequestModal from "@/components/dashboard/PartnerRequestModal";
import { apiFetch, buildQuery } from "@/lib/api";
import { formatDateTime, getEntity, getEntityId, getItems } from "@/lib/format";

const PAGE_SIZE = 9;

const TABS = [
  { value: "managers", label: "Managers" },
  { value: "requests", label: "Partner requests" },
];

function readCount(manager, keys) {
  for (const key of keys) {
    const value = manager?.[key];
    if (value !== undefined && value !== null) {
      const numeric = Number(value);
      if (Number.isFinite(numeric)) {
        return numeric;
      }
    }
  }

  return null;
}

function getManagerCounts(manager) {
  const packageCount =
    readCount(manager, ["packageCount", "packagesCount", "totalPackages"]) ??
    (Array.isArray(manager?.packages) ? manager.packages.length : 0);
  const bookingCount =
    readCount(manager, ["bookingCount", "bookingsCount", "totalBookings"]) ??
    (Array.isArray(manager?.bookings) ? manager.bookings.length : 0);

  return { packageCount, bookingCount };
}

function getRequestStatus(request) {
  const status = String(request?.status || "open").toLowerCase();
  return status === "pending" ? "open" : status;
}

function getRequestApplicantName(request) {
  return (
    request?.userName ||
    request?.name ||
    request?.applicantName ||
    "Applicant"
  );
}

function getRequestApplicantEmail(request) {
  return (
    request?.userEmail ||
    request?.email ||
    request?.applicantEmail ||
    "No email provided"
  );
}

function getRequestDate(request) {
  return (
    request?.createdAt ||
    request?.submittedAt ||
    request?.date ||
    request?.updatedAt ||
    ""
  );
}

function AddManagerModal({ onClose, onAdded }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    const trimmed = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("Please enter a valid email address.");
      return;
    }

    setSubmitting(true);

    try {
      await apiFetch("/admin/managers", {
        method: "POST",
        body: { email: trimmed },
      });
      toast.success("Manager account added. A temporary password has been emailed if supported.");
      onAdded?.();
      onClose?.();
    } catch (submitError) {
      const message =
        submitError.message || "Could not add this manager. Please try again.";
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Add a manager"
      description="Enter the email address of the person you want to add as a catering manager."
      size="sm"
      closeDisabled={submitting}
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error ? (
          <div
            role="alert"
            className="rounded-lg border border-error/30 bg-error/10 px-3 py-2 text-sm text-error"
          >
            {error}
          </div>
        ) : null}

        <div>
          <label
            htmlFor="add-manager-email"
            className="mb-1 block text-sm font-medium text-base-content/80"
          >
            Manager email
          </label>
          <input
            id="add-manager-email"
            type="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (error) {
                setError("");
              }
            }}
            disabled={submitting}
            placeholder="manager@example.com"
            className="input input-primary w-full"
            autoFocus
          />
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-base-300 pt-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="btn btn-ghost btn-sm font-medium"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="btn btn-primary btn-sm font-medium"
          >
            {submitting ? (
              <span className="loading loading-spinner loading-xs" />
            ) : (
              <Icon name="plus" className="h-4 w-4" />
            )}
            {submitting ? "Adding..." : "Add manager"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function AdminManagers() {
  const [tab, setTab] = useState("managers");

  const [managers, setManagers] = useState([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  const [addOpen, setAddOpen] = useState(false);
  const [activeTarget, setActiveTarget] = useState(null);
  const [toggling, setToggling] = useState(false);

  const [requests, setRequests] = useState([]);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [requestsError, setRequestsError] = useState("");
  const [requestsToken, setRequestsToken] = useState(0);
  const [requestAction, setRequestAction] = useState(null);
  const [processingRequest, setProcessingRequest] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);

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

    async function loadManagers() {
      try {
        let response;

        try {
          response = await apiFetch(`/admin/managers${query}`, {
            signal: controller.signal,
          });
        } catch (primaryError) {
          if (
            primaryError?.status !== 404 ||
            primaryError?.name === "AbortError" ||
            controller.signal.aborted
          ) {
            throw primaryError;
          }

          response = await apiFetch(
            `/admin/users${buildQuery({
              role: "manager",
              search: debouncedSearch,
              page,
              limit: PAGE_SIZE,
            })}`,
            { signal: controller.signal },
          );
        }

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
  }, [query, debouncedSearch, page, reloadToken]);

  useEffect(() => {
    if (tab !== "requests") {
      return undefined;
    }

    const controller = new AbortController();

    async function loadRequests() {
      try {
        const response = await apiFetch("/admin/partner-requests", {
          signal: controller.signal,
        });

        if (controller.signal.aborted) {
          return;
        }

        setRequests(getItems(response));
        setRequestsError("");
      } catch (fetchError) {
        if (fetchError?.name === "AbortError" || controller.signal.aborted) {
          return;
        }

        setRequests([]);
        setRequestsError(
          fetchError.message || "Could not load partner requests.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setRequestsLoading(false);
        }
      }
    }

    loadRequests();
    return () => controller.abort();
  }, [tab, requestsToken]);

  function refresh() {
    if (tab === "requests") {
      setRequestsLoading(true);
      setRequestsError("");
      setRequestsToken((value) => value + 1);
      return;
    }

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
            ? updated?.id || updated?._id
              ? { ...manager, ...updated }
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
      toast.error(
        toggleError.message || "Could not update this manager's status.",
      );
    } finally {
      setToggling(false);
    }
  }

  async function handleRequestAction() {
    if (!requestAction) {
      return;
    }

    const { request, action } = requestAction;
    const requestId = getEntityId(request);

    setProcessingRequest(true);

    try {
      const response = await apiFetch(`/admin/partner-requests/${requestId}/${action}`, {
        method: "PATCH",
      });
      const nextStatus = action === "approve" ? "approved" : "rejected";
      const updatedRequest = getEntity(response, "partnerRequest");
      const mergedRequest = {
        ...request,
        ...(updatedRequest && typeof updatedRequest === "object" ? updatedRequest : {}),
        status: nextStatus,
      };

      setRequests((current) =>
        current.map((item) =>
          getEntityId(item) === requestId
            ? { ...item, ...mergedRequest }
            : item,
        ),
      );
      setSelectedRequest((current) =>
        current && getEntityId(current) === requestId
          ? { ...current, ...mergedRequest }
          : current,
      );
      setRequestAction(null);
      toast.success(
        action === "approve"
          ? "Partner request approved. The applicant is now a manager."
          : "Partner request rejected.",
      );
      setRequestsToken((value) => value + 1);
      setRequestsLoading(true);

      if (action === "approve") {
        setError("");
        setLoading(true);
        setReloadToken((value) => value + 1);
      }
    } catch (actionError) {
      toast.error(
        actionError.message || "Could not update this partner request.",
      );
    } finally {
      setProcessingRequest(false);
    }
  }

  const activating = activeTarget ? activeTarget.active === false : false;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin dashboard"
        title="Catering managers"
        description="Review catering businesses, add manager accounts, and approve partner applications."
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
              onClick={() => setAddOpen(true)}
              className="btn btn-primary btn-sm font-medium"
            >
              <Icon name="plus" className="h-4 w-4" />
              Add Manager
            </button>
          </div>
        }
      />

      <div
        role="tablist"
        aria-label="Managers sections"
        className="inline-flex rounded-box border border-base-300 bg-base-100 p-1 shadow-sm"
      >
        {TABS.map((item) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={tab === item.value}
            onClick={() => setTab(item.value)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              tab === item.value
                ? "bg-primary text-primary-content shadow-sm"
                : "text-base-content/65 hover:bg-base-200 hover:text-primary"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "managers" ? (
        <>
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
                    placeholder="Search by name, business, or email..."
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
            <p
              className="mt-3 border-t border-base-300 pt-3 text-sm text-base-content/60"
              aria-live="polite"
            >
              {loading
                ? "Loading managers..."
                : error
                  ? "Could not load managers"
                  : `Showing ${managers.length} of ${total} ${
                      total === 1 ? "manager" : "managers"
                    }`}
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
              title={
                debouncedSearch ? "No managers match that search" : "No managers yet"
              }
              description={
                debouncedSearch
                  ? "Try a different search term or clear the search."
                  : "Add a manager by email or approve a partner request to get started."
              }
              actionLabel={debouncedSearch ? "Clear search" : "Add Manager"}
              onAction={
                debouncedSearch ? clearSearch : () => setAddOpen(true)
              }
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {managers.map((manager, index) => {
                const managerId = getEntityId(manager);
                const isActive = manager.active !== false;
                const { packageCount, bookingCount } = getManagerCounts(manager);

                return (
                  <motion.article
                    key={managerId || index}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.25,
                      delay: Math.min(index * 0.04, 0.2),
                    }}
                    className="flex h-full flex-col rounded-box border border-base-300 bg-base-100 p-5 shadow-sm transition-shadow hover:shadow-lg"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar
                          user={{
                            name: manager.businessName || manager.name,
                            image:
                              manager.businessImage || manager.image || "",
                          }}
                          size="md"
                        />
                        <div className="min-w-0">
                          <h2 className="truncate font-serif text-lg font-semibold text-base-content">
                            {manager.businessName ||
                              manager.name ||
                              "Unnamed manager"}
                          </h2>
                          <p className="truncate text-xs text-base-content/55">
                            {manager.name &&
                            manager.name !== manager.businessName
                              ? `${manager.name} · `
                              : ""}
                            {manager.email || "No email"}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={isActive ? "active" : "inactive"} />
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <div className="rounded-lg bg-base-200/70 px-3 py-2">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-base-content/50">
                          Packages
                        </p>
                        <p className="text-lg font-semibold text-primary">
                          {packageCount}
                        </p>
                      </div>
                      <div className="rounded-lg bg-base-200/70 px-3 py-2">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-base-content/50">
                          Bookings
                        </p>
                        <p className="text-lg font-semibold text-primary">
                          {bookingCount}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex-1 space-y-2 text-sm text-base-content/70">
                      <p className="flex items-start gap-2">
                        <Icon
                          name="mail"
                          className="mt-0.5 h-4 w-4 shrink-0 text-secondary"
                        />
                        <span className="break-all">
                          {manager.email || "No email set"}
                        </span>
                      </p>
                      {manager.businessName ? (
                        <p className="flex items-start gap-2">
                          <Icon
                            name="building"
                            className="mt-0.5 h-4 w-4 shrink-0 text-secondary"
                          />
                          <span className="font-medium text-base-content">
                            {manager.businessName}
                          </span>
                        </p>
                      ) : null}
                      {manager.address ? (
                        <p className="flex items-start gap-2">
                          <Icon
                            name="mapPin"
                            className="mt-0.5 h-4 w-4 shrink-0 text-secondary"
                          />
                          <span>{manager.address}</span>
                        </p>
                      ) : null}
                      {manager.phone ? (
                        <p className="flex items-start gap-2">
                          <Icon
                            name="phone"
                            className="mt-0.5 h-4 w-4 shrink-0 text-secondary"
                          />
                          <span>{manager.phone}</span>
                        </p>
                      ) : null}
                      {manager.businessDescription ? (
                        <p className="line-clamp-3 text-xs leading-relaxed text-base-content/60">
                          {manager.businessDescription}
                        </p>
                      ) : null}
                    </div>

                    <div className="mt-5 flex flex-col gap-2 border-t border-base-300 pt-4 sm:flex-row">
                      <Link
                        href={`/dashboard/admin/managers/${managerId}`}
                        className="btn btn-outline btn-primary btn-sm flex-1 font-medium"
                      >
                        <Icon name="eye" className="h-4 w-4" />
                        View details
                      </Link>
                      <button
                        type="button"
                        onClick={() => setActiveTarget(manager)}
                        className={`btn btn-sm flex-1 font-medium ${
                          isActive ? "btn-outline btn-error" : "btn-primary"
                        }`}
                      >
                        <Icon
                          name={isActive ? "ban" : "check"}
                          className="h-4 w-4"
                        />
                        {isActive ? "Deactivate" : "Activate"}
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
        </>
      ) : (
        <>
          {requestsLoading ? (
            <div className="grid gap-4 md:grid-cols-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="rounded-box border border-base-300 bg-base-100 p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-2">
                      <Skeleton className="h-5 w-40" />
                      <Skeleton className="h-3.5 w-52" />
                    </div>
                    <Skeleton className="h-6 w-20 rounded-full" />
                  </div>
                  <Skeleton className="mt-4 h-4 w-full" />
                  <Skeleton className="mt-2 h-4 w-4/5" />
                  <div className="mt-5 flex gap-2">
                    <Skeleton className="h-9 w-28" />
                    <Skeleton className="h-9 w-28" />
                  </div>
                </div>
              ))}
            </div>
          ) : requestsError ? (
            <EmptyState
              icon="alert"
              title="Could not load partner requests"
              description={requestsError}
              actionLabel="Try again"
              onAction={refresh}
            />
          ) : requests.length === 0 ? (
            <EmptyState
              icon="briefcase"
              title="No partner requests yet"
              description="Applications submitted through the Become a Partner page will appear here."
              actionLabel="Refresh"
              onAction={refresh}
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {requests.map((request, index) => {
                const status = getRequestStatus(request);
                const requestId = getEntityId(request);
                const pending = status === "open";
                const applicantName = getRequestApplicantName(request);
                const applicantEmail = getRequestApplicantEmail(request);
                const submittedAt = getRequestDate(request);
                const actionLoading =
                  processingRequest &&
                  Boolean(requestAction?.request) &&
                  getEntityId(requestAction.request) === requestId;

                return (
                  <motion.article
                    key={requestId || index}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.25,
                      delay: Math.min(index * 0.04, 0.2),
                    }}
                    className="flex h-full flex-col rounded-box border border-base-300 bg-base-100 p-5 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="truncate font-serif text-lg font-semibold text-base-content">
                          {request.businessName || "Untitled business"}
                        </h2>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-base-content/65">
                          <Icon
                            name="user"
                            className="h-3.5 w-3.5 shrink-0 text-secondary"
                          />
                          <span className="truncate">{applicantName}</span>
                        </p>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-base-content/55">
                          <Icon
                            name="mail"
                            className="h-3.5 w-3.5 shrink-0 text-secondary"
                          />
                          <span className="break-all">{applicantEmail}</span>
                        </p>
                      </div>
                      <StatusBadge status={status} />
                    </div>

                    <div className="mt-4 flex-1 space-y-2 text-sm text-base-content/70">
                      <p className="flex items-start gap-2">
                        <Icon
                          name="phone"
                          className="mt-0.5 h-4 w-4 shrink-0 text-secondary"
                        />
                        <span>{request.phone || "No phone provided"}</span>
                      </p>
                      <p className="flex items-start gap-2">
                        <Icon
                          name="mapPin"
                          className="mt-0.5 h-4 w-4 shrink-0 text-secondary"
                        />
                        <span>{request.address || "No address provided"}</span>
                      </p>
                      <p className="whitespace-pre-line rounded-lg bg-base-200/60 p-3 text-xs leading-relaxed text-base-content/70">
                        {request.message || "No message was included."}
                      </p>
                      <p className="flex items-center gap-2 text-xs text-base-content/55">
                        <Icon
                          name="calendar"
                          className="h-4 w-4 shrink-0 text-secondary"
                        />
                        <span>Submitted {formatDateTime(submittedAt)}</span>
                      </p>
                    </div>

                    <div className="mt-5 space-y-2 border-t border-base-300 pt-4">
                      {pending ? (
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <button
                            type="button"
                            onClick={() =>
                              setRequestAction({ request, action: "approve" })
                            }
                            disabled={actionLoading}
                            className="btn btn-primary btn-sm flex-1 font-medium"
                          >
                            {actionLoading && requestAction?.action === "approve" ? (
                              <span className="loading loading-spinner loading-xs" />
                            ) : (
                              <Icon name="check" className="h-4 w-4" />
                            )}
                            {actionLoading && requestAction?.action === "approve"
                              ? "Approving..."
                              : "Approve"}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setRequestAction({ request, action: "reject" })
                            }
                            disabled={actionLoading}
                            className="btn btn-outline btn-error btn-sm flex-1 font-medium"
                          >
                            {actionLoading && requestAction?.action === "reject" ? (
                              <span className="loading loading-spinner loading-xs" />
                            ) : (
                              <Icon name="x" className="h-4 w-4" />
                            )}
                            {actionLoading && requestAction?.action === "reject"
                              ? "Rejecting..."
                              : "Reject"}
                          </button>
                        </div>
                      ) : (
                        <p className="flex items-center justify-between rounded-lg bg-base-200/60 px-3 py-2 text-xs font-medium text-base-content/65">
                          <span>Final status</span>
                          <span className="flex items-center gap-1.5 text-base-content">
                            <Icon
                              name={status === "approved" ? "check" : "x"}
                              className={`h-3.5 w-3.5 ${
                                status === "approved" ? "text-success" : "text-error"
                              }`}
                            />
                            {status === "approved" ? "Approved" : "Rejected"}
                          </span>
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedRequest(request)}
                        className="btn btn-outline btn-primary btn-sm w-full font-medium"
                      >
                        <Icon name="eye" className="h-4 w-4" />
                        View details
                      </button>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </>
      )}

      {addOpen ? (
        <AddManagerModal
          onClose={() => setAddOpen(false)}
          onAdded={() => {
            setTab("managers");
            refresh();
          }}
        />
      ) : null}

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

      <ConfirmDialog
        open={Boolean(requestAction)}
        title={
          requestAction?.action === "approve"
            ? "Approve this partner request?"
            : "Reject this partner request?"
        }
        message={
          requestAction?.action === "approve"
            ? `${requestAction?.request?.businessName || "This business"} will be approved as a catering partner and receive a manager account.`
            : `${requestAction?.request?.businessName || "This business"}'s partner application will be rejected.`
        }
        confirmLabel={requestAction?.action === "approve" ? "Approve" : "Reject"}
        tone={requestAction?.action === "approve" ? "primary" : "error"}
        loading={processingRequest}
        onConfirm={handleRequestAction}
        onCancel={() => {
          if (!processingRequest) {
            setRequestAction(null);
          }
        }}
      />

      {selectedRequest ? (
        <PartnerRequestModal
          request={selectedRequest}
          onClose={() => setSelectedRequest(null)}
        />
      ) : null}
    </div>
  );
}
