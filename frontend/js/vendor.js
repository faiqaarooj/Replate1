/**
 * RePlate Vendor Workspace & Listing Management Module (Phase 5 Functional Foundation)
 * - Enforces vendor authentication, role restriction, and approved status gate
 * - Gracefully handles expired sessions (401 -> login redirect)
 * - Displays real database overview counts from GET /api/v1/vendor/summary
 * - Supports Create, Partial Edit (never overwriting untouched fields), Image upload/replacement,
 *   Pause, Resume, and Mark Unavailable with confirmation modal
 */

import {
  ApiError,
  createVendorListing,
  fetchAuthenticatedUser,
  fetchCategories,
  fetchVendorListingById,
  fetchVendorListings,
  fetchVendorReservations,
  fetchVendorSummary,
  markVendorListingUnavailable,
  pauseVendorListing,
  resolveMediaUrl,
  resumeVendorListing,
  updateVendorListing,
  updateVendorProfile,
  updateVendorReservationStatus,
  uploadVendorListingImage
} from "./api.js";
import { formatMoney, formatPickupWindow } from "./formatters.js";
import { initSharedLayout } from "./layout.js";
import {
  escapeHtml,
  setFieldError,
  validateListingFormFields
} from "./validators.js";

const state = {
  vendorUser: null,
  categories: [],
  statusFilter: "all",
  page: 1,
  pageSize: 20,
  total: 0,
  pages: 1,
  items: [],
  editingSnapshot: null, // Full ListingResponse loaded before editing
  pendingConfirmAction: null
};

const gateEl = document.getElementById("vendor-access-gate");
const workspaceEl = document.getElementById("vendor-workspace-content");
const businessHeadingEl = document.getElementById("workspace-business-heading");
const businessSubtitleEl = document.getElementById("workspace-business-subtitle");
const feedbackBannerEl = document.getElementById("workspace-feedback-banner");

/* Overview Stat Nodes */
const statTotalEl = document.getElementById("stat-total-listings");
const statActiveEl = document.getElementById("stat-active-listings");
const statPausedEl = document.getElementById("stat-paused-listings");
const statInactiveEl = document.getElementById("stat-inactive-listings");

/* My Listings Nodes */
const statusFilterEl = document.getElementById("vendor-status-filter");
const listingsSummaryEl = document.getElementById("vendor-listings-summary");
const listingsStateEl = document.getElementById("vendor-listings-state");
const listingsListEl = document.getElementById("vendor-listings-list");
const paginationEl = document.getElementById("vendor-pagination");

/* Vendor Reservations Nodes */
const resStatusFilterEl = document.getElementById("vendor-reservation-status-filter");
const resSummaryEl = document.getElementById("vendor-reservations-summary");
const resStateEl = document.getElementById("vendor-reservations-state");
const resListEl = document.getElementById("vendor-reservations-list");
let reservationStatusFilter = "all";

/* Create / Edit Form Nodes */
const formColumnEl = document.getElementById("vendor-form-column");
const formHeadingEl = document.getElementById("listing-form-heading");
const formErrorBannerEl = document.getElementById("listing-form-error-banner");
const cancelEditBtn = document.getElementById("btn-cancel-edit");
const newListingModeBtn = document.getElementById("btn-new-listing-mode");
const formEl = document.getElementById("vendor-listing-form");
const submitBtn = document.getElementById("listing-submit-btn");

const titleInput = document.getElementById("listing-title");
const titleError = document.getElementById("listing-title-error");
const categorySelect = document.getElementById("listing-category");
const categoryError = document.getElementById("listing-category-error");
const descInput = document.getElementById("listing-description");
const descError = document.getElementById("listing-description-error");
const origPriceInput = document.getElementById("listing-original-price");
const origPriceError = document.getElementById("listing-original-price-error");
const discPriceInput = document.getElementById("listing-discounted-price");
const discPriceError = document.getElementById("listing-discounted-price-error");
const qtyInput = document.getElementById("listing-quantity");
const qtyError = document.getElementById("listing-quantity-error");
const startInput = document.getElementById("listing-pickup-start");
const startError = document.getElementById("listing-pickup-start-error");
const endInput = document.getElementById("listing-pickup-end");
const endError = document.getElementById("listing-pickup-end-error");
const areaSelect = document.getElementById("listing-area");
const areaError = document.getElementById("listing-area-error");
const addressInput = document.getElementById("listing-address");
const addressError = document.getElementById("listing-address-error");
const imageInput = document.getElementById("listing-image");
const imageError = document.getElementById("listing-image-error");
const currentImageWrap = document.getElementById("current-image-preview-wrap");
const currentImageEl = document.getElementById("current-image-preview");

