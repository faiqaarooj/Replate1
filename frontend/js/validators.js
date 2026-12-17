/**
 * RePlate Input Validation & Safe Redirect Utilities
 * Enforces accessible inline error states and strictly validates URL redirect
 * parameters against an explicit local page allowlist (prevents open redirects).
 */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const LISTING_ID_PATTERN = /^[a-z0-9-]{1,32}$/i;

/* Strict allowlist of local relative pages allowed in `next` redirect param */
const ALLOWED_NEXT_PAGES = new Set([
  "explore.html",
  "index.html",
  "vendor-dashboard.html",
  "my-reservations.html",
  "admin-dashboard.html"
]);

/* Public registration roles allowed (Admin is strictly forbidden per PRD FR-AUTH-04) */
const ALLOWED_PUBLIC_ROLES = new Set(["customer", "vendor"]);

export function validateEmail(value) {
  const trimmed = String(value || "").trim();
  if (!trimmed) {
    return "Please enter your email address.";
  }
  if (!EMAIL_PATTERN.test(trimmed)) {
    return "Please enter a valid email address (for example, name@example.com).";
  }
  return "";
}

export function validateLoginPassword(value) {
  if (!value || String(value).length === 0) {
    return "Please enter your password.";
  }
  return "";
}

export function validateRegisterPassword(value) {
  const str = String(value || "");
  if (!str) {
    return "Please create a password.";
  }
  if (str.length < 8) {
    return "Password must be at least 8 characters long.";
  }
  return "";
}

export function validateFullName(value) {
  const trimmed = String(value || "").trim();
  if (!trimmed) {
    return "Please enter your full name.";
  }
  if (trimmed.length < 2) {
    return "Full name must be at least 2 characters.";
  }
  return "";
}

export function validatePublicRole(roleValue) {
  const normalized = String(roleValue || "").trim().toLowerCase();
  if (!ALLOWED_PUBLIC_ROLES.has(normalized)) {
    return "Please select a valid account type (Customer or Vendor).";
  }
  return "";
}

/**
 * Safely parses and sanitizes reservation-intent URL parameters.
 * Rejects external URLs, protocol-relative URLs, javascript: URIs, or malformed IDs.
 */
export function parseSafeReservationIntent(searchString = window.location.search) {
  const params = new URLSearchParams(searchString);
  const rawIntent = params.get("intent");
  const rawListing = params.get("listing");
  const rawNext = params.get("next");

  const safeIntent = rawIntent === "reserve" ? "reserve" : "";
  const safeListingId =
    rawListing && LISTING_ID_PATTERN.test(rawListing) ? rawListing : "";
  const safeNextPage =
    rawNext && ALLOWED_NEXT_PAGES.has(rawNext) ? rawNext : "explore.html";

  return {
    hasReserveIntent: Boolean(safeIntent === "reserve" && safeListingId),
    listingId: safeListingId,
    nextPage: safeNextPage
  };
}

/**
 * Builds a clean, safely encoded query string preserving reservation intent
 * between explore.html -> login.html <-> register.html.
 */
export function buildSafeIntentQuery({ listingId, nextPage = "explore.html" }) {
  if (!listingId || !LISTING_ID_PATTERN.test(listingId)) {
    return "";
  }
  const validatedNext = ALLOWED_NEXT_PAGES.has(nextPage) ? nextPage : "explore.html";
  const params = new URLSearchParams({
    intent: "reserve",
    listing: listingId,
    next: validatedNext
  });
  return `?${params.toString()}`;
}

export function parseSafeNextPage(
  searchString = window.location.search,
  fallback = ""
) {
  const params = new URLSearchParams(searchString);
  const rawNext = params.get("next");
  if (rawNext && ALLOWED_NEXT_PAGES.has(rawNext)) {
    return rawNext;
  }
  return fallback;
}

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp"
]);
const MAX_CLIENT_IMAGE_BYTES = 5 * 1024 * 1024;

/**
 * Client-side validation for Create & Edit Listing form fields.
 * Returns an object of field -> error string (empty string if valid).
 */
