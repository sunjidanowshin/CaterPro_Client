import Icon from "@/components/ui/Icon";

const ACCENTS = {
  primary: "bg-primary/10 text-primary",
  secondary: "bg-secondary/20 text-accent",
  success: "bg-success/10 text-success",
  warning: "bg-warning/20 text-accent",
  info: "bg-info/10 text-info",
  error: "bg-error/10 text-error",
};

export default function StatCard({
  label,
  value,
  hint,
  icon = "sparkles",
  accent = "primary",
}) {
  return (
    <div className="h-full rounded-box border border-base-300 bg-base-100 p-5 shadow-sm">
      <div
        className={`flex h-10 w-10 items-center justify-center rounded-lg ${ACCENTS[accent] || ACCENTS.primary}`}
      >
        <Icon name={icon} className="h-5 w-5" />
      </div>
      <p className="mt-4 text-2xl font-semibold tracking-tight text-base-content">
        {value}
      </p>
      <p className="mt-1 text-sm font-medium text-base-content/75">{label}</p>
      {hint ? <p className="mt-1 text-xs text-base-content/55">{hint}</p> : null}
    </div>
  );
}
