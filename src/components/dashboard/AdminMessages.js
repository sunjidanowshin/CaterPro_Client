"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import EmptyState from "@/components/ui/EmptyState";
import Icon from "@/components/ui/Icon";
import PageHeader from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { apiFetch } from "@/lib/api";
import { formatDateTime, getEntityId, getInitials, getItems } from "@/lib/format";

export default function AdminMessages() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadMessages() {
      try {
        const response = await apiFetch("/admin/messages", {
          signal: controller.signal,
        });

        if (controller.signal.aborted) {
          return;
        }

        setMessages(getItems(response));
      } catch (fetchError) {
        if (fetchError?.name === "AbortError" || controller.signal.aborted) {
          return;
        }

        setMessages([]);
        setError(fetchError.message || "Could not load messages.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadMessages();
    return () => controller.abort();
  }, [reloadToken]);

  function refresh() {
    setLoading(true);
    setError("");
    setReloadToken((value) => value + 1);
  }

  const normalizedSearch = search.trim().toLowerCase();
  const visibleMessages = normalizedSearch
    ? messages.filter((message) =>
        [message.name, message.email, message.message]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(normalizedSearch)),
      )
    : messages;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin dashboard"
        title="Contact messages"
        description="Read messages sent through the public contact form."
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
        <label
          htmlFor="admin-message-search"
          className="mb-1 block text-xs font-semibold uppercase tracking-wide text-base-content/55"
        >
          Search messages
        </label>
        <div className="relative">
          <Icon
            name="search"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-base-content/40"
          />
          <input
            id="admin-message-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, email, or message..."
            className="input input-primary w-full pl-9"
          />
        </div>
        <p
          className="mt-3 border-t border-base-300 pt-3 text-sm text-base-content/60"
          aria-live="polite"
        >
          {loading
            ? "Loading messages..."
            : error
              ? "Could not load messages"
              : `Showing ${visibleMessages.length} of ${messages.length} ${
                  messages.length === 1 ? "message" : "messages"
                }`}
        </p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="rounded-box border border-base-300 bg-base-100 p-5"
            >
              <div className="flex items-start gap-3">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3.5 w-56" />
                </div>
              </div>
              <Skeleton className="mt-4 h-4 w-full" />
              <Skeleton className="mt-2 h-4 w-3/4" />
            </div>
          ))}
        </div>
      ) : error ? (
        <EmptyState
          icon="alert"
          title="Could not load messages"
          description={error}
          actionLabel="Try again"
          onAction={refresh}
        />
      ) : visibleMessages.length === 0 ? (
        <EmptyState
          icon="message"
          title={normalizedSearch ? "No messages match that search" : "No messages yet"}
          description={
            normalizedSearch
              ? "Try a different search term."
              : "Messages submitted through the contact page will appear here."
          }
          actionLabel={normalizedSearch ? "Clear search" : undefined}
          onAction={normalizedSearch ? () => setSearch("") : undefined}
        />
      ) : (
        <div className="space-y-4">
          {visibleMessages.map((message, index) => {
            const name = message.name || "Unknown sender";
            const email = message.email || "";

            return (
              <motion.article
                key={getEntityId(message) || index}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: Math.min(index * 0.04, 0.2) }}
                className="rounded-box border border-base-300 bg-base-100 p-5 shadow-sm transition-shadow hover:shadow-md sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-content">
                      {getInitials(name)}
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate font-semibold text-base-content">
                        {name}
                      </h2>
                      {email ? (
                        <a
                          href={`mailto:${email}`}
                          className="link link-hover block truncate text-xs text-base-content/55"
                        >
                          {email}
                        </a>
                      ) : null}
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs text-base-content/50">
                    <Icon name="clock" className="h-3.5 w-3.5" />
                    {formatDateTime(message.createdAt)}
                  </span>
                </div>

                <p className="mt-4 whitespace-pre-wrap rounded-box bg-base-200/60 p-4 text-sm leading-relaxed text-base-content/75">
                  {message.message || "No message content."}
                </p>

                {email ? (
                  <div className="mt-4 flex justify-end">
                    <a
                      href={`mailto:${email}?subject=${encodeURIComponent(
                        "Re: Your CaterPro inquiry",
                      )}`}
                      className="btn btn-outline btn-primary btn-sm font-medium"
                    >
                      <Icon name="send" className="h-4 w-4" />
                      Reply by email
                    </a>
                  </div>
                ) : null}
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
}
