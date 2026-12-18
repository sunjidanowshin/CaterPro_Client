"use client";

import Modal from "@/components/ui/Modal";
import Icon from "@/components/ui/Icon";
import { formatCurrency, formatDate, getBookingManagerName, getBookingPackageName } from "@/lib/format";

function InfoBlock({ label, children }) {
  return (
    <div className="rounded-box bg-base-200/60 p-3">
      <p className="text-[0.68rem] font-semibold uppercase tracking-wide text-base-content/50">
        {label}
      </p>
      <div className="mt-1 text-sm font-medium text-base-content">{children}</div>
    </div>
  );
}

export default function BookingDetailModal({ booking, onClose, footer }) {
  if (!booking) {
    return null;
  }

  const menuItems = Array.isArray(booking.packageMenuItems) ? booking.packageMenuItems : [];
  const packageName = getBookingPackageName(booking);
  const managerName = getBookingManagerName(booking);

  return (
    <Modal
      open
      onClose={onClose}
      title={packageName}
      description={`Requested ${formatDate(booking.createdAt)} by ${booking.customerName || "a customer"}`}
      size="lg"
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="badge badge-outline border-base-300 text-xs font-medium">
            Booking: {String(booking.status || "pending").replace(/_/g, " ")}
          </span>
          <span className="badge badge-outline border-base-300 text-xs font-medium">
            Payment: {String(booking.paymentStatus || "pending").replace(/_/g, " ")}
          </span>
          {booking.eventType ? (
            <span className="badge badge-secondary border-none text-xs font-medium">
              {booking.eventType}
            </span>
          ) : null}
        </div>

        <section>
          <h3 className="font-serif text-lg font-semibold text-base-content">Customer & event</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <InfoBlock label="Customer">{booking.customerName || "Not provided"}</InfoBlock>
            <InfoBlock label="Email">{booking.customerEmail || "Not provided"}</InfoBlock>
            <InfoBlock label="Event date">{formatDate(booking.eventDate)}</InfoBlock>
            <InfoBlock label="Guests">{booking.guests || 0} guests</InfoBlock>
            <InfoBlock label="Location">{booking.location || "Not set"}</InfoBlock>
            <InfoBlock label="Total booking amount">{formatCurrency(booking.totalAmount)}</InfoBlock>
            <div className="sm:col-span-2">
              <InfoBlock label="Special instructions">
                <span className="whitespace-pre-line font-normal text-base-content/75">
                  {booking.instructions || "No special instructions provided."}
                </span>
              </InfoBlock>
            </div>
          </div>
        </section>

        <section>
          <h3 className="font-serif text-lg font-semibold text-base-content">Package snapshot</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <InfoBlock label="Package">{packageName}</InfoBlock>
            <InfoBlock label="Category">{booking.packageCategory || "Uncategorized"}</InfoBlock>
            <InfoBlock label="Price per person">
              {formatCurrency(booking.packagePricePerPerson)}
            </InfoBlock>
            <InfoBlock label="Minimum guests">{booking.packageMinGuests || "Not set"}</InfoBlock>
            <div className="sm:col-span-2">
              <InfoBlock label="Catering partner">
                <span>{managerName}</span>
                {booking.managerName && booking.managerName !== managerName ? (
                  <span className="mt-0.5 block text-xs font-normal text-base-content/60">
                    Manager: {booking.managerName}
                  </span>
                ) : null}
              </InfoBlock>
            </div>
            {booking.packageDescription ? (
              <div className="sm:col-span-2">
                <InfoBlock label="Package description">
                  <span className="font-normal text-base-content/75">
                    {booking.packageDescription}
                  </span>
                </InfoBlock>
              </div>
            ) : null}
          </div>
        </section>

        <section>
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-serif text-lg font-semibold text-base-content">Included menu items</h3>
            <span className="badge badge-outline border-base-300 text-xs text-base-content/60">
              {menuItems.length} {menuItems.length === 1 ? "item" : "items"}
            </span>
          </div>
          {menuItems.length === 0 ? (
            <p className="mt-3 rounded-box border border-dashed border-base-300 bg-base-200/40 p-4 text-sm text-base-content/60">
              No menu items were saved with this package snapshot.
            </p>
          ) : (
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {menuItems.map((item, index) => (
                <li
                  key={`${item.name || "item"}-${index}`}
                  className="flex h-full gap-3 rounded-box border border-base-300 bg-base-100 p-3"
                >
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-base-200">
                    {item.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.image}
                        alt={item.name || "Menu item"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-primary/50">
                        <Icon name="utensils" className="h-5 w-5" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-sm font-semibold text-base-content">
                        {item.name || "Menu item"}
                      </p>
                      {item.foodCategory ? (
                        <span className="badge badge-secondary badge-xs border-none font-medium">
                          {item.foodCategory}
                        </span>
                      ) : null}
                    </div>
                    {item.description ? (
                      <p className="mt-1 text-xs leading-relaxed text-base-content/65">
                        {item.description}
                      </p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {footer ? (
          <div className="flex flex-col-reverse gap-2 border-t border-base-300 pt-4 sm:flex-row sm:justify-end">
            {footer}
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
