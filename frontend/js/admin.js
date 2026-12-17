/**
 * RePlate Admin Moderation Console
 * - Protected strictly for server-verified admin accounts
 * - Vendor approval / rejection / suspension with AuditLog recording on backend
 * - User & listing inspection and moderation
 */

import {
  ApiError,
  fetchAdminApplications,
  fetchAdminListings,
  fetchAdminOverview,
  fetchAdminUsers,
  fetchAdminVendors,
  fetchAuthenticatedUser,
  generateAdminApplicationInvitation,
  moderateAdminListing,
  moderateAdminVendor,
  reviewAdminApplication,
  updateAdminUserStatus
} from "./api.js";
import { formatMoney } from "./formatters.js";
import { initSharedLayout } from "./layout.js";
import { escapeHtml } from "./validators.js";

const gateEl = document.getElementById("admin-access-gate");
const contentEl = document.getElementById("admin-dashboard-content");
const feedbackEl = document.getElementById("admin-feedback-banner");

const statPendingEl = document.getElementById("adm-stat-pending");
const statApprovedEl = document.getElementById("adm-stat-approved");
const statListingsEl = document.getElementById("adm-stat-listings");
const statReservationsEl = document.getElementById("adm-stat-reservations");
const statUsersEl = document.getElementById("adm-stat-users");

const vendorStatusFilterEl = document.getElementById("admin-vendor-status-filter");
const vendorsListEl = document.getElementById("admin-vendors-list");
const appStatusFilterEl = document.getElementById("admin-app-status-filter");
const appsListEl = document.getElementById("admin-applications-list");
const usersListEl = document.getElementById("admin-users-list");
const listingsListEl = document.getElementById("admin-listings-list");

let currentVendorFilter = "pending";
let currentAppFilter = "pending";

function redirectToLogin(expired = false) {
  const params = new URLSearchParams({ next: "admin-dashboard.html" });
  if (expired) params.set("reason", "session_expired");
  window.location.href = `login.html?${params.toString()}`;
}

function showBanner(msg, variant = "info") {
  if (!feedbackEl) return;
  feedbackEl.className = `notice-banner ${
    variant === "error" ? "notice-banner--error" : "notice-banner--demo"
  }`;
  feedbackEl.textContent = msg;
  feedbackEl.classList.remove("d-none");
}

function vendorBadgeClass(status) {
  if (status === "approved") return "status-badge status-badge--active";
  if (status === "pending") return "status-badge status-badge--paused";
  return "status-badge status-badge--inactive";
}

async function loadOverview() {
  const ov = await fetchAdminOverview();
  if (statPendingEl) statPendingEl.textContent = String(ov.pending_vendors ?? 0);
  if (statApprovedEl) statApprovedEl.textContent = String(ov.approved_vendors ?? 0);
  if (statListingsEl) statListingsEl.textContent = String(ov.active_listings ?? 0);
  if (statReservationsEl) statReservationsEl.textContent = String(ov.total_reservations ?? 0);
  if (statUsersEl) statUsersEl.textContent = String(ov.total_users ?? 0);
}

