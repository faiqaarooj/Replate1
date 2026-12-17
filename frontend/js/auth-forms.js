/**
 * RePlate Authentication Forms Module (Phase 4 — Connected to Live Auth & Listing APIs)
 * - Powers login.html and register.html
 * - Accessible password visibility toggle
 * - Safely preserves reservation intent across login <-> registration using live listing lookup
 * - Authenticates via signed HTTP-only cookies (/api/v1/auth/login & /api/v1/auth/register)
 */

import {
  fetchPublicListingById,
  loginUser,
  registerUser
} from "./api.js";
import { formatMoney, formatPickupWindow } from "./formatters.js";
import { initSharedLayout } from "./layout.js";
import {
  buildSafeIntentQuery,
  escapeHtml,
  parseSafeNextPage,
  parseSafeReservationIntent,
  setFieldError,
  validateEmail,
  validateFullName,
  validateLoginPassword,
  validatePublicRole,
  validateRegisterPassword
} from "./validators.js";

const isLoginPage = Boolean(document.getElementById("login-form"));
const isRegisterPage = Boolean(document.getElementById("register-form"));

const urlParams = new URLSearchParams(window.location.search);
const requestedRole = (urlParams.get("role") || "").toLowerCase();
const explicitNextPage = parseSafeNextPage();

if (isLoginPage) {
  initSharedLayout("login");
  if (urlParams.get("reason") === "session_expired") {
    const feedback = document.getElementById("login-form-feedback");
    if (feedback) {
      feedback.className = "notice-banner notice-banner--info";
      feedback.textContent =
        "Your session expired or requires sign-in. Please sign in to continue.";
      feedback.classList.remove("d-none");
    }
  }
} else if (isRegisterPage) {
  initSharedLayout(requestedRole === "vendor" ? "vendor" : "register");
}

/* 1. Accessible Password Visibility Toggles */
document.querySelectorAll("[data-password-toggle]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const targetId = btn.getAttribute("data-password-toggle");
    const inputEl = targetId ? document.getElementById(targetId) : null;
    if (!inputEl) return;

    const showing = inputEl.type === "text";
    inputEl.type = showing ? "password" : "text";
    btn.textContent = showing ? "Show" : "Hide";
    btn.setAttribute("aria-pressed", showing ? "false" : "true");
    btn.setAttribute("aria-label", showing ? "Show password" : "Hide password");
  });
});

/* 2. Safe Reservation-Intent Preservation Across Login & Registration */
const intentData = parseSafeReservationIntent();
const intentBannerEl = document.getElementById("reservation-intent-banner");

async function hydrateReservationIntentBanner() {
  if (!intentData.hasReserveIntent || !intentBannerEl) return;

  const returnHref = `${intentData.nextPage}#listing-${encodeURIComponent(
    intentData.listingId
  )}`;

  /* Carry safe intent parameters forward between Sign In <-> Create Account links */
  const safeQuery = buildSafeIntentQuery({
    listingId: intentData.listingId,
    nextPage: intentData.nextPage
  });

  const toRegisterLink = document.getElementById("to-register-link");
  if (toRegisterLink && safeQuery) {
    toRegisterLink.setAttribute("href", `register.html${safeQuery}`);
  }

  const toLoginLink = document.getElementById("to-login-link");
  if (toLoginLink && safeQuery) {
    toLoginLink.setAttribute("href", `login.html${safeQuery}`);
  }

  intentBannerEl.innerHTML = `
    <div class="fw-semibold mb-1">Sign in required to reserve food</div>
    <div class="small mb-1">Sign in or create a Customer account to continue with your pickup reservation.</div>
    <a href="${escapeHtml(returnHref)}" class="small fw-semibold">&larr; Back to Explore Food</a>
  `;
  intentBannerEl.classList.remove("d-none");

  try {
    const listing = await fetchPublicListingById(intentData.listingId);
    const priceStr = formatMoney(
      listing.discounted_price,
      listing.currency_code
    );
    const windowStr = formatPickupWindow(
      listing.pickup_start_at,
      listing.pickup_end_at
    );
    intentBannerEl.innerHTML = `
      <div class="fw-semibold mb-1">Sign in required to reserve food</div>
      <div class="small mb-2">
        Selected item: <strong>${escapeHtml(listing.title)}</strong> from
        <strong>${escapeHtml(listing.vendor.business_name)}</strong>
        (${escapeHtml(priceStr)} · ${escapeHtml(windowStr)}).
      </div>
      <a href="${escapeHtml(returnHref)}" class="small fw-semibold">&larr; Back to listing on Explore</a>
    `;
  } catch {
    // Generic fallback banner above stays visible if listing ID is unavailable
  }
}

hydrateReservationIntentBanner();

function resolvePostAuthRedirect(authenticatedUser = null) {
  if (intentData.hasReserveIntent) {
    const params = new URLSearchParams({
      reserved_intent: intentData.listingId
    });
    return `${intentData.nextPage}?${params.toString()}#listing-${encodeURIComponent(
      intentData.listingId
    )}`;
  }
  if (explicitNextPage) {
    return explicitNextPage;
  }
  if (authenticatedUser?.role === "admin") {
    return "admin-dashboard.html";
  }
  if (authenticatedUser?.role === "vendor") {
    return "vendor-dashboard.html";
  }
  return "explore.html";
}

