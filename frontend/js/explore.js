/**
 * RePlate Public Explore Food Page Module (Phase 4 — Live Backend & Mobile Map)
 * - Loads real active listings & categories from FastAPI (/api/v1/categories, /api/v1/listings)
 * - Supports search, category filter, Lahore area filter, and pagination
 * - Preserves login-intent redirect when signed-out visitor clicks Reserve
 * - Integrates Leaflet 1.9.4 + OpenStreetMap on mobile only (< 768px)
 */

import {
  createReservation,
  fetchCategories,
  fetchPublicListingById,
  fetchPublicListings,
  resolveMediaUrl
} from "./api.js";
import {
  calculateDiscountPercent,
  formatMoney,
  formatPickupWindow
} from "./formatters.js";
import { getCachedCurrentUser, initSharedLayout } from "./layout.js";
import { MobileExploreMap } from "./map.js";
import { buildSafeIntentQuery, escapeHtml } from "./validators.js";

const state = {
  query: "",
  category: "all",
  area: "all",
  page: 1,
  pageSize: 12,
  total: 0,
  pages: 1,
  items: [],
  loading: false,
  mobileView: "list"
};

const gridEl = document.getElementById("listings-grid");
const listingsSectionEl = document.getElementById("listings-section");
const paginationEl = document.getElementById("pagination-container");
const stateContainerEl = document.getElementById("explore-state-container");
const summaryEl = document.getElementById("results-summary");
const feedbackBannerEl = document.getElementById("explore-feedback-banner");
const searchInputEl = document.getElementById("search-input");
const areaSelectEl = document.getElementById("area-select");
const categoryContainerEl = document.getElementById("category-filters");
const resetBtnEl = document.getElementById("reset-filters-btn");

const btnViewList = document.getElementById("btn-view-list");
const btnViewMap = document.getElementById("btn-view-map");
const mobileMapSection = document.getElementById("mobile-map-section");
const btnLocateMe = document.getElementById("btn-locate-me");
const returnToListBtn = document.getElementById("return-to-list-btn");
const mapStatusNoteEl = document.getElementById("map-status-note");

const detailModalEl = document.getElementById("listingDetailModal");
const detailBodyEl = document.getElementById("listing-detail-body");
const detailTitleEl = document.getElementById("listingDetailModalLabel");

const mobileMap = new MobileExploreMap({
  containerId: "mobile-leaflet-map",
  statusNoteEl: mapStatusNoteEl,
  onSelectListing: (listingId) => openListingDetails(listingId)
});

let searchDebounceTimer = null;
let activeRequestCounter = 0;

function buildReserveActionHTML(listing, extraClasses = "btn-sm-replate") {
  const currentUser = getCachedCurrentUser();
  const idStr = String(listing.id);

  if (!currentUser) {
    const loginReserveHref = `login.html${buildSafeIntentQuery({
      listingId: idStr,
      nextPage: "explore.html"
    })}`;
    return `
      <a
        href="${escapeHtml(loginReserveHref)}"
        class="btn-replate-primary ${extraClasses}"
        data-reserve-id="${escapeHtml(idStr)}"
        aria-label="Reserve ${escapeHtml(listing.title)} from ${escapeHtml(listing.vendor.business_name)} (requires sign in)"
      >
        Reserve
      </a>
    `;
  }

  return `
    <button
      type="button"
      class="btn-replate-primary ${extraClasses}"
      data-open-details-id="${escapeHtml(idStr)}"
    >
      Reserve
    </button>
  `;
}