/* Confirmation Modal Nodes */
const confirmModalEl = document.getElementById("statusConfirmModal");
const confirmTitleEl = document.getElementById("statusConfirmModalLabel");
const confirmMsgEl = document.getElementById("status-confirm-message");
const confirmActionBtn = document.getElementById("btn-confirm-status-action");

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function toLocalDatetimeInputValue(dateOrIso) {
  const dt = dateOrIso instanceof Date ? dateOrIso : new Date(dateOrIso);
  if (Number.isNaN(dt.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(
    dt.getHours()
  )}:${pad(dt.getMinutes())}`;
}

function redirectToLogin(expired = false) {
  const params = new URLSearchParams({ next: "vendor-dashboard.html" });
  if (expired) {
    params.set("reason", "session_expired");
  }
  window.location.href = `login.html?${params.toString()}`;
}

function handleApiFailure(err, fallbackMsg = "Operation failed. Please try again.") {
  if (err instanceof ApiError && err.status === 401) {
    redirectToLogin(true);
    return true;
  }
  showBanner(err?.message || fallbackMsg, "error");
  return false;
}

function showBanner(message, variant = "info") {
  if (!feedbackBannerEl) return;
  const variantClass =
    variant === "error" ? "notice-banner--error" : "notice-banner--demo";
  feedbackBannerEl.className = `notice-banner ${variantClass}`;
  feedbackBannerEl.textContent = message;
  feedbackBannerEl.classList.remove("d-none");
}

function clearFormErrors() {
  formErrorBannerEl?.classList.add("d-none");
  setFieldError(titleInput, titleError, "");
  setFieldError(categorySelect, categoryError, "");
  setFieldError(descInput, descError, "");
  setFieldError(origPriceInput, origPriceError, "");
  setFieldError(discPriceInput, discPriceError, "");
  setFieldError(qtyInput, qtyError, "");
  setFieldError(startInput, startError, "");
  setFieldError(endInput, endError, "");
  setFieldError(areaSelect, areaError, "");
  setFieldError(addressInput, addressError, "");
  setFieldError(imageInput, imageError, "");
}

function ensureAreaOption(areaValue) {
  if (!areaSelect || !areaValue) return;
  const exists = Array.from(areaSelect.options).some(
    (opt) => opt.value.toLowerCase() === areaValue.toLowerCase()
  );
  if (!exists) {
    const opt = document.createElement("option");
    opt.value = areaValue;
    opt.textContent = areaValue;
    areaSelect.appendChild(opt);
  }
  const matched = Array.from(areaSelect.options).find(
    (opt) => opt.value.toLowerCase() === areaValue.toLowerCase()
  );
  if (matched) {
    areaSelect.value = matched.value;
  }
}

function statusMeta(status) {
  switch (status) {
    case "active":
      return { label: "Active", cls: "status-badge status-badge--active" };
    case "paused":
      return { label: "Paused", cls: "status-badge status-badge--paused" };
    case "draft":
      return { label: "Draft", cls: "status-badge status-badge--paused" };
    case "sold_out":
      return { label: "Sold out", cls: "status-badge status-badge--inactive" };
    case "expired":
      return { label: "Expired", cls: "status-badge status-badge--inactive" };
    case "removed":
      return { label: "Unavailable", cls: "status-badge status-badge--inactive" };
    default:
      return { label: status, cls: "status-badge status-badge--inactive" };
  }
}

/* -------------------------------------------------------------------------- */
/* Access Gate Rendering                                                      */
/* -------------------------------------------------------------------------- */

function renderRoleDeniedGate(user) {
  if (!gateEl) return;
  gateEl.innerHTML = `
    <div class="state-panel" role="alert">
      <h1 class="h5 mb-2">Vendor account required</h1>
      <p class="small text-muted-replate mb-3">
        You are currently signed in as a <strong>${escapeHtml(
          user.role
        )}</strong> (${escapeHtml(
    user.email
  )}). Only approved vendor accounts can access the listing management workspace.
      </p>
      <a href="explore.html" class="btn-replate-primary btn-sm-replate">
        Go to Explore Food
      </a>
    </div>
  `;
}

function renderUnapprovedVendorGate(user) {
  if (!gateEl) return;
  const vp = user.vendor_profile || {};
  const status = vp.approval_status || "pending";

  const headingByStatus = {
    pending: "Vendor application pending approval",
    rejected: "Vendor application was not approved",
    suspended: "Vendor profile suspended"
  };

  const detailByStatus = {
    pending:
      "Your vendor registration has been received and is awaiting administrator review. Once approved, you will be able to publish and manage surplus food listings here.",
    rejected:
      "Your vendor application is currently marked as rejected and cannot publish listings. Please contact RePlate support if you need assistance.",
    suspended:
      "Your vendor profile is currently suspended and cannot publish or modify listings."
  };

  gateEl.innerHTML = `
    <div class="state-panel" role="status">
      <span class="status-badge status-badge--paused mb-2">
        Status: ${escapeHtml(status)}
      </span>
      <h1 class="h5 mb-2">${escapeHtml(
        headingByStatus[status] || "Vendor approval required"
      )}</h1>
      <p class="small text-muted-replate mb-3">
        <strong>${escapeHtml(vp.business_name || user.full_name)}</strong> (${escapeHtml(
    vp.area || "Lahore"
  )}) — ${escapeHtml(
    detailByStatus[status] ||
      "Administrator approval is required before managing listings."
  )}
      </p>
      <a href="explore.html" class="btn-replate-secondary btn-sm-replate">
        Browse public Explore
      </a>
    </div>
  `;
}

function renderGateError(message) {
  if (!gateEl) return;
  gateEl.innerHTML = `
    <div class="state-panel" role="alert">
      <h1 class="h5 mb-2">Unable to load vendor workspace</h1>
      <p class="small text-muted-replate mb-3">${escapeHtml(message)}</p>
      <button type="button" id="gate-retry-btn" class="btn-replate-primary btn-sm-replate">
        Try again
      </button>
    </div>
  `;
  document
    .getElementById("gate-retry-btn")
    ?.addEventListener("click", () => bootstrapVendorWorkspace());
}

/* -------------------------------------------------------------------------- */
/* Overview & Listings Rendering                                              */
/* -------------------------------------------------------------------------- */

async function refreshSummary() {
  const summary = await fetchVendorSummary();
  if (statTotalEl) statTotalEl.textContent = String(summary.total_listings ?? 0);
  if (statActiveEl) statActiveEl.textContent = String(summary.active_listings ?? 0);
  if (statPausedEl) statPausedEl.textContent = String(summary.paused_listings ?? 0);
  if (statInactiveEl) {
    statInactiveEl.textContent = String(
      summary.unavailable_or_expired_listings ?? 0
    );
  }
}

function renderListingRowHTML(listing) {
  const meta = statusMeta(listing.status);
  const imgUrl = resolveMediaUrl(listing.image_url);
  const pickupStr = formatPickupWindow(
    listing.pickup_start_at,
    listing.pickup_end_at
  );

  const canEdit = ["active", "paused", "draft", "sold_out"].includes(
    listing.status
  );
  const canPause = listing.status === "active";
  const canResume =
    listing.status === "paused" || listing.status === "draft";
  const canMarkUnavailable = listing.status !== "removed";

  const thumbHtml = imgUrl
    ? `<img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(
        listing.title
      )}" class="vendor-listing-thumb" loading="lazy" />
       <div class="vendor-listing-thumb-fallback d-none">${escapeHtml(
         listing.category.name
       )}</div>`
    : `<div class="vendor-listing-thumb-fallback">${escapeHtml(
        listing.category.name
      )}</div>`;

  return `
    <article
      class="vendor-listing-row"
      data-vendor-listing-id="${escapeHtml(listing.id)}"
      aria-labelledby="v-title-${escapeHtml(listing.id)}"
    >
      <div class="d-flex flex-column flex-sm-row gap-3">
        <div>${thumbHtml}</div>

        <div class="flex-grow-1 min-w-0">
          <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-1">
            <div class="d-flex flex-wrap align-items-center gap-2">
              <h3 id="v-title-${escapeHtml(listing.id)}" class="h6 mb-0">
                ${escapeHtml(listing.title)}
              </h3>
              <span class="badge-category">${escapeHtml(listing.category.name)}</span>
            </div>
            <span class="${meta.cls}" data-listing-status="${escapeHtml(listing.status)}">
              ${escapeHtml(meta.label)}
            </span>
          </div>

          <div class="small text-muted-replate mb-2">
            <span class="text-decoration-line-through me-1">
              ${escapeHtml(formatMoney(listing.original_price, listing.currency_code))}
            </span>
            <strong class="text-dark me-2">
              ${escapeHtml(formatMoney(listing.discounted_price, listing.currency_code))}
            </strong>
            ·
            <strong class="ms-1" data-listing-avail="${escapeHtml(listing.available_quantity)}">
              ${escapeHtml(listing.available_quantity)}
            </strong>
            of ${escapeHtml(listing.initial_quantity)} portions available
          </div>

          <div class="small text-muted-replate mb-3">
            Pickup: ${escapeHtml(pickupStr)} · ${escapeHtml(listing.vendor.area)}
          </div>

          <div class="d-flex flex-wrap align-items-center gap-2">
            ${
              canEdit
                ? `<button type="button" class="btn-replate-secondary btn-sm-replate" data-action="edit" data-id="${escapeHtml(
                    listing.id
                  )}">Edit / Image</button>`
                : ""
            }
            ${
              canPause
                ? `<button type="button" class="btn-replate-secondary btn-sm-replate" data-action="pause" data-id="${escapeHtml(
                    listing.id
                  )}" data-title="${escapeHtml(listing.title)}">Pause</button>`
                : ""
            }
            ${
              canResume
                ? `<button type="button" class="btn-replate-primary btn-sm-replate" data-action="resume" data-id="${escapeHtml(
                    listing.id
                  )}">Resume</button>`
                : ""
            }
            ${
              canMarkUnavailable
                ? `<button type="button" class="btn btn-outline-danger btn-sm" data-action="unavailable" data-id="${escapeHtml(
                    listing.id
                  )}" data-title="${escapeHtml(listing.title)}">Mark unavailable</button>`
                : ""
            }
          </div>
        </div>
      </div>
    </article>
  `;
}

function attachThumbFallbacks() {
  if (!listingsListEl) return;
  listingsListEl.querySelectorAll(".vendor-listing-thumb").forEach((img) => {
    img.addEventListener("error", () => {
      img.classList.add("d-none");
      const fb = img.nextElementSibling;
      if (fb && fb.classList.contains("vendor-listing-thumb-fallback")) {
        fb.classList.remove("d-none");
      }
    });
  });
}

function renderPagination() {
  if (!paginationEl) return;
  if (state.pages <= 1 || state.total === 0) {
    paginationEl.classList.add("d-none");
    paginationEl.innerHTML = "";
    return;
  }

  paginationEl.classList.remove("d-none");
  paginationEl.innerHTML = `
    <button
      type="button"
      class="btn-replate-secondary btn-sm-replate"
      id="v-page-prev"
      ${state.page <= 1 ? "disabled" : ""}
    >&larr; Previous</button>
    <span class="small text-muted-replate">
      Page <strong>${escapeHtml(state.page)}</strong> of <strong>${escapeHtml(state.pages)}</strong>
    </span>
    <button
      type="button"
      class="btn-replate-secondary btn-sm-replate"
      id="v-page-next"
      ${state.page >= state.pages ? "disabled" : ""}
    >Next &rarr;</button>
  `;

  document.getElementById("v-page-prev")?.addEventListener("click", () => {
    if (state.page > 1) {
      state.page -= 1;
      loadVendorListings();
    }
  });
  document.getElementById("v-page-next")?.addEventListener("click", () => {
    if (state.page < state.pages) {
      state.page += 1;
      loadVendorListings();
    }
  });
}

async function loadVendorListings() {
  if (!listingsListEl || !listingsStateEl || !listingsSummaryEl) return;

  listingsSummaryEl.textContent = "Loading your listings…";
  listingsListEl.innerHTML = "";
  paginationEl?.classList.add("d-none");
  listingsStateEl.classList.remove("d-none");
  listingsStateEl.innerHTML = `
    <div class="py-4 text-center" role="status">
      <div class="spinner-border spinner-border-sm text-success mb-2" role="status"></div>
      <p class="small text-muted-replate mb-0">Loading listings…</p>
    </div>
  `;

  try {
    const res = await fetchVendorListings({
      status: state.statusFilter,
      page: state.page,
      pageSize: state.pageSize
    });

    state.items = Array.isArray(res.items) ? res.items : [];
    state.total = Number(res.total || 0);
    state.page = Number(res.page || 1);
    state.pages = Number(res.pages || 1);

    listingsSummaryEl.textContent =
      state.total === 1
        ? "Showing 1 listing"
        : `Showing ${state.items.length} of ${state.total} listings`;

    if (state.items.length === 0) {
      listingsStateEl.innerHTML = `
        <div class="py-4 text-center" role="status">
          <p class="fw-semibold mb-1">No listings to display</p>
          <p class="small text-muted-replate mb-0">
            ${
              state.statusFilter === "all"
                ? "Use the Create surplus listing form to publish your first food offer."
                : "No listings match the selected status filter."
            }
          </p>
        </div>
      `;
      return;
    }

    listingsStateEl.classList.add("d-none");
    listingsStateEl.innerHTML = "";
    listingsListEl.innerHTML = state.items.map(renderListingRowHTML).join("");
    attachThumbFallbacks();
    renderPagination();
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      redirectToLogin(true);
      return;
    }
    listingsSummaryEl.textContent = "Unable to load listings.";
    listingsStateEl.classList.remove("d-none");
    listingsStateEl.innerHTML = `
      <div class="py-4 text-center" role="alert">
        <p class="small text-danger mb-2">${escapeHtml(
          err?.message || "Failed to load vendor listings."
        )}</p>
        <button type="button" id="retry-vendor-listings" class="btn-replate-secondary btn-sm-replate">
          Retry
        </button>
      </div>
    `;
    document
      .getElementById("retry-vendor-listings")
      ?.addEventListener("click", () => loadVendorListings());
  }
}

async function loadVendorReservations() {
  if (!resListEl || !resStateEl || !resSummaryEl) return;

  resSummaryEl.textContent = "Loading incoming reservations…";
  resListEl.innerHTML = "";
  resStateEl.classList.remove("d-none");
  resStateEl.innerHTML = `
    <div class="py-3 text-center" role="status">
      <div class="spinner-border spinner-border-sm text-success mb-2" role="status"></div>
      <p class="small text-muted-replate mb-0">Loading reservations…</p>
    </div>
  `;

  try {
    const res = await fetchVendorReservations({ status: reservationStatusFilter });
    const items = Array.isArray(res.items) ? res.items : [];
    const total = Number(res.total || 0);
    resSummaryEl.textContent =
      total === 1
        ? "1 reservation for your listings"
        : `${total} reservations for your listings`;

    if (items.length === 0) {
      resStateEl.innerHTML = `
        <div class="py-3 text-center" role="status">
          <p class="small text-muted-replate mb-0">No reservations match this filter.</p>
        </div>
      `;
      return;
    }

    resStateEl.classList.add("d-none");
    resStateEl.innerHTML = "";
    resListEl.innerHTML = items
      .map((item) => {
        const badgeCls =
          item.status === "confirmed"
            ? "status-badge status-badge--active"
            : item.status === "collected"
            ? "status-badge status-badge--inactive"
            : "status-badge status-badge--paused";
        const badgeLabel =
          item.status === "confirmed"
            ? "Confirmed · Expected"
            : item.status === "collected"
            ? "Collected"
            : "Cancelled";
        const pickupStr = formatPickupWindow(
          item.listing.pickup_start_at,
          item.listing.pickup_end_at
        );
        const totalStr = formatMoney(item.total_price, item.currency_code);

        return `
          <article class="vendor-listing-row" data-vendor-res-id="${escapeHtml(item.id)}">
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-1">
              <span class="small fw-semibold">
                Reservation #${escapeHtml(item.id)} · ${escapeHtml(item.listing.title)}
              </span>
              <span class="${badgeCls}" data-vendor-res-status="${escapeHtml(item.status)}">
                ${escapeHtml(badgeLabel)}
              </span>
            </div>
            <div class="small text-muted-replate mb-2">
              Customer: <strong>${escapeHtml(item.customer?.full_name || "Customer")}</strong>
              (${escapeHtml(item.customer?.email || "")})
              · Qty: <strong>${escapeHtml(item.quantity)}</strong>
              · Total: <strong class="text-dark">${escapeHtml(totalStr)}</strong>
            </div>
            <div class="small text-muted-replate mb-2">
              Pickup window: ${escapeHtml(pickupStr)}
            </div>
            ${
              item.status === "confirmed"
                ? `<button
                     type="button"
                     class="btn-replate-primary btn-sm-replate"
                     data-res-action="collect"
                     data-res-id="${escapeHtml(item.id)}"
                     data-res-customer="${escapeHtml(item.customer?.full_name || "Customer")}"
                   >Mark collected</button>`
                : ""
            }
          </article>
        `;
      })
      .join("");
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      redirectToLogin(true);
      return;
    }
    resStateEl.innerHTML = `<p class="small text-danger mb-0">${escapeHtml(
      err?.message || "Failed to load vendor reservations."
    )}</p>`;
  }
}

resListEl?.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-res-action='collect']");
  if (!btn) return;
  const resId = Number(btn.getAttribute("data-res-id"));
  const customerName = btn.getAttribute("data-res-customer") || "this customer";
  if (!Number.isFinite(resId)) return;

  openStatusConfirmation({
    title: "Mark reservation as collected?",
    message: `Confirm that ${customerName} has collected Reservation #${resId}. This action cannot be undone.`,
    confirmLabel: "Mark collected",
    onConfirm: async () => {
      try {
        await updateVendorReservationStatus(resId, "collected");
        await loadVendorReservations();
        showBanner(`Reservation #${resId} marked as collected.`, "info");
      } catch (err) {
        handleApiFailure(err, "Could not mark reservation as collected.");
      }
    }
  });
});

