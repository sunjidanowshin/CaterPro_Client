"use client";

import { useState } from "react";
import Icon from "@/components/ui/Icon";

export default function SmartImage({
  src,
  alt = "",
  className = "h-full w-full object-cover",
  fallbackClassName = "flex h-full w-full items-center justify-center bg-gradient-to-br from-base-200 via-base-100 to-secondary/20 text-primary/50",
  icon = "utensils",
  iconClassName = "h-10 w-10",
  loading = "lazy",
  ...props
}) {
  const [failedSrc, setFailedSrc] = useState("");

  if (!src || failedSrc === src) {
    return (
      <div className={fallbackClassName} aria-label={alt || "Image unavailable"}>
        <Icon name={icon} className={iconClassName} />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading={loading}
      onError={() => setFailedSrc(src)}
      className={className}
      {...props}
    />
  );
}