function renderCardHTML(listing) {
  const discountPct = calculateDiscountPercent(
    listing.original_price,
    listing.discounted_price
  );

  const isLowStock = listing.available_quantity <= 3;
  const portionClass = isLowStock
    ? "portion-status portion-status--low"
    : "portion-status portion-status--available";
  const portionLabel = isLowStock
    ? `Only ${listing.available_quantity} portions left`
    : `${listing.available_quantity} portions available`;

  const resolvedImg = resolveMediaUrl(listing.image_url);
  const pickupStr = formatPickupWindow(
    listing.pickup_start_at,
    listing.pickup_end_at
  );

  const mediaHtml = resolvedImg
    ? `
      <img
        src="${escapeHtml(resolvedImg)}"
        alt="${escapeHtml(listing.title)}"
        class="listing-img"
        loading="lazy"
      />
      <div class="listing-img-fallback d-none">
        <span>${escapeHtml(listing.category.name)} · ${escapeHtml(listing.vendor.area)}</span>
      </div>
    `
    : `
      <div class="listing-img-fallback">
        <span>${escapeHtml(listing.category.name)} · ${escapeHtml(listing.vendor.area)}</span>
      </div>
    `;

  return `
    <div class="col-12 col-md-6 col-lg-4" id="listing-${escapeHtml(listing.id)}">
      <article class="listing-card" aria-labelledby="title-${escapeHtml(listing.id)}">
        <div class="listing-media">
          ${mediaHtml}
          ${
            discountPct > 0
              ? `<span class="badge-discount">Save ${discountPct}%</span>`
              : ""
          }
        </div>

        <div class="listing-body">
          <div class="d-flex align-items-center justify-content-between gap-2 mb-1">
            <span class="listing-vendor">${escapeHtml(listing.vendor.business_name)} · ${escapeHtml(listing.vendor.area)}</span>
            <span class="badge-category">${escapeHtml(listing.category.name)}</span>
          </div>

          <h2 id="title-${escapeHtml(listing.id)}" class="listing-title">
            <button
              type="button"
              class="listing-title-btn"
              data-open-details-id="${escapeHtml(listing.id)}"
            >
              ${escapeHtml(listing.title)}
            </button>
          </h2>

          <p class="listing-desc">${escapeHtml(listing.description)}</p>

          <ul class="listing-meta-list" aria-label="Pickup and availability details">
            <li class="listing-meta-item">
              <span class="meta-label">Availability</span>
              <span class="${portionClass}">${escapeHtml(portionLabel)}</span>
            </li>
            <li class="listing-meta-item">
              <span class="meta-label">Pickup window</span>
              <span class="fw-medium text-end">${escapeHtml(pickupStr)}</span>
            </li>
            <li class="listing-meta-item">
              <span class="meta-label">Collection</span>
              <span class="text-end text-truncate" style="max-width: 205px;" title="${escapeHtml(listing.vendor.address)}">
                ${escapeHtml(listing.vendor.address)}
              </span>
            </li>
          </ul>

          <div class="listing-footer">
            <div class="price-group">
              <span class="price-original">Original: ${escapeHtml(formatMoney(listing.original_price, listing.currency_code))}</span>
              <span class="price-discounted">${escapeHtml(formatMoney(listing.discounted_price, listing.currency_code))}</span>
            </div>

            <div class="d-flex align-items-center gap-2">
              <button
                type="button"
                class="btn-replate-secondary btn-sm-replate"
                data-open-details-id="${escapeHtml(listing.id)}"
              >
                Details
              </button>
              ${buildReserveActionHTML(listing)}
            </div>
          </div>
        </div>
      </article>
    </div>
  `;
}

function attachImageFallbacks(rootEl) {
  if (!rootEl) return;
  rootEl.querySelectorAll(".listing-img").forEach((img) => {
    img.addEventListener("error", () => {
      img.classList.add("d-none");
      const fallback = img.nextElementSibling;
      if (fallback && fallback.classList.contains("listing-img-fallback")) {
        fallback.classList.remove("d-none");
      }
    });
  });
}

function updateFilterClearButton() {
  if (!resetBtnEl) return;
  const hasActiveFilters =
    state.query.trim() !== "" ||
    state.category !== "all" ||
    state.area !== "all";
  resetBtnEl.classList.toggle("d-none", !hasActiveFilters);
}

function renderLoadingState() {
  if (!summaryEl || !stateContainerEl || !gridEl) return;
  summaryEl.textContent = "Loading available surplus listings…";
  gridEl.innerHTML = "";
  paginationEl?.classList.add("d-none");
  stateContainerEl.classList.remove("d-none");
  stateContainerEl.innerHTML = `
    <div class="state-panel" role="status" aria-live="polite">
      <div class="spinner-border spinner-border-sm text-success mb-2" role="status" aria-hidden="true"></div>
      <h2 class="h6 mb-1">Loading surplus food offers</h2>
      <p class="small text-muted-replate mb-0">Checking active pickup windows across Lahore…</p>
    </div>
  `;
}

