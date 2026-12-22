export function getItems(response) {
  if (Array.isArray(response)) {
    return response;
  }

  if (!response || typeof response !== "object") {
    return [];
  }

  const candidates = [
    response.items,
    response.data,
    response.data?.items,
    response.categories,
    response.packages,
    response.users,
    response.bookings,
    response.reviews,
    response.data?.reviews,
    response.reports,
    response.data?.reports,
    response.messages,
    response.data?.messages,
    response.requests,
    response.partnerRequests,
    response.data?.partnerRequests,
    response.managers,
    response.data?.managers,
    response.results,
    response.payments,
    response.data?.payments,
    response.transactions,
    response.data?.transactions,
    response.notifications,
    response.data?.notifications,
    response.awaitingPayment,
    response.data?.awaitingPayment,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      return candidate;
    }
  }

  return [];
}

export function getEntity(response, key) {
  if (!response) {
    return null;
  }

  if (key && response[key]) {
    return response[key];
  }

  if (response.data?.[key]) {
    return response.data[key];
  }

  return response.data || response;
}

export const CURRENCY_SYMBOL = "৳";

export function formatCurrency(value) {
  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return `${CURRENCY_SYMBOL}0`;
  }

  const formatted = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(Math.abs(amount));

  return `${amount < 0 ? "-" : ""}${CURRENCY_SYMBOL}${formatted}`;
}

export function formatDate(value, options = {}) {
  if (!value) {
    return "Not set";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not set";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...options,
  }).format(date);
}

export function formatDateTime(value) {
  if (!value) {
    return "Not set";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not set";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function formatDateInput(value) {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toISOString().slice(0, 10);
}

export function getInitials(name) {
  if (!name) {
    return "CP";
  }

  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return "CP";
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function titleCase(value) {
  if (!value) {
    return "Unknown";
  }

  return String(value)
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

export function getStatusTone(status) {
  switch (status) {
    case "accepted":
    case "confirmed":
    case "active":
    case "available":
    case "published":
    case "paid":
    case "completed":
    case "resolved":
    case "approved":
    case "succeeded":
    case "success":
      return "success";
    case "pending":
    case "open":
    case "pending_payment":
    case "preparation":
    case "draft":
    case "flagged":
    case "unpaid":
      return "warning";
    case "in_progress":
    case "upcoming":
    case "reviewed":
    case "processing":
      return "info";
    case "refunded":
    case "dismissed":
      return "neutral";
    case "rejected":
    case "cancelled":
    case "inactive":
    case "blocked":
    case "hidden":
    case "failed":
      return "error";
    default:
      return "neutral";
  }
}

export function canCancelBooking(booking) {
  return booking?.status === "pending";
}

export function getBookingPackageName(booking) {
  if (!booking) {
    return "Catering package";
  }

  if (booking.packageName) {
    return booking.packageName;
  }

  if (booking.package && typeof booking.package === "object") {
    return booking.package.name || "Catering package";
  }

  return "Catering package";
}

export function getBookingManagerName(booking) {
  if (!booking) {
    return "CaterPro partner";
  }

  if (booking.businessName) {
    return booking.businessName;
  }

  if (booking.managerName) {
    return booking.managerName;
  }

  if (booking.manager && typeof booking.manager === "object") {
    return getManagerName(booking.manager);
  }

  return "CaterPro partner";
}

export function getBookingStatusStep(status) {
  switch (status) {
    case "pending":
      return 0;
    case "accepted":
    case "confirmed":
      return 1;
    case "preparation":
      return 2;
    case "in_progress":
      return 3;
    case "completed":
      return 4;
    default:
      return 0;
  }
}

export function getCategoryName(category) {
  if (!category) {
    return "Uncategorized";
  }

  if (typeof category === "string") {
    return category;
  }

  return category.name || category.title || "Uncategorized";
}

export function getCategoryId(category) {
  if (!category) {
    return "";
  }

  if (typeof category === "string") {
    return category;
  }

  return category._id || category.id || "";
}

function readImageValue(value) {
  if (typeof value === "string") {
    return value.trim();
  }

  if (value && typeof value === "object") {
    return readImageValue(
      value.url || value.src || value.secure_url || value.path || value.image,
    );
  }

  return "";
}

export function getCategoryImage(category) {
  if (!category || typeof category === "string") {
    return "";
  }

  return readImageValue(
    category.image ||
      category.imageUrl ||
      category.photo ||
      category.coverImage ||
      category.thumbnail,
  );
}

export function getPackageImage(pkg) {
  if (!pkg) {
    return "";
  }

  const ownImage = readImageValue(
    pkg.image ||
      pkg.imageUrl ||
      pkg.photo ||
      pkg.coverImage ||
      pkg.thumbnail ||
      pkg.picture,
  );

  if (ownImage) {
    return ownImage;
  }

  return (
    readImageValue(pkg.categoryImage || pkg.categoryImageUrl) ||
    getCategoryImage(pkg.category)
  );
}

export function getEntityId(entity) {
  return entity?._id || entity?.id || "";
}

export function getManagerName(manager) {
  if (!manager) {
    return "CaterPro partner";
  }

  if (typeof manager === "string") {
    return "CaterPro partner";
  }

  return manager.businessName || manager.name || "CaterPro partner";
}

export function truncate(value, length = 140) {
  if (!value) {
    return "";
  }

  if (value.length <= length) {
    return value;
  }

  return `${value.slice(0, length).trim()}...`;
}

export function getRatingValue(entity) {
  const value =
    entity?.avgRating ??
    entity?.averageRating ??
    entity?.ratingAverage ??
    entity?.rating ??
    0;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : 0;
}

export function getReviewCount(entity) {
  const value =
    entity?.reviewCount ??
    entity?.reviewsCount ??
    entity?.totalReviews ??
    entity?.ratingCount ??
    0;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : 0;
}

export function extractReview(response) {
  if (!response || typeof response !== "object") {
    return null;
  }

  const candidate =
    response.review ??
    response.data?.review ??
    (response.data && !Array.isArray(response.data) ? response.data : null) ??
    response;

  if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
    return null;
  }

  if (
    candidate.rating === undefined &&
    candidate.comment === undefined &&
    candidate._id === undefined &&
    candidate.id === undefined
  ) {
    return null;
  }

  return candidate;
}

export function getBookingFlagged(booking) {
  return Boolean(booking?.flagged ?? booking?.isFlagged);
}
