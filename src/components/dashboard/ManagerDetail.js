"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import Avatar from "@/components/ui/Avatar";
import EmptyState from "@/components/ui/EmptyState";
import Icon from "@/components/ui/Icon";
import SmartImage from "@/components/ui/SmartImage";
import StatusBadge from "@/components/ui/StatusBadge";
import { Skeleton } from "@/components/ui/Skeleton";
import { apiFetch } from "@/lib/api";
import {
  formatCurrency,
  formatDate,
  getBookingPackageName,
  getCategoryImage,
  getEntity,
  getEntityId,
  getItems,
  getPackageImage,
  truncate,
} from "@/lib/format";

function extractArray(response, key, manager) {
  const candidates = [
    response?.[key],
    response?.data?.[key],
    manager?.[key],
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      return candidate;
    }
  }

  return [];
}

export default function ManagerDetail({ managerId }) {
  const router = useRouter();
  const [manager, setManager] = useState(null);
  const [packages, setPackages] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadManager() {
      try {
        const response = await apiFetch(`/admin/managers/${managerId}`, {
          signal: controller.signal,
        });

        if (controller.signal.aborted) {
          return;
        }

        const profile =
          response?.manager ||
          response?.data?.manager ||
          getEntity(response, "profile") ||
          getEntity(response) ||
          {};

        setManager(profile);
        setPackages(extractArray(response, "packages", profile));
        setBookings(extractArray(response, "bookings", profile));
      } catch (fetchError) {
        if (fetchError?.name === "AbortError" || controller.signal.aborted) {
          return;
        }

        setError(fetchError.message || "Could not load this manager.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadManager();
    return () => controller.abort();
  }, [managerId, reloadToken]);

  function refresh() {
    setLoading(true);
    setError("");
    setReloadToken((value) => value + 1);
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-5 w-36" />
        <div className="rounded-box border border-base-300 bg-base-100 p-6">
          <div className="flex items-center gap-4">
            <Skeleton className="h-16 w-16 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-7 w-56" />
              <Skeleton className="h-4 w-44" />
              <Skeleton className="h-4 w-32" />
            </div>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-64 w-full rounded-box" />
          <Skeleton className="h-64 w-full rounded-box" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4">
        <Link
          href="/dashboard/admin/managers"
          className="btn btn-ghost btn-sm font-medium"
        >
          <Icon name="chevronLeft" className="h-4 w-4" />
          Back to managers
        </Link>
        <EmptyState
          icon="alert"
          title="Could not load manager"
          description={error}
          actionLabel="Try again"
          onAction={refresh}
        />
      </div>
    );
  }

  if (!manager) {
    return (
      <div className="space-y-4">
        <Link
          href="/dashboard/admin/managers"
          className="btn btn-ghost btn-sm font-medium"
        >
          <Icon name="chevronLeft" className="h-4 w-4" />
          Back to managers
        </Link>
        <EmptyState
          icon="building"
          title="Manager not found"
          description="This manager may have been removed or the link is incorrect."
          actionLabel="Back to managers"
          onAction={() => router.push("/dashboard/admin/managers")}
        />
      </div>
    );
  }

  const isActive = manager.active !== false;
  const displayName = manager.businessName || manager.name || "Catering manager";
  const packageCount = manager.packageCount ?? packages.length;
  const bookingCount = manager.bookingCount ?? bookings.length;

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/admin/managers"
        className="btn btn-ghost btn-sm -ml-2 font-medium"
      >
        <Icon name="chevronLeft" className="h-4 w-4" />
        Back to managers
      </Link>

      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="rounded-box border border-base-300 bg-base-100 p-5 shadow-sm sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar
              user={{
                name: displayName,
                image: manager.businessImage || manager.image || "",
              }}
              size="lg"
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-secondary">
                Manager profile
              </p>
              <h1 className="mt-1 font-serif text-2xl font-semibold text-primary sm:text-3xl">
                {displayName}
              </h1>
              {manager.name && manager.name !== manager.businessName ? (
                <p className="mt-0.5 text-sm text-base-content/65">
                  {manager.name}
                </p>
              ) : null}
            </div>
          </div>
          <StatusBadge status={isActive ? "active" : "inactive"} />
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-box bg-base-200/70 px-4 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-base-content/50">
              Packages
            </p>
            <p className="mt-1 text-2xl font-semibold text-primary">
              {packageCount}
            </p>
          </div>
          <div className="rounded-box bg-base-200/70 px-4 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-base-content/50">
              Bookings
            </p>
            <p className="mt-1 text-2xl font-semibold text-primary">
              {bookingCount}
            </p>
          </div>
          <div className="rounded-box bg-base-200/70 px-4 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-base-content/50">
              Joined
            </p>
            <p className="mt-1 text-sm font-semibold text-base-content">
              {formatDate(manager.createdAt)}
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-3 border-t border-base-300 pt-5 text-sm text-base-content/75 sm:grid-cols-2">
          <p className="flex items-start gap-2">
            <Icon name="mail" className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
            <span className="break-all">{manager.email || "No email set"}</span>
          </p>
          <p className="flex items-start gap-2">
            <Icon name="phone" className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
            <span>{manager.phone || "No phone set"}</span>
          </p>
          <p className="flex items-start gap-2 sm:col-span-2">
            <Icon name="mapPin" className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
            <span>{manager.address || "No address set"}</span>
          </p>
          {manager.businessDescription ? (
            <p className="rounded-lg bg-base-200/60 p-3 text-sm leading-relaxed text-base-content/70 sm:col-span-2">
              {manager.businessDescription}
            </p>
          ) : null}
        </div>
      </motion.section>

      <section>
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-secondary">
              Menu offerings
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-primary">
              Packages ({packageCount})
            </h2>
          </div>
        </div>

        {packages.length === 0 ? (
          <EmptyState
            icon="package"
            title="No packages yet"
            description="This manager has not published any catering packages."
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {packages.map((pkg, index) => {
              const id = getEntityId(pkg);
              const image = getPackageImage(pkg);
              const imageFallback = getCategoryImage(pkg.category);

              return (
                <motion.article
                  key={id || index}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: Math.min(index * 0.04, 0.2) }}
                  className="flex h-full flex-col overflow-hidden rounded-box border border-base-300 bg-base-100 shadow-sm transition-shadow hover:shadow-lg"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden bg-base-200">
                    <SmartImage
                      src={image}
                      fallbackSrc={imageFallback}
                      alt={pkg.name || "Catering package"}
                      icon="utensils"
                      iconClassName="h-10 w-10 opacity-50"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-serif text-lg font-semibold text-base-content">
                        {pkg.name || "Untitled package"}
                      </h3>
                      <StatusBadge status={pkg.status || "active"} />
                    </div>
                    <p className="mt-2 flex-1 text-xs leading-relaxed text-base-content/60">
                      {truncate(pkg.description, 100) ||
                        "No description provided."}
                    </p>
                    <div className="mt-3 flex items-center justify-between border-t border-base-300 pt-3">
                      <span className="text-sm font-semibold text-primary">
                        {formatCurrency(pkg.price ?? pkg.basePrice ?? 0)}
                      </span>
                      {id ? (
                        <Link
                          href={`/packages/${id}`}
                          className="btn btn-ghost btn-xs font-medium"
                        >
                          View
                          <Icon name="arrowRight" className="h-3.5 w-3.5" />
                        </Link>
                      ) : null}
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <div className="mb-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-secondary">
            Activity
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold text-primary">
            Bookings ({bookingCount})
          </h2>
        </div>

        {bookings.length === 0 ? (
          <EmptyState
            icon="calendar"
            title="No bookings yet"
            description="Bookings for this manager will appear here."
          />
        ) : (
          <div className="overflow-hidden rounded-box border border-base-300 bg-base-100 shadow-sm">
            <div className="overflow-x-auto">
              <table className="table min-w-[820px]">
                <thead>
                  <tr className="border-base-300 text-xs uppercase tracking-wide text-base-content/55">
                    <th>Customer</th>
                    <th>Package</th>
                    <th>Event</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Payment</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((booking, index) => (
                    <tr
                      key={getEntityId(booking) || index}
                      className="border-base-300"
                    >
                      <td>
                        <p className="font-semibold text-base-content">
                          {booking.customerName || "Customer"}
                        </p>
                        <p className="text-xs text-base-content/55">
                          {booking.customerEmail || "No email"}
                        </p>
                      </td>
                      <td>{getBookingPackageName(booking)}</td>
                      <td>
                        <p className="text-sm">{formatDate(booking.eventDate)}</p>
                        <p className="text-xs text-base-content/55">
                          {booking.eventType || "Event"} · {booking.guests || 0} guests
                        </p>
                      </td>
                      <td className="font-semibold text-primary">
                        {formatCurrency(booking.totalAmount)}
                      </td>
                      <td>
                        <StatusBadge status={booking.status} />
                      </td>
                      <td>
                        <StatusBadge status={booking.paymentStatus || "pending"} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
