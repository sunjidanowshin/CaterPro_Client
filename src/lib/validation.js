export const ROLES = ["customer", "manager", "admin"];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateName(name) {
  if (typeof name !== "string" || name.trim().length < 2) {
    return "Please enter your full name.";
  }
  return "";
}

export function validateEmail(email) {
  if (typeof email !== "string" || !EMAIL_PATTERN.test(email.trim())) {
    return "Please enter a valid email address.";
  }
  return "";
}

export function validatePhotoUrl(value) {
  if (value === undefined || value === null || value === "") {
    return "";
  }

  if (typeof value !== "string") {
    return "Enter a valid photo URL.";
  }

  if (!value.trim()) {
    return "";
  }

  try {
    const url = new URL(value.trim());
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return "Photo URL must start with http:// or https://.";
    }
  } catch {
    return "Enter a valid photo URL.";
  }

  return "";
}

export function validatePassword(password) {
  if (typeof password !== "string" || password.length < 6) {
    return "Password must be at least 6 characters long.";
  }
  if (!/[A-Z]/.test(password)) {
    return "Password must include at least one uppercase letter.";
  }
  if (!/[a-z]/.test(password)) {
    return "Password must include at least one lowercase letter.";
  }
  return "";
}

export function normalizeRole(role) {
  return ROLES.includes(role) ? role : "customer";
}

export function getDashboardPath(role) {
  switch (normalizeRole(role)) {
    case "admin":
      return "/dashboard/admin";
    case "manager":
      return "/dashboard/manager";
    default:
      return "/dashboard/customer";
  }
}

export function getRoleLabel(role) {
  switch (normalizeRole(role)) {
    case "admin":
      return "Admin";
    case "manager":
      return "Catering Manager";
    default:
      return "Customer";
  }
}
