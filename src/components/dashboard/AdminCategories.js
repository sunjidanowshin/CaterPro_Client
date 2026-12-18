"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import CategoryFormModal from "@/components/dashboard/CategoryFormModal";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import Icon from "@/components/ui/Icon";
import PageHeader from "@/components/ui/PageHeader";
import { PackageCardSkeleton } from "@/components/ui/Skeleton";
import { apiFetch } from "@/lib/api";
import { getEntityId, getItems } from "@/lib/format";

export default function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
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

        if (controller.signal.aborted) {
          return;
        }

        setCategories(getItems(response));
      } catch (fetchError) {
        if (fetchError?.name === "AbortError" || controller.signal.aborted) {
          return;
        }

        setError(fetchError.message || "Could not load categories.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadCategories();
    return () => controller.abort();
  }, [reloadToken]);

  function refresh() {
    setLoading(true);
    setError("");
    setReloadToken((value) => value + 1);
  }

  function openCreateForm() {
    setEditingCategory(null);
    setFormOpen(true);
  }

  function openEditForm(category) {
    setEditingCategory(category);
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingCategory(null);
  }

  async function handleSubmit(payload) {
    if (editingCategory) {
      await apiFetch(`/admin/categories/${getEntityId(editingCategory)}`, {
        method: "PUT",
        body: payload,
      });
      toast.success("Category updated successfully.");
    } else {
      await apiFetch("/admin/categories", {
        method: "POST",
        body: payload,
      });
      toast.success("Category created successfully.");
    }

    setFormOpen(false);
    setEditingCategory(null);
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
      await apiFetch(`/admin/categories/${getEntityId(deleteTarget)}`, {
        method: "DELETE",
      });
      toast.success("Category deleted.");
      setDeleteTarget(null);
      setLoading(true);
      setError("");
      setReloadToken((value) => value + 1);
    } catch (deleteError) {
      toast.error(deleteError.message || "Could not delete this category.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin dashboard"
        title="Catering categories"
        description="Create, edit, and remove the categories customers use to browse catering packages."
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
              onClick={openCreateForm}
              className="btn btn-primary btn-sm font-medium"
            >
              <Icon name="plus" className="h-4 w-4" />
              Add category
            </button>
          </div>
        }
      />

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
              title="Could not load categories"
              description={error}
              actionLabel="Try again"
              onAction={refresh}
            />
          </motion.div>
        ) : categories.length === 0 ? (
          <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <EmptyState
              icon="list"
              title="No categories yet"
              description="Add categories such as wedding, corporate, birthday, or buffet so managers can categorize their packages."
              actionLabel="Add category"
              onAction={openCreateForm}
            />
          </motion.div>
        ) : (
          <motion.div
            key="results"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3"
          >
            {categories.map((category, index) => {
              const categoryId = getEntityId(category);
              const image = category.image || "";

              return (
                <motion.article
                  key={categoryId || category.name || index}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: Math.min(index * 0.04, 0.2) }}
                  className="flex h-full flex-col overflow-hidden rounded-box border border-base-300 bg-base-100 shadow-sm"
                >
                  <div className="relative h-40 shrink-0 overflow-hidden bg-base-200">
                    {image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={image}
                        alt={category.name || "Catering category"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-base-200 to-secondary/20 text-primary">
                        <Icon name="list" className="h-10 w-10 opacity-50" />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <h2 className="font-serif text-xl font-semibold text-base-content">
                      {category.name || "Untitled category"}
                    </h2>
                    <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-base-content/65">
                      {category.description || "No description provided."}
                    </p>

                    <div className="mt-4 grid grid-cols-2 gap-2 border-t border-base-300 pt-4">
                      <button
                        type="button"
                        onClick={() => openEditForm(category)}
                        className="btn btn-outline btn-primary btn-sm font-medium"
                      >
                        <Icon name="edit" className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(category)}
                        className="btn btn-outline btn-error btn-sm font-medium"
                      >
                        <Icon name="trash" className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {formOpen ? (
        <CategoryFormModal
          mode={editingCategory ? "edit" : "create"}
          initialCategory={editingCategory}
          onClose={closeForm}
          onSubmit={handleSubmit}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this category?"
        message={`This will remove ${
          deleteTarget?.name || "this category"
        }. Categories that are still used by catering packages cannot be deleted.`}
        confirmLabel="Delete category"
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
