import {
  completeVendorActivation,
  verifyVendorActivationToken
} from "./api.js";
import { initSharedLayout } from "./layout.js";
import { escapeHtml } from "./validators.js";

initSharedLayout("");

const gateEl = document.getElementById("activation-gate");
const formWrapEl = document.getElementById("activation-form-wrap");
const summaryEl = document.getElementById("activation-business-summary");
const feedbackEl = document.getElementById("activation-feedback");
const formEl = document.getElementById("activation-form");
const submitBtn = document.getElementById("act-submit-btn");

const params = new URLSearchParams(window.location.search);
const token = (params.get("token") || "").trim();

async function bootstrap() {
  if (!token) {
    gateEl.innerHTML = `
      <div class="notice-banner notice-banner--error mb-0">
        Missing activation token. Please use the full activation link provided by RePlate.
      </div>
    `;
    return;
  }

  try {
    const info = await verifyVendorActivationToken(token);
    gateEl.classList.add("d-none");
    formWrapEl.classList.remove("d-none");
    summaryEl.innerHTML = `
      Approved business: <strong>${escapeHtml(info.business_name)}</strong> (${escapeHtml(
      info.area
    )}) · Account email: <strong>${escapeHtml(info.applicant_email)}</strong>
    `;
  } catch (err) {
    gateEl.innerHTML = `
      <div class="notice-banner notice-banner--error mb-0">
        ${escapeHtml(err?.message || "Invalid or expired activation invitation.")}
      </div>
    `;
  }
}

formEl?.addEventListener("submit", async (event) => {
  event.preventDefault();
  feedbackEl.classList.add("d-none");

  const pw = document.getElementById("act-password").value;
  const pw2 = document.getElementById("act-password-confirm").value;

  if (pw.length < 8) {
    feedbackEl.className = "notice-banner notice-banner--error";
    feedbackEl.textContent = "Password must be at least 8 characters long.";
    feedbackEl.classList.remove("d-none");
    return;
  }
  if (pw !== pw2) {
    feedbackEl.className = "notice-banner notice-banner--error";
    feedbackEl.textContent = "Passwords do not match.";
    feedbackEl.classList.remove("d-none");
    return;
  }

  if (submitBtn) submitBtn.disabled = true;
  try {
    await completeVendorActivation({ token, password: pw });
    window.location.href = "vendor-dashboard.html";
  } catch (err) {
    feedbackEl.className = "notice-banner notice-banner--error";
    feedbackEl.textContent = err?.message || "Unable to activate account.";
    feedbackEl.classList.remove("d-none");
    if (submitBtn) submitBtn.disabled = false;
  }
});

bootstrap();