function renderErrorState(message) {
  if (!summaryEl || !stateContainerEl || !gridEl) return;
  summaryEl.textContent = "Could not load surplus listings.";
  gridEl.innerHTML = "";
  paginationEl?.classList.add("d-none");
  stateContainerEl.classList.remove("d-none");
  stateContainerEl.innerHTML = `
    <div class="state-panel" role="alert">
      <h2 class="h5 mb-2">Unable to load listings</h2>
      <p class="small text-muted-replate mb-3">${escapeHtml(message)}</p>
      <button type="button" id="retry-listings-btn" class="btn-replate-primary btn-sm-replate">
        Try again
      </button>
    </div>
  `;
  document
    .getElementById("retry-listings-btn")
    ?.addEventListener("click", () => loadListings());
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
      id="page-prev-btn"
      ${state.page <= 1 ? "disabled" : ""}
    >
      &larr; Previous
    </button>
    <span class="small text-muted-replate">
      Page <strong>${escapeHtml(state.page)}</strong> of <strong>${escapeHtml(state.pages)}</strong>
    </span>
    <button
      type="button"
      class="btn-replate-secondary btn-sm-replate"
      id="page-next-btn"
      ${state.page >= state.pages ? "disabled" : ""}
    >
      Next &rarr;
    </button>
  `;

  document.getElementById("page-prev-btn")?.addEventListener("click", () => {
    if (state.page > 1) {
      state.page -= 1;
      loadListings();
    }
  });

  document.getElementById("page-next-btn")?.addEventListener("click", () => {
    if (state.page < state.pages) {
      state.page += 1;
      loadListings();
    }
  });
}

function renderResults() {
  if (!gridEl || !summaryEl || !stateContainerEl) return;

  updateFilterClearButton();

  const areaSuffix =
    state.area === "all" ? "across Lahore" : `in ${state.area}, Lahore`;
  summaryEl.textContent =
    state.total === 1
      ? `Showing 1 available surplus listing ${areaSuffix}`
      : `Showing ${state.items.length} of ${state.total} available surplus listings ${areaSuffix}`;

  if (state.items.length === 0) {
    gridEl.innerHTML = "";
    paginationEl?.classList.add("d-none");
    const hasFilters =
      state.query.trim() !== "" ||
      state.category !== "all" ||
      state.area !== "all";

    stateContainerEl.classList.remove("d-none");
    stateContainerEl.innerHTML = `
      <div class="state-panel" role="status">
        <h2 class="h5 mb-2">${
          hasFilters
            ? "No matching surplus food found"
            : "No active surplus listings right now"
        }</h2>
        <p class="small text-muted-replate mb-3">
          ${
            hasFilters
              ? "Try clearing your search terms or selecting another Lahore neighborhood or food category."
              : "Check back closer to evening closing hours when Lahore bakeries, cafés, and restaurants publish surplus portions."
          }
        </p>
        ${
          hasFilters
            ? `<button type="button" id="empty-reset-btn" class="btn-replate-secondary btn-sm-replate">Show all Lahore listings</button>`
            : ""
        }
      </div>
    `;
    document
      .getElementById("empty-reset-btn")
      ?.addEventListener("click", resetAllFilters);

    if (state.mobileView === "map") {
      mobileMap.updateListings([]);
    }
    return;
  }

  stateContainerEl.classList.add("d-none");
  stateContainerEl.innerHTML = "";
  gridEl.innerHTML = state.items.map(renderCardHTML).join("");
  attachImageFallbacks(gridEl);
  renderPagination();

  if (state.mobileView === "map") {
    mobileMap.updateListings(state.items);
  }
}

async function loadCategories() {
  if (!categoryContainerEl) return;
  try {
    const categories = await fetchCategories();
    if (!Array.isArray(categories) || categories.length === 0) return;

    const pillsHtml = [
      `<button type="button" class="filter-pill" data-category="all" aria-pressed="${
        state.category === "all" ? "true" : "false"
      }">All food</button>`,
      ...categories.map(
        (cat) => `
        <button
          type="button"
          class="filter-pill"
          data-category="${escapeHtml(cat.slug)}"
          aria-pressed="${state.category === cat.slug ? "true" : "false"}"
        >
          ${escapeHtml(cat.name)}
        </button>
      `
      )
    ].join("");
    categoryContainerEl.innerHTML = pillsHtml;
  } catch {
    // Keep "All food" pill usable even if categories endpoint had a transient issue
  }
}

