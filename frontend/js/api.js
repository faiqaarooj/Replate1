/**
 * RePlate HTTP API Client
 * Communicates with the FastAPI backend using HTTP-only cookie credentials.
 */

import { API_ORIGIN, API_V1_BASE } from "./config.js";

export class ApiError extends Error {
  constructor(message, status = 0, code = "NETWORK_ERROR", details = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function resolveMediaUrl(imageUrl) {
  if (!imageUrl || typeof imageUrl !== "string") {
    return "";
  }
  if (/^https?:\/\//i.test(imageUrl)) {
    return imageUrl;
  }
  if (imageUrl.startsWith("/")) {
    return `${API_ORIGIN}${imageUrl}`;
  }
  return `${API_ORIGIN}/${imageUrl}`;
}

export async function apiRequest(path, options = {}) {
  const url = `${API_V1_BASE}${path.startsWith("/") ? path : `/${path}`}`;
  const headers = new Headers(options.headers || {});

  const fetchInit = {
    method: options.method || "GET",
    credentials: "include",
    headers
  };

  if (options.body !== undefined) {
    if (options.body instanceof FormData) {
      fetchInit.body = options.body;
    } else {
      if (!headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
      }
      fetchInit.body = JSON.stringify(options.body);
    }
  }

  let response;
  try {
    response = await fetch(url, fetchInit);
  } catch (_networkErr) {
    throw new ApiError(
      "Unable to reach the RePlate server. Please check that the backend is running.",
      0,
      "NETWORK_ERROR"
    );
  }

  let payload = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const errObj = payload?.error || {};
    const message =
      errObj.message || `Request failed with status ${response.status}.`;
    const code = errObj.code || "HTTP_ERROR";
    throw new ApiError(message, response.status, code, errObj.details || null);
  }

  return payload;
}

/* Public Food Discovery */
export async function fetchCategories() {
  return apiRequest("/categories");
}

export async function fetchPublicListings({
  q = "",
  category = "",
  area = "",
  page = 1,
  pageSize = 12
} = {}) {
  const params = new URLSearchParams();
  if (q && q.trim()) params.set("q", q.trim());
  if (category && category !== "all") params.set("category", category);
  if (area && area !== "all") params.set("area", area);
  params.set("page", String(page));
  params.set("page_size", String(pageSize));
  return apiRequest(`/listings?${params.toString()}`);
}

export async function fetchPublicListingById(listingId) {
  return apiRequest(`/listings/${encodeURIComponent(listingId)}`);
}

/* Authentication & Session */
export async function fetchAuthenticatedUser() {
  return apiRequest("/auth/me");
}

export async function fetchCurrentUser() {
  try {
    return await fetchAuthenticatedUser();
  } catch (err) {
    if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
      return null;
    }
    return null;
  }
}

export async function loginUser({ email, password }) {
  return apiRequest("/auth/login", {
    method: "POST",
    body: { email, password }
  });
}

export async function registerUser(payload) {
  return apiRequest("/auth/register", {
    method: "POST",
    body: payload
  });
}

export async function logoutUser() {
  return apiRequest("/auth/logout", {
    method: "POST"
  });
}

/* Vendor Workspace & Listing Management (Phase 4/5 Backend Routes) */
export async function fetchVendorSummary() {
  return apiRequest("/vendor/summary");
}

export async function fetchVendorListings({
  status = "",
  page = 1,
  pageSize = 20
} = {}) {
  const params = new URLSearchParams();
  if (status && status !== "all") {
    params.set("status", status);
  }
  params.set("page", String(page));
  params.set("page_size", String(pageSize));
  return apiRequest(`/vendor/listings?${params.toString()}`);
}

export async function fetchVendorListingById(listingId) {
  return apiRequest(`/vendor/listings/${encodeURIComponent(listingId)}`);
}

export async function createVendorListing(payload) {
  return apiRequest("/vendor/listings", {
    method: "POST",
    body: payload
  });
}

export async function updateVendorListing(listingId, patchPayload) {
  return apiRequest(`/vendor/listings/${encodeURIComponent(listingId)}`, {
    method: "PATCH",
    body: patchPayload
  });
}

export async function pauseVendorListing(listingId) {
  return apiRequest(`/vendor/listings/${encodeURIComponent(listingId)}/pause`, {
    method: "POST"
  });
}

export async function resumeVendorListing(listingId) {
  return apiRequest(`/vendor/listings/${encodeURIComponent(listingId)}/resume`, {
    method: "POST"
  });
}

export async function markVendorListingUnavailable(listingId) {
  return apiRequest(
    `/vendor/listings/${encodeURIComponent(listingId)}/unavailable`,
    {
      method: "POST"
    }
  );
}

