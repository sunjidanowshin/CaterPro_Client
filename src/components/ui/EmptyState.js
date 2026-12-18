import Link from "next/link";
import Icon from "@/components/ui/Icon";

export default function EmptyState({
  icon = "package",
  title = "Nothing here yet",
  description = "New items will appear here when they are available.",
  actionLabel,
  actionHref,
  onAction,
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-box border border-dashed border-base-300 bg-base-100 px-6 py-12 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-secondary/15 text-primary">
        <Icon name={icon} className="h-7 w-7" />
      </div>
      <h3 className="mt-4 font-serif text-xl font-semibold text-base-content">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-base-content/65">
        {description}
      </p>
      {actionLabel && actionHref ? (
        <Link href={actionHref} className="btn btn-primary btn-sm mt-5 font-medium">
          {actionLabel}
        </Link>
      ) : null}
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="btn btn-primary btn-sm mt-5 font-medium"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}
