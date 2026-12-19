"use client";

import { useState } from "react";
import { toast } from "sonner";
import Modal from "@/components/ui/Modal";
import Icon from "@/components/ui/Icon";

const FOOD_CATEGORY_OPTIONS = [
  "Appetizer",
  "Main Course",
  "Dessert",
  "Beverage",
  "Salad",
  "Snack",
];

const OTHER_FOOD_CATEGORY = "Other";
const FOOD_CATEGORY_CHOICES = [...FOOD_CATEGORY_OPTIONS, OTHER_FOOD_CATEGORY];

let itemCounter = 0;

function isPresetFoodCategory(value) {
  return FOOD_CATEGORY_OPTIONS.includes(value);
}

function makeMenuItem(item = {}) {
  itemCounter += 1;
  const foodCategory = item.foodCategory || "Main Course";

  return {
    tempId: `menu-item-${itemCounter}`,
    name: item.name || "",
    description: item.description || "",
    foodCategory,
    foodCategoryChoice: isPresetFoodCategory(foodCategory)
      ? foodCategory
      : OTHER_FOOD_CATEGORY,
    image: item.image || "",
  };
}

function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export default function PackageFormModal({
  mode = "create",
  initialPackage = null,
  categories = [],
  allowFeatured = false,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState({
    name: initialPackage?.name || "",
    description: initialPackage?.description || "",
    category: initialPackage?.category || "",
    image: initialPackage?.image || "",
    pricePerPerson: initialPackage?.pricePerPerson ?? "",
    minGuests: initialPackage?.minGuests ?? 10,
    additionalInfo: initialPackage?.additionalInfo || "",
    status: initialPackage?.status || "available",
    featured: Boolean(initialPackage?.featured),
  });
  const [menuItems, setMenuItems] = useState(() =>
    Array.isArray(initialPackage?.menuItems) && initialPackage.menuItems.length > 0
      ? initialPackage.menuItems.map((item) => makeMenuItem(item))
      : [makeMenuItem()],
  );
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [saving, setSaving] = useState(false);

  const isEdit = mode === "edit";

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
  }

  function updateMenuItem(tempId, field, value) {
    setMenuItems((items) =>
      items.map((item) => (item.tempId === tempId ? { ...item, [field]: value } : item)),
    );
    setErrors((current) => ({ ...current, [`item-${tempId}-${field}`]: "" }));
  }

  function updateMenuCategory(tempId, choice) {
    setMenuItems((items) =>
      items.map((item) => {
        if (item.tempId !== tempId) {
          return item;
        }

        if (choice === OTHER_FOOD_CATEGORY) {
          return {
            ...item,
            foodCategoryChoice: choice,
            foodCategory: isPresetFoodCategory(item.foodCategory) ? "" : item.foodCategory,
          };
        }

        return {
          ...item,
          foodCategoryChoice: choice,
          foodCategory: choice,
        };
      }),
    );
    setErrors((current) => ({ ...current, [`item-${tempId}-foodCategory`]: "" }));
  }

  function addMenuItem() {
    setMenuItems((items) => [...items, makeMenuItem()]);
  }

  function removeMenuItem(tempId) {
    setMenuItems((items) => items.filter((item) => item.tempId !== tempId));
  }

  function validate() {
    const nextErrors = {};

    if (form.name.trim().length < 2) {
      nextErrors.name = "Package name must be at least 2 characters.";
    }

    if (form.description.trim().length < 2) {
      nextErrors.description = "Description must be at least 2 characters.";
    }

    if (!form.category) {
      nextErrors.category = "Please choose a catering category.";
    }

    if (!form.image.trim()) {
      nextErrors.image = "A package image URL is required.";
    } else if (!isHttpUrl(form.image.trim())) {
      nextErrors.image = "Enter a valid http:// or https:// image URL.";
    }

    const price = Number(form.pricePerPerson);
    if (!String(form.pricePerPerson).trim() || !Number.isFinite(price) || price <= 0) {
      nextErrors.pricePerPerson = "Price per person must be greater than zero.";
    }

    const guests = Number(form.minGuests);
    if (!Number.isInteger(guests) || guests < 1) {
      nextErrors.minGuests = "Minimum guests must be a whole number of at least 1.";
    }

    menuItems.forEach((item) => {
      if (item.name.trim().length < 1) {
        nextErrors[`item-${item.tempId}-name`] = "Item name is required.";
      }

      if (item.foodCategory.trim().length < 1) {
        nextErrors[`item-${item.tempId}-foodCategory`] =
          item.foodCategoryChoice === OTHER_FOOD_CATEGORY
            ? "Enter a custom food category."
            : "Please choose a food category.";
      }

      if (item.image.trim() && !isHttpUrl(item.image.trim())) {
        nextErrors[`item-${item.tempId}-image`] = "Enter a valid image URL or leave blank.";
      }
    });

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
      category: form.category,
      image: form.image.trim(),
      pricePerPerson: Number(form.pricePerPerson),
      minGuests: Number(form.minGuests),
      menuItems: menuItems.map((item) => ({
        name: item.name.trim(),
        description: item.description.trim(),
        foodCategory: item.foodCategory.trim(),
        image: item.image.trim() || null,
      })),
      additionalInfo: form.additionalInfo.trim(),
      status: form.status,
    };

    if (allowFeatured) {
      payload.featured = Boolean(form.featured);
    }

    setSaving(true);

    try {
      await onSubmit(payload);
    } catch (error) {
      const message = error.message || "Could not save this package.";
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
      title={isEdit ? "Edit catering package" : "Create catering package"}
      description="Set the package details, pricing, and the full list of included menu items."
      size="lg"
      closeDisabled={saving}
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {submitError ? (
          <div className="rounded-lg border border-error/30 bg-error/10 px-3 py-2 text-sm text-error" role="alert">
            {submitError}
          </div>
        ) : null}

        {categories.length === 0 ? (
          <div className="rounded-lg border border-warning/40 bg-warning/15 px-3 py-2 text-sm text-base-content/80">
            No categories are available yet. Ask an admin to add catering categories before saving a
            package.
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="package-name" className="mb-1 block text-sm font-medium text-base-content/80">
              Package name
            </label>
            <input
              id="package-name"
              type="text"
              value={form.name}
              onChange={(event) => updateField("name", event.target.value)}
              placeholder="e.g. Garden Wedding Buffet"
              className={`input input-primary w-full ${errors.name ? "input-error" : ""}`}
            />
            {errors.name ? <p className="mt-1 text-xs text-error">{errors.name}</p> : null}
          </div>

          <div>
            <label htmlFor="package-category" className="mb-1 block text-sm font-medium text-base-content/80">
              Catering category
            </label>
            <select
              id="package-category"
              value={form.category}
              onChange={(event) => updateField("category", event.target.value)}
              className={`select select-primary w-full ${errors.category ? "select-error" : ""}`}
            >
              <option value="">Select a category</option>
              {categories.map((category) => (
                <option key={category.id || category._id || category.name} value={category.name}>
                  {category.name}
                </option>
              ))}
            </select>
            {errors.category ? <p className="mt-1 text-xs text-error">{errors.category}</p> : null}
          </div>

          <div>
            <label htmlFor="package-status" className="mb-1 block text-sm font-medium text-base-content/80">
              Availability
            </label>
            <select
              id="package-status"
              value={form.status}
              onChange={(event) => updateField("status", event.target.value)}
              className="select select-primary w-full"
            >
              <option value="available">Available (visible to customers)</option>
              <option value="hidden">Hidden</option>
            </select>
          </div>

          {allowFeatured ? (
            <div className="flex items-center gap-3 rounded-box border border-base-300 bg-base-200/50 px-4 py-3">
              <input
                id="package-featured"
                type="checkbox"
                checked={Boolean(form.featured)}
                onChange={(event) => updateField("featured", event.target.checked)}
                className="checkbox checkbox-primary"
              />
              <label htmlFor="package-featured" className="text-sm font-medium text-base-content/80">
                Feature this package on the home page
              </label>
            </div>
          ) : null}

          <div className="sm:col-span-2">
            <label htmlFor="package-description" className="mb-1 block text-sm font-medium text-base-content/80">
              Description
            </label>
            <textarea
              id="package-description"
              rows={3}
              value={form.description}
              onChange={(event) => updateField("description", event.target.value)}
              placeholder="Describe the experience, style, and what makes this package special..."
              className={`textarea textarea-primary w-full ${errors.description ? "textarea-error" : ""}`}
            />
            {errors.description ? (
              <p className="mt-1 text-xs text-error">{errors.description}</p>
            ) : null}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="package-image" className="mb-1 block text-sm font-medium text-base-content/80">
              Package image URL
            </label>
            <input
              id="package-image"
              type="url"
              value={form.image}
              onChange={(event) => updateField("image", event.target.value)}
              placeholder="https://example.com/package-photo.jpg"
              className={`input input-primary w-full ${errors.image ? "input-error" : ""}`}
            />
            {errors.image ? <p className="mt-1 text-xs text-error">{errors.image}</p> : null}
          </div>

          <div>
            <label htmlFor="package-price" className="mb-1 block text-sm font-medium text-base-content/80">
              Price per person
            </label>
            <input
              id="package-price"
              type="number"
              min="0.01"
              step="0.01"
              value={form.pricePerPerson}
              onChange={(event) => updateField("pricePerPerson", event.target.value)}
              placeholder="45"
              className={`input input-primary w-full ${errors.pricePerPerson ? "input-error" : ""}`}
            />
            {errors.pricePerPerson ? (
              <p className="mt-1 text-xs text-error">{errors.pricePerPerson}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="package-min-guests" className="mb-1 block text-sm font-medium text-base-content/80">
              Minimum guest count
            </label>
            <input
              id="package-min-guests"
              type="number"
              min="1"
              step="1"
              value={form.minGuests}
              onChange={(event) => updateField("minGuests", event.target.value)}
              className={`input input-primary w-full ${errors.minGuests ? "input-error" : ""}`}
            />
            {errors.minGuests ? <p className="mt-1 text-xs text-error">{errors.minGuests}</p> : null}
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="package-additional-info"
              className="mb-1 block text-sm font-medium text-base-content/80"
            >
              Additional information <span className="font-normal text-base-content/50">(optional)</span>
            </label>
            <textarea
              id="package-additional-info"
              rows={3}
              value={form.additionalInfo}
              onChange={(event) => updateField("additionalInfo", event.target.value)}
              placeholder="Setup notes, service style, dietary options, or anything else customers should know..."
              className="textarea textarea-primary w-full"
            />
          </div>
        </div>

        <section className="border-t border-base-300 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-serif text-lg font-semibold text-base-content">
                Included menu items
              </h3>
              <p className="mt-0.5 text-xs text-base-content/60">
                Add each dish or drink included in this package. Items are saved with the package.
              </p>
            </div>
            <button type="button" onClick={addMenuItem} className="btn btn-outline btn-primary btn-sm font-medium">
              <Icon name="plus" className="h-4 w-4" />
              Add menu item
            </button>
          </div>

          {menuItems.length === 0 ? (
            <p className="mt-4 rounded-box border border-dashed border-base-300 bg-base-200/50 p-4 text-sm text-base-content/60">
              No menu items added yet. Use the button above to add the first one.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {menuItems.map((item, index) => (
                <div
                  key={item.tempId}
                  className="rounded-box border border-base-300 bg-base-200/40 p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-base-content/55">
                      Menu item {index + 1}
                    </p>
                    <button
                      type="button"
                      onClick={() => removeMenuItem(item.tempId)}
                      className="btn btn-ghost btn-error btn-xs font-medium"
                    >
                      <Icon name="trash" className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>

                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor={`menu-name-${item.tempId}`}
                        className="mb-1 block text-xs font-medium text-base-content/75"
                      >
                        Item name
                      </label>
                      <input
                        id={`menu-name-${item.tempId}`}
                        type="text"
                        value={item.name}
                        onChange={(event) => updateMenuItem(item.tempId, "name", event.target.value)}
                        placeholder="e.g. Herb roasted chicken"
                        className={`input input-sm input-primary w-full ${
                          errors[`item-${item.tempId}-name`] ? "input-error" : ""
                        }`}
                      />
                      {errors[`item-${item.tempId}-name`] ? (
                        <p className="mt-1 text-xs text-error">
                          {errors[`item-${item.tempId}-name`]}
                        </p>
                      ) : null}
                    </div>

                    <div>
                      <label
                        htmlFor={`menu-category-${item.tempId}`}
                        className="mb-1 block text-xs font-medium text-base-content/75"
                      >
                        Food category
                      </label>
                      <select
                        id={`menu-category-${item.tempId}`}
                        value={item.foodCategoryChoice}
                        onChange={(event) => updateMenuCategory(item.tempId, event.target.value)}
                        className={`select select-sm select-primary w-full ${
                          errors[`item-${item.tempId}-foodCategory`] ? "select-error" : ""
                        }`}
                      >
                        {FOOD_CATEGORY_CHOICES.map((choice) => (
                          <option key={choice} value={choice}>
                            {choice}
                          </option>
                        ))}
                      </select>

                      {item.foodCategoryChoice === OTHER_FOOD_CATEGORY ? (
                        <div className="mt-2">
                          <label
                            htmlFor={`menu-category-custom-${item.tempId}`}
                            className="mb-1 block text-xs font-medium text-base-content/75"
                          >
                            Custom food category
                          </label>
                          <input
                            id={`menu-category-custom-${item.tempId}`}
                            type="text"
                            value={item.foodCategory}
                            onChange={(event) =>
                              updateMenuItem(item.tempId, "foodCategory", event.target.value)
                            }
                            placeholder="Enter a custom category"
                            maxLength={80}
                            className={`input input-sm input-primary w-full ${
                              errors[`item-${item.tempId}-foodCategory`] ? "input-error" : ""
                            }`}
                          />
                        </div>
                      ) : null}

                      {errors[`item-${item.tempId}-foodCategory`] ? (
                        <p className="mt-1 text-xs text-error">
                          {errors[`item-${item.tempId}-foodCategory`]}
                        </p>
                      ) : null}
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor={`menu-description-${item.tempId}`}
                        className="mb-1 block text-xs font-medium text-base-content/75"
                      >
                        Short description
                      </label>
                      <input
                        id={`menu-description-${item.tempId}`}
                        type="text"
                        value={item.description}
                        onChange={(event) =>
                          updateMenuItem(item.tempId, "description", event.target.value)
                        }
                        placeholder="A short note about the dish..."
                        className="input input-sm input-primary w-full"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor={`menu-image-${item.tempId}`}
                        className="mb-1 block text-xs font-medium text-base-content/75"
                      >
                        Item image URL <span className="font-normal text-base-content/50">(optional)</span>
                      </label>
                      <input
                        id={`menu-image-${item.tempId}`}
                        type="url"
                        value={item.image}
                        onChange={(event) => updateMenuItem(item.tempId, "image", event.target.value)}
                        placeholder="https://example.com/dish.jpg"
                        className={`input input-sm input-primary w-full ${
                          errors[`item-${item.tempId}-image`] ? "input-error" : ""
                        }`}
                      />
                      {errors[`item-${item.tempId}-image`] ? (
                        <p className="mt-1 text-xs text-error">
                          {errors[`item-${item.tempId}-image`]}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="flex flex-col-reverse gap-2 border-t border-base-300 pt-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="btn btn-ghost font-medium"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || categories.length === 0}
            className="btn btn-primary font-medium"
          >
            {saving ? <span className="loading loading-spinner loading-sm" /> : null}
            {saving
              ? "Saving..."
              : isEdit
                ? "Save changes"
                : "Create package"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
