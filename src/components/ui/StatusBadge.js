import { getStatusTone, titleCase } from "@/lib/format";

const TONE_CLASSES = {
  success: "badge-success",
  warning: "badge-warning",
  info: "badge-info",
  error: "badge-error",
  neutral: "badge-neutral",
};

export default function StatusBadge({ status, className = "" }) {
  const tone = getStatusTone(status);

  return (
    <span
      className={`badge ${TONE_CLASSES[tone] || TONE_CLASSES.neutral} border-none font-medium ${className}`}
    >
      {titleCase(status)}
    </span>
  );
}