resStatusFilterEl?.addEventListener("change", (e) => {
  reservationStatusFilter = e.target.value || "all";
  loadVendorReservations();
});

async function refreshWorkspaceData() {
  await Promise.all([
    refreshSummary(),
    loadVendorListings(),
    loadVendorReservations()
  ]);
}

/* -------------------------------------------------------------------------- */
/* Create & Partial-Edit Form Modes                                           */
/* -------------------------------------------------------------------------- */

function setCreateFormMode() {
  state.editingSnapshot = null;
  clearFormErrors();
  formEl?.reset();

  if (formHeadingEl) formHeadingEl.textContent = "Create surplus listing";
  if (submitBtn) submitBtn.textContent = "Publish listing";
  if (qtyInput) qtyInput.min = "1";
  cancelEditBtn?.classList.add("d-none");
  currentImageWrap?.classList.add("d-none");

  // Default sensible pickup window (+10 mins to +3 hours) and vendor's stored pickup location
  const now = new Date();
  const defaultStart = new Date(now.getTime() + 10 * 60 * 1000);
  const defaultEnd = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  if (startInput) startInput.value = toLocalDatetimeInputValue(defaultStart);
  if (endInput) endInput.value = toLocalDatetimeInputValue(defaultEnd);

  const vp = state.vendorUser?.vendor_profile;
  if (vp) {
    ensureAreaOption(vp.area);
    if (addressInput) addressInput.value = vp.address || "";
  }
}

