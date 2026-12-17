/**
 * RePlate Shared Navigation & Footer Module
 * Keeps header and footer consistent across all pages and reflects live session state.
 */

import { fetchCurrentUser, logoutUser } from "./api.js";
import { escapeHtml } from "./validators.js";

let cachedCurrentUser = undefined;

export async function initSharedLayout(activePage = "") {
  const headerEl = document.getElementById("site-header");
  const footerEl = document.getElementById("site-footer");

  if (headerEl) {
    headerEl.innerHTML = buildHeaderHTML(activePage, null);
  }

  if (footerEl) {
    footerEl.innerHTML = buildFooterHTML();
  }

  const user = await fetchCurrentUser();
  cachedCurrentUser = user;

  if (user && headerEl) {
    const vendorNavLink = document.getElementById("nav-vendor-link");
    if (vendorNavLink && user.role === "vendor") {
      vendorNavLink.textContent = "Vendor Workspace";
      vendorNavLink.setAttribute("href", "vendor-dashboard.html");
      if (activePage === "vendor-workspace") {
        vendorNavLink.setAttribute("aria-current", "page");
      }
    } else if (vendorNavLink && user.role === "customer") {
      vendorNavLink.textContent = "My Reservations";
      vendorNavLink.setAttribute("href", "my-reservations.html");
      if (activePage === "my-reservations") {
        vendorNavLink.setAttribute("aria-current", "page");
      }
    } else if (vendorNavLink && user.role === "admin") {
      vendorNavLink.textContent = "Admin Console";
      vendorNavLink.setAttribute("href", "admin-dashboard.html");
      if (activePage === "admin-dashboard") {
        vendorNavLink.setAttribute("aria-current", "page");
      }
    }

    const authContainer = document.getElementById("nav-auth-actions");
    if (authContainer) {
      authContainer.innerHTML = buildAuthenticatedActionsHTML(user);
      const logoutBtn = document.getElementById("nav-logout-btn");
      logoutBtn?.addEventListener("click", async () => {
        logoutBtn.setAttribute("disabled", "true");
        try {
          await logoutUser();
        } finally {
          cachedCurrentUser = null;
          window.location.href = "explore.html";
        }
      });
    }
  }

  return user;
}

export function getCachedCurrentUser() {
  return cachedCurrentUser || null;
}

function ariaCurrent(activePage, target) {
  return activePage === target ? 'aria-current="page"' : "";
}

function formatUserBadge(user) {
  if (user.role === "vendor") {
    const approval = user.vendor_profile?.approval_status || "pending";
    return approval === "approved" ? "Vendor" : `Vendor · ${approval}`;
  }
  if (user.role === "admin") {
    return "Admin";
  }
  return "Customer";
}

function buildAuthenticatedActionsHTML(user) {
  return `
    <span class="badge-category px-2 py-1" id="nav-user-pill">
      ${escapeHtml(user.full_name)} · ${escapeHtml(formatUserBadge(user))}
    </span>
    <button
      type="button"
      id="nav-logout-btn"
      class="btn-replate-secondary btn-sm-replate"
    >Sign out</button>
  `;
}

function buildHeaderHTML(activePage) {
  return `
    <nav class="navbar navbar-expand-md site-navbar" aria-label="Primary navigation">
      <div class="container-replate d-flex flex-wrap align-items-center justify-content-between py-2">
        <a class="brand-link" href="index.html">
          <img src="../assets/icons/replate-mark.svg" alt="" class="brand-mark" width="32" height="32" />
          <span>RePlate</span>
        </a>

        <button
          class="navbar-toggler border-0 shadow-none"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#replatePrimaryNav"
          aria-controls="replatePrimaryNav"
          aria-expanded="false"
          aria-label="Toggle navigation menu"
        >
          <span class="navbar-toggler-icon"></span>
        </button>

        <div class="collapse navbar-collapse" id="replatePrimaryNav">
          <ul class="navbar-nav ms-md-4 me-auto mb-2 mb-md-0 gap-md-1 mt-2 mt-md-0">
            <li class="nav-item">
              <a class="nav-link nav-link-replate" href="index.html" ${ariaCurrent(activePage, "home")}>Home</a>
            </li>
            <li class="nav-item">
              <a class="nav-link nav-link-replate" href="explore.html" ${ariaCurrent(activePage, "explore")}>Explore Food</a>
            </li>
            <li class="nav-item">
              <a id="nav-vendor-link" class="nav-link nav-link-replate" href="partner.html" ${ariaCurrent(activePage, "partner")}>Partner with RePlate</a>
            </li>
          </ul>

          <div id="nav-auth-actions" class="d-flex flex-wrap align-items-center gap-2 pt-2 pt-md-0 border-top border-md-0">
            <a
              class="btn-replate-secondary btn-sm-replate"
              href="login.html"
              ${ariaCurrent(activePage, "login")}
            >Sign in</a>
            <a
              class="btn-replate-primary btn-sm-replate"
              href="register.html"
              ${ariaCurrent(activePage, "register")}
            >Create account</a>
          </div>
        </div>
      </div>
    </nav>
  `;
}

function buildFooterHTML() {
  return `
    <div class="site-footer">
      <div class="container-replate">
        <div class="row gy-3 align-items-center justify-content-between">
          <div class="col-12 col-md-6">
            <div class="d-flex align-items-center gap-2 mb-1">
              <img src="../assets/icons/replate-mark.svg" alt="" width="22" height="22" />
              <strong class="text-dark">RePlate</strong>
              <span>· Lahore, Pakistan (PKR)</span>
            </div>
            <p class="mb-0 small">
              Good food should be eaten, not wasted. Reserve nearby surplus portions online and collect directly from the vendor.
            </p>
          </div>
          <div class="col-12 col-md-auto">
            <ul class="list-inline mb-1">
              <li class="list-inline-item me-3"><a class="footer-link" href="explore.html">Explore Food</a></li>
              <li class="list-inline-item me-3"><a class="footer-link" href="partner.html">Partner with RePlate</a></li>
              <li class="list-inline-item me-3"><a class="footer-link" href="login.html">Sign in</a></li>
              <li class="list-inline-item"><a class="footer-link" href="register.html">Register</a></li>
            </ul>
            <p class="mb-0 small">Reserve-and-collect marketplace · Collection at vendor premises only (no delivery).</p>
          </div>
        </div>
      </div>
    </div>
  `;
}