async function loadListings() {
  const requestId = ++activeRequestCounter;
  state.loading = true;
  renderLoadingState();

  try {
    const response = await fetchPublicListings({
      q: state.query,
      category: state.category,
      area: state.area,
      page: state.page,
      pageSize: state.pageSize
    });

    if (requestId !== activeRequestCounter) {
      return;
    }

    state.items = Array.isArray(response.items) ? response.items : [];
    state.total = Number(response.total || 0);
    state.page = Number(response.page || 1);
    state.pages = Number(response.pages || 1);
    state.loading = false;

    renderResults();
  } catch (err) {
    if (requestId !== activeRequestCounter) {
      return;
    }
    state.loading = false;
    state.items = [];
    state.total = 0;
    renderErrorState(
      err?.message || "Please check your connection and refresh the page."
    );
  }
}

async function openListingDetails(listingId) {
  if (!detailModalEl || !detailBodyEl) return;

  const modalInstance = window.bootstrap?.Modal.getOrCreateInstance(detailModalEl);
  if (detailTitleEl) {
    detailTitleEl.textContent = "Loading listing details…";
  }
  detailBodyEl.innerHTML = `
    <div class="py-4 text-center">
      <div class="spinner-border spinner-border-sm text-success mb-2" role="status"></div>
      <p class="small text-muted-replate mb-0">Fetching latest availability…</p>
    </div>
  `;
  modalInstance?.show();

  try {
    const listing = await fetchPublicListingById(listingId);
    const resolvedImg = resolveMediaUrl(listing.image_url);
    const pickupStr = formatPickupWindow(
      listing.pickup_start_at,
      listing.pickup_end_at
    );
    const discountPct = calculateDiscountPercent(
      listing.original_price,
      listing.discounted_price
    );

    if (detailTitleEl) {
      detailTitleEl.textContent = listing.title;
    }

    detailBodyEl.innerHTML = `
      <div class="row g-4">
        <div class="col-12 col-md-5">
          <div class="listing-media rounded-3 border">
            ${
              resolvedImg
                ? `<img src="${escapeHtml(resolvedImg)}" alt="${escapeHtml(listing.title)}" class="listing-img" />
                   <div class="listing-img-fallback d-none"><span>${escapeHtml(listing.category.name)}</span></div>`
                : `<div class="listing-img-fallback"><span>${escapeHtml(listing.category.name)} · ${escapeHtml(listing.vendor.area)}</span></div>`
            }
            ${
              discountPct > 0
                ? `<span class="badge-discount">Save ${discountPct}%</span>`
                : ""
            }
          </div>
        </div>

        <div class="col-12 col-md-7 d-flex flex-column">
          <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
            <span class="small fw-semibold text-muted-replate">
              ${escapeHtml(listing.vendor.business_name)} · ${escapeHtml(listing.vendor.area)}
            </span>
            <span class="badge-category">${escapeHtml(listing.category.name)}</span>
          </div>

          <p class="small mb-3">${escapeHtml(listing.description)}</p>

          <ul class="listing-meta-list mb-3">
            <li class="listing-meta-item">
              <span class="meta-label">Remaining stock</span>
              <span class="fw-semibold">${escapeHtml(listing.available_quantity)} of ${escapeHtml(listing.initial_quantity)} portions</span>
            </li>
            <li class="listing-meta-item">
              <span class="meta-label">Pickup window</span>
              <span class="fw-semibold text-end">${escapeHtml(pickupStr)}</span>
            </li>
            <li class="listing-meta-item">
              <span class="meta-label">Pickup address</span>
              <span class="text-end">${escapeHtml(listing.vendor.address)}</span>
            </li>
            <li class="listing-meta-item">
              <span class="meta-label">Fulfillment</span>
              <span class="text-end">Self-pickup at vendor counter only (no delivery)</span>
            </li>
          </ul>

            <div class="mt-auto pt-3 border-top">
              ${
                getCachedCurrentUser()?.role === "customer"
                  ? `
                <form id="modal-reserve-form" data-listing-id="${escapeHtml(listing.id)}" class="d-flex flex-wrap align-items-end justify-content-between gap-3">
                  <div class="price-group">
                    <span class="price-original">Original: ${escapeHtml(formatMoney(listing.original_price, listing.currency_code))}</span>
                    <span class="price-discounted">${escapeHtml(formatMoney(listing.discounted_price, listing.currency_code))}</span>
                  </div>
                  <div class="d-flex align-items-end gap-2">
                    <div>
                      <label for="reserve-qty-input" class="form-label-replate small mb-1">Portions</label>
                      <input
                        type="number"
                        id="reserve-qty-input"
                        class="form-control-replate"
                        style="width: 82px;"
                        min="1"
                        max="${escapeHtml(listing.available_quantity)}"
                        value="1"
                        required
                      />
                    </div>
                    <button type="submit" id="modal-reserve-submit-btn" class="btn-replate-primary">
                      Confirm reservation
                    </button>
                  </div>
                  <div id="modal-reserve-error" class="field-error w-100 d-none" role="alert"></div>
                </form>
                `
                  : getCachedCurrentUser()
                  ? `
                <div class="d-flex align-items-center justify-content-between gap-3">
                  <div class="price-group">
                    <span class="price-original">Original: ${escapeHtml(formatMoney(listing.original_price, listing.currency_code))}</span>
                    <span class="price-discounted">${escapeHtml(formatMoney(listing.discounted_price, listing.currency_code))}</span>
                  </div>
                  <span class="small text-muted-replate">Sign in with a Customer account to reserve portions.</span>
                </div>
                `
                  : `
                <div class="d-flex align-items-center justify-content-between gap-3">
                  <div class="price-group">
                    <span class="price-original">Original: ${escapeHtml(formatMoney(listing.original_price, listing.currency_code))}</span>
                    <span class="price-discounted">${escapeHtml(formatMoney(listing.discounted_price, listing.currency_code))}</span>
                  </div>
                  ${buildReserveActionHTML(listing, "")}
                </div>
                `
              }
            </div>
        </div>
      </div>
    `;
    attachImageFallbacks(detailBodyEl);
  } catch (err) {
    if (detailTitleEl) {
      detailTitleEl.textContent = "Listing unavailable";
    }
    detailBodyEl.innerHTML = `
      <p class="small text-muted-replate mb-0">
        ${escapeHtml(err?.message || "This listing may have expired or sold out.")}
      </p>
    `;
  }
}

