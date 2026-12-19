"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import Icon from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import { apiFetch } from "@/lib/api";
import { formatDateTime, getEntityId, getItems } from "@/lib/format";
import {
  getNotificationIsRead,
  getNotificationMessage,
  getNotificationTitle,
} from "@/lib/payments";

export default function NotificationBell() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [marking, setMarking] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);
  const containerRef = useRef(null);
  const markingRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadNotifications() {
      try {
        const response = await apiFetch("/notifications", {
          signal: controller.signal,
        });

        if (controller.signal.aborted) {
          return;
        }

        setItems(getItems(response));
        setError("");
      } catch (fetchError) {
        if (fetchError?.name === "AbortError" || controller.signal.aborted) {
          return;
        }

        setError(fetchError.message || "Could not load notifications.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadNotifications();
    return () => controller.abort();
  }, [reloadToken]);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    function handlePointerDown(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const unreadCount = items.filter((item) => !getNotificationIsRead(item)).length;

  async function markAllRead() {
    if (markingRef.current || unreadCount === 0) {
      return;
    }

    markingRef.current = true;
    setMarking(true);
    const previous = items;
    const readAt = new Date().toISOString();

    setItems((current) =>
      current.map((item) => ({
        ...item,
        read: true,
        isRead: true,
        readAt: item.readAt || readAt,
      })),
    );

    try {
      await apiFetch("/notifications/read-all", { method: "PATCH" });
    } catch (markError) {
      setItems(previous);
      toast.error(markError.message || "Could not mark notifications as read.");
    } finally {
      markingRef.current = false;
      setMarking(false);
    }
  }

  function handleToggle() {
    const nextOpen = !open;
    setOpen(nextOpen);

    if (nextOpen && unreadCount > 0) {
      markAllRead();
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-label={
          unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"
        }
        aria-expanded={open}
        aria-haspopup="true"
        className="btn btn-ghost btn-circle btn-sm relative"
      >
        <Icon name="bell" className="h-5 w-5" />
        {unreadCount > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-error px-1 text-[0.65rem] font-semibold leading-none text-error-content">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 top-full z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-box border border-base-300 bg-base-100 shadow-xl">
          <div className="flex items-center justify-between gap-2 border-b border-base-300 bg-base-200/50 px-4 py-3">
            <div>
              <p className="font-serif text-base font-semibold text-base-content">
                Notifications
              </p>
              <p className="text-xs text-base-content/55">
                {unreadCount > 0
                  ? `${unreadCount} unread`
                  : items.length > 0
                    ? "All caught up"
                    : "Updates about your bookings"}
              </p>
            </div>
            {marking ? (
              <span className="loading loading-spinner loading-xs text-primary" />
            ) : null}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {loading ? (
              <div className="space-y-3 p-4">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="space-y-2">
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="p-5 text-center">
                <p className="text-sm font-medium text-base-content">
                  Could not load notifications
                </p>
                <p className="mt-1 text-xs text-base-content/60">{error}</p>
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
            ) : items.length === 0 ? (
              <div className="p-6 text-center">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-secondary/20 text-primary">
                  <Icon name="bell" className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-medium text-base-content">
                  No notifications yet
                </p>
                <p className="mt-1 text-xs text-base-content/55">
                  Booking updates and payment reminders will show up here.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-base-300">
                {items.map((item, index) => {
                  const itemId = getEntityId(item) || index;
                  return (
                    <li key={itemId} className="flex gap-3 px-4 py-3 hover:bg-base-200/40">
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary/20 text-primary">
                        <Icon name="bell" className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-base-content">
                          {getNotificationTitle(item)}
                        </p>
                        {getNotificationMessage(item) ? (
                          <p className="mt-0.5 text-xs leading-relaxed text-base-content/65">
                            {getNotificationMessage(item)}
                          </p>
                        ) : null}
                        <p className="mt-1 text-[0.7rem] text-base-content/45">
                          {formatDateTime(item.createdAt)}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
