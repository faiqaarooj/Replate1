import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react';
import {
  AREA_LABELS,
  AreaKey,
  BAKERY_BAG_IMAGE,
  VendorApplication,
  VendorType,
} from '../data/surplusMeals';

interface VendorContactPageProps {
  onSubmitApplication: (app: VendorApplication) => void;
  onOpenPartnerLogin: () => void;
  onBackToLanding: () => void;
}

const VENDOR_TYPES: VendorType[] = ['Restaurant', 'Bakery', 'Cafe', 'Hostel Mess'];
const AREA_KEYS: AreaKey[] = ['campus', 'koramangala', 'indiranagar'];

const DAILY_ESTIMATES = ['5–10 plates', '10–20 plates', '20–35 plates', '35+ plates'];

const REQUIREMENT_OPTIONS = [
  'Counter 4-Digit PIN Kit',
  'Campus Gate Map Pin',
  '50–70% Discount Guidance',
  'Final 15m Free Rescue',
  'FSSAI Review & Verification',
  'Storefront QR Standee',
];

export const VendorContactPage: React.FC<VendorContactPageProps> = ({
  onSubmitApplication,
  onOpenPartnerLogin,
  onBackToLanding,
}) => {
  const [partnerName, setPartnerName] = useState('');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [vendorType, setVendorType] = useState<VendorType>('Restaurant');
  const [areaKey, setAreaKey] = useState<AreaKey>('koramangala');
  const [streetAddress, setStreetAddress] = useState('');
  const [closingTime, setClosingTime] = useState('9:30 PM');
  const [dailyPlatesEstimate, setDailyPlatesEstimate] = useState(DAILY_ESTIMATES[1]);
  const [fssaiNumber, setFssaiNumber] = useState('');
  const [fssaiPending, setFssaiPending] = useState(false);
  const [selectedReqs, setSelectedReqs] = useState<string[]>([
    'Counter 4-Digit PIN Kit',
    '50–70% Discount Guidance',
  ]);
  const [vendorNotes, setVendorNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [submittedApp, setSubmittedApp] = useState<VendorApplication | null>(null);
  const [photoError, setPhotoError] = useState(false);

  const toggleRequirement = (req: string) => {
    setSelectedReqs((prev) =>
      prev.includes(req) ? prev.filter((r) => r !== req) : [...prev, req]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!partnerName.trim()) {
      setFormError('Please enter your restaurant, bakery, cafe, or mess name.');
      return;
    }
    if (!contactName.trim()) {
      setFormError('Please enter the primary contact person name.');
      return;
    }
    if (!phone.trim() || phone.trim().length < 7) {
      setFormError('Please enter a valid contact phone number.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setFormError('Please enter a valid business email address.');
      return;
    }
    if (!streetAddress.trim()) {
      setFormError('Please enter your pickup street address or campus landmark.');
      return;
    }

    const zoneShort =
      areaKey === 'campus'
        ? 'Christ University Campus'
        : areaKey === 'koramangala'
        ? 'Koramangala'
        : 'Indiranagar & Domlur';

    const hasFssai = !fssaiPending && fssaiNumber.trim().length >= 6;
    const newApp: VendorApplication = {
      id: `va-${Date.now()}`,
      partnerName: partnerName.trim(),
      vendorType,
      zone: `${streetAddress.trim()} (${zoneShort})`,
      areaKey,
      streetAddress: streetAddress.trim(),
      contactName: contactName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      closingTime: closingTime.trim() || '9:30 PM',
      dailyPlatesEstimate,
      fssaiNumber: hasFssai ? fssaiNumber.trim() : 'Pending Upload',
      requestedRequirements: selectedReqs.length > 0 ? selectedReqs : ['Counter 4-Digit PIN Kit'],
      vendorNotes: vendorNotes.trim() || 'Ready for Admin zone and counter setup.',
      submittedAt: 'Just now',
      docStatus: hasFssai ? 'FSSAI Verified' : 'Doc Pending',
      decision: 'pending',
    };

    onSubmitApplication(newApp);
    setSubmittedApp(newApp);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetForm = () => {
    setPartnerName('');
    setContactName('');
    setPhone('');
    setEmail('');
    setStreetAddress('');
    setFssaiNumber('');
    setFssaiPending(false);
    setVendorNotes('');
    setSubmittedApp(null);
    setFormError('');
  };

  return (
    <div className="bg-explore-grid min-h-screen text-[#214B38]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-20 border-b-2 border-[#214B38] bg-[#F4EFDF]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToLanding}
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#214B38] bg-white px-3.5 py-1.5 text-xs font-bold text-[#214B38] whitespace-nowrap hover:bg-[#FAFFE3]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Home</span>
            </button>
            <div className="flex items-center gap-2">
              <span className="font-archivo text-xl tracking-tight text-[#214B38]">replate</span>
              <span className="rounded-full border border-[#214B38] bg-[#E3FF78] px-2.5 py-0.5 text-[11px] font-bold text-[#214B38] uppercase whitespace-nowrap">
                VENDOR CONTACT
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenPartnerLogin}
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#214B38] bg-white px-4 py-2 text-xs font-bold text-[#214B38] whitespace-nowrap hover:bg-[#FAFFE3]"
            >
              <Building2 className="h-3.5 w-3.5" />
              <span>Already Verified? Log In</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-12">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left Column: Plain-English Onboarding Flow & Direct Desk */}
          <div className="flex flex-col gap-6 lg:col-span-5">
            <div>
              <span className="inline-flex items-center rounded-full border border-[#3567D6] bg-white px-3 py-1 text-[11px] font-bold tracking-wide text-[#3567D6] uppercase">
                FOR RESTAURANTS, BAKERIES &amp; HOSTEL MESSES
              </span>
              <h1 className="mt-3 font-archivo text-3xl leading-[0.96] text-[#214B38] uppercase sm:text-4xl">
                TELL US ABOUT YOUR KITCHEN.
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[#49473B] sm:text-base">
                Send your shop details and closing window here. Our Admin team reviews your request
                and assigns your pickup zone, 4-digit PIN kit, and pricing policy directly.
              </p>
            </div>

            {/* 3-Step Flow Card */}
            <section
              aria-label="Vendor onboarding steps"
              className="rounded-[20px] border-2 border-[#214B38] bg-white p-6"
            >
              <h2 className="font-display text-base font-extrabold text-[#214B38] uppercase">
                How Vendor Setup Works
              </h2>

              <ol className="mt-4 flex flex-col gap-4">
                <li className="flex items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#214B38] bg-[#E3FF78] font-mono text-xs font-bold text-[#214B38]">
                    01
                  </span>
                  <div>
                    <p className="font-display text-sm font-extrabold text-[#214B38]">
                      Submit your vendor contact form
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#49473B]">
                      Share your kitchen address, closing time, and roughly how many extra plates
                      you have daily.
                    </p>
                  </div>
                </li>

                <li className="flex items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#214B38] bg-[#F58DB8] font-mono text-xs font-bold text-[#0A3826]">
                    02
                  </span>
                  <div>
                    <p className="font-display text-sm font-extrabold text-[#214B38]">
                      Admin assigns what you need
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#49473B]">
                      Admin verifies FSSAI docs, assigns your coordinator, sets your discount band,
                      issues your 4-digit PIN kit, and pins your pickup slot.
                    </p>
                  </div>
                </li>

                <li className="flex items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#214B38] bg-[#3567D6] font-mono text-xs font-bold text-white">
                    03
                  </span>
                  <div>
                    <p className="font-display text-sm font-extrabold text-[#214B38]">
                      Go live &amp; recover value
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#49473B]">
                      Post extra meals in 1 minute, check student pickup PINs at the counter, and get
                      paid on handover.
                    </p>
                  </div>
                </li>
              </ol>
            </section>

            {/* Partner Desk Info + Local Photo */}
            <section className="overflow-hidden rounded-[20px] border-2 border-[#214B38] bg-[#214B38] text-white">
              <div className="h-44 w-full overflow-hidden border-b-2 border-[#214B38]">
                {!photoError ? (
                  <img
                    src={BAKERY_BAG_IMAGE}
                    alt="Kraft paper surplus food bags packed at a RePlate partner kitchen"
                    referrerPolicy="no-referrer"
                    onError={() => setPhotoError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-[#3567D6] font-display text-base font-bold">
                    RePlate Partner Desk
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-3 p-6">
                <p className="font-mono text-xs font-bold tracking-wider text-[#E3FF78] uppercase">
                  Direct Partner Desk
                </p>
                <div className="flex flex-col gap-2 text-xs text-white/90">
                  <p className="flex items-center gap-2">
                    <Mail className="h-4 w-4 shrink-0 text-[#E3FF78]" />
                    <span>partners@replate.in · Responses within 4 hours</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="h-4 w-4 shrink-0 text-[#E3FF78]" />
                    <span>+91 80 4120 8890 · Daily 10:00 AM – 10:00 PM</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 shrink-0 text-[#E3FF78]" />
                    <span>Christ University Campus, Koramangala &amp; Indiranagar</span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onOpenPartnerLogin}
                  className="mt-2 inline-flex items-center justify-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-white/20"
                >
                  <span>Already Approved? Partner Log In</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </section>
          </div>

          {/* Right Column: Vendor Contact & Onboarding Request Form OR Confirmation */}
          <div className="lg:col-span-7">
            {submittedApp ? (
              <section
                aria-label="Vendor request submitted"
                className="flex flex-col gap-6 rounded-[24px] border-2 border-[#214B38] bg-white p-6 sm:p-8"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#CBC6B7] pb-5">
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-[#214B38] bg-[#E3FF78] text-[#214B38]">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <div>
                      <span className="inline-flex rounded-full border border-[#214B38] bg-[#EEF0FF] px-3 py-0.5 font-mono text-xs font-bold text-[#002B74]">
                        REQUEST SUBMITTED · #{submittedApp.id.slice(-4).toUpperCase()}
                      </span>
                      <h2 className="mt-2 font-archivo text-2xl text-[#214B38] uppercase">
                        REQUEST RECEIVED!
                      </h2>
                      <p className="mt-1 text-sm text-[#49473B]">
                        Thank you! We received {submittedApp.partnerName}&apos;s details. Our
                        onboarding team will verify your documents, assign your pickup zone &amp;
                        counter setup, and reach out shortly.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Summary of Submitted Request */}
                <div className="grid grid-cols-1 gap-4 rounded-[16px] border-2 border-[#214B38] bg-[#F4EFDF] p-5 sm:grid-cols-2">
                  <div>
                    <p className="text-[11px] font-bold text-[#49473B] uppercase">Kitchen &amp; Type</p>
                    <p className="mt-0.5 font-display text-sm font-extrabold text-[#214B38]">
                      {submittedApp.partnerName} ({submittedApp.vendorType})
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-[#49473B] uppercase">Primary Contact</p>
                    <p className="mt-0.5 text-sm font-bold text-[#214B38]">
                      {submittedApp.contactName} · {submittedApp.phone}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-[#49473B] uppercase">Location &amp; Closing</p>
                    <p className="mt-0.5 text-sm text-[#214B38]">
                      {submittedApp.zone} · Closes {submittedApp.closingTime}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-[#49473B] uppercase">
                      Daily Surplus &amp; FSSAI
                    </p>
                    <p className="mt-0.5 text-sm text-[#214B38]">
                      {submittedApp.dailyPlatesEstimate} · {submittedApp.docStatus}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold text-[#214B38] uppercase">
                    Requested Setup for Admin to Assign
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {(submittedApp.requestedRequirements || []).map((req) => (
                      <span
                        key={req}
                        className="inline-flex items-center gap-1 rounded-full border border-[#214B38] bg-[#FAFFE3] px-3 py-1 text-xs font-bold text-[#214B38]"
                      >
                        <ClipboardCheck className="h-3.5 w-3.5 text-[#3567D6]" />
                        <span>{req}</span>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Next Action Buttons */}
                <div className="flex flex-wrap items-center gap-3 border-t border-[#CBC6B7] pt-5">
                  <button
                    type="button"
                    onClick={onBackToLanding}
                    className="inline-flex items-center gap-2 rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-6 py-3 text-xs font-extrabold text-[#214B38] transition-transform hover:-translate-y-0.5 sm:text-sm"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back to Home</span>
                  </button>
                  <button
                    type="button"
                    onClick={resetForm}
                    className="rounded-full border-2 border-[#214B38] bg-white px-5 py-3 text-xs font-bold text-[#214B38] hover:bg-[#F4EFDF]"
                  >
                    Submit Another Request
                  </button>
                </div>
              </section>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="flex flex-col gap-5 rounded-[24px] border-2 border-[#214B38] bg-white p-6 sm:p-8"
              >
                <div className="border-b border-[#CBC6B7] pb-4">
                  <h2 className="font-display text-xl font-extrabold text-[#214B38]">
                    Vendor Contact &amp; Onboarding Form
                  </h2>
                  <p className="mt-1 text-xs text-[#49473B]">
                    Fill in your kitchen details and select what you need. Admin will review and
                    assign your required setup.
                  </p>
                </div>

                {formError && (
                  <div
                    role="alert"
                    className="rounded-xl border-2 border-[#99452C] bg-[#FFEDE8] px-4 py-3 text-xs font-bold text-[#99452C]"
                  >
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-bold text-[#214B38]">
                      Business / Kitchen Name *
                    </span>
                    <input
                      type="text"
                      value={partnerName}
                      onChange={(e) => setPartnerName(e.target.value)}
                      placeholder="e.g., GreenBowl Kitchen or Hostel 5 Mess"
                      className="rounded-[12px] border-2 border-[#214B38] bg-white px-4 py-2.5 text-sm text-[#214B38] placeholder:text-[#49473B]/60 focus:border-[#3567D6] focus:outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-bold text-[#214B38]">Business Type *</span>
                    <select
                      value={vendorType}
                      onChange={(e) => setVendorType(e.target.value as VendorType)}
                      className="rounded-[12px] border-2 border-[#214B38] bg-[#F4EFDF] px-3.5 py-2.5 text-sm font-bold text-[#214B38] focus:border-[#3567D6] focus:outline-none"
                    >
                      {VENDOR_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-bold text-[#214B38]">Contact Person *</span>
                    <input
                      type="text"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Manager or owner name"
                      className="rounded-[12px] border-2 border-[#214B38] bg-white px-4 py-2.5 text-sm text-[#214B38] placeholder:text-[#49473B]/60 focus:border-[#3567D6] focus:outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-bold text-[#214B38]">Phone / WhatsApp *</span>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98450 00000"
                      className="rounded-[12px] border-2 border-[#214B38] bg-white px-4 py-2.5 text-sm text-[#214B38] tabular-nums placeholder:text-[#49473B]/60 focus:border-[#3567D6] focus:outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-bold text-[#214B38]">Business Email *</span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="kitchen@shop.in"
                      className="rounded-[12px] border-2 border-[#214B38] bg-white px-4 py-2.5 text-sm text-[#214B38] placeholder:text-[#49473B]/60 focus:border-[#3567D6] focus:outline-none"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-bold text-[#214B38]">Neighborhood Zone *</span>
                    <select
                      value={areaKey}
                      onChange={(e) => setAreaKey(e.target.value as AreaKey)}
                      className="rounded-[12px] border-2 border-[#214B38] bg-[#F4EFDF] px-3.5 py-2.5 text-sm font-bold text-[#214B38] focus:border-[#3567D6] focus:outline-none"
                    >
                      {AREA_KEYS.map((k) => (
                        <option key={k} value={k}>
                          {AREA_LABELS[k]}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-bold text-[#214B38]">
                      Pickup Address / Landmark *
                    </span>
                    <input
                      type="text"
                      value={streetAddress}
                      onChange={(e) => setStreetAddress(e.target.value)}
                      placeholder="e.g., 4th Block, Near Hostel Gate 2"
                      className="rounded-[12px] border-2 border-[#214B38] bg-white px-4 py-2.5 text-sm text-[#214B38] placeholder:text-[#49473B]/60 focus:border-[#3567D6] focus:outline-none"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-bold text-[#214B38]">Typical Closing Time</span>
                    <input
                      type="text"
                      value={closingTime}
                      onChange={(e) => setClosingTime(e.target.value)}
                      placeholder="9:30 PM"
                      className="rounded-[12px] border-2 border-[#214B38] bg-white px-4 py-2.5 text-sm text-[#214B38] tabular-nums focus:border-[#3567D6] focus:outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-bold text-[#214B38]">Est. Daily Surplus</span>
                    <select
                      value={dailyPlatesEstimate}
                      onChange={(e) => setDailyPlatesEstimate(e.target.value)}
                      className="rounded-[12px] border-2 border-[#214B38] bg-[#F4EFDF] px-3.5 py-2.5 text-sm font-bold text-[#214B38] focus:border-[#3567D6] focus:outline-none"
                    >
                      {DAILY_ESTIMATES.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-bold text-[#214B38]">FSSAI / Hygiene License</span>
                    <input
                      type="text"
                      disabled={fssaiPending}
                      value={fssaiPending ? 'Admin review requested' : fssaiNumber}
                      onChange={(e) => setFssaiNumber(e.target.value)}
                      placeholder="14-digit FSSAI ID"
                      className="rounded-[12px] border-2 border-[#214B38] bg-white px-4 py-2.5 text-sm text-[#214B38] tabular-nums disabled:bg-[#F4EFDF] disabled:text-[#49473B] focus:border-[#3567D6] focus:outline-none"
                    />
                    <label className="mt-0.5 flex cursor-pointer items-center gap-2 text-[11px] font-bold text-[#49473B]">
                      <input
                        type="checkbox"
                        checked={fssaiPending}
                        onChange={(e) => setFssaiPending(e.target.checked)}
                        className="h-3.5 w-3.5 accent-[#214B38]"
                      />
                      <span>Verify with Admin later</span>
                    </label>
                  </div>
                </div>

                {/* Setup Requirements Selector */}
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-bold text-[#214B38]">
                    What should Admin assign for your kitchen?
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {REQUIREMENT_OPTIONS.map((req) => {
                      const active = selectedReqs.includes(req);
                      return (
                        <button
                          key={req}
                          type="button"
                          onClick={() => toggleRequirement(req)}
                          className={`inline-flex items-center gap-1.5 rounded-full border-2 border-[#214B38] px-3.5 py-1.5 text-xs font-bold transition-colors ${
                            active
                              ? 'bg-[#E3FF78] text-[#214B38]'
                              : 'bg-white text-[#214B38] hover:bg-[#F4EFDF]'
                          }`}
                        >
                          {active && <Check className="h-3.5 w-3.5" />}
                          <span>{req}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-bold text-[#214B38]">
                    Notes on Dishes or Pickup Setup
                  </span>
                  <textarea
                    rows={3}
                    value={vendorNotes}
                    onChange={(e) => setVendorNotes(e.target.value)}
                    placeholder="Tell Admin what surplus dishes you usually pack (e.g., dinner thalis, evening pastries) or special counter instructions..."
                    className="rounded-[12px] border-2 border-[#214B38] bg-white px-4 py-2.5 text-sm text-[#214B38] placeholder:text-[#49473B]/60 focus:border-[#3567D6] focus:outline-none"
                  />
                </label>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#CBC6B7] pt-4">
                  <p className="text-xs text-[#49473B]">
                    Your request goes straight to the Admin Onboarding Queue for setup assignment.
                  </p>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-7 py-3 text-sm font-extrabold text-[#214B38] transition-transform hover:-translate-y-0.5"
                  >
                    <span>Send Vendor Request to Admin</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
