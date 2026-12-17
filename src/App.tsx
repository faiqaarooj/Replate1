import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ArrowUp,
  LocateFixed,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  AreaKey,
  CurrencyCode,
  formatMoney,
  HERO_CROISSANTS_IMAGE,
  HERO_THALI_IMAGE,
  INITIAL_RESERVATIONS,
  INITIAL_SURPLUS_MEALS,
  INITIAL_VENDOR_APPLICATIONS,
  PARTNERED_RESTAURANTS,
  Reservation,
  SurplusMeal,
  VendorApplication,
  VendorType,
} from './data/surplusMeals';
import {
  BoyEatingSvg,
  FoodLoversPlateSvg,
  PlanetEarthSvg,
  RupeeNoteSvg,
  StorefrontSvg,
} from './components/Illustrations';
import { HowItWorksSection } from './components/HowItWorksSection';
import { ExploreSurplusPage } from './components/ExploreSurplusPage';
import { CustomerAuthPage } from './components/CustomerAuthPage';
import { CustomerDashboardPage, DashboardTab } from './components/CustomerDashboardPage';
import { PartnerPortalPage, PartnerProfile, PartnerTab } from './components/PartnerPortalPage';
import { AdminDashboardPage, AdminTab } from './components/AdminDashboardPage';
import { VendorContactPage } from './components/VendorContactPage';
import { VendorModal } from './components/VendorModal';
import { LegalModal } from './components/LegalModal';
import { LoginModal, UserSession } from './components/LoginModal';
import { ContactModal } from './components/ContactModal';

const MEALS_STORAGE_KEY = 'replate_surplus_meals_v3';
const RESERVATIONS_STORAGE_KEY = 'replate_reservations_v3';
const SESSION_STORAGE_KEY = 'replate_user_session_v1';
const FAVORITES_STORAGE_KEY = 'replate_favorites_v1';
const PARTNER_STORAGE_KEY = 'replate_partner_profile_v2';
const VENDOR_APPS_STORAGE_KEY = 'replate_vendor_apps_v2';
const CURRENCY_STORAGE_KEY = 'replate_currency_v1';
const LOCATION_STORAGE_KEY = 'replate_location_v1';
const HERO_COLLAGE_IMAGE = '/assets/aistudio/RePlate___Hero_43355030.png';
const PREFOOTER_BACKDROP_IMAGE = '/assets/aistudio/image_95b43004.png';

interface ResilientPhotoProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle: string;
}