async function enterEditFormMode(listingId) {
  clearFormErrors();
  try {
    // Always fetch latest persisted values before editing
    const listing = await fetchVendorListingById(listingId);
    state.editingSnapshot = listing;

    if (formHeadingEl) {
      formHeadingEl.textContent = `Edit listing: ${listing.title}`;
    }
    if (submitBtn) submitBtn.textContent = "Save changes";
    if (qtyInput) qtyInput.min = "0";
    cancelEditBtn?.classList.remove("d-none");

    if (titleInput) titleInput.value = listing.title;
    if (categorySelect) categorySelect.value = String(listing.category.id);
    if (descInput) descInput.value = listing.description;
    if (origPriceInput) origPriceInput.value = String(listing.original_price);
    if (discPriceInput) discPriceInput.value = String(listing.discounted_price);
    if (qtyInput) qtyInput.value = String(listing.available_quantity);
    if (startInput) {
      startInput.value = toLocalDatetimeInputValue(listing.pickup_start_at);
    }
    if (endInput) {
      endInput.value = toLocalDatetimeInputValue(listing.pickup_end_at);
    }

    ensureAreaOption(listing.vendor.area);
    if (addressInput) addressInput.value = listing.vendor.address || "";
    if (imageInput) imageInput.value = "";

    const existingImgUrl = resolveMediaUrl(listing.image_url);
    if (existingImgUrl && currentImageWrap && currentImageEl) {
      currentImageEl.src = existingImgUrl;
      currentImageWrap.classList.remove("d-none");
    } else {
      currentImageWrap?.classList.add("d-none");
    }

    formColumnEl?.scrollIntoView({ behavior: "smooth", block: "start" });
    titleInput?.focus();
  } catch (err) {
    handleApiFailure(err, "Could not load listing for editing.");
  }
}

