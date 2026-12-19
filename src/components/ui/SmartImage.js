"use client";

import { useState } from "react";
import Icon from "@/components/ui/Icon";

function normalizeSrc(value) {
  return typeof value === "string" ? value.trim() : "";
}

export default function SmartImage({
  src,
  fallbackSrc = "",
  alt = "",
  className = "h-full w-full object-cover",
  fallbackClassName = "flex h-full w-full items-center justify-center bg-gradient-to-br from-base-200 via-base-100 to-secondary/20 text-primary/50",
  icon = "utensils",
  iconClassName = "h-10 w-10",
  loading = "lazy",
  ...props
}) {
  const [failedSrcs, setFailedSrcs] = useState([]);
  const candidates = [normalizeSrc(src), normalizeSrc(fallbackSrc)].filter(
    (candidate, index, list) => candidate && list.indexOf(candidate) === index,
  );
  const activeSrc = candidates.find((candidate) => !failedSrcs.includes(candidate));

  if (!activeSrc) {
    return (
      <div className={fallbackClassName} aria-label={alt || "Image unavailable"}>
        <Icon name={icon} className={iconClassName} />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={activeSrc}
      alt={alt}
      loading={loading}
      onError={() =>
        setFailedSrcs((current) =>
          current.includes(activeSrc) ? current : [...current, activeSrc],
        )
      }
      className={className}
      {...props}
    />
  );
}