/* 3. Login Form Validation & Live POST /api/v1/auth/login */
const loginForm = document.getElementById("login-form");
if (loginForm) {
  const emailInput = document.getElementById("login-email");
  const emailError = document.getElementById("login-email-error");
  const passwordInput = document.getElementById("login-password");
  const passwordError = document.getElementById("login-password-error");
  const formFeedback = document.getElementById("login-form-feedback");
  const submitBtn = loginForm.querySelector('button[type="submit"]');

  emailInput?.addEventListener("blur", () => {
    setFieldError(emailInput, emailError, validateEmail(emailInput.value));
  });

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const emailMsg = validateEmail(emailInput.value);
    const passwordMsg = validateLoginPassword(passwordInput.value);

    setFieldError(emailInput, emailError, emailMsg);
    setFieldError(passwordInput, passwordError, passwordMsg);

    if (emailMsg || passwordMsg) {
      formFeedback.classList.add("d-none");
      (emailMsg ? emailInput : passwordInput)?.focus();
      return;
    }

    formFeedback.classList.add("d-none");
    if (submitBtn) submitBtn.disabled = true;

    try {
      const user = await loginUser({
        email: emailInput.value.trim(),
        password: passwordInput.value
      });
      window.location.href = resolvePostAuthRedirect(user);
    } catch (err) {
      formFeedback.className = "notice-banner notice-banner--error";
      formFeedback.textContent =
        err?.message || "Unable to sign in. Please check your details and try again.";
      formFeedback.classList.remove("d-none");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}

/* 4. Registration Form Validation & Live POST /api/v1/auth/register */
const registerForm = document.getElementById("register-form");
if (registerForm) {
  const roleVendorRadio = document.getElementById("role-vendor");
  const roleCustomerRadio = document.getElementById("role-customer");
  const vendorNoteEl = document.getElementById("vendor-approval-note");
  const vendorFieldsEl = document.getElementById("vendor-profile-fields");
  const roleErrorEl = document.getElementById("register-role-error");

  const nameInput = document.getElementById("register-name");
  const nameError = document.getElementById("register-name-error");
  const emailInput = document.getElementById("register-email");
  const emailError = document.getElementById("register-email-error");
  const passwordInput = document.getElementById("register-password");
  const passwordError = document.getElementById("register-password-error");

  const businessNameInput = document.getElementById("vendor-business-name");
  const businessNameError = document.getElementById("vendor-business-name-error");
  const businessTypeInput = document.getElementById("vendor-business-type");
  const vendorAreaInput = document.getElementById("vendor-area");
  const phoneInput = document.getElementById("vendor-phone");
  const phoneError = document.getElementById("vendor-phone-error");
  const addressInput = document.getElementById("vendor-address");
  const addressError = document.getElementById("vendor-address-error");

  const formFeedback = document.getElementById("register-form-feedback");
  const submitBtn = document.getElementById("register-submit-btn");

  function syncVendorSection() {
    const isVendor = Boolean(roleVendorRadio?.checked);
    vendorNoteEl?.classList.toggle("d-none", !isVendor);
    vendorFieldsEl?.classList.toggle("d-none", !isVendor);
  }

  if (requestedRole === "vendor" && roleVendorRadio) {
    roleVendorRadio.checked = true;
  } else if (roleCustomerRadio) {
    roleCustomerRadio.checked = true;
  }
  syncVendorSection();

  registerForm.querySelectorAll('input[name="role"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      syncVendorSection();
      setFieldError(null, roleErrorEl, "");
    });
  });

  nameInput?.addEventListener("blur", () => {
    setFieldError(nameInput, nameError, validateFullName(nameInput.value));
  });

  emailInput?.addEventListener("blur", () => {
    setFieldError(emailInput, emailError, validateEmail(emailInput.value));
  });

  passwordInput?.addEventListener("blur", () => {
    setFieldError(
      passwordInput,
      passwordError,
      validateRegisterPassword(passwordInput.value)
    );
  });

  registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const nameMsg = validateFullName(nameInput.value);
    const emailMsg = validateEmail(emailInput.value);
    const passwordMsg = validateRegisterPassword(passwordInput.value);

    setFieldError(nameInput, nameError, nameMsg);
    setFieldError(emailInput, emailError, emailMsg);
    setFieldError(passwordInput, passwordError, passwordMsg);

    if (nameMsg || emailMsg || passwordMsg) {
      formFeedback.classList.add("d-none");
      if (nameMsg) nameInput?.focus();
      else if (emailMsg) emailInput?.focus();
      else if (passwordMsg) passwordInput?.focus();
      return;
    }

    formFeedback.classList.add("d-none");
    if (submitBtn) submitBtn.disabled = true;

    try {
      await registerUser({
        full_name: nameInput.value.trim(),
        email: emailInput.value.trim(),
        password: passwordInput.value,
        role: "customer"
      });
      window.location.href = resolvePostAuthRedirect();
    } catch (err) {
      formFeedback.className = "notice-banner notice-banner--error";
      formFeedback.textContent =
        err?.message || "Unable to create account. Please try again.";
      formFeedback.classList.remove("d-none");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}
