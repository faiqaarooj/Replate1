import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Building2 } from 'lucide-react';
import {
  BAKERY_BAG_IMAGE,
  CustomerPreferences,
  SurplusMeal,
  VendorApplication,
} from '../data/surplusMeals';
import { UserSession } from './LoginModal';

interface CustomerAuthPageProps {
  meals: SurplusMeal[];
  initialTab?: 'login' | 'register';
  initialStep?: 'auth' | 'onboarding';
  initialMode?: 'customer' | 'partner';
  session: UserSession | null;
  approvedVendors?: VendorApplication[];
  onCompleteAuth: (user: UserSession, goToDashboard: boolean, focusMealId?: string) => void;
  onCompletePartnerAuth?: (email: string, matchedVendor?: VendorApplication) => void;
  onBack: () => void;
  onOpenVendorModal: () => void;
  onOpenVendorContact?: () => void;
}

const UNIVERSITIES = [
  'Christ University (Central Campus)',
  'IIT Bombay (Powai Campus)',
  'Delhi University (North Campus)',
  'Not a student — Neighborhood Only',
];

const AREA_ZONES = [
  'Koramangala & Hostel 4',
  'SG Palya',
  'Tavarekere',
  'BTM 1st Stage',
];

const CRAVING_TAGS = ['Desi Meals', 'Pure Veg', 'Bakery', 'Late-Night Snacks'];

