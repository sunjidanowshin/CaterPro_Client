"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import EmptyState from "@/components/ui/EmptyState";
import Icon from "@/components/ui/Icon";
import Modal from "@/components/ui/Modal";
import StatusBadge from "@/components/ui/StatusBadge";
import { Skeleton } from "@/components/ui/Skeleton";
import { apiFetch } from "@/lib/api";
import {
  formatCurrency,
  formatDate,
  getCategoryName,
  getEntityId,
  getInitials,
  getManagerName,
} from "@/lib/format";
import { normalizeRole } from "@/lib/validation";

const INPUT_DATE_MIN = new Date().toISOString().slice(0, 10);

function MenuItemCard({ item, index }) {
  const [imageFailed, setImageFailed] = useState(false);
  const image = item.image || "";

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.04, 0.2) }}
      className="flex h-full gap-4 rounded-box border border-base-300 bg-base-100 p-4 shadow-sm"
    >
      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-base-200">
        {image && !imageFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt={item.name || "Menu item"}
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-primary/50">
            <Icon name="utensils" className="h-7 w-7" />
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-semibold text-base-content">{item.name || "Menu item"}</h3>
          {item.foodCategory ? (
            <span className="badge badge-secondary badge-sm border-none font-medium">
              {item.foodCategory}
            </span>
          ) : null}
        </div>
        <p className="mt-1 text-sm leading-relaxed text-base-content/65">
          {item.description || "A delicious addition to this package."}
        </p>
      </div>
    </motion.article>
  );
}

