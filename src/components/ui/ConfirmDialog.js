"use client";

import Icon from "@/components/ui/Icon";
import Modal from "@/components/ui/Modal";

export default function ConfirmDialog({
  open,
  title = "Are you sure?",
  message = "This action cannot be undone.",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "error",
  loading = false,
  onConfirm,
  onCancel,
}) {
  const toneClasses = {
    error: "btn-error",
    primary: "btn-primary",
    warning: "btn-warning",
  };

  return (
    <Modal
      open={open}
      title={title}
      onClose={onCancel}
      size="sm"
      closeDisabled={loading}
    >
      <div className="flex gap-4">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
            tone === "primary"
              ? "bg-primary/10 text-primary"
              : tone === "warning"
                ? "bg-warning/20 text-accent"
                : "bg-error/10 text-error"
          }`}
        >
          <Icon name={tone === "primary" ? "info" : "alert"} className="h-5 w-5" />
        </div>
        <p className="pt-2 text-sm leading-relaxed text-base-content/75">{message}</p>
      </div>

      <div className="mt-6 flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="btn btn-ghost btn-sm font-medium"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className={`btn ${toneClasses[tone] || toneClasses.error} btn-sm font-medium`}
        >
          {loading ? <span className="loading loading-spinner loading-xs" /> : null}
          {loading ? "Working..." : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