function applyValidationErrors(errors) {
  setFieldError(titleInput, titleError, errors.title || "");
  setFieldError(categorySelect, categoryError, errors.category || "");
  setFieldError(descInput, descError, errors.description || "");
  setFieldError(origPriceInput, origPriceError, errors.originalPrice || "");
  setFieldError(discPriceInput, discPriceError, errors.discountedPrice || "");
  setFieldError(qtyInput, qtyError, errors.quantity || "");
  setFieldError(startInput, startError, errors.pickupStart || "");
  setFieldError(endInput, endError, errors.pickupEnd || "");
  setFieldError(areaSelect, areaError, errors.area || "");
  setFieldError(addressInput, addressError, errors.address || "");
  setFieldError(imageInput, imageError, errors.image || "");
}

async function syncVendorPickupLocationIfChanged(areaVal, addressVal) {
  const currentVp = state.vendorUser?.vendor_profile;
  if (!currentVp) return false;

  const profilePatch = {};
  if (areaVal !== (currentVp.area || "")) {
    profilePatch.area = areaVal;
  }
  if (addressVal !== (currentVp.address || "")) {
    profilePatch.address = addressVal;
  }

  if (Object.keys(profilePatch).length === 0) {
    return false;
  }

  const updatedVp = await updateVendorProfile(profilePatch);
  state.vendorUser.vendor_profile = {
    ...currentVp,
    ...updatedVp
  };
  updateHeaderSubtitle();
  return true;
}

