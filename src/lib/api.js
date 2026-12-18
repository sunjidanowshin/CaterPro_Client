"use client";

import { authClient } from "@/lib/auth-client";

export const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message, status = 0, details = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

async function getAuthToken() {
  try {
    const { data } = await authClient.token();
    return data?.token || null;
  } catch {
    return null;
  }
}

export async function apiFetch(path, options = {}) {
  const {
    method = "GET",
    body,
    headers,
    auth = true,
    signal,
    cache = "no-store",
  } = options;

  if (!API_BASE) {
    throw new ApiError(
      "The API URL is not configured. Set NEXT_PUBLIC_API_URL in your environment.",
    );
  }

  const requestHeaders = new Headers(headers || {});
  const isFormData =
    typeof FormData !== "undefined" && body instanceof FormData;

  if (body !== undefined && body !== null && !isFormData) {
    requestHeaders.set("Content-Type", "application/json");
  }

  if (auth) {
    const token = await getAuthToken();

    if (token) {
      requestHeaders.set("Authorization", `Bearer ${token}`);
    }
  }

  let response;

  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: requestHeaders,
      body:
        body === undefined || body === null
          ? undefined
          : isFormData
            ? body
            : JSON.stringify(body),
      signal,
      cache,
    });
  } catch (error) {
    if (error?.name === "AbortError") {
      throw error;
    }

    throw new ApiError(
      "Unable to reach the server. Please check your connection and try again.",
    );
  }

  const contentType = response.headers.get("content-type") || "";
  let payload = null;

  if (contentType.includes("application/json")) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  } else {
    const text = await response.text();
    payload = text ? { message: text } : null;
  }

  if (!response.ok) {
    const fallback =
      response.status === 401
        ? "Please log in to continue."
        : response.status === 403
          ? "You do not have permission to do that."
          : response.status === 404
            ? "The requested item could not be found."
            : "Something went wrong. Please try again.";

    throw new ApiError(
      payload?.message || payload?.error || fallback,
      response.status,
      payload,
    );
  }

  return payload;
}

export function buildQuery(params = {}) {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") {
      return;
    }

    searchParams.set(key, String(value));
  });

  const query = searchParams.toString();
  return query ? `?${query}` : "";
}
