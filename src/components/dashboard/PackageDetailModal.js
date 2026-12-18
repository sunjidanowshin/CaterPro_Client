"use client";

import Modal from "@/components/ui/Modal";
import Icon from "@/components/ui/Icon";
import StatusBadge from "@/components/ui/StatusBadge";
import { formatCurrency, formatDate, getCategoryName, getManagerName } from "@/lib/format";

export default function PackageDetailModal({ pkg, onClose, footer }) {
  if (!pkg) {
    return null;
  }

  const menuItems = Array.isArray(pkg.menuItems) ? pkg.menuItems : [];
  const image = pkg.image || pkg.imageUrl || "";
  const managerLabel = pkg.businessName || pkg.managerName || getManagerName(pkg.manager);

  return (
    <Modal
      open
      onClose={onClose}
      title={pkg.name || "Package details"}
      description={pkg.businessName || pkg.managerName || "Catering package"}
      size="lg"
    >
      <div className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-[0.9fr_1.1fr]">
          <div className="h-52 overflow-hidden rounded-box border border-base-300 bg-base-200">
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={image}
                alt={pkg.name || "Catering package"}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-base-200 to-secondary/20 text-primary">
                <Icon name="utensils" className="h-12 w-12 opacity-50" />
              </div>
            )}
          </div>

          <div className="flex flex-col">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={pkg.status || "available"} />
              {pkg.featured ? (
                <span className="badge badge-primary border-none text-xs font-medium text-primary-content">
                  Featured
                </span>
              ) : null}
              <span className="badge badge-secondary border-none text-xs font-medium">
                {getCategoryName(pkg.category)}
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-base-content/70">
              {pkg.description || "No description provided."}
            </p>
            <div className="mt-auto grid gap-3 pt-4 sm:grid-cols-2">
              <div className="rounded-box bg-base-200/60 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-base-content/50">
                  Price per person
                </p>
                <p className="mt-1 text-lg font-semibold text-primary">
                  {formatCurrency(pkg.pricePerPerson)}
                </p>
              </div>
              <div className="rounded-box bg-base-200/60 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-base-content/50">
                  Minimum guests
                </p>
                <p className="mt-1 text-lg font-semibold text-base-content">{pkg.minGuests || 1}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-box bg-base-200/60 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-base-content/50">
              Catering partner
            </p>
            <p className="mt-1 text-sm font-medium text-base-content">{managerLabel}</p>
            {pkg.managerName && pkg.managerName !== managerLabel ? (
              <p className="mt-0.5 text-xs text-base-content/60">Manager: {pkg.managerName}</p>
            ) : null}
          </div>
          <div className="rounded-box bg-base-200/60 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-base-content/50">
              Last updated
            </p>
            <p className="mt-1 text-sm font-medium text-base-content">
              {formatDate(pkg.updatedAt || pkg.createdAt)}
            </p>
          </div>
          {pkg.additionalInfo ? (
            <div className="rounded-box bg-base-200/60 p-3 sm:col-span-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-base-content/50">
                Additional information
              </p>
              <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-base-content/75">
                {pkg.additionalInfo}
              </p>
            </div>
          ) : null}
        </div>

        <section>
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-serif text-lg font-semibold text-base-content">Included menu items</h3>
            <span className="badge badge-outline border-base-300 text-xs text-base-content/60">
              {menuItems.length} {menuItems.length === 1 ? "item" : "items"}
            </span>
          </div>
          {menuItems.length === 0 ? (
            <p className="mt-3 rounded-box border border-dashed border-base-300 bg-base-200/40 p-4 text-sm text-base-content/60">
              No menu items have been added to this package yet.
            </p>
          ) : (
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {menuItems.map((item, index) => (
                <li
                  key={`${item.name || "item"}-${index}`}
                  className="flex h-full gap-3 rounded-box border border-base-300 bg-base-100 p-3"
                >
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-base-200">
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