export const CustomerAuthPage: React.FC<CustomerAuthPageProps> = ({
  meals,
  initialTab = 'login',
  initialStep = 'auth',
  initialMode = 'customer',
  session,
  approvedVendors = [],
  onCompleteAuth,
  onCompletePartnerAuth,
  onBack,
  onOpenVendorModal,
  onOpenVendorContact,
}) => {
  const [step, setStep] = useState<'auth' | 'onboarding'>(initialStep);
  const [accountMode, setAccountMode] = useState<'customer' | 'partner'>(initialMode);
  const [authTab, setAuthTab] = useState<'login' | 'register'>(initialTab);

  // Auth form fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [partnerEmail, setPartnerEmail] = useState('');
  const [partnerPassword, setPartnerPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [forgotNotice, setForgotNotice] = useState('');

  // Pending authenticated user before onboarding finishes
  const [pendingUser, setPendingUser] = useState<UserSession | null>(session);

  // Onboarding state
  const [university, setUniversity] = useState(
    session?.preferences?.university || UNIVERSITIES[0]
  );
  const [areaZone, setAreaZone] = useState(
    session?.preferences?.areaZone || AREA_ZONES[0]
  );
  const [cravings, setCravings] = useState<string[]>(
    session?.preferences?.cravings || ['Desi Meals', 'Pure Veg']
  );
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  React.useEffect(() => {
    setAuthTab(initialTab);
  }, [initialTab]);

  React.useEffect(() => {
    setStep(initialStep);
  }, [initialStep]);

  React.useEffect(() => {
    setAccountMode(initialMode);
    setAuthError('');
    setForgotNotice('');
  }, [initialMode]);

  React.useEffect(() => {
    if (session) {
      setPendingUser(session);
    }
  }, [session]);

  const deriveNameFromEmail = (email: string) => {
    const local = email.split('@')[0] || 'Student';
    return local
      .split(/[._-]+/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setForgotNotice('');

    if (!loginEmail.trim() || !loginEmail.includes('@')) {
      setAuthError('Please enter a valid email address.');
      return;
    }
    if (loginPassword.trim().length < 4) {
      setAuthError('Please enter your password (at least 4 characters).');
      return;
    }

    const existingPrefs = session?.email === loginEmail.trim() ? session.preferences : undefined;
    const user: UserSession = {
      name:
        session?.email === loginEmail.trim()
          ? session.name
          : deriveNameFromEmail(loginEmail.trim()),
      email: loginEmail.trim(),
      role: 'student',
      preferences: existingPrefs || {
        university: UNIVERSITIES[0],
        areaZone: AREA_ZONES[0],
        cravings: ['Desi Meals', 'Pure Veg'],
        onboarded: true,
      },
    };
    onCompleteAuth(user, true);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setForgotNotice('');

    if (!regName.trim()) {
      setAuthError('Please enter your full name.');
      return;
    }
    if (!regEmail.trim() || !regEmail.includes('@')) {
      setAuthError('Please enter a valid email address.');
      return;
    }
    if (regPassword.trim().length < 6) {
      setAuthError('Please choose a password with at least 6 characters.');
      return;
    }

    const newUser: UserSession = {
      name: regName.trim(),
      email: regEmail.trim(),
      role: 'student',
    };
    setPendingUser(newUser);
    setStep('onboarding');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handlePartnerLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setForgotNotice('');

    if (!partnerEmail.trim() || !partnerEmail.includes('@')) {
      setAuthError('Please enter your verified kitchen email address.');
      return;
    }
    if (partnerPassword.trim().length < 4) {
      setAuthError('Please enter your partner password (at least 4 characters).');
      return;
    }

    const normalized = partnerEmail.trim().toLowerCase();
    const matched = approvedVendors.find(
      (v) => v.email && v.email.trim().toLowerCase() === normalized
    );
    if (onCompletePartnerAuth) {
      onCompletePartnerAuth(partnerEmail.trim(), matched);
    } else {
      onOpenVendorModal();
    }
  };

  const toggleCraving = (tag: string) => {
    setCravings((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const recommendedMeals = useMemo(() => {
    const scored = meals
      .filter((m) => m.platesLeft > 0)
      .map((meal) => {
        let score = 0;
        if (cravings.includes('Pure Veg') && meal.isVeg) score += 2;
        if (cravings.includes('Bakery') && (meal.category === 'bakery' || meal.category === 'desserts')) {
          score += 3;
        }
        if (cravings.includes('Desi Meals') && (meal.category === 'mess' || meal.category === 'restaurants')) {
          score += 3;
        }
        if (cravings.includes('Late-Night Snacks') && meal.category === 'cafe') {
          score += 3;
        }
        if (areaZone.includes('Hostel') && meal.area === 'campus') score += 2;
        if (areaZone.includes('Koramangala') && meal.area === 'koramangala') score += 1;
        return { meal, score };
      })
      .sort((a, b) => b.score - a.score || a.meal.distanceKm - b.meal.distanceKm);

    return scored.slice(0, 3).map((item) => item.meal);
  }, [meals, cravings, areaZone]);

  const finishOnboarding = (focusMealId?: string) => {
    const baseUser = pendingUser || {
      name: 'Ananya Sharma',
      email: 'ananya.sharma@campus.edu',
      role: 'student' as const,
    };
    const prefs: CustomerPreferences = {
      university,
      areaZone,
      cravings,
      onboarded: true,
    };
    onCompleteAuth({ ...baseUser, preferences: prefs }, true, focusMealId);
  };

  const firstName = (pendingUser?.name || 'Ananya').split(' ')[0].toUpperCase();
  const shortUniversity = university.split(' (')[0];

  if (step === 'onboarding') {
    return (
      <div className="bg-explore-grid flex min-h-screen flex-col text-[#214B38]">
        {/* Onboarding Top Bar */}
        <header className="border-b-2 border-[#214B38] bg-[#F4EFDF] px-4 py-4 sm:px-8">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onBack}
                className="font-archivo text-xl tracking-tight text-[#214B38] sm:text-2xl"
              >
                replate
              </button>
              <span className="rounded-full border border-[#214B38] bg-[#E3FF78] px-3 py-0.5 text-xs font-bold text-[#214B38] uppercase">
                WELCOME, {firstName}
              </span>
            </div>

            <div className="flex items-center gap-4">
              <span className="hidden text-xs font-bold text-[#002B74] uppercase sm:inline">
                Personalize Your Feed
              </span>
              <button
                type="button"
                onClick={() => finishOnboarding()}
                className="text-xs font-bold text-[#214B38] underline underline-offset-4 hover:text-[#3567D6]"
              >
                Skip for now
              </button>
            </div>
          </div>
        </header>

        {/* Main Onboarding Split */}
        <main className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 items-start gap-8 px-4 py-8 sm:px-8 lg:grid-cols-12">
          {/* Left: University & Area Selection */}
          <section
            aria-labelledby="onboarding-title"
            className="flex flex-col gap-6 rounded-[24px] border-2 border-[#214B38] bg-white p-6 sm:p-8 lg:col-span-6"
          >
            <div className="flex flex-col gap-2">
              <span className="inline-flex self-start rounded-full border border-[#3567D6] bg-white px-3 py-0.5 text-[11px] font-bold tracking-wide text-[#3567D6] uppercase">
                01 / SET YOUR CAMPUS &amp; AREA
              </span>
              <h1
                id="onboarding-title"
                className="font-archivo text-[1.9rem] leading-[1.06] text-[#214B38] uppercase sm:text-[2.35rem]"
                style={{ textWrap: 'balance' }}
              >
                WHERE ARE YOU EATING TODAY?
              </h1>
              <p className="text-sm text-[#49473B]">
                Pick your university and neighborhood so we can surface the closest hostel messes,
                cafes, and bakeries.
              </p>
            </div>

            {/* Step 1: University Selector */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="uni-select"
                className="text-xs font-bold tracking-wide text-[#214B38] uppercase"
              >
                1. Select University / Campus
              </label>
              <select
                id="uni-select"
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                className="w-full rounded-[12px] border-2 border-[#214B38] bg-[#F4EFDF] px-4 py-2.5 text-sm font-bold text-[#214B38] focus:border-[#3567D6] focus:outline-none"
              >
                {UNIVERSITIES.map((uni) => (
                  <option key={uni} value={uni}>
                    {uni}
                  </option>
                ))}
              </select>
            </div>

            {/* Step 2: Area / Hostel Zone Chips */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold tracking-wide text-[#214B38] uppercase">
                2. Select Area or Hostel Zone
              </span>
              <div className="flex flex-wrap gap-2">
                {AREA_ZONES.map((zone) => {
                  const active = areaZone === zone;
                  return (
                    <button
                      key={zone}
                      type="button"
                      onClick={() => setAreaZone(zone)}
                      aria-pressed={active}
                      className={`rounded-full border-2 border-[#214B38] px-4 py-1.5 text-xs font-bold transition-colors ${
                        active
                          ? 'bg-[#214B38] text-white'
                          : 'bg-white text-[#214B38] hover:bg-[#FAFFE3]'
                      }`}
                    >
                      {zone}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Taste & Diet */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold tracking-wide text-[#214B38] uppercase">
                3. What Do You Crave Most?
              </span>
              <div className="flex flex-wrap gap-2">
                {CRAVING_TAGS.map((tag) => {
                  const active = cravings.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleCraving(tag)}
                      aria-pressed={active}
                      className={`rounded-full border-2 border-[#214B38] px-4 py-1.5 text-xs font-bold transition-colors ${
                        active
                          ? 'bg-[#E3FF78] text-[#214B38]'
                          : 'bg-white text-[#214B38] hover:bg-[#F4EFDF]'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => finishOnboarding()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-6 py-3.5 text-sm font-bold text-[#214B38] transition-transform hover:-translate-y-0.5"
            >
              <span>Save &amp; Open My Food Feed</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </section>

          {/* Right: Instant Personalized Recommendations */}
          <section aria-labelledby="recs-title" className="flex flex-col gap-4 lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border-2 border-[#214B38] bg-[#E3FF78] p-5">
              <div>
                <span className="text-[11px] font-bold tracking-wide text-[#214B38] uppercase">
                  LIVE RECOMMENDATIONS FOR
                </span>
                <h2 id="recs-title" className="font-display text-lg font-extrabold text-[#214B38]">
                  {shortUniversity} • {areaZone}
                </h2>
              </div>
              <span className="rounded-full border border-[#214B38] bg-white px-3 py-1 text-xs font-bold text-[#214B38] tabular-nums">
                {meals.filter((m) => m.platesLeft > 0).length} deals nearby
              </span>
            </div>

            {/* Recommended Deal Cards */}
            <div className="flex flex-col gap-4">
              {recommendedMeals.map((meal, index) => {
                const discountPct = Math.round(
                  ((meal.originalPrice - meal.replatePrice) / meal.originalPrice) * 100
                );
                const badgeText =
                  index === 0
                    ? `Top Match • ${meal.distanceKm} km`
                    : index === 1
                    ? `Closest • ${meal.distanceKm} km`
                    : `Popular • ${meal.distanceKm} km`;
                const isPinkBadge = index === 2;

                return (
                  <button
                    key={meal.id}
                    type="button"
                    onClick={() => finishOnboarding(meal.id)}
                    className="flex w-full items-center justify-between gap-4 rounded-[16px] border-2 border-[#214B38] bg-white p-4 text-left transition-transform hover:-translate-y-0.5"
                  >
                    <div className="flex items-center gap-4">
                      {!imgErrors[meal.id] ? (
                        <img
                          src={meal.imageUrl}
                          alt={meal.dishName}
                          referrerPolicy="no-referrer"
                          onError={() => setImgErrors((prev) => ({ ...prev, [meal.id]: true }))}
                          className="h-20 w-20 shrink-0 rounded-[8px] border border-[#214B38] object-cover"
                        />
                      ) : (
                        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[8px] border border-[#214B38] bg-[#FAFFE3] text-center text-[11px] font-bold text-[#214B38]">
                          {meal.vendorType}
                        </div>
                      )}
                      <div className="flex flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-[6px] border border-[#214B38] px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                              isPinkBadge
                                ? 'bg-[#F58DB8] text-[#0A3826]'
                                : 'bg-[#E3FF78] text-[#214B38]'
                            }`}
                          >
                            -{discountPct}% OFF
                          </span>
                          <span className="text-xs font-bold text-[#002B74]">{badgeText}</span>
                        </div>
                        <h3 className="font-display text-base font-extrabold text-[#214B38]">
                          {meal.dishName}
                        </h3>
                        <p className="text-xs text-[#49473B] sm:text-sm">
                          {meal.vendorName} • {meal.pickupWindow}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right tabular-nums">
                      <p className="font-display text-lg font-extrabold text-[#214B38]">
                        ₹{meal.replatePrice}
                      </p>
                      <p className="text-sm text-[#49473B] line-through">₹{meal.originalPrice}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="bg-explore-grid flex min-h-screen flex-col items-center justify-center px-4 py-8 sm:px-8">
      <div className="mb-4 flex w-full max-w-5xl items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#214B38] bg-white px-4 py-1.5 text-xs font-bold text-[#214B38] transition-colors hover:bg-[#FAFFE3]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to RePlate
        </button>

        <span className="text-xs font-bold text-[#49473B]">
          {accountMode === 'partner'
            ? 'Verified Partner Portal · Kitchen Sign In'
            : 'Customer Portal · No fees to join'}
        </span>
      </div>

      <main className="grid w-full max-w-5xl grid-cols-1 items-stretch gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Left Brand Storytelling Panel */}
        <section className="flex flex-col justify-between gap-6 rounded-[24px] border-2 border-[#214B38] bg-[#3567D6] p-6 text-white sm:p-8 lg:col-span-6">
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="font-archivo text-2xl tracking-tight text-white">replate</span>
              <span className="rounded-full border border-[#214B38] bg-[#E3FF78] px-3 py-1 text-xs font-bold text-[#214B38]">
                {accountMode === 'partner' ? 'VERIFIED KITCHENS' : '50–70% OFF'}
              </span>
            </div>

            <h1
              className="font-archivo text-[2rem] leading-[1.06] text-white uppercase sm:text-[2.5rem]"
              style={{ textWrap: 'balance' }}
            >
              {accountMode === 'partner'
                ? 'TURN DAILY SURPLUS INTO INCOME.'
                : 'GOOD FOOD. BETTER SECOND CHANCES.'}
            </h1>

            <p className="text-base leading-relaxed text-white/95">
              {accountMode === 'partner'
                ? 'Sign in with your verified kitchen email to post extra plates, check 4-digit pickup codes, and track daily payouts.'
                : 'Join thousands of students saving surplus meals from campus messes, bakeries, and neighborhood cafes.'}
            </p>
          </div>

          <div className="flex items-center gap-4 rounded-[20px] border-2 border-[#214B38] bg-[#F4EFDF] p-4">
            {!imgErrors['auth-hero'] ? (
              <img
                src={BAKERY_BAG_IMAGE}
                alt="RePlate surplus meal kraft bakery bag"
                referrerPolicy="no-referrer"
                onError={() => setImgErrors((prev) => ({ ...prev, 'auth-hero': true }))}
                className="h-24 w-24 shrink-0 rounded-[14px] border border-[#214B38] object-cover"
              />
            ) : (
              <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-[14px] border border-[#214B38] bg-[#E3FF78] p-2 text-center text-xs font-bold text-[#214B38]">
                Surplus Box
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <span className="inline-flex self-start rounded-full border border-[#214B38] bg-[#F58DB8] px-3 py-0.5 text-xs font-bold text-[#0A3826]">
                Surplus. Not second-best.
              </span>
              <p className="text-sm text-[#214B38]">
                Reserve with one click and pick up before closing time.
              </p>
            </div>
          </div>
        </section>

        {/* Right Auth Card */}
        <section className="flex flex-col justify-center gap-5 rounded-[24px] border-2 border-[#214B38] bg-white p-6 sm:p-8 lg:col-span-6">
          {/* Role Switcher: Customer vs Food Partner */}
          <div
            role="tablist"
            aria-label="Account role"
            className="grid grid-cols-2 gap-1 rounded-full border-2 border-[#214B38] bg-[#FAF7EE] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={accountMode === 'customer'}
              onClick={() => {
                setAccountMode('customer');
                setAuthError('');
                setForgotNotice('');
              }}
              className={`rounded-full py-2 text-xs font-bold transition-colors sm:text-sm ${
                accountMode === 'customer' ? 'bg-[#3567D6] text-white' : 'text-[#214B38]'
              }`}
            >
              Customer / Student
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={accountMode === 'partner'}
              onClick={() => {
                setAccountMode('partner');
                setAuthError('');
                setForgotNotice('');
              }}
              className={`rounded-full py-2 text-xs font-bold transition-colors sm:text-sm ${
                accountMode === 'partner' ? 'bg-[#214B38] text-[#E3FF78]' : 'text-[#214B38]'
              }`}
            >
              Verified Vendor
            </button>
          </div>

          {accountMode === 'customer' && (
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="grid grid-cols-2 gap-1 rounded-full border-2 border-[#214B38] bg-[#F4EFDF] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={authTab === 'login'}
                onClick={() => {
                  setAuthTab('login');
                  setAuthError('');
                  setForgotNotice('');
                }}
                className={`rounded-full py-2 text-sm font-bold transition-colors ${
                  authTab === 'login' ? 'bg-[#214B38] text-white' : 'text-[#214B38]'
                }`}
              >
                Log In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authTab === 'register'}
                onClick={() => {
                  setAuthTab('register');
                  setAuthError('');
                  setForgotNotice('');
                }}
                className={`rounded-full py-2 text-sm font-bold transition-colors ${
                  authTab === 'register' ? 'bg-[#214B38] text-white' : 'text-[#214B38]'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          {authError && (
            <div
              role="alert"
              className="rounded-xl border-2 border-[#99452C] bg-[#FFEDE8] px-4 py-3 text-xs font-bold text-[#99452C]"
            >
              {authError}
            </div>
          )}

          {forgotNotice && (
            <div className="rounded-xl border border-[#3567D6] bg-[#EEF0FF] px-4 py-3 text-xs font-semibold text-[#002B74]">
              {forgotNotice}
            </div>
          )}

          {accountMode === 'partner' ? (
            <form onSubmit={handlePartnerLoginSubmit} className="flex flex-col gap-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-2xl font-extrabold text-[#214B38]">
                    Partner Kitchen Log In
                  </h2>
                  <p className="text-sm text-[#49473B]">
                    Sign in to access your verified vendor dashboard.
                  </p>
                </div>
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#214B38] bg-[#E3FF78] text-[#214B38]">
                  <Building2 className="h-5 w-5" />
                </span>
              </div>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-bold text-[#214B38]">Kitchen / Business Email</span>
                <input
                  type="email"
                  required
                  value={partnerEmail}
                  onChange={(e) => setPartnerEmail(e.target.value)}
                  placeholder="annapurna.mess@campus.edu"
                  className="w-full rounded-[12px] border-2 border-[#214B38] bg-white px-4 py-2.5 text-sm text-[#214B38] placeholder:text-[#49473B]/70 focus:border-[#3567D6] focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#214B38]">Partner Password</span>
                  <button
                    type="button"
                    onClick={() =>
                      setForgotNotice(
                        'Use your approved business email (or click a verified kitchen below) with any 4+ character password to sign in.'
                      )
                    }
                    className="text-xs font-bold text-[#3567D6] hover:underline"
                  >
                    Need login help?
                  </button>
                </div>
                <input
                  type="password"
                  required
                  value={partnerPassword}
                  onChange={(e) => setPartnerPassword(e.target.value)}
                  placeholder="Enter your partner password"
                  autoComplete="current-password"
                  className="w-full rounded-[12px] border-2 border-[#214B38] bg-white px-4 py-2.5 text-sm text-[#214B38] placeholder:text-[#49473B]/70 focus:border-[#3567D6] focus:outline-none"
                />
              </label>

              {approvedVendors.length > 0 && (
                <div className="flex flex-col gap-1.5 rounded-[12px] border border-[#214B38]/30 bg-[#FAF7EE] p-3">
                  <span className="text-[11px] font-bold text-[#49473B] uppercase">
                    Approved Kitchens Ready to Sign In:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {approvedVendors.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          setPartnerEmail(v.email || 'kitchen@replate.in');
                          setPartnerPassword('replate123');
                        }}
                        className="rounded-full border border-[#214B38] bg-white px-3 py-1 text-xs font-bold text-[#214B38] hover:bg-[#E3FF78]"
                      >
                        {v.partnerName}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="mt-1 w-full rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-6 py-3 text-sm font-extrabold text-[#214B38] transition-transform hover:-translate-y-0.5"
              >
                Log In to Partner Portal
              </button>
            </form>
          ) : authTab === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="flex flex-col gap-4">
              <div>
                <h2 className="font-display text-2xl font-extrabold text-[#214B38]">
                  Welcome back
                </h2>
                <p className="text-sm text-[#49473B]">
                  Sign in to claim surplus meals near campus.
                </p>
              </div>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-bold text-[#214B38]">Email address</span>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="ananya.sharma@campus.edu"
                  className="w-full rounded-[12px] border-2 border-[#214B38] bg-white px-4 py-2.5 text-sm text-[#214B38] placeholder:text-[#49473B]/70 focus:border-[#3567D6] focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#214B38]">Password</span>
                  <button
                    type="button"
                    onClick={() =>
                      setForgotNotice(
                        'Enter your campus email and any password to jump right into your customer dashboard.'
                      )
                    }
                    className="text-xs font-bold text-[#3567D6] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="w-full rounded-[12px] border-2 border-[#214B38] bg-white px-4 py-2.5 text-sm text-[#214B38] placeholder:text-[#49473B]/70 focus:border-[#3567D6] focus:outline-none"
                />
              </label>

              <button
                type="submit"
                className="mt-1 w-full rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-6 py-3 text-sm font-bold text-[#214B38] transition-transform hover:-translate-y-0.5"
              >
                Log In to RePlate
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="flex flex-col gap-4">
              <div>
                <h2 className="font-display text-2xl font-extrabold text-[#214B38]">
                  Join RePlate
                </h2>
                <p className="text-sm text-[#49473B]">
                  Create your student or customer account in 30 seconds.
                </p>
              </div>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-bold text-[#214B38]">Full name</span>
                <input
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Ananya Sharma"
                  className="w-full rounded-[12px] border-2 border-[#214B38] bg-white px-4 py-2.5 text-sm text-[#214B38] placeholder:text-[#49473B]/70 focus:border-[#3567D6] focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-bold text-[#214B38]">Email address</span>
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="ananya.sharma@campus.edu"
                  className="w-full rounded-[12px] border-2 border-[#214B38] bg-white px-4 py-2.5 text-sm text-[#214B38] placeholder:text-[#49473B]/70 focus:border-[#3567D6] focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-bold text-[#214B38]">Password</span>
                <input
                  type="password"
                  required
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  autoComplete="new-password"
                  className="w-full rounded-[12px] border-2 border-[#214B38] bg-white px-4 py-2.5 text-sm text-[#214B38] placeholder:text-[#49473B]/70 focus:border-[#3567D6] focus:outline-none"
                />
              </label>

              <button
                type="submit"
                className="mt-1 w-full rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-6 py-3 text-sm font-bold text-[#214B38] transition-transform hover:-translate-y-0.5"
              >
                Create Student Account
              </button>
            </form>
          )}

          <div className="border-t border-[#CBC6B7] pt-3 text-center">
            {accountMode === 'partner' ? (
              <p className="text-sm text-[#49473B]">
                New restaurant, bakery, or mess?{' '}
                <button
                  type="button"
                  onClick={() => (onOpenVendorContact ? onOpenVendorContact() : onOpenVendorModal())}
                  className="font-bold text-[#3567D6] hover:underline"
                >
                  Apply via Vendor Contact →
                </button>
              </p>
            ) : (
              <p className="text-sm text-[#49473B]">
                Are you a restaurant, bakery, or mess?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setAccountMode('partner');
                    setAuthError('');
                    setForgotNotice('');
                  }}
                  className="font-bold text-[#3567D6] hover:underline"
                >
                  Partner Log In →
                </button>
              </p>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};