formEl?.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearFormErrors();

  const isEdit = Boolean(state.editingSnapshot);
  const selectedFile = imageInput?.files?.[0] || null;

  const rawValues = {
    title: titleInput?.value || "",
    description: descInput?.value || "",
    categoryId: categorySelect?.value || "",
    originalPrice: origPriceInput?.value ?? "",
    discountedPrice: discPriceInput?.value ?? "",
    quantity: qtyInput?.value ?? "",
    pickupStart: startInput?.value || "",
    pickupEnd: endInput?.value || "",
    area: areaSelect?.value || "",
    address: addressInput?.value || "",
    imageFile: selectedFile,
    isEdit
  };

  const errors = validateListingFormFields(rawValues);
  applyValidationErrors(errors);
  if (Object.keys(errors).length > 0) {
    return;
  }

  if (submitBtn) submitBtn.disabled = true;

  try {
    const cleanTitle = rawValues.title.trim();
    const cleanDesc = rawValues.description.trim();
    const catNum = Number(rawValues.categoryId);
    const origFixed = Number(rawValues.originalPrice).toFixed(2);
    const discFixed = Number(rawValues.discountedPrice).toFixed(2);
    const qtyNum = Number(rawValues.quantity);
    const cleanArea = rawValues.area.trim();
    const cleanAddr = rawValues.address.trim();

    // Update vendor pickup area/address only if modified
    const profileChanged = await syncVendorPickupLocationIfChanged(
      cleanArea,
      cleanAddr
    );

    if (!isEdit) {
      // CREATE MODE
      const created = await createVendorListing({
        title: cleanTitle,
        description: cleanDesc,
        category_id: catNum,
        original_price: origFixed,
        discounted_price: discFixed,
        currency_code: "PKR",
        initial_quantity: qtyNum,
        pickup_start_at: new Date(rawValues.pickupStart).toISOString(),
        pickup_end_at: new Date(rawValues.pickupEnd).toISOString(),
        publish: true
      });

      if (selectedFile) {
        await uploadVendorListingImage(created.id, selectedFile);
      }

      setCreateFormMode();
      await refreshWorkspaceData();
      showBanner(
        `Published "${created.title}" — it is now live on public Explore.`,
        "info"
      );
    } else {
      // EDIT MODE — Build partial PATCH diff containing ONLY changed fields
      const snap = state.editingSnapshot;
      const patch = {};

      if (cleanTitle !== snap.title) {
        patch.title = cleanTitle;
      }
      if (cleanDesc !== snap.description) {
        patch.description = cleanDesc;
      }
      if (catNum !== Number(snap.category.id)) {
        patch.category_id = catNum;
      }
      if (origFixed !== Number(snap.original_price).toFixed(2)) {
        patch.original_price = origFixed;
      }
      if (discFixed !== Number(snap.discounted_price).toFixed(2)) {
        patch.discounted_price = discFixed;
      }
      if (qtyNum !== Number(snap.available_quantity)) {
        patch.available_quantity = qtyNum;
      }
      if (
        rawValues.pickupStart !==
        toLocalDatetimeInputValue(snap.pickup_start_at)
      ) {
        patch.pickup_start_at = new Date(rawValues.pickupStart).toISOString();
      }
      if (
        rawValues.pickupEnd !== toLocalDatetimeInputValue(snap.pickup_end_at)
      ) {
        patch.pickup_end_at = new Date(rawValues.pickupEnd).toISOString();
      }

      const hasListingPatch = Object.keys(patch).length > 0;
      if (!hasListingPatch && !selectedFile && !profileChanged) {
        showBanner("No changes were made to this listing.", "info");
        setCreateFormMode();
        return;
      }

      if (hasListingPatch) {
        await updateVendorListing(snap.id, patch);
      }
      if (selectedFile) {
        await uploadVendorListingImage(snap.id, selectedFile);
      }

      const updatedTitle = patch.title || snap.title;
      setCreateFormMode();
      await refreshWorkspaceData();
      showBanner(`Updated "${updatedTitle}" successfully.`, "info");
    }
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      redirectToLogin(true);
      return;
    }
    if (formErrorBannerEl) {
      formErrorBannerEl.textContent =
        err?.message || "Could not save listing. Please review your inputs.";
      formErrorBannerEl.classList.remove("d-none");
    }
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
});

