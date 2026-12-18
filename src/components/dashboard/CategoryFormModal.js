"use client";

import { useState } from "react";
import { toast } from "sonner";
import Modal from "@/components/ui/Modal";
import SmartImage from "@/components/ui/SmartImage";

function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export default function CategoryFormModal({
  mode = "create",
  initialCategory = null,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState({
    name: initialCategory?.name || "",
    description: initialCategory?.description || "",
    image: initialCategory?.image || "",
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [saving, setSaving] = useState(false);

  const isEdit = mode === "edit";

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
  }

  function validate() {
    const nextErrors = {};
    const name = form.name.trim();

    if (name.length < 2) {
      nextErrors.name = "Category name must be at least 2 characters.";
    } else if (name.length > 80) {
      nextErrors.name = "Category name must be at most 80 characters.";
    }

    const description = form.description.trim();
    if (description.length < 2) {
      nextErrors.description = "Description must be at least 2 characters.";
    } else if (description.length > 500) {
      nextErrors.description = "Description must be at most 500 characters.";
    }

    if (!form.image.trim()) {
      nextErrors.image = "A category image URL is required.";
    } else if (!isHttpUrl(form.image.trim())) {
      nextErrors.image = "Enter a valid http:// or https:// image URL.";
    }

    return nextErrors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitError("");
    const nextErrors = validate();

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast.error("Please fix the highlighted fields.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      image: form.image.trim(),
    };

    setSaving(true);

    try {
      await onSubmit(payload);
    } catch (error) {
      const message = error.message || "Could not save this category.";
      setSubmitError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={isEdit ? "Edit catering category" : "Add catering category"}
      description="Categories group catering packages so customers can browse by event style or cuisine."
      size="md"
      closeDisabled={saving}
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {submitError ? (
          <div className="rounded-lg border border-error/30 bg-error/10 px-3 py-2 text-sm text-error" role="alert">
            {submitError}
          </div>
        ) : null}

        <div>
          <label htmlFor="category-name" className="mb-1 block text-sm font-medium text-base-content/80">
            Category name
          </label>
          <input
            id="category-name"
            type="text"
            value={form.name}
            onChange={(event) => updateField("name", event.target.value)}
            placeholder="e.g. Wedding Catering"
            className={`input input-primary w-full ${errors.name ? "input-error" : ""}`}
          />
          {errors.name ? <p className="mt-1 text-xs text-error">{errors.name}</p> : null}
        </div>

        <div>
          <label htmlFor="category-description" className="mb-1 block text-sm font-medium text-base-content/80">
            Description
          </label>
          <textarea
            id="category-description"
            rows={3}
            value={form.description}
            onChange={(event) => updateField("description", event.target.value)}
            placeholder="Describe the types of events or menus this category covers..."
            className={`textarea textarea-primary w-full ${errors.description ? "textarea-error" : ""}`}
          />
          {errors.description ? (
            <p className="mt-1 text-xs text-error">{errors.description}</p>
          ) : null}
        </div>

        <div>
          <label htmlFor="category-image" className="mb-1 block text-sm font-medium text-base-content/80">
            Category image URL
          </label>
          <input
            id="category-image"
            type="url"
            value={form.image}
            onChange={(event) => updateField("image", event.target.value)}
            placeholder="https://example.com/category-photo.jpg"
            className={`input input-primary w-full ${errors.image ? "input-error" : ""}`}
          />
          {errors.image ? <p className="mt-1 text-xs text-error">{errors.image}</p> : null}
          {form.image.trim() && isHttpUrl(form.image.trim()) ? (
            <div className="mt-3 aspect-[16/9] w-48 overflow-hidden rounded-box border border-base-300 bg-base-200">
              <SmartImage
                src={form.image.trim()}
                alt="Category preview"
                icon="list"
                iconClassName="h-8 w-8 opacity-50"
              />
            </div>
          ) : null}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-base-300 pt-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="btn btn-ghost font-medium"
          >
            Cancel
          </button>
          <button type="submit" disabled={saving} className="btn btn-primary font-medium">
            {saving ? <span className="loading loading-spinner loading-sm" /> : null}
            {saving ? "Saving..." : isEdit ? "Save changes" : "Add category"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
