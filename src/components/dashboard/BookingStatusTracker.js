import Icon from "@/components/ui/Icon";
import { getBookingStatusStep, titleCase } from "@/lib/format";

const STEPS = [
  { label: "Requested", icon: "clock" },
  { label: "Confirmed", icon: "check" },
  { label: "Preparation", icon: "utensils" },
  { label: "Event day", icon: "truck" },
  { label: "Completed", icon: "sparkles" },
];

export default function BookingStatusTracker({ status, currentStatus }) {
  // currentStatus is accepted from some callers for clarity; status is canonical.
  const effectiveStatus = status || currentStatus;
  const normalized = String(effectiveStatus || "").toLowerCase();

  if (["rejected", "cancelled"].includes(normalized)) {
    return (
      <div className="rounded-box border border-error/30 bg-error/10 p-4">
        <p className="flex items-center gap-2 text-sm font-semibold text-error">
          <Icon name="alert" className="h-4 w-4" />
          {normalized === "rejected"
            ? "This booking request was declined."
            : "This booking has been cancelled."}
        </p>
      </div>
    );
  }

  const activeStep = getBookingStatusStep(normalized);

  return (
    <ol className="grid grid-cols-5 gap-2">
      {STEPS.map((step, index) => {
        const done = index < activeStep;
        const current = index === activeStep;

        return (
          <li key={step.label} className="flex flex-col items-center text-center">
            <div className="flex w-full items-center">
              <span
                className={`hidden h-0.5 flex-1 sm:block ${
                  index === 0 ? "opacity-0" : done || current ? "bg-primary" : "bg-base-300"
                }`}
              />
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs ${
                  done
                    ? "border-primary bg-primary text-primary-content"
                    : current
                      ? "border-secondary bg-secondary text-secondary-content"
                      : "border-base-300 bg-base-100 text-base-content/40"
                }`}
              >
                {done ? <Icon name="check" className="h-4 w-4" /> : <Icon name={step.icon} className="h-4 w-4" />}
              </span>
              <span
                className={`hidden h-0.5 flex-1 sm:block ${
                  index === STEPS.length - 1
                    ? "opacity-0"
                    : done
                      ? "bg-primary"
                      : "bg-base-300"
                }`}
              />
            </div>
            <span
              className={`mt-1.5 text-[0.68rem] font-medium leading-tight ${
                current ? "text-primary" : "text-base-content/55"
              }`}
            >
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
