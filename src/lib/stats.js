function asNumber(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : 0;
}

function toArray(value) {
  if (Array.isArray(value)) {
    return value;
  }

  if (value && typeof value === "object") {
    if (Array.isArray(value.items)) {
      return value.items;
    }

    if (Array.isArray(value.data)) {
      return value.data;
    }
  }

  return [];
}

export function getStats(response) {
  if (!response || typeof response !== "object") {
    return {};
  }

  if (response.stats && typeof response.stats === "object" && !Array.isArray(response.stats)) {
    return response.stats;
  }

  if (
    response.data?.stats &&
    typeof response.data.stats === "object" &&
    !Array.isArray(response.data.stats)
  ) {
    return response.data.stats;
  }

  if (response.data && typeof response.data === "object" && !Array.isArray(response.data)) {
    return response.data;
  }

  return response;
}

export function pickNumber(source, keys, fallback = 0) {
  if (!source || typeof source !== "object") {
    return fallback;
  }

  for (const key of keys) {
    const value = source[key];

    if (value === undefined || value === null || value === "") {
      continue;
    }

    if (Array.isArray(value)) {
      return value.length;
    }

    const numeric = Number(value);

    if (Number.isFinite(numeric)) {
      return numeric;
    }
  }

  return fallback;
}

export function normalizeMonthlyRevenue(data) {
  return toArray(data)
    .map((item) => ({
      month: String(item.month ?? item.label ?? item._id ?? item.name ?? "").trim(),
      revenue: asNumber(item.revenue ?? item.totalRevenue ?? item.total ?? item.amount),
    }))
    .filter((item) => item.month);
}

export function normalizeStatusDistribution(data) {
  return toArray(data)
    .map((item) => ({
      status: String(item.status ?? item._id ?? item.name ?? item.label ?? "unknown").trim(),
      count: asNumber(item.count ?? item.total ?? item.value),
    }))
    .filter((item) => item.status);
}

export function normalizePopularPackages(data) {
  return toArray(data)
    .map((item) => ({
      name: String(
        item.name ?? item.packageName ?? item.title ?? item._id ?? "Catering package",
      ).trim(),
      count: asNumber(item.count ?? item.bookings ?? item.total ?? item.value),
    }))
    .filter((item) => item.name);
}

export function normalizeBookingsPerManager(data) {
  return toArray(data)
    .map((item) => ({
      manager: String(
        item.manager ??
          item.managerName ??
          item.businessName ??
          item.name ??
          item._id ??
          "CaterPro partner",
      ).trim(),
      count: asNumber(item.count ?? item.bookings ?? item.total ?? item.value),
    }))
    .filter((item) => item.manager);
}

export function getAwaitingPaymentList(stats) {
  const raw =
    stats?.awaitingPayment ??
    stats?.awaitingPaymentBookings ??
    stats?.awaitingPayments ??
    stats?.bookingsAwaitingPayment;
  return toArray(raw);
}

export function deriveStatusDistribution(bookings) {
  const counts = new Map();

  for (const booking of bookings || []) {
    const status = booking?.status || "unknown";
    counts.set(status, (counts.get(status) || 0) + 1);
  }

  return Array.from(counts, ([status, count]) => ({ status, count }));
}

export function derivePopularPackages(bookings) {
  const counts = new Map();

  for (const booking of bookings || []) {
    const name =
      booking?.packageName || booking?.package?.name || "Catering package";
    counts.set(name, (counts.get(name) || 0) + 1);
  }

  return Array.from(counts, ([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
}

export function deriveBookingsPerManager(bookings) {
  const counts = new Map();

  for (const booking of bookings || []) {
    const manager =
      booking?.businessName ||
      booking?.managerName ||
      booking?.manager?.businessName ||
      booking?.manager?.name ||
      "CaterPro partner";
    counts.set(manager, (counts.get(manager) || 0) + 1);
  }

  return Array.from(counts, ([manager, count]) => ({ manager, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);
}

export function deriveMonthlyRevenue(bookings) {
  const buckets = new Map();

  for (const booking of bookings || []) {
    if (booking?.paymentStatus !== "paid") {
      continue;
    }

    const date = new Date(booking.paidAt || booking.updatedAt || booking.createdAt);
    if (Number.isNaN(date.getTime())) {
      continue;
    }

    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const entry = buckets.get(key) || {
      month: date.toLocaleDateString("en-US", { month: "short", year: "numeric" }),
      revenue: 0,
    };
    entry.revenue += asNumber(booking.totalAmount);
    buckets.set(key, entry);
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, value]) => value);
}

export function deriveAwaitingPayment(bookings) {
  return (bookings || []).filter(
    (booking) => booking?.status === "completed" && booking?.paymentStatus !== "paid",
  );
}