async function loadVendors() {
  if (!vendorsListEl) return;
  const res = await fetchAdminVendors({ status: currentVendorFilter });
  const items = Array.isArray(res.items) ? res.items : [];

  if (items.length === 0) {
    vendorsListEl.innerHTML = `<p class="small text-muted-replate mb-0">No vendors match this filter.</p>`;
    return;
  }

  vendorsListEl.innerHTML = items
    .map(
      (v) => `
      <article class="vendor-listing-row" data-admin-vendor-id="${escapeHtml(v.id)}">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-1">
          <strong class="h6 mb-0">${escapeHtml(v.business_name)}</strong>
          <span class="${vendorBadgeClass(v.approval_status)}">${escapeHtml(
        v.approval_status
      )}</span>
        </div>
        <div class="small text-muted-replate mb-2">
          Owner: ${escapeHtml(v.owner_name)} (${escapeHtml(v.owner_email)}) ·
          Type: ${escapeHtml(v.business_type)} · Phone: ${escapeHtml(v.phone)}<br />
          Address: ${escapeHtml(v.address)} (${escapeHtml(v.area)})
        </div>
        ${
          v.rejection_reason
            ? `<div class="small text-danger mb-2">Reason: ${escapeHtml(
                v.rejection_reason
              )}</div>`
            : ""
        }
        <div class="d-flex flex-wrap gap-2">
          ${
            v.approval_status !== "approved"
              ? `<button type="button" class="btn-replate-primary btn-sm-replate" data-vendor-mod="approved" data-vendor-id="${escapeHtml(
                  v.id
                )}">Approve</button>`
              : ""
          }
          ${
            v.approval_status !== "rejected"
              ? `<button type="button" class="btn btn-outline-danger btn-sm" data-vendor-mod="rejected" data-vendor-id="${escapeHtml(
                  v.id
                )}">Reject</button>`
              : ""
          }
        </div>
      </article>
    `
    )
    .join("");
}

async function loadUsers() {
  if (!usersListEl) return;
  const res = await fetchAdminUsers();
  const items = Array.isArray(res.items) ? res.items : [];
  usersListEl.innerHTML = items
    .map(
      (u) => `
      <div class="vendor-listing-row d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div>
          <div class="small fw-semibold">${escapeHtml(u.full_name)} · ${escapeHtml(
        u.role
      )}</div>
          <div class="small text-muted-replate">${escapeHtml(u.email)} (${escapeHtml(
        u.account_status
      )})</div>
        </div>
        ${
          u.role !== "admin"
            ? `<button
                 type="button"
                 class="btn-replate-secondary btn-sm-replate"
                 data-user-toggle="${escapeHtml(u.id)}"
                 data-next-status="${
                   u.account_status === "active" ? "suspended" : "active"
                 }"
               >${
                 u.account_status === "active" ? "Suspend" : "Activate"
               }</button>`
            : ""
        }
      </div>
    `
    )
    .join("");
}

async function loadListings() {
  if (!listingsListEl) return;
  const res = await fetchAdminListings();
  const items = Array.isArray(res.items) ? res.items : [];
  if (items.length === 0) {
    listingsListEl.innerHTML = `<p class="small text-muted-replate mb-0">No listings created yet.</p>`;
    return;
  }

  listingsListEl.innerHTML = items
    .map(
      (l) => `
      <div class="vendor-listing-row d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div>
          <div class="small fw-semibold">${escapeHtml(l.title)} (${escapeHtml(
        l.status
      )})</div>
          <div class="small text-muted-replate">
            ${escapeHtml(l.vendor_name)} · ${escapeHtml(
        formatMoney(l.discounted_price, l.currency_code)
      )} · ${escapeHtml(l.available_quantity)} left
          </div>
        </div>
        ${
          l.status !== "removed"
            ? `<button
                 type="button"
                 class="btn btn-outline-danger btn-sm"
                 data-remove-listing="${escapeHtml(l.id)}"
               >Remove</button>`
            : ""
        }
      </div>
    `
    )
    .join("");
}

async function loadApplications() {
  if (!appsListEl) return;
  const res = await fetchAdminApplications({ status: currentAppFilter });
  const items = Array.isArray(res.items) ? res.items : [];

  if (items.length === 0) {
    appsListEl.innerHTML = `<p class="small text-muted-replate mb-0">No partnership applications match this filter.</p>`;
    return;
  }

  appsListEl.innerHTML = items
    .map(
      (a) => `
      <article class="vendor-listing-row" data-admin-app-id="${escapeHtml(a.id)}">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-1">
          <strong class="h6 mb-0">#${escapeHtml(a.id)} · ${escapeHtml(a.business_name)}</strong>
          <span class="${vendorBadgeClass(a.status)}">${escapeHtml(a.status)}</span>
        </div>
        <div class="small text-muted-replate mb-2">
          Applicant: <strong>${escapeHtml(a.applicant_name)}</strong> (${escapeHtml(a.applicant_role)}) ·
          ${escapeHtml(a.applicant_email)} · ${escapeHtml(a.applicant_phone)}<br />
          Type: ${escapeHtml(a.business_type)} · Area: ${escapeHtml(a.area)}, ${escapeHtml(a.city)}
          (${a.in_target_service_area ? "In target area" : "Outside target area"})<br />
          Surplus: ${escapeHtml(a.surplus_food_types)} (~${escapeHtml(a.typical_portions_per_day)} portions/day, ${escapeHtml(a.pickup_hours)})
        </div>
        <div class="d-flex flex-wrap gap-2">
          ${
            a.status !== "approved" && a.status !== "activated"
              ? `<button type="button" class="btn-replate-primary btn-sm-replate" data-app-action="approve" data-app-id="${escapeHtml(a.id)}">Approve &amp; generate link</button>`
              : ""
          }
          ${
            a.status === "pending" || a.status === "information_requested"
              ? `<button type="button" class="btn-replate-secondary btn-sm-replate" data-app-action="review" data-app-id="${escapeHtml(a.id)}">Mark under review</button>`
              : ""
          }
          ${
            a.status !== "activated" && a.status !== "rejected"
              ? `<button type="button" class="btn-replate-secondary btn-sm-replate" data-app-action="request-info" data-app-id="${escapeHtml(a.id)}">Request info</button>
                 <button type="button" class="btn btn-outline-danger btn-sm" data-app-action="reject" data-app-id="${escapeHtml(a.id)}">Reject</button>`
              : ""
          }
          ${
            a.status === "approved"
              ? `<button type="button" class="btn-replate-secondary btn-sm-replate" data-app-invite="${escapeHtml(a.id)}">Copy fresh activation link</button>`
              : ""
          }
        </div>
      </article>
    `
    )
    .join("");
}

async function refreshAll() {
  await Promise.all([loadOverview(), loadApplications(), loadVendors(), loadUsers(), loadListings()]);
}

appsListEl?.addEventListener("click", async (event) => {
  const actionBtn = event.target.closest("[data-app-action]");
  if (actionBtn) {
    const appId = Number(actionBtn.getAttribute("data-app-id"));
    const action = actionBtn.getAttribute("data-app-action");
    actionBtn.disabled = true;
    try {
      const notes =
        action === "reject"
          ? "Application did not meet current onboarding criteria."
          : action === "request-info"
          ? "Please share updated pickup hours and food storage details."
          : null;
      const res = await reviewAdminApplication(appId, action, notes);
      if (res.activation_path) {
        const fullUrl = `${window.location.origin}/pages/${res.activation_path}`;
        showBanner(`Application #${appId} approved! Activation link: ${fullUrl}`);
      } else {
        showBanner(`Application #${appId} updated to '${res.status}'.`);
      }
      await refreshAll();
    } catch (err) {
      showBanner(err?.message || "Failed to update application.", "error");
      actionBtn.disabled = false;
    }
    return;
  }

  const inviteBtn = event.target.closest("[data-app-invite]");
  if (inviteBtn) {
    const appId = Number(inviteBtn.getAttribute("data-app-invite"));
    inviteBtn.disabled = true;
    try {
      const res = await generateAdminApplicationInvitation(appId);
      const fullUrl = `${window.location.origin}/pages/${res.activation_path}`;
      showBanner(`Fresh activation link for #${appId}: ${fullUrl}`);
    } catch (err) {
      showBanner(err?.message || "Failed to generate invitation.", "error");
    } finally {
      inviteBtn.disabled = false;
    }
  }
});