export async function uploadVendorListingImage(listingId, file) {
  const formData = new FormData();
  formData.append("file", file);
  return apiRequest(`/vendor/listings/${encodeURIComponent(listingId)}/image`, {
    method: "POST",
    body: formData
  });
}

export async function updateVendorProfile(patchPayload) {
  return apiRequest("/vendor/profile", {
    method: "PATCH",
    body: patchPayload
  });
}

/* Customer Reservations */
export async function createReservation({ listingId, quantity }) {
  return apiRequest("/reservations", {
    method: "POST",
    body: {
      listing_id: Number(listingId),
      quantity: Number(quantity)
    }
  });
}

export async function fetchMyReservations({
  status = "",
  page = 1,
  pageSize = 20
} = {}) {
  const params = new URLSearchParams();
  if (status && status !== "all") params.set("status", status);
  params.set("page", String(page));
  params.set("page_size", String(pageSize));
  return apiRequest(`/reservations/me?${params.toString()}`);
}

export async function cancelReservation(reservationId) {
  return apiRequest(`/reservations/${encodeURIComponent(reservationId)}/cancel`, {
    method: "POST"
  });
}

/* Vendor Reservations & Collection */
export async function fetchVendorReservations({
  status = "",
  page = 1,
  pageSize = 20
} = {}) {
  const params = new URLSearchParams();
  if (status && status !== "all") params.set("status", status);
  params.set("page", String(page));
  params.set("page_size", String(pageSize));
  return apiRequest(`/vendor/reservations?${params.toString()}`);
}

export async function updateVendorReservationStatus(reservationId, status) {
  return apiRequest(`/vendor/reservations/${encodeURIComponent(reservationId)}`, {
    method: "PATCH",
    body: { status }
  });
}

/* Admin Moderation & Approval */
export async function fetchAdminOverview() {
  return apiRequest("/admin/overview");
}

export async function fetchAdminVendors({
  status = "",
  page = 1,
  pageSize = 20
} = {}) {
  const params = new URLSearchParams();
  if (status && status !== "all") params.set("status", status);
  params.set("page", String(page));
  params.set("page_size", String(pageSize));
  return apiRequest(`/admin/vendors?${params.toString()}`);
}

export async function moderateAdminVendor(vendorId, { approval_status, rejection_reason = null }) {
  const body = { approval_status };
  if (rejection_reason) body.rejection_reason = rejection_reason;
  return apiRequest(`/admin/vendors/${encodeURIComponent(vendorId)}`, {
    method: "PATCH",
    body
  });
}

export async function fetchAdminUsers({ page = 1, pageSize = 20 } = {}) {
  return apiRequest(`/admin/users?page=${page}&page_size=${pageSize}`);
}

export async function updateAdminUserStatus(userId, accountStatus) {
  return apiRequest(`/admin/users/${encodeURIComponent(userId)}`, {
    method: "PATCH",
    body: { account_status: accountStatus }
  });
}

export async function fetchAdminListings({ page = 1, pageSize = 20 } = {}) {
  return apiRequest(`/admin/listings?page=${page}&page_size=${pageSize}`);
}

export async function moderateAdminListing(listingId, status) {
  return apiRequest(`/admin/listings/${encodeURIComponent(listingId)}`, {
    method: "PATCH",
    body: { status }
  });
}

/* Vendor Partnership Applications & Single-Use Activation */
export async function submitPartnerApplication(payload) {
  return apiRequest("/partner-applications", {
    method: "POST",
    body: payload
  });
}

export async function lookupPartnerApplicationStatus({ applicationId, email }) {
  const params = new URLSearchParams({
    application_id: String(applicationId),
    email: String(email).trim()
  });
  return apiRequest(`/partner-applications/status?${params.toString()}`);
}

export async function verifyVendorActivationToken(token) {
  const params = new URLSearchParams({ token });
  return apiRequest(`/partner-applications/activate/verify?${params.toString()}`);
}

export async function completeVendorActivation({ token, password }) {
  return apiRequest("/partner-applications/activate", {
    method: "POST",
    body: { token, password }
  });
}

export async function fetchAdminApplications({
  status = "",
  page = 1,
  pageSize = 20
} = {}) {
  const params = new URLSearchParams();
  if (status && status !== "all") params.set("status", status);
  params.set("page", String(page));
  params.set("page_size", String(pageSize));
  return apiRequest(`/admin/applications?${params.toString()}`);
}

export async function reviewAdminApplication(applicationId, action, adminNotes = null) {
  const body = {};
  if (adminNotes) body.admin_notes = adminNotes;
  return apiRequest(
    `/admin/applications/${encodeURIComponent(applicationId)}/${action}`,
    {
      method: "POST",
      body
    }
  );
}

export async function generateAdminApplicationInvitation(applicationId) {
  return apiRequest(
    `/admin/applications/${encodeURIComponent(applicationId)}/invitation`,
    {
      method: "POST"
    }
  );
}
