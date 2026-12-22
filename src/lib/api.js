"use client";

import { authClient } from "@/lib/auth-client";

export const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

const TOKEN_REFRESH_BUFFER_MS = 2 * 60 * 1000;
const LOGIN_PATH = "/login";

let cachedToken = null;
let cachedTokenExpiresAt = 0;
let tokenRequest = null;
let lastTokenError = null;
let redirectingToLogin = false;

export class ApiError extends Error {
  constructor(message, status = 0, details = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export function clearAuthTokenCache() {
  cachedToken = null;
  cachedTokenExpiresAt = 0;
  tokenRequest = null;
  lastTokenError = null;
}

function getTokenExpiry(token) {
  try {
    const payload = String(token).split(".")[1];

    if (!payload) {
      return 0;
    }

    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      "=",
    );
    const decoded = JSON.parse(atob(padded));
    const expiry = Number(decoded?.exp);

    return Number.isFinite(expiry) ? expiry * 1000 : 0;
  } catch {
    return 0;
  }
}

async function requestFreshToken() {
  lastTokenError = null;

  try {
    const result = await authClient.token();
    const token = result?.data?.token || null;
    const error = result?.error || null;

    if (!token) {
      cachedToken = null;
      cachedTokenExpiresAt = 0;
      lastTokenError = error;
      return null;
    }

    cachedToken = token;
    cachedTokenExpiresAt = getTokenExpiry(token);

    return token;
  } catch (error) {
    cachedToken = null;
    cachedTokenExpiresAt = 0;
    lastTokenError = {
      status: Number(error?.status) || 0,
      message: error?.message || "Could not get an auth token.",
    };
    return null;
  }
}

async function getAuthToken(forceRefresh = false) {
  const now = Date.now();
  const hasFreshToken =
    Boolean(cachedToken) &&
    cachedTokenExpiresAt - now > TOKEN_REFRESH_BUFFER_MS;

  if (!forceRefresh && hasFreshToken) {
    return cachedToken;
  }

  if (forceRefresh) {
    cachedToken = null;
    cachedTokenExpiresAt = 0;
  }

  if (!tokenRequest) {
    tokenRequest = requestFreshToken().finally(() => {
      tokenRequest = null;
    });
  }

  return tokenRequest;
}

async function signOutAndRedirect() {
  if (redirectingToLogin) {
    return;
  }

  redirectingToLogin = true;
  clearAuthTokenCache();

  try {
    await authClient.signOut();
  } catch {
    // Ignore sign-out failures and still send the user to the login page.
  }

  if (typeof window === "undefined") {
    return;
  }

  if (window.location.pathname === LOGIN_PATH) {
    redirectingToLogin = false;
    return;
  }

  const origin = window.location.origin || "http://localhost";
  window.location.assign(new URL(LOGIN_PATH, origin).toString());
}

async function performFetch(url, options) {
  try {
    return await fetch(url, options);
  } catch (error) {
    if (error?.name === "AbortError") {
      throw error;
    }

    throw new ApiError(
      "Unable to reach the server. Please check your connection and try again.",
      0,
    );
  }
}

async function readResponsePayload(response) {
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

  return payload;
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
  const requestBody =
    body === undefined || body === null
      ? undefined
      : isFormData
        ? body
        : JSON.stringify(body);

  if (requestBody !== undefined && !isFormData) {
    requestHeaders.set("Content-Type", "application/json");
  }

  if (auth) {
    const token = await getAuthToken();

    if (token) {
      requestHeaders.set("Authorization", `Bearer ${token}`);
    }
  }

  const url = `${API_BASE}${path}`;
  const fetchOptions = {
    method,
    headers: requestHeaders,
    body: requestBody,
    signal,
    cache,
  };

  let response = await performFetch(url, fetchOptions);

  if (response.status === 401 && auth) {
    if (response.body?.cancel) {
      response.body.cancel().catch(() => {});
    }

    const refreshedToken = await getAuthToken(true);

    if (refreshedToken) {
      requestHeaders.set("Authorization", `Bearer ${refreshedToken}`);
    } else {
      requestHeaders.delete("Authorization");
    }

    response = await performFetch(url, fetchOptions);

    if (response.status === 401) {
      const tokenFailureStatus = Number(lastTokenError?.status) || 0;
      const tokenFetchFailedTransiently =
        lastTokenError !== null &&
        (tokenFailureStatus === 0 || tokenFailureStatus >= 500);

      if (!tokenFetchFailedTransiently) {
        await signOutAndRedirect();
      }
    }
  }

  const payload = await readResponsePayload(response);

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
