"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import EmptyState from "@/components/ui/EmptyState";
import Icon from "@/components/ui/Icon";
import PageHeader from "@/components/ui/PageHeader";
import StatusBadge from "@/components/ui/StatusBadge";
import { Skeleton } from "@/components/ui/Skeleton";
import { apiFetch, buildQuery } from "@/lib/api";
import { formatDate, getEntityId, getItems, titleCase } from "@/lib/format";

const STATUS_TABS = [
  { value: "", label: "All" },
  { value: "open", label: "Open" },
  { value: "resolved", label: "Resolved" },
  { value: "dismissed", label: "Dismissed" },
];

function getStatus(report) {
  return String(report?.status || "open").toLowerCase();
}

function getReporterName(report) {
  return (
    report?.reporterName ||
    report?.customerName ||
    report?.reportedByName ||
    report?.reporter?.name ||
    report?.customer?.name ||
    report?.reporter ||
    "Customer"
  );
}

function getPackageLabel(report) {
  return (
    report?.packageName ||
    report?.booking?.packageName ||
    report?.booking?.package?.name ||
    report?.package?.name ||
    "Booking"
  );
}

export default function AdminReports() {
  const [reports, setReports] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);
  const [drafts, setDrafts] = useState({});
  const [savingId, setSavingId] = useState("");

  const query = buildQuery({ status: statusFilter });

  useEffect(() => {
    const controller = new AbortController();

    async function loadReports() {
      try {
        const response = await apiFetch(`/admin/reports${query}`, {
          signal: controller.signal,
        });

        if (controller.signal.aborted) {
          return;
        }

        const items = getItems(response);
        setReports(items);
        setDrafts(
          items.reduce((accumulator, report) => {
            const id = getEntityId(report);
            if (id) {
              accumulator[id] = report.adminNote || "";
            }
            return accumulator;
          }, {}),
        );
      } catch (fetchError) {
        if (fetchError?.name === "AbortError" || controller.signal.aborted) {
          return;
        }

        setReports([]);
        setError(fetchError.message || "Could not load reports.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadReports();
    return () => controller.abort();
  }, [query, reloadToken]);

  function refresh() {
    setLoading(true);
    setError("");
    setReloadToken((value) => value + 1);
  }

  function selectStatus(nextStatus) {
    if (nextStatus === statusFilter) {
      return;
    }

    setStatusFilter(nextStatus);
    setLoading(true);
    setError("");
  }

  async function updateReport(report, status, successMessage) {
    const id = getEntityId(report);

    if (!id || savingId) {
      return;
    }

    const adminNote = (drafts[id] ?? report.adminNote ?? "").trim();
    setSavingId(id);

    try {
      const response = await apiFetch(`/admin/reports/${id}`, {
        method: "PATCH",
        body: { status, adminNote },
      });
      const updated =
        response?.report ||
        response?.data?.report ||
        response?.data ||
        null;

      setReports((current) => {
        const next = current.map((item) => {
          if (getEntityId(item) !== id) {
            return item;
          }

          return updated && typeof updated === "object"
            ? { ...item, ...updated, status, adminNote }
            : { ...item, status, adminNote };
        });

        if (statusFilter && status !== statusFilter) {
          return next.filter((item) => getEntityId(item) !== id);
        }

        return next;
      });
      toast.success(successMessage);
    } catch (updateError) {
      toast.error(updateError.message || "Could not update this report.");
    } finally {
      setSavingId("");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin dashboard"
        title="Issue reports"
        description="Review booking issues reported by customers and managers, then resolve them with a note."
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

      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value || "all"}
            type="button"
            onClick={() => selectStatus(tab.value)}
            className={`btn btn-sm font-medium ${
              statusFilter === tab.value
                ? "btn-primary"
                : "btn-outline border-base-300"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="rounded-box border border-base-300 bg-base-100 p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-2">
                  <Skeleton className="h-5 w-48" />
                  <Skeleton className="h-3.5 w-64" />
                </div>
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
              <Skeleton className="mt-4 h-16 w-full" />
              <Skeleton className="mt-4 h-20 w-full" />
            </div>
          ))}
        </div>
      ) : error ? (
        <EmptyState
          icon="alert"
          title="Could not load reports"
          description={error}
          actionLabel="Try again"
          onAction={refresh}
        />
      ) : reports.length === 0 ? (
        <EmptyState
          icon="flag"
          title={statusFilter ? "No reports with that status" : "No reports yet"}
          description={
            statusFilter
              ? "Try a different status filter."
              : "Issues reported by customers and managers will appear here."
          }
          actionLabel={statusFilter ? "Show all reports" : undefined}
          onAction={statusFilter ? () => selectStatus("") : undefined}
        />
      ) : (
        <div className="space-y-4">
          {reports.map((report, index) => {
            const id = getEntityId(report) || `report-${index}`;
            const status = getStatus(report);
            const resolved = status === "resolved";
            const saving = savingId === id;

            return (
              <motion.article
                key={id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: Math.min(index * 0.04, 0.2) }}
                className="rounded-box border border-base-300 bg-base-100 p-5 shadow-sm sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-serif text-lg font-semibold text-base-content">
                        {getPackageLabel(report)}
                      </h2>
                      <StatusBadge status={status} />
                    </div>
                    <p className="mt-1 text-xs text-base-content/55">
                      Reported by {getReporterName(report)} ·{" "}
                      {formatDate(report.createdAt || report.updatedAt)}
                    </p>
                  </div>
                  {report.bookingId ? (
                    <span className="rounded-full bg-base-200 px-3 py-1 text-[11px] font-medium text-base-content/60">
                      Booking {String(report.bookingId).slice(-6)}
                    </span>
                  ) : null}
                </div>

                <div className="mt-4 rounded-box border border-secondary/30 bg-secondary/10 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-accent">
                    Issue description
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-base-content/80">
                    {report.reason || "No reason was provided."}
                  </p>
                </div>

                <div className="mt-4">
                  <label
                    htmlFor={`report-note-${id}`}
                    className="mb-1 block text-xs font-semibold uppercase tracking-wide text-base-content/55"
                  >
                    Admin note
                  </label>
                  <textarea
                    id={`report-note-${id}`}
                    rows={3}
                    value={drafts[id] ?? ""}
                    onChange={(event) =>
                      setDrafts((current) => ({
                        ...current,
                        [id]: event.target.value,
                      }))
                    }
                    disabled={saving}
                    placeholder="Add internal context or a resolution summary..."
                    className="textarea textarea-primary w-full"
                    maxLength={1000}
                  />
                </div>

                <div className="mt-4 flex flex-col-reverse gap-2 border-t border-base-300 pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-base-content/50">
                    Current status:{" "}
                    <span className="font-medium text-base-content/70">
                      {titleCase(status)}
                    </span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        updateReport(
                          report,
                          report.status || status || "open",
                          "Admin note saved.",
                        )
                      }
                      className="btn btn-outline border-base-300 btn-sm font-medium"
                    >
                      {saving ? (
                        <span className="loading loading-spinner loading-xs" />
                      ) : (
                        <Icon name="edit" className="h-4 w-4" />
                      )}
                      Save note
                    </button>
                    {!resolved ? (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() =>
                          updateReport(report, "resolved", "Report marked as resolved.")
                        }
                        className="btn btn-primary btn-sm font-medium"
                      >
                        {saving ? (
                          <span className="loading loading-spinner loading-xs" />
                        ) : (
                          <Icon name="check" className="h-4 w-4" />
                        )}
                        Resolve
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() =>
                          updateReport(report, "open", "Report reopened.")
                        }
                        className="btn btn-outline btn-primary btn-sm font-medium"
                      >
                        <Icon name="refresh" className="h-4 w-4" />
                        Reopen
                      </button>
                    )}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
}
