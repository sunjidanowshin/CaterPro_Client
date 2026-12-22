"use client";

import { useState } from "react";
import { toast } from "sonner";
import Icon from "@/components/ui/Icon";
import Modal from "@/components/ui/Modal";
import { apiFetch } from "@/lib/api";
import { getBookingPackageName, getEntityId } from "@/lib/format";

export default function ReportIssueModal({
  open = true,
  booking,
  onClose,
  onReported,
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const bookingId = getEntityId(booking);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const trimmedReason = reason.trim();

    if (trimmedReason.length < 10) {
      setError("Please describe the issue in at least 10 characters.");
      return;
    }

    if (trimmedReason.length > 300) {
      setError("Please keep the description under 300 characters.");
      return;
    }

    if (!bookingId) {
      setError("This booking could not be identified.");
      return;
    }

    setSubmitting(true);

    try {
      await apiFetch(`/bookings/${bookingId}/report`, {
        method: "POST",
        body: { reason: trimmedReason },
      });
      setSubmitted(true);
      toast.success("Report submitted");
      onReported?.(bookingId);
    } catch (reportError) {
      const message =
        reportError.message || "Could not submit the report. Please try again.";
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={submitted ? "Report submitted" : "Report an issue"}
      description={
        submitted
          ? "Our admin team will review this issue."
          : booking
            ? `Tell us what went wrong with ${getBookingPackageName(booking)}.`
            : "Tell us what went wrong with this booking."
      }
      size="md"
      closeDisabled={submitting}
    >
      {submitted ? (
        <div className="py-4 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success/15 text-success">
            <Icon name="check" className="h-7 w-7" />
          </span>
          <h3 className="mt-4 font-serif text-xl font-semibold text-base-content">
            Report submitted
          </h3>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-base-content/65">
            Thanks for letting us know. CaterPro admins will review this booking
            issue and follow up if needed.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-primary mt-5 font-medium"
          >
            Done
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="flex items-start gap-3 rounded-box border border-secondary/40 bg-secondary/10 p-3.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary/25 text-primary">
              <Icon name="flag" className="h-4 w-4" />
            </span>
            <p className="text-sm leading-relaxed text-base-content/70">
              Reports are sent privately to CaterPro admins. Include dates, names,
              and details that help us understand what happened.
            </p>
          </div>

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
              htmlFor="report-issue-reason"
              className="mb-1 block text-sm font-medium text-base-content/80"
            >
              What happened?
            </label>
            <textarea
              id="report-issue-reason"
              rows={4}
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                if (error) {
                  setError("");
                }
              }}
              disabled={submitting}
              placeholder="Describe the problem with this booking..."
              className="textarea textarea-primary w-full"
              minLength={10}
              maxLength={300}
            />
            <p className="mt-1 text-right text-xs text-base-content/45">
              {reason.trim().length}/300 characters (minimum 10)
            </p>
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-base-300 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="btn btn-ghost font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary font-medium"
            >
              {submitting ? (
                <span className="loading loading-spinner loading-sm" />
              ) : (
                <Icon name="flag" className="h-4 w-4" />
              )}
              {submitting ? "Submitting report..." : "Submit report"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
