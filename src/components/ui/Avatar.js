"use client";

import { useState } from "react";
import { getInitials } from "@/lib/format";

const SIZES = {
  xs: "h-7 w-7 text-[10px]",
  sm: "h-9 w-9 text-xs",
  md: "h-11 w-11 text-sm",
  lg: "h-16 w-16 text-base",
  xl: "h-24 w-24 text-xl",
};

export default function Avatar({ user, size = "md", className = "" }) {
  const [failedSrc, setFailedSrc] = useState("");
  const image = user?.image || "";
  const showImage = Boolean(image) && failedSrc !== image;

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary font-semibold text-primary-content ${
        SIZES[size] || SIZES.md
      } ${className}`}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image}
          alt={user?.name || user?.businessName || "Account avatar"}
          loading="lazy"
          onError={() => setFailedSrc(image)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-hidden="true">
          {getInitials(user?.name || user?.businessName)}
        </span>
      )}
    </div>
  );
}
