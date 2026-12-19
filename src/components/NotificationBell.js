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

const POLL_INTERVAL = 30 * 1000;
const MAX_ITEMS = 20;

function getLatestItems(response) {
  return getItems(response)
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const timeA = new Date(a.item?.createdAt).getTime();
      const timeB = new Date(b.item?.createdAt).getTime();

      if (Number.isNaN(timeA) || Number.isNaN(timeB)) {
        return a.index - b.index;
      }

      return timeB - timeA || a.index - b.index;
    })
    .slice(0, MAX_ITEMS)
    .map(({ item }) => item);
}

function getNotificationKey(notification) {
  return (
    getEntityId(notification) ||
    `${notification?.createdAt || ""}-${getNotificationTitle(notification)}`
  );
}

export default function NotificationBell() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [marking, setMarking] = useState(false);
  const [highlightKeys, setHighlightKeys] = useState([]);
  const [reloadToken, setReloadToken] = useState(0);
  const containerRef = useRef(null);
  const markingRef = useRef(false);
  const knownKeysRef = useRef(null);
  const itemsRef = useRef([]);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    let active = true;
    let controller = null;

    async function loadNotifications({ initial = false } = {}) {
      controller = new AbortController();

      try {
        const response = await apiFetch("/notifications", {
          signal: controller.signal,
        });

        if (!active) {
          return;
        }

        const nextItems = getLatestItems(response);
        const knownKeys = knownKeysRef.current;

        if (knownKeys) {
          const fresh = nextItems.filter(
            (item) =>
              !getNotificationIsRead(item) &&
              !knownKeys.has(getNotificationKey(item)),
          );

          if (fresh.length > 0) {
            toast.info(
              fresh.length === 1
                ? getNotificationTitle(fresh[0])
                : `${fresh.length} new notifications`,
              {
                description:
                  fresh.length === 1
                    ? getNotificationMessage(fresh[0]) || undefined
                    : "Open the bell to see what is new.",
              },
            );
          }
        }

        knownKeysRef.current = new Set(nextItems.map(getNotificationKey));
        setItems(nextItems);
        setError("");
      } catch (fetchError) {
        if (fetchError?.name === "AbortError" || !active) {
          return;
        }

        if (initial) {
          setError(fetchError.message || "Could not load notifications.");
        }
      } finally {
        if (active && initial) {
          setLoading(false);
        }
      }
    }

    loadNotifications({ initial: true });
    const timer = setInterval(() => loadNotifications(), POLL_INTERVAL);

    return () => {
      active = false;
      controller?.abort();
      clearInterval(timer);
    };
  }, [reloadToken]);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    function handlePointerDown(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
        setHighlightKeys([]);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setOpen(false);
        setHighlightKeys([]);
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
    if (markingRef.current) {
      return;
    }

    const unreadItems = itemsRef.current.filter(
      (item) => !getNotificationIsRead(item),
    );

    if (unreadItems.length === 0) {
      return;
    }

    markingRef.current = true;
    setMarking(true);
    const previous = itemsRef.current;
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

    if (nextOpen) {
      setHighlightKeys(
        items
          .filter((item) => !getNotificationIsRead(item))
          .map(getNotificationKey),
      );
      markAllRead();
    } else {
      setHighlightKeys([]);
    }
  }

  function handleRefresh() {
    setLoading(items.length === 0);
    setError("");
    setReloadToken((value) => value + 1);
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
            <div className="flex items-center gap-1">
              {marking ? (
                <span className="loading loading-spinner loading-xs text-primary" />
              ) : null}
              <button
                type="button"
                onClick={handleRefresh}
                className="btn btn-ghost btn-circle btn-xs"
                aria-label="Refresh notifications"
              >
                <Icon name="refresh" className="h-4 w-4" />
              </button>
            </div>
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
                  onClick={handleRefresh}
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
                  const itemKey = getNotificationKey(item) || index;
                  const highlighted = highlightKeys.includes(itemKey);

                  return (
                    <li
                      key={itemKey}
                      className={`flex gap-3 px-4 py-3 transition-colors ${
                        highlighted
                          ? "border-l-2 border-primary bg-primary/5"
                          : "hover:bg-base-200/40"
                      }`}
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary/20 text-primary">
                        <Icon name="bell" className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="flex items-center gap-2 text-sm font-semibold text-base-content">
                          {getNotificationTitle(item)}
                          {highlighted ? (
                            <span
                              className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
                              aria-label="Unread"
                            />
                          ) : null}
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