export function validateListingFormFields({
  title,
  description,
  categoryId,
  originalPrice,
  discountedPrice,
  quantity,
  pickupStart,
  pickupEnd,
  area,
  address,
  imageFile,
  isEdit = false
}) {
  const errors = {};

  const cleanTitle = String(title || "").trim();
  if (cleanTitle.length < 2) {
    errors.title = "Food name must be at least 2 characters.";
  } else if (cleanTitle.length > 160) {
    errors.title = "Food name cannot exceed 160 characters.";
  }

  const cleanDesc = String(description || "").trim();
  if (cleanDesc.length < 5) {
    errors.description = "Description must be at least 5 characters.";
  }

  const catNum = Number(categoryId);
  if (!Number.isInteger(catNum) || catNum <= 0) {
    errors.category = "Please select a food category.";
  }

  const origNum = Number(originalPrice);
  if (originalPrice === "" || !Number.isFinite(origNum) || origNum < 0) {
    errors.originalPrice = "Enter a valid non-negative original price in PKR.";
  }

  const discNum = Number(discountedPrice);
  if (discountedPrice === "" || !Number.isFinite(discNum) || discNum < 0) {
    errors.discountedPrice = "Enter a valid non-negative discounted price in PKR.";
  } else if (Number.isFinite(origNum) && discNum > origNum) {
    errors.discountedPrice = "Discounted price cannot exceed the original price.";
  }

  const qtyNum = Number(quantity);
  const minQty = isEdit ? 0 : 1;
  if (
    quantity === "" ||
    !Number.isInteger(qtyNum) ||
    qtyNum < minQty ||
    qtyNum > 10000
  ) {
    errors.quantity = isEdit
      ? "Available portions must be a whole number (0 or greater)."
      : "Available portions must be at least 1 whole portion.";
  }

  const startDate = pickupStart ? new Date(pickupStart) : null;
  const endDate = pickupEnd ? new Date(pickupEnd) : null;
  if (!startDate || Number.isNaN(startDate.getTime())) {
    errors.pickupStart = "Select a valid pickup start date and time.";
  }
  if (!endDate || Number.isNaN(endDate.getTime())) {
    errors.pickupEnd = "Select a valid pickup end date and time.";
  } else if (startDate && !Number.isNaN(startDate.getTime()) && endDate <= startDate) {
    errors.pickupEnd = "Pickup end time must be after the pickup start time.";
  } else if (!isEdit && endDate <= new Date()) {
    errors.pickupEnd = "Pickup end time must be in the future.";
  }

  const cleanArea = String(area || "").trim();
  if (cleanArea.length < 2) {
    errors.area = "Select or enter a valid pickup area.";
  }

  const cleanAddress = String(address || "").trim();
  if (cleanAddress.length < 5) {
    errors.address = "Enter a pickup address (at least 5 characters).";
  }

  if (imageFile) {
    if (
      imageFile.type &&
      !ALLOWED_IMAGE_MIME_TYPES.has(imageFile.type.toLowerCase())
    ) {
      errors.image = "Only JPEG, PNG, or WebP images are allowed.";
    } else if (imageFile.size > MAX_CLIENT_IMAGE_BYTES) {
      errors.image = "Image size cannot exceed 5 MB.";
    } else if (imageFile.size === 0) {
      errors.image = "Selected image file is empty.";
    }
  }

  return errors;
}

/**
 * Escapes user-supplied or dynamic text before inserting into HTML templates.
 */
export function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Applies or clears accessible error message + aria-invalid on a form field.
 */
export function setFieldError(inputEl, errorEl, message) {
  if (!errorEl) return;
  if (message) {
    if (inputEl) inputEl.setAttribute("aria-invalid", "true");
    errorEl.textContent = message;
    errorEl.classList.remove("d-none");
  } else {
    if (inputEl) inputEl.removeAttribute("aria-invalid");
    errorEl.textContent = "";
    errorEl.classList.add("d-none");
  }
}