appStatusFilterEl?.addEventListener("change", (e) => {
  currentAppFilter = e.target.value || "all";
  loadApplications();
});

vendorsListEl?.addEventListener("click", async (event) => {
  const btn = event.target.closest("[data-vendor-mod]");
  if (!btn) return;
  const vendorId = Number(btn.getAttribute("data-vendor-id"));
  const status = btn.getAttribute("data-vendor-mod");
  btn.disabled = true;

  try {
    await moderateAdminVendor(vendorId, {
      approval_status: status,
      rejection_reason:
        status === "rejected" ? "Rejected by administrator review." : null
    });
    showBanner(`Vendor #${vendorId} updated to '${status}'.`);
    await refreshAll();
  } catch (err) {
    showBanner(err?.message || "Failed to update vendor.", "error");
    btn.disabled = false;
  }
});

usersListEl?.addEventListener("click", async (event) => {
  const btn = event.target.closest("[data-user-toggle]");
  if (!btn) return;
  const userId = Number(btn.getAttribute("data-user-toggle"));
  const nextStatus = btn.getAttribute("data-next-status");
  btn.disabled = true;
  try {
    await updateAdminUserStatus(userId, nextStatus);
    showBanner(`User #${userId} status updated to '${nextStatus}'.`);
    await refreshAll();
  } catch (err) {
    showBanner(err?.message || "Failed to update user.", "error");
    btn.disabled = false;
  }
});

listingsListEl?.addEventListener("click", async (event) => {
  const btn = event.target.closest("[data-remove-listing]");
  if (!btn) return;
  const listingId = Number(btn.getAttribute("data-remove-listing"));
  btn.disabled = true;
  try {
    await moderateAdminListing(listingId, "removed");
    showBanner(`Listing #${listingId} removed.`);
    await refreshAll();
  } catch (err) {
    showBanner(err?.message || "Failed to moderate listing.", "error");
    btn.disabled = false;
  }
});

vendorStatusFilterEl?.addEventListener("change", (e) => {
  currentVendorFilter = e.target.value || "all";
  loadVendors();
});

async function bootstrap() {
  await initSharedLayout("admin-dashboard");

  let user;
  try {
    user = await fetchAuthenticatedUser();
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      redirectToLogin(false);
      return;
    }
    gateEl.innerHTML = `<div class="state-panel"><p class="small text-danger mb-0">${escapeHtml(
      err?.message || "Session error."
    )}</p></div>`;
    return;
  }

  if (user.role !== "admin") {
    gateEl.innerHTML = `
      <div class="state-panel" role="alert">
        <h1 class="h5 mb-2">Administrator access required</h1>
        <p class="small text-muted-replate mb-3">
          This area is restricted to authorized RePlate administrators.
        </p>
        <a href="explore.html" class="btn-replate-primary btn-sm-replate">Back to Explore</a>
      </div>
    `;
    return;
  }

  gateEl?.classList.add("d-none");
  contentEl?.classList.remove("d-none");
  await refreshAll();
}

bootstrap();
