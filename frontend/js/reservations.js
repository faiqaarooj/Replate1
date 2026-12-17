/**
 * RePlate Customer Reservations Dashboard
 * - Protected for authenticated customers
 * - Displays customer profile summary and reservation history
 * - Allows cancelling confirmed reservations (restores stock on backend)
 */

import {
  ApiError,
  cancelReservation,
  fetchAuthenticatedUser,
  fetchMyReservations,
  resolveMediaUrl
} from "./api.js";
import { formatMoney, formatPickupWindow } from "./formatters.js";
import { initSharedLayout } from "./layout.js";
import { escapeHtml } from "./validators.js";

const gateEl = document.getElementById("customer-access-gate");
const contentEl = document.getElementById("customer-dashboard-content");
const profileSummaryEl = document.getElementById("customer-profile-summary");
const feedbackBannerEl = document.getElementById("customer-feedback-banner");
const statusFilterEl = document.getElementById("customer-status-filter");
const stateEl = document.getElementById("customer-reservations-state");
const listEl = document.getElementById("customer-reservations-list");

let currentStatusFilter = "all";

function redirectToLogin(expired = false) {
  const params = new URLSearchParams({ next: "my-reservations.html" });
  if (expired) params.set("reason", "session_expired");
  window.location.href = `login.html?${params.toString()}`;
}

function showBanner(msg, variant = "info") {
  if (!feedbackBannerEl) return;
  feedbackBannerEl.className = `notice-banner ${
    variant === "error" ? "notice-banner--error" : "notice-banner--demo"
  }`;
  feedbackBannerEl.textContent = msg;
  feedbackBannerEl.classList.remove("d-none");
}

function reservationStatusMeta(status) {
  switch (status) {
    case "confirmed":
      return { label: "Confirmed · Ready for pickup", cls: "status-badge status-badge--active" };
    case "collected":
      return { label: "Collected", cls: "status-badge status-badge--inactive" };
    case "cancelled":
      return { label: "Cancelled", cls: "status-badge status-badge--paused" };
    default:
      return { label: status, cls: "status-badge status-badge--inactive" };
  }
}

function renderReservationCard(res) {
  const meta = reservationStatusMeta(res.status);
  const imgUrl = resolveMediaUrl(res.listing.image_url);
  const pickupStr = formatPickupWindow(
    res.listing.pickup_start_at,
    res.listing.pickup_end_at
  );
  const totalStr = formatMoney(res.total_price, res.currency_code);

  const thumbHtml = imgUrl
    ? `<img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(res.listing.title)}" class="vendor-listing-thumb" loading="lazy" />`
    : `<div class="vendor-listing-thumb-fallback">${escapeHtml(res.listing.category_name)}</div>`;

  return `
    <article class="vendor-listing-row" data-reservation-id="${escapeHtml(res.id)}">
      <div class="d-flex flex-column flex-sm-row gap-3">
        <div>${thumbHtml}</div>
        <div class="flex-grow-1 min-w-0">
          <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-1">
            <div>
              <span class="small fw-semibold text-muted-replate me-2">
                Reservation #${escapeHtml(res.id)}
              </span>
              <span class="badge-category">${escapeHtml(res.listing.category_name)}</span>
            </div>
            <span class="${meta.cls}" data-res-status="${escapeHtml(res.status)}">
              ${escapeHtml(meta.label)}
            </span>
          </div>

          <h3 class="h6 mb-1">${escapeHtml(res.listing.title)}</h3>
          <div class="small text-muted-replate mb-2">
            <strong>${escapeHtml(res.quantity)}</strong> portion(s) · Total:
            <strong class="text-dark">${escapeHtml(totalStr)}</strong>
            · Vendor: <strong>${escapeHtml(res.listing.vendor_name)}</strong>
          </div>

          <div class="small text-muted-replate mb-2">
            Pickup window: <strong>${escapeHtml(pickupStr)}</strong><br />
            Address: ${escapeHtml(res.listing.address)} (${escapeHtml(res.listing.area)})
          </div>

          ${
            res.status === "confirmed"
              ? `<button
                   type="button"
                   class="btn btn-outline-danger btn-sm"
                   data-cancel-reservation-id="${escapeHtml(res.id)}"
                 >Cancel reservation</button>`
              : ""
          }
        </div>
      </div>
    </article>
  `;
}

async function loadReservations() {
  if (!listEl || !stateEl) return;

  listEl.innerHTML = "";
  stateEl.classList.remove("d-none");
  stateEl.innerHTML = `
    <div class="py-4 text-center" role="status">
      <div class="spinner-border spinner-border-sm text-success mb-2" role="status"></div>
      <p class="small text-muted-replate mb-0">Loading your reservations…</p>
    </div>
  `;

  try {
    const res = await fetchMyReservations({ status: currentStatusFilter });
    const items = Array.isArray(res.items) ? res.items : [];

    if (items.length === 0) {
      stateEl.innerHTML = `
        <div class="py-4 text-center" role="status">
          <p class="fw-semibold mb-1">No reservations yet</p>
          <p class="small text-muted-replate mb-3">
            Browse available surplus food in Lahore and reserve portions for pickup.
          </p>
          <a href="explore.html" class="btn-replate-primary btn-sm-replate">Explore Food</a>
        </div>
      `;
      return;
    }

    stateEl.classList.add("d-none");
    stateEl.innerHTML = "";
    listEl.innerHTML = items.map(renderReservationCard).join("");
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      redirectToLogin(true);
      return;
    }
    stateEl.innerHTML = `
      <div class="py-4 text-center" role="alert">
        <p class="small text-danger mb-0">${escapeHtml(
          err?.message || "Failed to load reservations."
        )}</p>
      </div>
    `;
  }
}

listEl?.addEventListener("click", async (event) => {
  const btn = event.target.closest("[data-cancel-reservation-id]");
  if (!btn) return;
  const resId = Number(btn.getAttribute("data-cancel-reservation-id"));
  if (!Number.isFinite(resId)) return;

  btn.disabled = true;
  try {
    await cancelReservation(resId);
    showBanner(`Reservation #${resId} cancelled and portions returned to stock.`);
    await loadReservations();
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      redirectToLogin(true);
      return;
    }
    showBanner(err?.message || "Could not cancel reservation.", "error");
    btn.disabled = false;
  }
});

statusFilterEl?.addEventListener("change", (e) => {
  currentStatusFilter = e.target.value || "all";
  loadReservations();
});

async function bootstrap() {
  await initSharedLayout("my-reservations");

  let user;
  try {
    user = await fetchAuthenticatedUser();
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      redirectToLogin(false);
      return;
    }
    gateEl.innerHTML = `<div class="state-panel"><p class="small text-danger mb-0">${escapeHtml(
      err?.message || "Session check failed."
    )}</p></div>`;
    return;
  }

  if (user.role !== "customer") {
    gateEl.innerHTML = `
      <div class="state-panel" role="alert">
        <h1 class="h5 mb-2">Customer account required</h1>
        <p class="small text-muted-replate mb-3">
          You are signed in as <strong>${escapeHtml(user.role)}</strong>. Customer reservations are only available for customer accounts.
        </p>
        <a href="explore.html" class="btn-replate-primary btn-sm-replate">Back to Explore</a>
      </div>
    `;
    return;
  }

  gateEl?.classList.add("d-none");
  contentEl?.classList.remove("d-none");
  if (profileSummaryEl) {
    profileSummaryEl.textContent = `${user.full_name} · ${user.email}${
      user.preferred_area ? ` · Preferred area: ${user.preferred_area}` : ""
    }`;
  }

  await loadReservations();
}

bootstrap();