function BookingForm({ pkg, open, onClose }) {
  const router = useRouter();
  const [eventType, setEventType] = useState("Wedding");
  const [eventDate, setEventDate] = useState("");
  const [location, setLocation] = useState("");
  const [guests, setGuests] = useState(String(pkg?.minGuests || 10));
  const [instructions, setInstructions] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setEventType("Wedding");
      setEventDate("");
      setLocation("");
      setGuests(String(pkg?.minGuests || 10));
      setInstructions("");
      setError("");
    }
  }, [open, pkg?.minGuests]);

  const guestCount = Number(guests) || 0;
  const perPerson = Number(pkg?.pricePerPerson) || 0;
  const estimatedTotal = guestCount * perPerson;

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!eventType.trim()) {
      setError("Please enter the event type.");
      return;
    }

    if (!eventDate) {
      setError("Please choose an event date.");
      return;
    }

    const selectedDate = new Date(`${eventDate}T00:00:00`);

    if (Number.isNaN(selectedDate.getTime()) || eventDate < INPUT_DATE_MIN) {
      setError("Please choose today or a future date.");
      return;
    }

    if (!location.trim()) {
      setError("Please enter the event location.");
      return;
    }

    if (!Number.isInteger(guestCount) || guestCount < 1) {
      setError("Guests must be a whole number greater than zero.");
      return;
    }

    if (guestCount < Number(pkg.minGuests || 1)) {
      setError(`This package requires at least ${pkg.minGuests} guests.`);
      return;
    }

    setSubmitting(true);

    try {
      await apiFetch("/bookings", {
        method: "POST",
        body: {
          packageId: getEntityId(pkg),
          eventType: eventType.trim(),
          eventDate,
          location: location.trim(),
          guests: guestCount,
          instructions: instructions.trim(),
        },
      });

      toast.success("Booking request sent! Track its status in your dashboard.");
      onClose();
      router.push("/dashboard/customer/bookings");
    } catch (submitError) {
      const message = submitError.message || "Could not create the booking.";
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
      title="Book this package"
      description="Share a few details and the catering manager will respond to your request."
      size="lg"
      closeDisabled={submitting}
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {error ? (
          <div className="rounded-lg border border-error/30 bg-error/10 px-3 py-2 text-sm text-error" role="alert">
            {error}
          </div>
        ) : null}

        <div className="rounded-box border border-base-300 bg-base-200/60 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-base-content/55">
            Selected package
          </p>
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold text-base-content">{pkg.name}</p>
            <p className="text-sm text-base-content/65">
              {formatCurrency(pkg.pricePerPerson)} / person &middot; min {pkg.minGuests} guests
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="booking-event-type" className="mb-1 block text-sm font-medium text-base-content/80">
              Event type
            </label>
            <select
              id="booking-event-type"
              value={eventType}
              onChange={(event) => setEventType(event.target.value)}
              className="select select-primary w-full"
              required
            >
              {["Wedding", "Birthday", "Corporate event", "Anniversary", "Family gathering", "Other"].map(
                (type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ),
              )}
            </select>
          </div>

          <div>
            <label htmlFor="booking-event-date" className="mb-1 block text-sm font-medium text-base-content/80">
              Event date
            </label>
            <input
              id="booking-event-date"
              type="date"
              min={INPUT_DATE_MIN}
              value={eventDate}
              onChange={(event) => setEventDate(event.target.value)}
              className="input input-primary w-full"
              required
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="booking-location" className="mb-1 block text-sm font-medium text-base-content/80">
              Event location
            </label>
            <input
              id="booking-location"
              type="text"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              placeholder="Venue name and address or city"
              className="input input-primary w-full"
              required
            />
          </div>

          <div>
            <label htmlFor="booking-guests" className="mb-1 block text-sm font-medium text-base-content/80">
              Number of guests
            </label>
            <input
              id="booking-guests"
              type="number"
              min={pkg.minGuests || 1}
              step="1"
              value={guests}
              onChange={(event) => setGuests(event.target.value)}
              className="input input-primary w-full"
              required
            />
            <p className="mt-1 text-xs text-base-content/55">
              Minimum {pkg.minGuests || 1} guests for this package.
            </p>
          </div>

          <div className="flex flex-col justify-center rounded-box border border-secondary/40 bg-secondary/10 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-base-content/55">
              Estimated total
            </p>
            <p className="mt-1 text-2xl font-semibold text-primary">
              {formatCurrency(estimatedTotal)}
            </p>
            <p className="mt-1 text-xs text-base-content/55">
              {formatCurrency(perPerson)} &times; {guestCount || 0} guests. Final amount is
              confirmed by the server.
            </p>
          </div>
        </div>

        <div>
          <label htmlFor="booking-instructions" className="mb-1 block text-sm font-medium text-base-content/80">
            Special instructions <span className="font-normal text-base-content/50">(optional)</span>
          </label>
          <textarea
            id="booking-instructions"
            rows={3}
            value={instructions}
            onChange={(event) => setInstructions(event.target.value)}
            placeholder="Dietary needs, serving time, setup notes..."
            className="textarea textarea-primary w-full"
          />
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
          <button type="submit" disabled={submitting} className="btn btn-primary font-medium">
            {submitting ? <span className="loading loading-spinner loading-sm" /> : null}
            {submitting ? "Sending request..." : "Send booking request"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function PackageDetail({ packageId }) {
  const router = useRouter();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const [pkg, setPkg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imageFailed, setImageFailed] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);

  const loadPackage = useCallback(async (signal) => {
    setLoading(true);
    setError("");

    try {
      const response = await apiFetch(`/packages/${packageId}`, {
        auth: false,
        signal,
      });
      const entity = response?.package || response?.data?.package || response?.data || response;
      setPkg(entity);
    } catch (fetchError) {
      if (fetchError?.name === "AbortError") {
        return;
      }

      setPkg(null);
      setError(fetchError.message || "Could not load this package.");
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, [packageId]);

  useEffect(() => {
    const controller = new AbortController();
    loadPackage(controller.signal);
    return () => controller.abort();
  }, [loadPackage]);

  const menuItems = useMemo(
    () => (Array.isArray(pkg?.menuItems) ? pkg.menuItems : []),
    [pkg?.menuItems],
  );

  function handleBookClick() {
    if (!session?.user) {
      toast.info("Please log in to book this package.");
      router.push("/login");
      return;
    }

    const role = normalizeRole(session.user.role);

    if (role !== "customer") {
      toast.error("Only customer accounts can book catering packages.");
      return;
    }

    setBookingOpen(true);
  }

  if (loading) {
    return (
      <main className="flex-1 bg-base-200">
        <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
          <Skeleton className="h-4 w-64" />
          <div className="mt-6 grid gap-8 lg:grid-cols-2">
            <Skeleton className="h-80 w-full rounded-box sm:h-[420px]" />
            <div className="space-y-4 rounded-box border border-base-300 bg-base-100 p-6">
              <Skeleton className="h-6 w-28 rounded-full" />
              <Skeleton className="h-10 w-3/4" />
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-5/6" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (error || !pkg) {
    return (
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-16 sm:px-6">
        <EmptyState
          icon="package"
          title="Package not found"
          description={error || "This catering package may have been removed or hidden."}
          actionLabel="Back to packages"
          actionHref="/packages"
        />
      </main>
    );
  }

  const image = pkg.image || pkg.imageUrl || "";
  const manager = pkg.manager || {};
  const managerName = getManagerName(manager);
  const managerInitials = getInitials(managerName);

  return (
    <main className="flex-1 bg-base-200">
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-10">
        <nav className="flex flex-wrap items-center gap-2 text-sm text-base-content/55" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-primary">
            Home
          </Link>
          <Icon name="chevronRight" className="h-3.5 w-3.5" />
          <Link href="/packages" className="hover:text-primary">
            Packages
          </Link>
          <Icon name="chevronRight" className="h-3.5 w-3.5" />
          <span className="truncate text-base-content/75">{pkg.name}</span>
        </nav>

        <section className="mt-5 grid gap-8 lg:grid-cols-[1.05fr_0.95fr]">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="relative h-72 overflow-hidden rounded-box border border-base-300 bg-base-100 shadow-sm sm:h-[430px]"
          >
            {image && !imageFailed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={image}
                alt={pkg.name || "Catering package"}
                onError={() => setImageFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-base-200 via-base-100 to-secondary/20 text-primary">
                <Icon name="utensils" className="h-16 w-16 opacity-40" />
              </div>
            )}
            <div className="absolute left-4 top-4 flex flex-wrap gap-2">
              <span className="badge badge-secondary border-none font-medium shadow-sm">
                {getCategoryName(pkg.category)}
              </span>
              {pkg.featured ? (
                <span className="badge badge-primary border-none font-medium text-primary-content shadow-sm">
                  Featured
                </span>
              ) : null}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.08 }}
            className="flex flex-col rounded-box border border-base-300 bg-base-100 p-6 shadow-sm sm:p-7"
          >
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={pkg.status || "active"} />
              {pkg.minGuests ? (
                <span className="badge badge-outline border-base-300 text-xs text-base-content/65">
                  Min {pkg.minGuests} guests
                </span>
              ) : null}
            </div>
            <h1 className="mt-4 font-serif text-3xl font-semibold leading-tight tracking-tight text-primary sm:text-4xl">
              {pkg.name || "Catering package"}
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-base-content/70">
              {pkg.description || "A thoughtfully prepared catering package for your event."}
            </p>

            <div className="mt-6 flex items-end justify-between gap-4 rounded-box bg-base-200/70 p-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-base-content/55">
                  Price per person
                </p>
                <p className="mt-1 text-3xl font-semibold text-primary">
                  {formatCurrency(pkg.pricePerPerson)}
                </p>
              </div>
              <div className="text-right text-xs text-base-content/60">
                <p>Minimum guests</p>
                <p className="mt-1 text-lg font-semibold text-base-content">
                  {pkg.minGuests || 1}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleBookClick}
              disabled={sessionPending}
              className="btn btn-primary btn-lg mt-6 w-full font-medium shadow-lg shadow-primary/15"
            >
              {sessionPending ? (
                <span className="loading loading-spinner loading-sm" />
              ) : (
                <Icon name="calendar" className="h-5 w-5" />
              )}
              {sessionPending ? "Checking session..." : "Book This Package"}
            </button>
            {!sessionPending && !session?.user ? (
              <p className="mt-2 text-center text-xs text-base-content/55">
                You will be asked to log in before sending a booking request.
              </p>
            ) : null}

            <div className="mt-6 border-t border-base-300 pt-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-base-content/55">
                Provided by
              </p>
              <div className="mt-3 flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary text-sm font-semibold text-primary-content">
                  {manager.businessImage || manager.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={manager.businessImage || manager.image}
                      alt={managerName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    managerInitials
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-base-content">{managerName}</p>
                  {manager.businessDescription ? (
                    <p className="mt-1 text-sm leading-relaxed text-base-content/65">
                      {manager.businessDescription}
                    </p>
                  ) : null}
                  {manager.address ? (
                    <p className="mt-2 flex items-start gap-1.5 text-xs text-base-content/60">
                      <Icon name="mapPin" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-secondary" />
                      {manager.address}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        <section className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-secondary">
                What is included
              </p>
              <h2 className="mt-1 font-serif text-2xl font-semibold text-primary">
                Menu items
              </h2>
            </div>
            <span className="badge badge-outline border-base-300 text-xs text-base-content/60">
              {menuItems.length} {menuItems.length === 1 ? "item" : "items"}
            </span>
          </div>

          {menuItems.length === 0 ? (
            <div className="mt-5">
              <EmptyState
                icon="utensils"
                title="Menu details are not listed yet"
                description="Ask the catering manager for the full menu when you send your booking request."
              />
            </div>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {menuItems.map((item, index) => (
                <MenuItemCard key={item._id || item.id || `${item.name}-${index}`} item={item} index={index} />
              ))}
            </div>
          )}
        </section>

        {pkg.additionalInfo ? (
          <section className="mt-10 rounded-box border border-base-300 bg-base-100 p-6 shadow-sm sm:p-7">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary/20 text-primary">
                <Icon name="info" className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-serif text-xl font-semibold text-primary">
                  Additional information
                </h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-base-content/70">
                  {pkg.additionalInfo}
                </p>
              </div>
            </div>
          </section>
        ) : null}

        {manager.name || manager.email || manager.phone ? (
          <section className="mt-10 rounded-box border border-base-300 bg-base-100 p-6 shadow-sm sm:p-7">
            <h2 className="font-serif text-2xl font-semibold text-primary">
              Manager contact
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              {manager.name ? (
                <div className="rounded-box bg-base-200/60 p-4">
                  <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-base-content/55">
                    <Icon name="user" className="h-4 w-4 text-secondary" />
                    Contact person
                  </p>
                  <p className="mt-2 text-sm font-medium text-base-content">{manager.name}</p>
                </div>
              ) : null}
              {manager.email ? (
                <div className="rounded-box bg-base-200/60 p-4">
                  <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-base-content/55">
                    <Icon name="mail" className="h-4 w-4 text-secondary" />
                    Email
                  </p>
                  <p className="mt-2 break-all text-sm font-medium text-base-content">{manager.email}</p>
                </div>
              ) : null}
              {manager.phone ? (
                <div className="rounded-box bg-base-200/60 p-4">
                  <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-base-content/55">
                    <Icon name="phone" className="h-4 w-4 text-secondary" />
                    Phone
                  </p>
                  <p className="mt-2 text-sm font-medium text-base-content">{manager.phone}</p>
                </div>
              ) : null}
            </div>
          </section>
        ) : null}

        <div className="mt-10 rounded-box border border-base-300 bg-base-100 p-5 text-xs leading-relaxed text-base-content/55">
          Last updated: {formatDate(pkg.updatedAt || pkg.createdAt)}. Estimated totals in the
          booking form are for planning only; the final amount is calculated by the server.
        </div>
      </div>

      <BookingForm pkg={pkg} open={bookingOpen} onClose={() => setBookingOpen(false)} />
    </main>
  );
}