const ResilientPhoto: React.FC<ResilientPhotoProps> = ({
  src,
  alt,
  className = '',
  fallbackTitle,
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center bg-[#D48A6A] p-4 text-center font-display text-sm font-bold text-white ${className}`}
      >
        {fallbackTitle}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export default function App() {
  const [meals, setMeals] = useState<SurplusMeal[]>(() => {
    try {
      const saved = localStorage.getItem(MEALS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((m: SurplusMeal) => {
            const seed = INITIAL_SURPLUS_MEALS.find((s) => s.id === m.id);
            return seed
              ? {
                  ...m,
                  rating: m.rating ?? seed.rating,
                  pickupsCount: m.pickupsCount ?? seed.pickupsCount,
                }
              : m;
          });
        }
      }
    } catch {
      // Fallback to initial dataset
    }
    return INITIAL_SURPLUS_MEALS;
  });

  const [reservations, setReservations] = useState<Reservation[]>(() => {
    try {
      const saved = localStorage.getItem(RESERVATIONS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Fallback to seeded reservations
    }
    return INITIAL_RESERVATIONS;
  });

  const [session, setSession] = useState<UserSession | null>(() => {
    try {
      const saved = localStorage.getItem(SESSION_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // No saved session
    }
    return null;
  });

  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(FAVORITES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Empty initial favorites
    }
    return ['meal-1', 'meal-2'];
  });

  const [partnerProfile, setPartnerProfile] = useState<PartnerProfile | null>(() => {
    try {
      const saved = localStorage.getItem(PARTNER_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // No saved partner profile
    }
    return null;
  });

  const [vendorApplications, setVendorApplications] = useState<VendorApplication[]>(() => {
    try {
      const saved = localStorage.getItem(VENDOR_APPS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Fallback to seeded applications
    }
    return INITIAL_VENDOR_APPLICATIONS;
  });

  const [currency, setCurrency] = useState<CurrencyCode>(() => {
    try {
      const saved = localStorage.getItem(CURRENCY_STORAGE_KEY);
      if (saved === 'USD' || saved === 'PKR') return saved;
    } catch {
      // Fallback to PKR default
    }
    return 'PKR';
  });

  const [locationQuery, setLocationQuery] = useState<string>(() => {
    try {
      return localStorage.getItem(LOCATION_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });

  const [activePage, setActivePage] = useState<
    | 'landing'
    | 'explore'
    | 'auth'
    | 'onboarding'
    | 'dashboard'
    | 'partner'
    | 'vendor-contact'
    | 'admin'
  >('landing');
  const [authInitialTab, setAuthInitialTab] = useState<'login' | 'register'>('login');
  const [authAccountMode, setAuthAccountMode] = useState<'customer' | 'partner'>('customer');
  const [dashboardInitialTab, setDashboardInitialTab] = useState<DashboardTab>('home');
  const [dashboardFocusMealId, setDashboardFocusMealId] = useState<string | null>(null);
  const [partnerInitialTab, setPartnerInitialTab] = useState<PartnerTab>('overview');
  const [adminInitialTab, setAdminInitialTab] = useState<AdminTab>('overview');
  const [adminFocusAppId, setAdminFocusAppId] = useState<string | null>(null);
  const [explorerFilter, setExplorerFilter] = useState('');
  const [vendorModalOpen, setVendorModalOpen] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [legalTopic, setLegalTopic] = useState<'privacy' | 'terms' | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CURRENCY_STORAGE_KEY, currency);
    } catch {
      // Ignore storage quota errors
    }
  }, [currency]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCATION_STORAGE_KEY, locationQuery);
    } catch {
      // Ignore storage quota errors
    }
  }, [locationQuery]);

  useEffect(() => {
    try {
      localStorage.setItem(MEALS_STORAGE_KEY, JSON.stringify(meals));
    } catch {
      // Ignore storage quota errors
    }
  }, [meals]);

  useEffect(() => {
    try {
      localStorage.setItem(RESERVATIONS_STORAGE_KEY, JSON.stringify(reservations));
    } catch {
      // Ignore storage quota errors
    }
  }, [reservations]);

  useEffect(() => {
    try {
      if (session) {
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
      } else {
        localStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [session]);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [favoriteIds]);

  useEffect(() => {
    try {
      if (partnerProfile) {
        localStorage.setItem(PARTNER_STORAGE_KEY, JSON.stringify(partnerProfile));
      } else {
        localStorage.removeItem(PARTNER_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [partnerProfile]);

  useEffect(() => {
    try {
      localStorage.setItem(VENDOR_APPS_STORAGE_KEY, JSON.stringify(vendorApplications));
    } catch {
      // Ignore storage quota errors
    }
  }, [vendorApplications]);

  const openExplorerWithFilter = (filterText = '', customLocation?: string) => {
    setExplorerFilter(filterText);
    if (customLocation !== undefined) {
      setLocationQuery(customLocation);
    }
    setActivePage('explore');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const openPartnerPortal = () => {
    setVendorModalOpen(false);
    setPartnerInitialTab('overview');
    setActivePage('partner');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const openVendorContact = () => {
    setVendorModalOpen(false);
    setActivePage('vendor-contact');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const openAdminConsole = (tab: AdminTab = 'overview', focusAppId: string | null = null) => {
    setAdminInitialTab(tab);
    setAdminFocusAppId(focusAppId);
    setActivePage('admin');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleSubmitVendorApplication = (app: VendorApplication) => {
    setVendorApplications((prev) => [app, ...prev]);
  };

  const handleUpdateVendorApplication = (id: string, patch: Partial<VendorApplication>) => {
    setVendorApplications((prev) =>
      prev.map((app) => (app.id === id ? { ...app, ...patch } : app))
    );
  };

  const handleActivateVendorAsPartner = (app: VendorApplication, initialPartnerTab: PartnerTab = 'overview') => {
    const validType: VendorType =
      app.vendorType === 'Bakery' ||
      app.vendorType === 'Cafe' ||
      app.vendorType === 'Hostel Mess' ||
      app.vendorType === 'Restaurant'
        ? app.vendorType
        : app.vendorType.toLowerCase().includes('bakery')
        ? 'Bakery'
        : 'Restaurant';
    const area: AreaKey =
      app.assignedConfig?.areaKey || app.areaKey || 'central';

    setPartnerProfile({
      vendorName: app.partnerName,
      vendorType: validType,
      area,
      neighborhood: app.assignedConfig?.assignedZone || app.zone,
      assignedConfig: app.assignedConfig,
    });
    setPartnerInitialTab(initialPartnerTab);
    setActivePage('partner');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const openCustomerAuth = (tab: 'login' | 'register' = 'login') => {
    setAuthAccountMode('customer');
    if (session && session.role === 'student') {
      setDashboardInitialTab('home');
      setDashboardFocusMealId(null);
      setActivePage('dashboard');
    } else {
      setAuthInitialTab(tab);
      setActivePage('auth');
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const openPartnerLogin = () => {
    setVendorModalOpen(false);
    setAuthAccountMode('partner');
    setAuthInitialTab('login');
    setActivePage('auth');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleCompletePartnerAuth = (email: string, matchedVendor?: VendorApplication) => {
    if (matchedVendor) {
      setSession({
        name: matchedVendor.contactName || matchedVendor.partnerName,
        email,
        role: 'partner',
      });
      handleActivateVendorAsPartner(matchedVendor, 'create');
      return;
    }

    const derivedName = email.toLowerCase().includes('annapurna')
      ? 'Hostel 4 Annapurna Mess'
      : email
          .split('@')[0]
          .split(/[._-]+/)
          .filter(Boolean)
          .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
          .join(' ') || 'Hostel 4 Annapurna Mess';

    setSession({ name: derivedName, email, role: 'partner' });
    setPartnerProfile((prev) =>
      prev || {
        vendorName: derivedName,
        vendorType: 'Hostel Mess',
        area: 'campus',
        neighborhood: locationQuery.trim() || 'University Gate Road',
      }
    );
    setPartnerInitialTab('create');
    setActivePage('partner');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleToggleFavorite = (mealId: string) => {
    setFavoriteIds((prev) =>
      prev.includes(mealId) ? prev.filter((id) => id !== mealId) : [...prev, mealId]
    );
  };

  const handleReserveMeal = (meal: SurplusMeal, quantity: number): Reservation => {
    const code = `RP-${Math.floor(1000 + Math.random() * 9000)}`;
    const newReservation: Reservation = {
      id: `res-${Date.now()}`,
      code,
      mealId: meal.id,
      dishName: meal.dishName,
      vendorName: meal.vendorName,
      neighborhood: meal.neighborhood,
      pickupWindow: meal.pickupWindow,
      quantity,
      totalPrice: meal.replatePrice * quantity,
      originalTotalPrice: meal.originalPrice * quantity,
      imageUrl: meal.imageUrl,
      reservedAt: new Date().toISOString(),
    };

    setMeals((prev) =>
      prev.map((m) =>
        m.id === meal.id ? { ...m, platesLeft: Math.max(0, m.platesLeft - quantity) } : m
      )
    );
    setReservations((prev) => [newReservation, ...prev]);
    return newReservation;
  };

  const handleCancelReservation = (reservationId: string) => {
    const target = reservations.find((r) => r.id === reservationId);
    if (target) {
      setMeals((prev) =>
        prev.map((m) =>
          m.id === target.mealId ? { ...m, platesLeft: m.platesLeft + target.quantity } : m
        )
      );
    }
    setReservations((prev) => prev.filter((r) => r.id !== reservationId));
  };

  const handleAddSurplusMeal = (newMeal: SurplusMeal) => {
    setMeals((prev) => [newMeal, ...prev]);
  };

  const handleUpdateMeal = (mealId: string, patch: Partial<SurplusMeal>) => {
    setMeals((prev) => prev.map((m) => (m.id === mealId ? { ...m, ...patch } : m)));
  };

  const handleUpdateMealPlates = (mealId: string, nextPlates: number) => {
    setMeals((prev) =>
      prev.map((m) => (m.id === mealId ? { ...m, platesLeft: Math.max(0, nextPlates) } : m))
    );
  };

  const handleRemoveMeal = (mealId: string) => {
    setMeals((prev) => prev.filter((m) => m.id !== mealId));
  };

  const handleMarkCollected = (reservationId: string) => {
    setReservations((prev) =>
      prev.map((r) => (r.id === reservationId ? { ...r, status: 'collected' } : r))
    );
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      {activePage === 'admin' ? (
        <AdminDashboardPage
          meals={meals}
          reservations={reservations}
          applications={vendorApplications}
          currency={currency}
          initialTab={adminInitialTab}
          initialFocusAppId={adminFocusAppId}
          onUpdateApplication={handleUpdateVendorApplication}
          onActivateVendorAsPartner={handleActivateVendorAsPartner}
          onRemoveMeal={handleRemoveMeal}
          onOpenPartnerPortal={openPartnerPortal}
          onBackToLanding={() => {
            setActivePage('landing');
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
        />
      ) : activePage === 'vendor-contact' ? (
        <VendorContactPage
          initialLocation={locationQuery}
          onSubmitApplication={handleSubmitVendorApplication}
          onOpenPartnerLogin={openPartnerLogin}
          onBackToLanding={() => {
            setActivePage('landing');
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
        />
      ) : activePage === 'partner' ? (
        <PartnerPortalPage
          partner={partnerProfile}
          meals={meals}
          reservations={reservations}
          currency={currency}
          onChangeCurrency={setCurrency}
          initialTab={partnerInitialTab}
          onSetPartner={setPartnerProfile}
          onAddSurplusMeal={handleAddSurplusMeal}
          onUpdateMeal={handleUpdateMeal}
          onUpdateMealPlates={handleUpdateMealPlates}
          onRemoveMeal={handleRemoveMeal}
          onReserveMeal={handleReserveMeal}
          onMarkCollected={handleMarkCollected}
          onViewCustomerList={() => openExplorerWithFilter('')}
          onBackToLanding={() => {
            setActivePage('landing');
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
        />
      ) : activePage === 'auth' || activePage === 'onboarding' ? (
        <CustomerAuthPage
          meals={meals}
          currency={currency}
          initialLocation={locationQuery}
          initialTab={authInitialTab}
          initialStep={activePage === 'onboarding' ? 'onboarding' : 'auth'}
          initialMode={authAccountMode}
          session={session}
          approvedVendors={vendorApplications.filter((a) => a.decision === 'approved')}
          onCompleteAuth={(user, goToDashboard, focusMealId) => {
            setSession(user);
            if (user.preferences?.areaZone) {
              setLocationQuery(user.preferences.areaZone);
            }
            if (goToDashboard) {
              setDashboardInitialTab(focusMealId ? 'explore' : 'home');
              setDashboardFocusMealId(focusMealId || null);
              setActivePage('dashboard');
              window.scrollTo({ top: 0, behavior: 'instant' });
            }
          }}
          onCompletePartnerAuth={handleCompletePartnerAuth}
          onBack={() => {
            setActivePage(session?.role === 'student' ? 'dashboard' : 'landing');
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
        />
      ) : activePage === 'dashboard' && session ? (
        <CustomerDashboardPage
          session={session}
          meals={meals}
          reservations={reservations}
          favoriteIds={favoriteIds}
          currency={currency}
          onChangeCurrency={setCurrency}
          locationQuery={locationQuery}
          onChangeLocationQuery={setLocationQuery}
          initialTab={dashboardInitialTab}
          initialMealId={dashboardFocusMealId}
          onToggleFavorite={handleToggleFavorite}
          onReserveMeal={handleReserveMeal}
          onCancelReservation={handleCancelReservation}
          onBackToLanding={() => {
            setActivePage('landing');
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
          onOpenOnboarding={() => {
            setActivePage('onboarding');
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
          onOpenVendorModal={openPartnerPortal}
          onSignOut={() => {
            setSession(null);
            setActivePage('landing');
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
        />
      ) : activePage === 'explore' ? (
        <ExploreSurplusPage
          meals={meals}
          reservations={reservations}
          favoriteIds={favoriteIds}
          initialSearch={explorerFilter}
          locationQuery={locationQuery}
          onChangeLocationQuery={setLocationQuery}
          currency={currency}
          onChangeCurrency={setCurrency}
          session={session}
          onBackToLanding={() => {
            setActivePage('landing');
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
          onOpenLogin={() => openCustomerAuth('login')}
          onOpenSignUp={() => openCustomerAuth('register')}
          onOpenDashboard={(tab = 'home') => {
            setDashboardInitialTab(tab);
            setDashboardFocusMealId(null);
            setActivePage('dashboard');
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
          onOpenVendorModal={openVendorContact}
          onToggleFavorite={handleToggleFavorite}
          onReserveMeal={handleReserveMeal}
          onCancelReservation={handleCancelReservation}
        />
      ) : (
        <LandingPageView
          session={session}
          currency={currency}
          onChangeCurrency={setCurrency}
          locationQuery={locationQuery}
          onChangeLocationQuery={setLocationQuery}
          onOpenExplorer={openExplorerWithFilter}
          onOpenVendorModal={openPartnerPortal}
          onOpenVendorContact={openVendorContact}
          onOpenAdmin={() => openAdminConsole('overview', null)}
          onOpenLoginModal={() => openCustomerAuth('login')}
          onOpenContactModal={() => setContactModalOpen(true)}
          onOpenLegal={setLegalTopic}
          onScrollToTop={scrollToTop}
        />
      )}

      {/* Shared Modals */}
      <VendorModal
        isOpen={vendorModalOpen}
        currency={currency}
        defaultLocation={locationQuery}
        onClose={() => setVendorModalOpen(false)}
        onAddSurplusMeal={handleAddSurplusMeal}
        onViewListings={() => openExplorerWithFilter('')}
      />

      <LoginModal
        isOpen={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        session={session}
        reservations={reservations}
        onSignIn={(user) => {
          setSession(user);
          setLoginModalOpen(false);
          setActivePage('dashboard');
        }}
        onSignOut={() => setSession(null)}
        onOpenExplorer={() => openExplorerWithFilter('')}
        onOpenVendorModal={openPartnerPortal}
      />

      <ContactModal
        isOpen={contactModalOpen}
        onClose={() => setContactModalOpen(false)}
      />

      <LegalModal topic={legalTopic} onClose={() => setLegalTopic(null)} />
    </>
  );
}

interface LandingPageViewProps {
  session: UserSession | null;
  currency: CurrencyCode;
  onChangeCurrency: (next: CurrencyCode) => void;
  locationQuery: string;
  onChangeLocationQuery: (next: string) => void;
  onOpenExplorer: (filterText?: string, customLocation?: string) => void;
  onOpenVendorModal: () => void;
  onOpenVendorContact: () => void;
  onOpenAdmin: () => void;
  onOpenLoginModal: () => void;
  onOpenContactModal: () => void;
  onOpenLegal: (topic: 'privacy' | 'terms') => void;
  onScrollToTop: () => void;
}

const LandingPageView: React.FC<LandingPageViewProps> = ({
  session,
  currency,
  onChangeCurrency,
  locationQuery,
  onChangeLocationQuery,
  onOpenExplorer,
  onOpenVendorModal,
  onOpenVendorContact,
  onOpenAdmin,
  onOpenLoginModal,
  onOpenContactModal,
  onOpenLegal,
  onScrollToTop,
}) => {
  const [locating, setLocating] = useState(false);
  const [locationHint, setLocationHint] = useState('');
  const prefersReducedMotion = useReducedMotion();
  const tabletopRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress: tabletopProgress } = useScroll({
    target: tabletopRef,
    offset: ['start 90%', 'center 48%'],
  });
  const smoothTabletopProgress = useSpring(tabletopProgress, {
    stiffness: 115,
    damping: 22,
    mass: 0.45,
  });

  const eaterX = useTransform(smoothTabletopProgress, [0, 1], [-22, 6]);
  const eaterY = useTransform(smoothTabletopProgress, [0, 0.5, 1], [4, -4, 0]);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F6F6F3] text-[#101420]">
      {/* HERO PAGE — RePlate Sky Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#1360D8] via-[#1B6CE8] to-[#2C7EF2] text-white">
        {/* Top Bar Contract inside Hero: [Brand title, one line] — [4 nav links] — [1 primary action] */}
        <header className="relative z-20 border-b border-white/15">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
            <a
              href="#story"
              className="font-display text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#D9FF54]"
            >
              replate
            </a>

            <nav
              aria-label="Primary navigation"
              className="hidden items-center gap-7 text-sm font-medium text-white/90 md:flex"
            >
              <button
                type="button"
                onClick={() => onOpenExplorer('')}
                className="whitespace-nowrap shrink-0 font-bold text-[#D9FF54] transition-colors hover:text-white hover:underline underline-offset-4"
              >
                Explore Food
              </button>
              <a
                href="#how-it-works"
                className="whitespace-nowrap shrink-0 transition-colors hover:text-white hover:underline underline-offset-4"
              >
                How it works
              </a>
              <a
                href="#story"
                className="whitespace-nowrap shrink-0 transition-colors hover:text-white hover:underline underline-offset-4"
              >
                Our mission
              </a>
              <a
                href="#partners"
                className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors hover:text-white hover:underline underline-offset-4"
              >
                For food partners
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </nav>

            <div className="flex shrink-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => onOpenExplorer('')}
                className="inline-flex h-10 items-center whitespace-nowrap rounded-full bg-[#D9FF54] px-4 text-xs font-extrabold text-[#101420] md:hidden"
              >
                Explore Food
              </button>
              <button
                type="button"
                onClick={onOpenLoginModal}
                className="inline-flex h-10 items-center whitespace-nowrap rounded-full bg-white px-6 text-xs font-bold text-[#101420] shadow-xs transition-transform duration-150 hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-[#D9FF54]"
              >
                {session ? session.name : 'Log in'}
              </button>
            </div>
          </div>
        </header>

        {/* Hero Typography & CTAs */}
        <div className="relative z-10 mx-auto max-w-6xl px-6 pt-8 text-center sm:pt-12">
          <h1
            className="font-display text-[clamp(4.25rem,13.5vw,9.75rem)] leading-[0.86] font-extrabold tracking-[-0.045em] text-white select-none"
            style={{ textWrap: 'balance' }}
          >
            RePlate
          </h1>

          <p className="mt-4 font-display text-2xl leading-[1.05] font-extrabold tracking-tight text-white uppercase sm:text-4xl">
            GOOD FOOD.
            <br />
            BETTER SECOND CHANCES.
          </p>

          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-white/90 sm:text-base">
            Surplus meals from restaurants, bakeries &amp; hostel messes.
            <br className="hidden sm:inline" /> Discover, reserve and collect nearby. Less waste.
            More on your plate.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onOpenExplorer('')}
              className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-full bg-[#D9FF54] px-6 text-xs font-extrabold text-[#101420] shadow-sm transition-transform duration-150 hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-white sm:text-sm"
            >
              Find food near me
              <ArrowUpRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => onOpenVendorContact()}
              className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-full border border-white/65 bg-white/10 px-6 text-xs font-bold text-white backdrop-blur-xs transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-[#D9FF54] sm:text-sm"
            >
              Become a Vendor
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Attached Hero Bottom Collage (cleanly masked crop of bottom 46% showing girl + thali + bowl + croissants) */}
        <div className="relative mx-auto mt-2 w-full max-w-[1440px]">
          <div
            className="relative aspect-[1440/490] w-full overflow-hidden"
            style={{
              WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 14%, black 100%)',
              maskImage: 'linear-gradient(to bottom, transparent 0%, black 14%, black 100%)',
            }}
          >
            <img
              src={HERO_COLLAGE_IMAGE}
              alt="Happy RePlate eater with surplus Indian thali, roasted grain bowl, and butter croissants at 50–70% off"
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute bottom-0 left-0 h-auto w-full max-w-none select-none"
            />
          </div>
        </div>
      </section>

      <main>
        {/* DEDICATED LOCATION FINDER & CURRENCY SECTION */}
        <section
          id="location-finder"
          aria-labelledby="location-section-title"
          className="border-b-2 border-[#101420]/10 bg-[#FAF7EE] py-10 md:py-12"
        >
          <div className="mx-auto max-w-6xl px-6">
            <div className="rounded-[28px] border-2 border-[#101420] bg-white p-6 shadow-md sm:p-8">
              <div className="flex flex-col justify-between gap-4 border-b border-[#101420]/12 pb-5 md:flex-row md:items-end">
                <div>
                  <p className="text-xs font-bold tracking-wider text-[#2454EE] uppercase">
                    LOCATION FINDER &amp; CURRENCY
                  </p>
                  <h2
                    id="location-section-title"
                    className="mt-1 font-display text-2xl font-extrabold tracking-tight text-[#101420] uppercase sm:text-3xl"
                  >
                    SEARCH ANY AREA. PICK PKR OR USD.
                  </h2>
                  <p className="mt-1 text-sm text-[#101420]/70">
                    Type any city, street, or campus to find nearby surplus kitchens—and view prices in your preferred currency.
                  </p>
                </div>

                {/* PKR (Default) / USD Switcher */}
                <div className="flex shrink-0 flex-col items-start gap-1.5 md:items-end">
                  <span className="text-[11px] font-bold tracking-wide text-[#101420]/65 uppercase">
                    Display Currency
                  </span>
                  <div
                    role="group"
                    aria-label="Currency selector"
                    className="inline-flex rounded-full border-2 border-[#101420] bg-[#FAF7EE] p-1"
                  >
                    {(['PKR', 'USD'] as const).map((code) => {
                      const active = currency === code;
                      return (
                        <button
                          key={code}
                          type="button"
                          onClick={() => onChangeCurrency(code)}
                          aria-pressed={active}
                          className={`whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-extrabold transition-colors ${
                            active
                              ? 'bg-[#2454EE] text-white'
                              : 'text-[#101420] hover:bg-white'
                          }`}
                        >
                          {code === 'PKR' ? 'PKR (Rs)' : 'USD ($)'}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Location Search Form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onOpenExplorer('', locationQuery.trim());
                }}
                className="mt-5 flex flex-col items-stretch gap-3 md:flex-row md:items-center"
              >
                <div className="relative flex flex-1 items-center">
                  <MapPin
                    aria-hidden="true"
                    className="pointer-events-none absolute left-4 h-4 w-4 text-[#2454EE]"
                  />
                  <input
                    id="landing-location-input"
                    type="text"
                    value={locationQuery}
                    onChange={(e) => {
                      onChangeLocationQuery(e.target.value);
                      setLocationHint('');
                    }}
                    placeholder="Search your city, campus, or neighborhood..."
                    aria-label="Location finder search bar"
                    className="h-12 w-full rounded-full border-2 border-[#101420] bg-[#FAF7EE] pr-10 pl-11 text-sm font-medium text-[#101420] placeholder:text-[#101420]/50 focus:border-[#2454EE] focus:bg-white focus:outline-none"
                  />
                  {locationQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        onChangeLocationQuery('');
                        setLocationHint('');
                      }}
                      aria-label="Clear location search"
                      className="absolute right-3 flex h-7 w-7 items-center justify-center rounded-full text-[#101420]/60 hover:bg-[#101420]/10 hover:text-[#101420]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 sm:flex-nowrap">
                  <button
                    type="button"
                    disabled={locating}
                    onClick={() => {
                      setLocating(true);
                      setLocationHint('');
                      if (typeof navigator !== 'undefined' && navigator.geolocation) {
                        navigator.geolocation.getCurrentPosition(
                          (pos) => {
                            const lat = pos.coords.latitude.toFixed(2);
                            const lng = pos.coords.longitude.toFixed(2);
                            onChangeLocationQuery(`Near Me (${lat}, ${lng})`);
                            setLocationHint('Using your current GPS coordinates.');
                            setLocating(false);
                          },
                          () => {
                            onChangeLocationQuery('Current Area');
                            setLocationHint('Showing all nearby kitchens around your current area.');
                            setLocating(false);
                          },
                          { timeout: 3500 }
                        );
                      } else {
                        onChangeLocationQuery('Current Area');
                        setLocating(false);
                      }
                    }}
                    className="inline-flex h-12 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border-2 border-[#101420] bg-white px-5 text-xs font-bold text-[#101420] transition-colors hover:bg-[#FAF7EE]"
                  >
                    <LocateFixed className="h-4 w-4 text-[#2454EE]" />
                    <span>{locating ? 'Locating...' : 'Use My Location'}</span>
                  </button>

                  <button
                    type="submit"
                    className="inline-flex h-12 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border-2 border-[#101420] bg-[#D9FF54] px-7 text-xs font-extrabold text-[#101420] transition-transform hover:scale-[1.02] sm:text-sm"
                  >
                    <Search className="h-4 w-4" />
                    <span>Find Food Here</span>
                  </button>
                </div>
              </form>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#101420]/70">
                <span>
                  {locationHint ||
                    (locationQuery.trim()
                      ? `Location filter set to “${locationQuery.trim()}”`
                      : 'Leave blank to browse all live kitchens, or search any area.')}
                </span>
                <span className="font-mono font-bold text-[#2454EE] tabular-nums">
                  Active currency: {currency === 'PKR' ? 'PKR (Rs)' : 'USD ($)'}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 1: 01 / FOLLOW THE FOOD — STILL GOOD. JUST WAITING. */}
        <section id="story" className="bg-grid-light relative pt-14 pb-10 md:pt-20 md:pb-14">
          <div className="mx-auto max-w-6xl px-6">
            <div className="grid items-center gap-10 lg:grid-cols-12">
              {/* Left Narrative Column */}
              <div className="lg:col-span-5">
                <p className="text-xs font-bold tracking-wider text-[#2454EE] uppercase">
                  01 / FOLLOW THE FOOD
                </p>
                <h2
                  className="mt-3 font-display text-4xl leading-[0.98] font-extrabold tracking-tight text-[#101420] uppercase sm:text-5xl"
                  style={{ textWrap: 'balance' }}
                >
                  STILL GOOD.
                  <br />
                  JUST WAITING.
                </h2>
                <p className="mt-4 max-w-md text-base leading-relaxed text-[#101420]/75">
                  Fresh surplus batches from nearby kitchens and bakeries—ready to be claimed
                  before closing instead of getting thrown out.
                </p>

                <div className="mt-7">
                  <button
                    type="button"
                    onClick={() => onOpenExplorer('')}
                    className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-full bg-[#2454EE] px-6 text-xs font-bold tracking-wide text-white uppercase shadow-sm transition-transform duration-150 hover:scale-[1.02] hover:bg-[#183EC2] focus-visible:outline-2 focus-visible:outline-[#101420]"
                  >
                    <span>Explore nearby food</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Right Organized Tabletop Display (No floating duplicate images or colliding characters) */}
              <div className="lg:col-span-7">
                <div className="overflow-hidden rounded-[28px] border-2 border-[#101420] bg-white shadow-md">
                  <div className="grid grid-cols-1 sm:grid-cols-2">
                    <div className="relative h-56 overflow-hidden border-b-2 border-[#101420] sm:h-64 sm:border-r-2 sm:border-b-0">
                      <ResilientPhoto
                        src={HERO_THALI_IMAGE}
                        alt="Fresh surplus Indian thali platter ready for evening pickup"
                        fallbackTitle="Surplus Indian Thali"
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute bottom-3 left-3 rounded-full border border-[#101420] bg-[#D9FF54] px-3 py-1 text-xs font-extrabold text-[#101420]">
                        Hot Meals · 65% off
                      </span>
                    </div>
                    <div className="relative h-56 overflow-hidden sm:h-64">
                      <ResilientPhoto
                        src={HERO_CROISSANTS_IMAGE}
                        alt="Warm surplus bakery croissants packed in parchment"
                        fallbackTitle="Bakery Croissants"
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute bottom-3 left-3 rounded-full border border-[#101420] bg-white px-3 py-1 text-xs font-extrabold text-[#101420]">
                        Bakery Batches · 60% off
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#101420] bg-[#FAF7EE] px-5 py-3.5">
                    <p className="text-xs font-bold text-[#101420]">
                      Prepared today · Unsold before kitchen close
                    </p>
                    <span className="font-mono text-xs font-bold text-[#2454EE]">
                      READY FOR PICKUP
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: 02 / SOMEONE HUNGRY FINDS A SEAT — NEED, MET. */}
        <section ref={tabletopRef} className="bg-grid-light relative py-12 md:py-18">
          <div className="mx-auto max-w-6xl px-6">
            <div className="grid items-center gap-10 lg:grid-cols-12">
              {/* Left Clean Eating Story Card: Character sits beside the meal & savings */}
              <div className="lg:col-span-7">
                <div className="overflow-hidden rounded-[28px] border-2 border-[#101420] bg-white p-6 shadow-md sm:p-8">
                  <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
                    {/* Single Organized Character Moving to Eat */}
                    <motion.div
                      style={
                        prefersReducedMotion ? undefined : { x: eaterX, y: eaterY }
                      }
                      className="flex shrink-0 flex-col items-center will-change-transform"
                    >
                      <BoyEatingSvg className="h-44 w-32 sm:h-48 sm:w-36" />
                      <span className="mt-1 rounded-full border border-[#101420] bg-[#FAF7EE] px-3 py-0.5 text-[11px] font-bold text-[#101420]">
                        Claimed at closing
                      </span>
                    </motion.div>

                    {/* Clean Meal & Fair-Price Pairing */}
                    <div className="flex w-full flex-1 flex-col gap-3 rounded-[20px] border-2 border-[#101420] bg-[#FAF7EE] p-4">
                      <div className="flex items-center gap-3.5">
                        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[#101420]">
                          <ResilientPhoto
                            src={HERO_THALI_IMAGE}
                            alt="Evening surplus meal claimed via RePlate"
                            fallbackTitle="Thali"
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-display text-sm font-extrabold text-[#101420]">
                            Homestyle Evening Thali
                          </p>
                          <p className="text-xs text-[#101420]/70">
                            Picked up fresh before 9:30 PM
                          </p>
                          <div className="mt-1 flex items-baseline gap-2 tabular-nums">
                            <span className="font-display text-lg font-extrabold text-[#2454EE]">
                              {formatMoney(180, currency)}
                            </span>
                            <span className="text-xs text-[#101420]/50 line-through">
                              {formatMoney(520, currency)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 border-t border-[#101420]/15 pt-3">
                        <RupeeNoteSvg currency={currency} className="h-12 w-24 shrink-0" />
                        <div className="text-right">
                          <p className="font-display text-xs font-extrabold text-[#101420]">
                            Full stomach.
                          </p>
                          <p className="text-xs text-[#101420]/75">On with the day.</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Narrative Column */}
              <div className="lg:col-span-5">
                <p className="text-xs font-bold tracking-wider text-[#2454EE] uppercase">
                  02 / SOMEONE HUNGRY FINDS A SEAT
                </p>
                <h2
                  className="mt-3 font-display text-4xl leading-[0.98] font-extrabold tracking-tight text-[#101420] uppercase sm:text-5xl"
                  style={{ textWrap: 'balance' }}
                >
                  NEED,
                  <br />
                  MET.
                </h2>
                <p className="mt-4 max-w-md text-base leading-relaxed text-[#101420]/75">
                  Instead of ending up in a bin, that meal lands on someone&apos;s plate at 50–70%
                  off. Good food is enjoyed, and the kitchen earns back its cost.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: 03 / THE VALUE DOESN'T END WITH THE MEAL — NOT WASTED. WORTH SOMETHING. */}
        <section className="bg-grid-light pb-16 md:pb-24">
          <div className="mx-auto max-w-6xl px-6">
            <div className="max-w-xl">
              <p className="text-xs font-bold tracking-wider text-[#2454EE] uppercase">
                03 / THE VALUE DOESN&apos;T END WITH THE MEAL
              </p>
              <h2
                className="mt-3 font-display text-4xl leading-[0.98] font-extrabold tracking-tight text-[#101420] uppercase sm:text-5xl"
                style={{ textWrap: 'balance' }}
              >
                NOT WASTED.
                <br />
                WORTH SOMETHING.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#101420]/75">
                A small payment becomes income for the food partner. Surplus food gets a better
                ending—and both sides gain.
              </p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {/* Student Card (Lime) */}
              <div className="rounded-2xl bg-[#D9FF54] p-7 sm:p-9">
                <p className="text-xs font-bold tracking-wider text-[#101420]/75 uppercase">
                  FOR THE STUDENT / NEED FULFILLED
                </p>
                <h3 className="mt-3 font-display text-2xl leading-tight font-extrabold text-[#101420] sm:text-3xl">
                  A full plate.
                  <br />A lighter bill.
                </h3>
                <p className="mt-3 text-sm font-medium text-[#101420]/80">
                  Good food at 50–70% off.
                </p>
              </div>

              {/* Food Partner Card (Pink) */}
              <div className="rounded-2xl bg-[#FF9EC7] p-7 sm:p-9">
                <p className="text-xs font-bold tracking-wider text-[#101420]/75 uppercase">
                  FOR THE FOOD PARTNER / VALUE RECOVERED
                </p>
                <h3 className="mt-3 font-display text-2xl leading-tight font-extrabold text-[#101420] sm:text-3xl">
                  Less surplus.
                  <br />
                  More earned.
                </h3>
                <p className="mt-3 text-sm font-medium text-[#101420]/80">
                  Turn good food into income, not waste.
                </p>
              </div>
            </div>

            <p className="mt-7 font-display text-base font-extrabold text-[#2454EE] sm:text-lg">
              A student fed. A food partner paid. Good food saved.
            </p>
          </div>
        </section>

        {/* SECTION 4: 04 / HOW REPLATE WORKS — DISCOVER & RESERVE */}
        <HowItWorksSection onExploreFood={() => onOpenExplorer('')} />

        {/* SECTION 5: WHY CHOOSE REPLATE? — IT'S A WIN-WIN-WIN. */}
        <section id="why-replate" className="bg-grid-lime py-16 md:py-24">
          <div className="mx-auto max-w-6xl px-6">
            <div className="text-center">
              <h2
                className="font-display text-4xl leading-none font-extrabold tracking-tight text-[#2454EE] uppercase sm:text-5xl lg:text-6xl"
                style={{ textWrap: 'balance' }}
              >
                WHY CHOOSE REPLATE?
              </h2>
              <p className="mt-3 font-display text-2xl font-extrabold tracking-tight text-[#101420] uppercase sm:text-3xl">
                IT&apos;S A WIN-WIN-WIN.
              </p>
            </div>

            <p className="mt-12 text-xs font-bold tracking-wider text-[#101420]/80 uppercase">
              ONE GOOD IDEA. THREE GOOD OUTCOMES.
            </p>

            <div className="mt-6 grid gap-6 md:grid-cols-3">
              {/* Outcome 01: For food lovers */}
              <div className="flex flex-col justify-between rounded-3xl bg-[#2454EE] p-7 text-white transition-transform duration-200 hover:-translate-y-1 md:-rotate-2">
                <div>
                  <span className="inline-flex h-7 w-9 items-center justify-center rounded-full bg-[#D9FF54] font-mono text-xs font-bold text-[#101420]">
                    01
                  </span>
                  <h3 className="mt-4 font-display text-2xl font-extrabold tracking-tight">
                    For food lovers
                  </h3>
                  <div className="my-6 flex justify-center">
                    <FoodLoversPlateSvg className="h-28 w-40" />
                  </div>
                  <ul className="space-y-2 text-sm text-white/90">
                    <li>— Affordable meals.</li>
                    <li>— Nearby pickup.</li>
                    <li>— Easy reservations.</li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenExplorer('')}
                  className="mt-8 inline-flex h-11 w-full items-center justify-between rounded-full bg-[#101420] px-5 text-xs font-bold text-white transition-colors hover:bg-black focus-visible:outline-2 focus-visible:outline-[#D9FF54]"
                >
                  <span>Find food near me</span>
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>

              {/* Outcome 02: For food businesses */}
              <div className="flex flex-col justify-between rounded-3xl bg-[#FF9EC7] p-7 text-[#101420] transition-transform duration-200 hover:-translate-y-1 md:rotate-1">
                <div>
                  <span className="inline-flex h-7 w-9 items-center justify-center rounded-full bg-white font-mono text-xs font-bold text-[#101420]">
                    02
                  </span>
                  <h3 className="mt-4 font-display text-2xl font-extrabold tracking-tight">
                    For food businesses
                  </h3>
                  <div className="my-6 flex justify-center">
                    <StorefrontSvg currency={currency} className="h-28 w-40" />
                  </div>
                  <ul className="space-y-2 text-sm font-medium text-[#101420]/90">
                    <li>— Recover value from surplus food.</li>
                    <li>— Reach more customers.</li>
                    <li>— Reduce unsold inventory.</li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenVendorContact()}
                  className="mt-8 inline-flex h-11 w-full items-center justify-between rounded-full bg-[#2454EE] px-5 text-xs font-bold text-white transition-colors hover:bg-[#183EC2] focus-visible:outline-2 focus-visible:outline-[#101420]"
                >
                  <span>List surplus food</span>
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>

              {/* Outcome 03: For the planet */}
              <div className="flex flex-col justify-between rounded-3xl bg-[#C7A4FF] p-7 text-[#101420] transition-transform duration-200 hover:-translate-y-1 md:-rotate-1">
                <div>
                  <span className="inline-flex h-7 w-9 items-center justify-center rounded-full bg-white font-mono text-xs font-bold text-[#101420]">
                    03
                  </span>
                  <h3 className="mt-4 font-display text-2xl font-extrabold tracking-tight">
                    For the planet
                  </h3>
                  <div className="my-6 flex justify-center">
                    <PlanetEarthSvg className="h-28 w-40" />
                  </div>
                  <ul className="space-y-2 text-sm font-medium text-[#101420]/90">
                    <li>— Less edible food wasted.</li>
                    <li>— Better use of available resources.</li>
                    <li>— More responsible consumption.</li>
                  </ul>
                </div>
                <div className="mt-8 pt-2 text-xs font-bold text-[#101420]/70">
                  Every saved plate cuts avoidable waste.
                </div>
              </div>
            </div>

            <p className="mt-12 font-display text-sm font-extrabold tracking-wide text-[#101420] uppercase sm:text-base">
              GOOD FOR YOU. GOOD FOR BUSINESS. BETTER FOR THE PLANET.
            </p>
          </div>
        </section>

        {/* SECTION 6: FOR RESTAURANTS & FOOD PARTNERS */}
        <section id="partners" className="bg-grid-cobalt py-16 text-white md:py-24">
          <div className="mx-auto max-w-6xl px-6">
            <h2
              className="font-display text-2xl font-extrabold tracking-tight text-[#D9FF54] uppercase sm:text-4xl"
              style={{ textWrap: 'balance' }}
            >
              FOR RESTAURANTS &amp; FOOD PARTNERS
            </h2>

            <div className="mt-10 grid items-center gap-12 lg:grid-cols-12">
              {/* Left Partner Pitch + Plain-English 3-Step Solution */}
              <div className="lg:col-span-7">
                <h3
                  className="font-display text-4xl leading-[0.98] font-extrabold tracking-tight text-white uppercase sm:text-5xl"
                  style={{ textWrap: 'balance' }}
                >
                  SELL EXTRA FOOD
                  <br />
                  BEFORE CLOSING TIME.
                </h3>
                <p className="mt-5 max-w-lg text-base leading-relaxed text-white/90">
                  Don&apos;t throw unsold food in the bin. List extra plates in 1 minute, let
                  nearby students book them, and get paid when they pick up at your counter.
                </p>

                {/* Simple 3-step explanation in plain words */}
                <div className="mt-7 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-white/20 bg-white/10 p-4">
                    <p className="font-mono text-xs font-bold text-[#D9FF54]">01. POST IT</p>
                    <p className="mt-1 font-display text-sm font-bold text-white">
                      Add extra plates
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-white/80">
                      Pick the dish, how many plates are left, and your discounted price.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/20 bg-white/10 p-4">
                    <p className="font-mono text-xs font-bold text-[#D9FF54]">02. BOOKED</p>
                    <p className="mt-1 font-display text-sm font-bold text-white">
                      Students reserve
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-white/80">
                      Diners nearby book your food and get a 4-digit pickup code.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/20 bg-white/10 p-4">
                    <p className="font-mono text-xs font-bold text-[#D9FF7A]">03. GET PAID</p>
                    <p className="mt-1 font-display text-sm font-bold text-white">
                      Check code &amp; hand over
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-white/80">
                      Match their 4-digit code at your counter and collect cash or digital payment.
                    </p>
                  </div>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenVendorContact()}
                    className="inline-flex h-12 items-center gap-2 whitespace-nowrap rounded-full bg-[#D9FF54] px-7 text-sm font-extrabold text-[#101420] shadow-md transition-transform duration-150 hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-white"
                  >
                    Vendor Contact &amp; Apply
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenVendorContact()}
                    className="inline-flex h-12 items-center gap-2 whitespace-nowrap rounded-full border border-white/65 bg-white/10 px-6 text-xs font-bold text-white backdrop-blur-xs transition-colors hover:bg-white/20"
                  >
                    Open Partner Portal
                  </button>
                  <p className="text-xs font-semibold text-white/85">
                    Restaurants · Cafes · Bakeries · Hostel Messes
                  </p>
                </div>
              </div>

              {/* Right Vendor Phone Mockup */}
              <div className="flex justify-center lg:col-span-5 lg:justify-end">
                <div className="w-64 rotate-3 rounded-[2.2rem] border-[6px] border-[#101420] bg-[#1D46D8] p-4 shadow-2xl">
                  <div className="mx-auto mb-3 h-1.5 w-14 rounded-full bg-[#101420]/40" />
                  <div className="rounded-2xl bg-[#2454EE] p-4 text-white">
                    <p className="font-display text-xs font-extrabold">RePlate</p>
                    <p className="mt-3 font-display text-2xl leading-none font-extrabold uppercase">
                      LEFTOVERS
                      <br />
                      TO INCOME.
                    </p>
                    <div className="my-5 flex justify-center">
                      <StorefrontSvg currency={currency} className="h-24 w-32" />
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenVendorContact()}
                      className="w-full rounded-full bg-[#D9FF54] py-2.5 text-[11px] font-extrabold tracking-wide text-[#101420] uppercase transition-transform hover:scale-[1.02]"
                    >
                      OPEN PARTNER PORTAL
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Partnered Restaurants Sub-block */}
            <div className="mt-20 border-t border-white/15 pt-16">
              <div className="max-w-xl">
                <h3 className="font-display text-4xl leading-[0.98] font-extrabold tracking-tight sm:text-5xl">
                  <span className="text-white">Get Your Food</span>
                  <br />
                  <span className="text-white">with our</span>
                  <br />
                  <span className="text-[#101420]">partnered</span>
                  <br />
                  <span className="text-[#101420]">Restaurants</span>
                </h3>

                <div className="mt-8">
                  <button
                    type="button"
                    onClick={() => onOpenExplorer('')}
                    className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-full bg-[#D9FF54] px-6 text-xs font-extrabold text-[#101420] transition-transform duration-150 hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-white"
                  >
                    Find food near me
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Clean interactive partner shortcuts */}
              <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {PARTNERED_RESTAURANTS.map((partner) => (
                  <button
                    key={partner.name}
                    type="button"
                    onClick={() => onOpenExplorer(partner.name)}
                    className="flex items-center justify-between rounded-2xl border border-white/15 bg-white/10 px-5 py-4 text-left transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-[#D9FF54]"
                  >
                    <div>
                      <p className="font-display text-sm font-bold text-white">{partner.name}</p>
                      <p className="mt-0.5 text-xs text-white/75">
                        {partner.type} · {partner.area}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-bold text-[#D9FF54]">
                      {partner.avgDiscount}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 7 + 8: UNIFIED PRE-FOOTER CTA & RAISED GLASSY FOOTER */}
        <div className="relative overflow-hidden bg-[#225CE0] text-white">
          {/* Top Cobalt Blue Bar Transition */}
          <div aria-hidden="true" className="h-4 w-full bg-[#2454EE]/40" />

          {/* Attached Blue Food Backdrop (Croissant Bag left + Bakery Bag & Grain Bowl right) */}
          <img
            src={PREFOOTER_BACKDROP_IMAGE}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute top-16 left-0 h-[760px] w-full object-cover object-center select-none sm:top-12 sm:h-[880px] md:h-[960px]"
          />

          <section className="relative z-10 pt-10 pb-36 sm:pt-14 sm:pb-56 md:pb-64">
            <div className="relative mx-auto max-w-6xl px-6">
              {/* Top Row: Left kicker + Right headline */}
              <div className="grid items-start gap-6 lg:grid-cols-12">
                <div className="lg:col-span-6">
                  <p className="text-xs font-extrabold tracking-wider text-[#DEFF7A] uppercase">
                    SAVE FOOD. FEED POSSIBILITY.
                  </p>
                </div>
                <div className="lg:col-span-6">
                  <h2
                    className="max-w-md font-display text-2xl leading-[1.08] font-extrabold tracking-tight text-white sm:text-3xl"
                    style={{ textWrap: 'balance' }}
                  >
                    Good food deserves another plate.
                  </h2>
                  <p className="mt-2 text-xs text-white/90 sm:text-sm">
                    Made for people. Better for the planet.
                  </p>
                </div>
              </div>

              {/* Dual Flagship Samsung-Sized Phones */}
              <div className="relative mt-8 grid items-start gap-12 lg:grid-cols-12">
                {/* Left Side: Samsung Phone 1 (-10deg) */}
                <div className="relative flex justify-center lg:col-span-6 lg:justify-start">
                  <div className="relative z-10 w-[335px] -rotate-[10deg] rounded-[34px] bg-[#11191E] p-2.5 shadow-[0_24px_48px_rgba(0,0,0,0.4)] outline-2 outline-[#DCE1E3]/85 sm:ml-8 sm:w-[375px] md:w-[395px]">
                    <div className="bg-grid-cobalt relative flex min-h-[580px] flex-col justify-between overflow-hidden rounded-[26px] bg-[#2E5CE0] pt-3 sm:min-h-[640px]">
                      {/* Samsung Punch-Hole Camera */}
                      <div className="mx-auto h-3 w-3 rounded-full bg-[#0B1114] ring-1 ring-white/15" />

                      <div className="px-6 pt-5 sm:px-7">
                        <p className="font-display text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                          RePlate
                        </p>
                        <h3 className="mt-3 font-display text-[2.35rem] leading-[0.94] font-extrabold tracking-tight text-white uppercase sm:text-[2.75rem]">
                          GOOD FOOD.
                          <br />
                          SECOND
                          <br />
                          CHANCE.
                        </h3>
                        <p className="mt-4 text-[11px] leading-snug font-bold tracking-wide text-white/90 uppercase">
                          A LITTLE LESS WASTE.
                          <br />A LOT MORE TASTE.
                        </p>

                        <button
                          type="button"
                          onClick={() => onOpenExplorer('')}
                          className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#DEFF7A] px-6 py-3 text-xs font-extrabold text-[#102B26] shadow-sm transition-transform hover:scale-[1.02] sm:text-sm"
                        >
                          Find food near me
                          <ArrowUpRight className="h-4 w-4" />
                        </button>
                      </div>

                      {/* Scalloped Terracotta Tabletop & Thali inside Phone 1 */}
                      <div className="mask-scallop-top relative mt-6 h-52 w-full bg-[#C66E52] sm:h-60">
                        <div className="absolute -right-5 -bottom-6 h-52 w-52 overflow-hidden rounded-full shadow-lg sm:h-60 sm:w-60">
                          <ResilientPhoto
                            src={HERO_THALI_IMAGE}
                            alt="Surplus thali inside RePlate app"
                            fallbackTitle="Surplus Meal"
                            className="h-full w-full object-cover"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Side: Samsung Phone 2 (+9deg) */}
                <div className="relative flex justify-center lg:col-span-6 lg:mt-10 lg:justify-start">
                  <div className="relative z-10 w-[325px] rotate-[9deg] rounded-[34px] bg-[#11191E] p-2.5 shadow-[0_24px_48px_rgba(0,0,0,0.4)] outline-2 outline-[#DCE1E3]/85 sm:w-[360px] md:w-[380px]">
                    <div className="bg-grid-light relative flex min-h-[560px] flex-col justify-between overflow-hidden rounded-[26px] bg-[#FAFBF6] px-5 pt-3 pb-6 text-[#102B26] sm:min-h-[620px] sm:px-6">
                      {/* Samsung Punch-Hole Camera */}
                      <div className="mx-auto h-3 w-3 rounded-full bg-[#0B1114] ring-1 ring-[#102B26]/15" />

                      <div className="pt-4">
                        <p className="font-display text-lg font-extrabold text-[#2E5CE0] sm:text-xl">
                          RePlate
                        </p>
                        <h3 className="mt-2 font-display text-[2rem] leading-[0.96] font-extrabold tracking-tight text-[#2E5CE0] uppercase sm:text-[2.25rem]">
                          THREE WINS.
                          <br />
                          ONE PLATE.
                        </h3>
                        <p className="mt-2 text-[10px] font-bold tracking-wide text-[#102B26]/80 uppercase">
                          GOOD FOR YOU. BETTER FOR EVERYONE.
                        </p>
                      </div>

                      <div className="mt-5 space-y-3">
                        <button
                          type="button"
                          onClick={() => onOpenExplorer('')}
                          className="flex w-full items-center justify-between rounded-2xl bg-[#FF95BF] px-4 py-4 text-left transition-transform hover:scale-[1.02]"
                        >
                          <div>
                            <p className="font-display text-sm font-extrabold text-[#102B26]">
                              For food lovers
                            </p>
                            <p className="mt-0.5 text-xs font-medium text-[#102B26]/80">
                              Affordable meals.
                            </p>
                          </div>
                          <FoodLoversPlateSvg className="h-12 w-16 shrink-0" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onOpenVendorContact()}
                          className="flex w-full items-center justify-between rounded-2xl bg-[#C6ACFF] px-4 py-4 text-left transition-transform hover:scale-[1.02]"
                        >
                          <div>
                            <p className="font-display text-sm font-extrabold text-[#102B26]">
                              For food businesses
                            </p>
                            <p className="mt-0.5 text-xs font-medium text-[#102B26]/80">
                              Recover value from surplus food.
                            </p>
                          </div>
                          <StorefrontSvg currency={currency} className="h-12 w-16 shrink-0" />
                        </button>

                        <div className="flex w-full items-center justify-between rounded-2xl bg-[#2E5CE0] px-4 py-4 text-left text-white">
                          <div>
                            <p className="font-display text-sm font-extrabold">For the planet</p>
                            <p className="mt-0.5 text-xs text-white/85">
                              Less edible food wasted.
                            </p>
                          </div>
                          <PlanetEarthSvg className="h-12 w-16 shrink-0" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 8: RAISED GLASSY FROSTED NAVY FOOTER OVERLAPPING PHONES */}
          <footer className="relative z-20 -mt-44 border-t border-white/25 bg-gradient-to-b from-[#0E2158]/68 via-[#0B1C4C]/84 to-[#08153B]/95 pt-12 pb-12 text-white shadow-[0_-16px_48px_rgba(8,18,52,0.42)] backdrop-blur-2xl sm:-mt-56 md:-mt-64">
            <div className="mx-auto max-w-6xl px-6">
              <div className="grid gap-10 md:grid-cols-12">
                {/* Brand Summary */}
                <div className="md:col-span-4">
                  <p className="font-display text-2xl font-extrabold tracking-tight">RePlate</p>
                  <p className="mt-2 font-display text-sm font-bold text-white/95">
                    Good food.
                    <br />A better next chapter.
                  </p>
                  <p className="mt-3 max-w-xs text-xs leading-relaxed text-white/75">
                    Affordable meals for food lovers. A second chance for surplus food.
                  </p>
                  <p className="mt-2 text-xs font-bold text-[#DEFF7A]">
                    Less waste. More possibility.
                  </p>
                </div>

                {/* Explore Links */}
                <div className="md:col-span-3">
                  <p className="text-[11px] font-bold tracking-wider text-white/60 uppercase">
                    EXPLORE
                  </p>
                  <ul className="mt-3 space-y-2.5 text-sm text-white/90">
                    <li>
                      <a href="#how-it-works" className="hover:text-[#DEFF7A] hover:underline">
                        How it works
                      </a>
                    </li>
                    <li>
                      <a href="#why-replate" className="hover:text-[#DEFF7A] hover:underline">
                        Why choose RePlate?
                      </a>
                    </li>
                    <li>
                      <a href="#story" className="hover:text-[#DEFF7A] hover:underline">
                        Our food-saving story
                      </a>
                    </li>
                  </ul>
                </div>

                {/* For Food Businesses + Single Contact Point */}
                <div className="md:col-span-5">
                  <p className="text-[11px] font-bold tracking-wider text-white/60 uppercase">
                    FOR FOOD BUSINESSES
                  </p>
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() => onOpenVendorContact()}
                      className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-full bg-[#DEFF7A] px-7 text-xs font-extrabold text-[#102B26] transition-transform hover:scale-[1.02]"
                    >
                      Join as a Food Vendor
                      <ArrowUpRight className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-white/75">
                    Restaurants, cafes, bakeries and hostel messes.
                  </p>

                  {/* Single Contact Point */}
                  <div className="mt-4 text-xs text-white/85">
                    <span className="text-white/60">Contact: </span>
                    <button
                      type="button"
                      onClick={() => onOpenContactModal()}
                      className="font-semibold text-[#DEFF7A] hover:underline"
                    >
                      hello@replate.co
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-6 text-xs text-white/70">
                <p>© 2026 RePlate</p>

                <div className="flex flex-wrap items-center gap-5">
                  <button
                    type="button"
                    onClick={() => onOpenLegal('privacy')}
                    className="hover:text-white hover:underline"
                  >
                    Privacy
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenLegal('terms')}
                    className="hover:text-white hover:underline"
                  >
                    Terms
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenVendorContact()}
                    className="hover:text-white hover:underline"
                  >
                    Vendors
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenAdmin()}
                    className="hover:text-white hover:underline"
                  >
                    Admin
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenExplorer('')}
                    className="hover:text-white hover:underline"
                  >
                    Explore
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenExplorer('')}
                    className="hover:text-white hover:underline"
                  >
                    Food items
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenContactModal()}
                    className="hover:text-white hover:underline"
                  >
                    Contact
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onScrollToTop}
                  className="inline-flex items-center gap-1 font-semibold text-white/90 hover:text-[#DEFF7A]"
                >
                  Back to top
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </footer>
        </div>
      </main>
    </div>
  );
};