cancelEditBtn?.addEventListener("click", () => setCreateFormMode());
newListingModeBtn?.addEventListener("click", () => {
  setCreateFormMode();
  titleInput?.focus();
});

/* -------------------------------------------------------------------------- */
/* Status Management & Confirmation Modal                                     */
/* -------------------------------------------------------------------------- */

function openStatusConfirmation({ title, message, confirmLabel, onConfirm }) {
  state.pendingConfirmAction = onConfirm;
  if (confirmTitleEl) confirmTitleEl.textContent = title;
  if (confirmMsgEl) confirmMsgEl.textContent = message;
  if (confirmActionBtn) confirmActionBtn.textContent = confirmLabel;
  window.bootstrap?.Modal.getOrCreateInstance(confirmModalEl)?.show();
}

confirmActionBtn?.addEventListener("click", async () => {
  const fn = state.pendingConfirmAction;
  if (!fn) return;
  confirmActionBtn.disabled = true;
  try {
    await fn();
    window.bootstrap?.Modal.getInstance(confirmModalEl)?.hide();
  } finally {
    confirmActionBtn.disabled = false;
    state.pendingConfirmAction = null;
  }
});

listingsListEl?.addEventListener("click", async (event) => {
  const btn = event.target.closest("button[data-action]");
  if (!btn) return;

  const action = btn.getAttribute("data-action");
  const listingId = Number(btn.getAttribute("data-id"));
  const listingTitle = btn.getAttribute("data-title") || "this listing";
  if (!Number.isFinite(listingId)) return;

  if (action === "edit") {
    await enterEditFormMode(listingId);
    return;
  }

  if (action === "resume") {
    btn.disabled = true;
    try {
      const resumed = await resumeVendorListing(listingId);
      await refreshWorkspaceData();
      showBanner(
        `Resumed "${resumed.title}" — it is visible on public Explore again.`,
        "info"
      );
    } catch (err) {
      handleApiFailure(err, "Unable to resume listing.");
    } finally {
      btn.disabled = false;
    }
    return;
  }

  if (action === "pause") {
    openStatusConfirmation({
      title: "Pause active listing?",
      message: `Pausing "${listingTitle}" temporarily hides it from public Explore until you resume it.`,
      confirmLabel: "Pause listing",
      onConfirm: async () => {
        try {
          const paused = await pauseVendorListing(listingId);
          await refreshWorkspaceData();
          showBanner(
            `Paused "${paused.title}" — hidden from public Explore.`,
            "info"
          );
        } catch (err) {
          handleApiFailure(err, "Unable to pause listing.");
        }
      }
    });
    return;
  }

  if (action === "unavailable") {
    openStatusConfirmation({
      title: "Mark listing unavailable?",
      message: `Marking "${listingTitle}" unavailable closes it permanently so customers can no longer discover or reserve it.`,
      confirmLabel: "Mark unavailable",
      onConfirm: async () => {
        try {
          const closed = await markVendorListingUnavailable(listingId);
          if (state.editingSnapshot?.id === listingId) {
            setCreateFormMode();
          }
          await refreshWorkspaceData();
          showBanner(`Marked "${closed.title}" as unavailable.`, "info");
        } catch (err) {
          handleApiFailure(err, "Unable to mark listing unavailable.");
        }
      }
    });
  }
});

