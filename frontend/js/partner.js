import {
  lookupPartnerApplicationStatus,
  submitPartnerApplication
} from "./api.js";
import { initSharedLayout } from "./layout.js";
import { escapeHtml } from "./validators.js";

initSharedLayout("partner");

const appForm = document.getElementById("partner-application-form");
const feedbackEl = document.getElementById("partner-form-feedback");
const submitBtn = document.getElementById("partner-submit-btn");

const lookupForm = document.getElementById("status-lookup-form");
const lookupResultEl = document.getElementById("status-lookup-result");

appForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  feedbackEl?.classList.add("d-none");

  const payload = {
    applicant_name: document.getElementById("app-name").value.trim(),
    applicant_email: document.getElementById("app-email").value.trim(),
    applicant_phone: document.getElementById("app-phone").value.trim(),
    applicant_role: document.getElementById("app-role").value.trim(),
    business_name: document.getElementById("app-business-name").value.trim(),
    business_type: document.getElementById("app-business-type").value,
    business_description: document.getElementById("app-business-desc").value.trim(),
    website_or_social: document.getElementById("app-website").value.trim() || null,
    registration_details: document.getElementById("app-reg-details").value.trim() || null,
    address: document.getElementById("app-address").value.trim(),
    city: document.getElementById("app-city").value.trim(),
    area: document.getElementById("app-area").value.trim(),
    postal_code: document.getElementById("app-postal").value.trim() || null,
    pickup_location: document.getElementById("app-pickup-location").value.trim(),
    surplus_food_types: document.getElementById("app-food-types").value.trim(),
    typical_portions_per_day: Number(document.getElementById("app-portions").value),
    operating_days: document.getElementById("app-days").value.trim(),
    pickup_hours: document.getElementById("app-hours").value.trim(),
    storage_and_prep_info: document.getElementById("app-storage").value.trim(),
    expected_listing_frequency: document.getElementById("app-frequency").value,
    ngo_affiliation: document.getElementById("app-ngo").value.trim() || null,
    additional_comments: document.getElementById("app-comments").value.trim() || null
  };

  if (submitBtn) submitBtn.disabled = true;
  try {
    const res = await submitPartnerApplication(payload);
    feedbackEl.className = "notice-banner notice-banner--demo";
    feedbackEl.innerHTML = `
      <div class="fw-semibold mb-1">Application #${escapeHtml(res.id)} received!</div>
      <div class="small">
        Thank you for applying for <strong>${escapeHtml(res.business_name)}</strong>.
        Status: <strong>${escapeHtml(res.status)}</strong>.
        ${
          res.in_target_service_area
            ? "Your business is inside RePlate's current Lahore service area."
            : "Note: Your city is outside RePlate's initial Lahore service area, so review may take longer."
        }
        Once approved, an administrator will issue your single-use activation link.
      </div>
    `;
    feedbackEl.classList.remove("d-none");
    appForm.reset();
    feedbackEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
  } catch (err) {
    feedbackEl.className = "notice-banner notice-banner--error";
    feedbackEl.textContent =
      err?.message || "Please complete all required application fields.";
    feedbackEl.classList.remove("d-none");
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
});

lookupForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  lookupResultEl?.classList.add("d-none");
  const applicationId = Number(document.getElementById("lookup-id").value);
  const email = document.getElementById("lookup-email").value.trim();

  if (!Number.isInteger(applicationId) || applicationId <= 0 || !email) {
    return;
  }

  try {
    const res = await lookupPartnerApplicationStatus({ applicationId, email });
    lookupResultEl.className = "notice-banner notice-banner--info mt-3";
    lookupResultEl.innerHTML = `
      <div class="fw-semibold">${escapeHtml(res.business_name)} (#${escapeHtml(res.id)})</div>
      <div class="small">Status: <strong>${escapeHtml(res.status)}</strong></div>
      ${
        res.admin_notes
          ? `<div class="small mt-1">Reviewer note: ${escapeHtml(res.admin_notes)}</div>`
          : ""
      }
    `;
    lookupResultEl.classList.remove("d-none");
  } catch (err) {
    lookupResultEl.className = "notice-banner notice-banner--error mt-3";
    lookupResultEl.textContent = err?.message || "Application not found.";
    lookupResultEl.classList.remove("d-none");
  }
});