function showReservationConfirmation(reservation) {
  if (!feedbackBannerEl) return;
  const totalStr = formatMoney(reservation.total_price, reservation.currency_code);
  const pickupStr = formatPickupWindow(
    reservation.listing.pickup_start_at,
    reservation.listing.pickup_end_at
  );
  feedbackBannerEl.className = "notice-banner notice-banner--demo";
  feedbackBannerEl.innerHTML = `
    <div class="fw-semibold mb-1">
      Reservation #${escapeHtml(reservation.id)} confirmed!
    </div>
    <div class="small mb-2">
      Reserved <strong>${escapeHtml(reservation.quantity)}</strong> portion(s) of
      <strong>${escapeHtml(reservation.listing.title)}</strong> from
      <strong>${escapeHtml(reservation.listing.vendor_name)}</strong> (${escapeHtml(totalStr)}).
      Collect during <strong>${escapeHtml(pickupStr)}</strong> at ${escapeHtml(reservation.listing.address)}.
    </div>
    <a href="my-reservations.html" class="small fw-semibold">View in My Reservations &rarr;</a>
  `;
  feedbackBannerEl.classList.remove("d-none");
  feedbackBannerEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function resetAllFilters() {
  state.query = "";
  state.category = "all";
  state.area = "all";
  state.page = 1;

  if (searchInputEl) searchInputEl.value = "";
  if (areaSelectEl) areaSelectEl.value = "all";

  if (categoryContainerEl) {
    categoryContainerEl.querySelectorAll(".filter-pill").forEach((btn) => {
      const isAll = btn.dataset.category === "all";
      btn.setAttribute("aria-pressed", isAll ? "true" : "false");
    });
  }

  loadListings();
}

function setMobileViewMode(mode) {
  state.mobileView = mode === "map" ? "map" : "list";
  const isMap = state.mobileView === "map" && window.innerWidth < 768;

  if (btnViewList && btnViewMap) {
    btnViewList.setAttribute("aria-pressed", isMap ? "false" : "true");
    btnViewMap.setAttribute("aria-pressed", isMap ? "true" : "false");
  }

  if (mobileMapSection) {
    mobileMapSection.classList.toggle("d-none", !isMap);
  }

  if (listingsSectionEl) {
    listingsSectionEl.classList.toggle("d-none", isMap);
  }

  if (isMap) {
    if (mobileMap.ensureInitialized()) {
      requestAnimationFrame(() => {
        mobileMap.refreshSize();
        mobileMap.updateListings(state.items);
      });
    }
  }
}

/* Handle Modal Reservation Submission */
document.addEventListener("submit", async (event) => {
  const form = event.target.closest("#modal-reserve-form");
  if (!form) return;
  event.preventDefault();

  const listingId = Number(form.getAttribute("data-listing-id"));
  const qtyInput = document.getElementById("reserve-qty-input");
  const errEl = document.getElementById("modal-reserve-error");
  const submitBtn = document.getElementById("modal-reserve-submit-btn");

  const qty = Number(qtyInput?.value || 0);
  if (!Number.isInteger(qty) || qty <= 0) {
    if (errEl) {
      errEl.textContent = "Please select at least 1 portion.";
      errEl.classList.remove("d-none");
    }
    return;
  }

  errEl?.classList.add("d-none");
  if (submitBtn) submitBtn.disabled = true;

  try {
    const reservation = await createReservation({ listingId, quantity: qty });
    window.bootstrap?.Modal.getInstance(detailModalEl)?.hide();
    showReservationConfirmation(reservation);
    await loadListings();
  } catch (err) {
    if (errEl) {
      errEl.textContent =
        err?.message || "Could not complete reservation. Please try again.";
      errEl.classList.remove("d-none");
    }
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
});

/* Delegate Details button clicks across Grid and Map */
document.addEventListener("click", (event) => {
  const detailsBtn = event.target.closest("[data-open-details-id]");
  if (detailsBtn) {
    const id = Number(detailsBtn.getAttribute("data-open-details-id"));
    if (Number.isFinite(id)) {
      openListingDetails(id);
    }
  }
});

/* Wire Filter Controls */
if (searchInputEl) {
  searchInputEl.addEventListener("input", (e) => {
    state.query = e.target.value;
    state.page = 1;
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(() => {
      loadListings();
    }, 220);
  });
}

if (areaSelectEl) {
  areaSelectEl.addEventListener("change", (e) => {
    state.area = e.target.value;
    state.page = 1;
    loadListings();
  });
}

if (categoryContainerEl) {
  categoryContainerEl.addEventListener("click", (e) => {
    const pill = e.target.closest(".filter-pill");
    if (!pill) return;

    state.category = pill.dataset.category || "all";
    state.page = 1;

    categoryContainerEl.querySelectorAll(".filter-pill").forEach((btn) => {
      btn.setAttribute("aria-pressed", btn === pill ? "true" : "false");
    });

    loadListings();
  });
}

resetBtnEl?.addEventListener("click", resetAllFilters);

/* Wire Mobile-only List/Map Switcher & Geolocation */
btnViewList?.addEventListener("click", () => setMobileViewMode("list"));
btnViewMap?.addEventListener("click", () => setMobileViewMode("map"));
returnToListBtn?.addEventListener("click", () => setMobileViewMode("list"));
btnLocateMe?.addEventListener("click", () => mobileMap.requestUserLocation());

/* Ensure resizing to tablet/desktop always restores the list grid & hides mobile map */
window.addEventListener("resize", () => {
  if (window.innerWidth >= 768 && state.mobileView === "map") {
    setMobileViewMode("list");
  }
});

/* Initialize layout session first so Reserve links reflect authenticated state */
async function bootstrapExplore() {
  const [, ] = await Promise.all([initSharedLayout("explore"), loadCategories()]);
  await loadListings();

  const params = new URLSearchParams(window.location.search);
  const resumedListingId = params.get("reserved_intent");
  if (resumedListingId && getCachedCurrentUser()?.role === "customer") {
    openListingDetails(Number(resumedListingId));
  }
}

bootstrapExplore();
