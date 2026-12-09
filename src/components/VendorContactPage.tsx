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
  initialLocation?: string;
  onSubmitApplication: (app: VendorApplication) => void;
  onOpenPartnerLogin: () => void;
  onBackToLanding: () => void;
}

const VENDOR_TYPES: VendorType[] = ['Restaurant', 'Bakery', 'Cafe', 'Hostel Mess'];
const AREA_KEYS: AreaKey[] = ['campus', 'central', 'market'];

const CLOSING_TIMES = ['8:30 PM', '9:00 PM', '9:30 PM', '10:00 PM'];
const DAILY_ESTIMATES = ['5–10 plates', '10–20 plates', '20–35 plates', '35+ plates'];

const REQUIREMENT_OPTIONS = [
  'Counter 4-Digit PIN Kit',
  'Campus Gate Map Pin',
  '50–70% Discount Guidance',
  'Final 15m Free Rescue',
  'FSSAI Review & Verification',
  'Storefront QR Standee',
];

const VENDOR_STEPS = [
  { num: 1, title: 'Kitchen Type & Zone' },
  { num: 2, title: 'Contact & Address' },
  { num: 3, title: 'Closing & Surplus' },
  { num: 4, title: 'Setup Needs' },
] as const;

export const VendorContactPage: React.FC<VendorContactPageProps> = ({
  initialLocation = '',
  onSubmitApplication,
  onOpenPartnerLogin,
  onBackToLanding,
}) => {
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4>(1);
  const [partnerName, setPartnerName] = useState('');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [vendorType, setVendorType] = useState<VendorType>('Restaurant');
  const [areaKey, setAreaKey] = useState<AreaKey>('central');
  const [cityLocation, setCityLocation] = useState(initialLocation);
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

  const handleNextStep = () => {
    setFormError('');
    if (wizardStep === 1) {
      if (!partnerName.trim()) {
        setFormError('Please enter your restaurant, bakery, cafe, or mess name.');
        return;
      }
      setWizardStep(2);
      return;
    }
    if (wizardStep === 2) {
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
      setWizardStep(3);
      return;
    }
    if (wizardStep === 3) {
      if (!closingTime.trim()) {
        setFormError('Please pick or enter your typical closing time.');
        return;
      }
      setWizardStep(4);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const zoneShort = cityLocation.trim() || AREA_LABELS[areaKey];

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
    setWizardStep(1);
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
            <span className="font-archivo text-xl tracking-tight text-[#214B38]">replate</span>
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
              <p className="text-xs font-bold tracking-wider text-[#3567D6] uppercase">
                For Restaurants, Bakeries &amp; Hostel Messes
              </p>
              <h1 className="mt-2 font-archivo text-3xl leading-[0.96] text-[#214B38] uppercase sm:text-4xl">
                TELL US ABOUT YOUR KITCHEN.
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[#49473B] sm:text-base">
                Pick a few quick boxes step by step. Our Admin team reviews your request and assigns
                your pickup zone, 4-digit PIN kit, and pricing policy directly.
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
                      Answer 4 quick step boxes
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#49473B]">
                      Share your kitchen type, contact address, closing time, and roughly how many
                      extra plates you have daily.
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
                      Post extra meals in 4 quick taps, check pickup PINs at the counter, and earn
                      back kitchen costs on handover.
                    </p>
                  </div>
                </li>
              </ol>
            </section>

            {/* Partner Desk Info + Local Photo */}
            <section className="overflow-hidden rounded-[20px] border-2 border-[#214B38] bg-[#214B38] text-white">
              <div className="h-40 w-full overflow-hidden border-b-2 border-[#214B38]">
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
                    <span>partners@replate.co · Responses within 4 hours</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="h-4 w-4 shrink-0 text-[#E3FF78]" />
                    <span>+92 300 4120 889 · Daily 10:00 AM – 10:00 PM</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 shrink-0 text-[#E3FF78]" />
                    <span>All Cities &amp; Campuses · PKR &amp; USD Supported</span>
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

          {/* Right Column: Step-by-Step Box Wizard OR Confirmation */}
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
                      <p className="font-mono text-xs font-bold text-[#002B74] uppercase">
                        Request Submitted · #{submittedApp.id.slice(-4).toUpperCase()}
                      </p>
                      <h2 className="mt-1 font-archivo text-2xl text-[#214B38] uppercase">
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
                        className="inline-flex items-center gap-1 rounded-[10px] border border-[#214B38] bg-[#FAFFE3] px-3 py-1.5 text-xs font-bold text-[#214B38]"
                      >
                        <ClipboardCheck className="h-3.5 w-3.5 text-[#3567D6]" />
                        <span>{req}</span>
                      </span>
                    ))}
                  </div>
                </div>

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
                className="flex flex-col gap-6 rounded-[24px] border-2 border-[#214B38] bg-white p-6 sm:p-8"
              >
                {/* Stepper Progress Header */}
                <div className="border-b border-[#CBC6B7] pb-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#3567D6] uppercase tabular-nums">
                      Step {wizardStep} of 4
                    </span>
                    <span className="text-xs font-bold text-[#49473B]">
                      {VENDOR_STEPS[wizardStep - 1].title}
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-4 gap-2">
                    {VENDOR_STEPS.map((s) => {
                      const active = wizardStep === s.num;
                      const done = wizardStep > s.num;
                      return (
                        <button
                          key={s.num}
                          type="button"
                          disabled={s.num > wizardStep}
                          onClick={() => {
                            if (s.num <= wizardStep) {
                              setFormError('');
                              setWizardStep(s.num);
                            }
                          }}
                          className={`rounded-[10px] border-2 px-2 py-2 text-left transition-colors ${
                            active
                              ? 'border-[#214B38] bg-[#E3FF78] text-[#214B38]'
                              : done
                              ? 'border-[#214B38] bg-[#FAF7EE] text-[#214B38]'
                              : 'border-[#CBC6B7] bg-white text-[#49473B]/60'
                          }`}
                        >
                          <span className="block font-mono text-[10px] font-bold tabular-nums">
                            0{s.num}
                          </span>
                          <span className="mt-0.5 block truncate text-[11px] font-bold">
                            {s.title}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {formError && (
                  <div
                    role="alert"
                    className="rounded-xl border-2 border-[#99452C] bg-[#FFEDE8] px-4 py-3 text-xs font-bold text-[#99452C]"
                  >
                    {formError}
                  </div>
                )}

                {/* STEP 1 SCREEN: Kitchen Type, Zone & Name Boxes */}
                {wizardStep === 1 && (
                  <div className="flex flex-col gap-5">
                    <div>
                      <h2 className="font-display text-xl font-extrabold text-[#214B38]">
                        What kind of kitchen do you run?
                      </h2>
                      <div className="mt-3 grid grid-cols-2 gap-3">
                        {VENDOR_TYPES.map((type) => {
                          const selected = vendorType === type;
                          return (
                            <button
                              key={type}
                              type="button"
                              onClick={() => setVendorType(type)}
                              aria-pressed={selected}
                              className={`flex items-center justify-between rounded-[14px] border-2 p-4 text-left transition-colors ${
                                selected
                                  ? 'border-[#214B38] bg-[#E3FF78] text-[#214B38]'
                                  : 'border-[#214B38]/40 bg-[#FAF7EE] text-[#214B38] hover:border-[#214B38]'
                              }`}
                            >
                              <span className="font-display text-sm font-extrabold">{type}</span>
                              {selected && <Check className="h-4 w-4 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex flex-col gap-3">
                      <label className="flex flex-col gap-1.5">
                        <span className="text-xs font-bold text-[#214B38] uppercase">
                          City or Neighborhood Location
                        </span>
                        <input
                          type="text"
                          value={cityLocation}
                          onChange={(e) => setCityLocation(e.target.value)}
                          placeholder="e.g., Lahore — Gulberg, Karachi — Clifton, or University Road"
                          className="rounded-[12px] border-2 border-[#214B38] bg-[#FAF7EE] px-4 py-2.5 text-sm font-medium text-[#214B38] placeholder:text-[#49473B]/60 focus:border-[#3567D6] focus:outline-none"
                        />
                      </label>

                      <div>
                        <span className="text-xs font-bold text-[#214B38] uppercase">
                          Kitchen Setting
                        </span>
                        <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                          {AREA_KEYS.map((key) => {
                            const selected = areaKey === key;
                            return (
                              <button
                                key={key}
                                type="button"
                                onClick={() => setAreaKey(key)}
                                aria-pressed={selected}
                                className={`rounded-[12px] border-2 p-3 text-left text-xs font-bold transition-colors ${
                                  selected
                                    ? 'border-[#214B38] bg-[#214B38] text-white'
                                    : 'border-[#214B38]/40 bg-white text-[#214B38] hover:bg-[#FAF7EE]'
                                }`}
                              >
                                {AREA_LABELS[key]}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <label className="flex flex-col gap-1.5">
                      <span className="text-xs font-bold text-[#214B38] uppercase">
                        Business / Kitchen Name *
                      </span>
                      <input
                        type="text"
                        value={partnerName}
                        onChange={(e) => setPartnerName(e.target.value)}
                        placeholder="e.g., GreenBowl Kitchen or Hostel 5 Mess"
                        className="rounded-[12px] border-2 border-[#214B38] bg-white px-4 py-3 text-sm font-medium text-[#214B38] placeholder:text-[#49473B]/60 focus:border-[#3567D6] focus:outline-none"
                      />
                    </label>
                  </div>
                )}

                {/* STEP 2 SCREEN: Contact & Address Boxes */}
                {wizardStep === 2 && (
                  <div className="flex flex-col gap-4">
                    <h2 className="font-display text-xl font-extrabold text-[#214B38]">
                      Who should our onboarding team contact?
                    </h2>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <label className="flex flex-col gap-1.5 rounded-[14px] border-2 border-[#214B38]/30 bg-[#FAF7EE] p-4">
                        <span className="text-xs font-bold text-[#214B38] uppercase">
                          Contact Person *
                        </span>
                        <input
                          type="text"
                          value={contactName}
                          onChange={(e) => setContactName(e.target.value)}
                          placeholder="Manager or owner name"
                          className="rounded-[10px] border-2 border-[#214B38] bg-white px-3.5 py-2.5 text-sm text-[#214B38] placeholder:text-[#49473B]/60 focus:border-[#3567D6] focus:outline-none"
                        />
                      </label>

                      <label className="flex flex-col gap-1.5 rounded-[14px] border-2 border-[#214B38]/30 bg-[#FAF7EE] p-4">
                        <span className="text-xs font-bold text-[#214B38] uppercase">
                          Phone / WhatsApp *
                        </span>
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+92 300 0000000"
                          className="rounded-[10px] border-2 border-[#214B38] bg-white px-3.5 py-2.5 text-sm text-[#214B38] tabular-nums placeholder:text-[#49473B]/60 focus:border-[#3567D6] focus:outline-none"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <label className="flex flex-col gap-1.5 rounded-[14px] border-2 border-[#214B38]/30 bg-[#FAF7EE] p-4">
                        <span className="text-xs font-bold text-[#214B38] uppercase">
                          Business Email *
                        </span>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="kitchen@yourshop.co"
                          className="rounded-[10px] border-2 border-[#214B38] bg-white px-3.5 py-2.5 text-sm text-[#214B38] placeholder:text-[#49473B]/60 focus:border-[#3567D6] focus:outline-none"
                        />
                      </label>

                      <label className="flex flex-col gap-1.5 rounded-[14px] border-2 border-[#214B38]/30 bg-[#FAF7EE] p-4">
                        <span className="text-xs font-bold text-[#214B38] uppercase">
                          Pickup Address / Landmark *
                        </span>
                        <input
                          type="text"
                          value={streetAddress}
                          onChange={(e) => setStreetAddress(e.target.value)}
                          placeholder="e.g., Main Boulevard, Near North Gate"
                          className="rounded-[10px] border-2 border-[#214B38] bg-white px-3.5 py-2.5 text-sm text-[#214B38] placeholder:text-[#49473B]/60 focus:border-[#3567D6] focus:outline-none"
                        />
                      </label>
                    </div>
                  </div>
                )}

                {/* STEP 3 SCREEN: Closing Time, Daily Surplus & FSSAI Boxes */}
                {wizardStep === 3 && (
                  <div className="flex flex-col gap-5">
                    <div>
                      <h2 className="font-display text-xl font-extrabold text-[#214B38]">
                        When do you close &amp; how much surplus is left?
                      </h2>
                      <p className="mt-1 text-xs text-[#49473B]">
                        Pick the closest match—Admin can fine-tune this later.
                      </p>
                    </div>

                    <div>
                      <span className="text-xs font-bold text-[#214B38] uppercase">
                        Typical Closing Time
                      </span>
                      <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                        {CLOSING_TIMES.map((time) => {
                          const selected = closingTime === time;
                          return (
                            <button
                              key={time}
                              type="button"
                              onClick={() => setClosingTime(time)}
                              className={`rounded-[12px] border-2 py-3 text-center text-xs font-bold tabular-nums transition-colors ${
                                selected
                                  ? 'border-[#214B38] bg-[#E3FF78] text-[#214B38]'
                                  : 'border-[#214B38]/40 bg-[#FAF7EE] text-[#214B38] hover:border-[#214B38]'
                              }`}
                            >
                              {time}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <span className="text-xs font-bold text-[#214B38] uppercase">
                        Estimated Daily Surplus
                      </span>
                      <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                        {DAILY_ESTIMATES.map((opt) => {
                          const selected = dailyPlatesEstimate === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setDailyPlatesEstimate(opt)}
                              className={`rounded-[12px] border-2 py-3 text-center text-xs font-bold tabular-nums transition-colors ${
                                selected
                                  ? 'border-[#214B38] bg-[#214B38] text-white'
                                  : 'border-[#214B38]/40 bg-white text-[#214B38] hover:bg-[#FAF7EE]'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="rounded-[14px] border-2 border-[#214B38]/30 bg-[#FAF7EE] p-4">
                      <span className="text-xs font-bold text-[#214B38] uppercase">
                        FSSAI / Hygiene License (Optional now)
                      </span>
                      <input
                        type="text"
                        disabled={fssaiPending}
                        value={fssaiPending ? 'Admin review requested' : fssaiNumber}
                        onChange={(e) => setFssaiNumber(e.target.value)}
                        placeholder="14-digit FSSAI ID"
                        className="mt-2 w-full rounded-[10px] border-2 border-[#214B38] bg-white px-3.5 py-2.5 text-sm text-[#214B38] tabular-nums disabled:bg-[#F4EFDF] disabled:text-[#49473B] focus:border-[#3567D6] focus:outline-none"
                      />
                      <label className="mt-2.5 flex cursor-pointer items-center gap-2 text-xs font-bold text-[#49473B]">
                        <input
                          type="checkbox"
                          checked={fssaiPending}
                          onChange={(e) => setFssaiPending(e.target.checked)}
                          className="h-4 w-4 accent-[#214B38]"
                        />
                        <span>Verify FSSAI with Admin during onboarding call</span>
                      </label>
                    </div>
                  </div>
                )}

                {/* STEP 4 SCREEN: Select Setup Requirements & Submit */}
                {wizardStep === 4 && (
                  <div className="flex flex-col gap-5">
                    <div>
                      <h2 className="font-display text-xl font-extrabold text-[#214B38]">
                        What should Admin assign for your kitchen?
                      </h2>
                      <p className="mt-1 text-xs text-[#49473B]">
                        Tap all the boxes your counter needs.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {REQUIREMENT_OPTIONS.map((req) => {
                        const active = selectedReqs.includes(req);
                        return (
                          <button
                            key={req}
                            type="button"
                            onClick={() => toggleRequirement(req)}
                            className={`flex items-center justify-between rounded-[12px] border-2 px-4 py-3 text-left text-xs font-bold transition-colors ${
                              active
                                ? 'border-[#214B38] bg-[#E3FF78] text-[#214B38]'
                                : 'border-[#214B38]/40 bg-[#FAF7EE] text-[#214B38] hover:border-[#214B38]'
                            }`}
                          >
                            <span>{req}</span>
                            {active && <Check className="h-4 w-4 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>

                    <label className="flex flex-col gap-1.5">
                      <span className="text-xs font-bold text-[#214B38] uppercase">
                        Quick Note for Admin (Optional)
                      </span>
                      <textarea
                        rows={2}
                        value={vendorNotes}
                        onChange={(e) => setVendorNotes(e.target.value)}
                        placeholder="e.g., Dinner thalis packed around 9 PM, side gate pickup..."
                        className="rounded-[12px] border-2 border-[#214B38] bg-white px-4 py-2.5 text-sm text-[#214B38] placeholder:text-[#49473B]/60 focus:border-[#3567D6] focus:outline-none"
                      />
                    </label>
                  </div>
                )}

                {/* Step Navigation Footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#CBC6B7] pt-4">
                  {wizardStep > 1 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setFormError('');
                        setWizardStep((prev) => (prev > 1 ? ((prev - 1) as 1 | 2 | 3 | 4) : prev));
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#214B38] bg-white px-5 py-2.5 text-xs font-bold text-[#214B38] hover:bg-[#FAF7EE]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Back</span>
                    </button>
                  ) : (
                    <span className="text-xs font-medium text-[#49473B]">
                      Takes less than 1 minute
                    </span>
                  )}

                  {wizardStep < 4 ? (
                    <button
                      type="button"
                      onClick={handleNextStep}
                      className="inline-flex items-center gap-2 rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-7 py-3 text-sm font-extrabold text-[#214B38] transition-transform hover:-translate-y-0.5"
                    >
                      <span>Continue</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-7 py-3 text-sm font-extrabold text-[#214B38] transition-transform hover:-translate-y-0.5"
                    >
                      <span>Send Vendor Request to Admin</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