statusFilterEl?.addEventListener("change", (e) => {
  state.statusFilter = e.target.value || "all";
  state.page = 1;
  loadVendorListings();
});

/* -------------------------------------------------------------------------- */
/* Workspace Bootstrap                                                        */
/* -------------------------------------------------------------------------- */

function updateHeaderSubtitle() {
  const vp = state.vendorUser?.vendor_profile;
  if (!vp) return;
  if (businessHeadingEl) {
    businessHeadingEl.textContent = vp.business_name || "Vendor Workspace";
  }
  if (businessSubtitleEl) {
    businessSubtitleEl.textContent = `Pickup location: ${vp.address} (${vp.area}, Lahore)`;
  }
}

async function populateCategorySelect() {
  if (!categorySelect) return;
  const categories = await fetchCategories();
  state.categories = Array.isArray(categories) ? categories : [];
  categorySelect.innerHTML = [
    `<option value="">Select category…</option>`,
    ...state.categories.map(
      (cat) =>
        `<option value="${escapeHtml(cat.id)}">${escapeHtml(cat.name)}</option>`
    )
  ].join("");
}

async function bootstrapVendorWorkspace() {
  await initSharedLayout("vendor-workspace");

  let user;
  try {
    user = await fetchAuthenticatedUser();
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      redirectToLogin(false);
      return;
    }
    if (err instanceof ApiError && err.status === 403) {
      renderGateError(err.message || "Your account has been suspended.");
      return;
    }
    renderGateError(
      err?.message || "Could not verify your session with the RePlate server."
    );
    return;
  }

  state.vendorUser = user;

  // Prevent customers (or non-vendors) from accessing vendor management
  if (user.role !== "vendor") {
    workspaceEl?.classList.add("d-none");
    renderRoleDeniedGate(user);
    return;
  }

  // Handle pending, rejected, or suspended vendor approval clearly
  const approvalStatus = user.vendor_profile?.approval_status;
  if (approvalStatus !== "approved") {
    workspaceEl?.classList.add("d-none");
    renderUnapprovedVendorGate(user);
    return;
  }

  // Approved active vendor -> reveal functional workspace
  gateEl?.classList.add("d-none");
  workspaceEl?.classList.remove("d-none");
  updateHeaderSubtitle();

  try {
    await populateCategorySelect();
    setCreateFormMode();
    await refreshWorkspaceData();
  } catch (err) {
    handleApiFailure(err, "Failed to initialize workspace data.");
  }
}

bootstrapVendorWorkspace();
