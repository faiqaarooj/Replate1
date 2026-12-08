import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  BadgeCheck,
  Bell,
  Clock,
  Compass,
  Heart,
  Home,
  LogOut,
  Map as MapIcon,
  MapPin,
  Menu,
  ReceiptText,
  Search,
  Sparkles,
  Timer,
  Trash2,
  User as UserIcon,
  UtensilsCrossed,
  X,
  Zap,
} from 'lucide-react';
import {
  AREA_LABELS,
  AreaKey,
  FoodCategory,
  Reservation,
  SurplusMeal,
} from '../data/surplusMeals';
import { UserSession } from './LoginModal';

export type DashboardTab =
  | 'home'
  | 'explore'
  | 'map'
  | 'bookings'
  | 'favorites'
  | 'notifications'
  | 'profile';

interface CustomerDashboardPageProps {
  session: UserSession;
  meals: SurplusMeal[];
  reservations: Reservation[];
  favoriteIds: string[];
  initialTab?: DashboardTab;
  initialMealId?: string | null;
  onToggleFavorite: (mealId: string) => void;
  onReserveMeal: (meal: SurplusMeal, quantity: number) => Reservation;
  onCancelReservation: (reservationId: string) => void;
  onBackToLanding: () => void;
  onOpenOnboarding: () => void;
  onOpenVendorModal: () => void;
  onSignOut: () => void;
}

const CATEGORY_TABS: Array<{ id: 'all' | FoodCategory; label: string }> = [
  { id: 'all', label: 'All Meals' },
  { id: 'mess', label: 'Hostel Mess' },
  { id: 'bakery', label: 'Bakery' },
  { id: 'restaurants', label: 'Restaurants' },
  { id: 'cafe', label: 'Café & Snacks' },
  { id: 'desserts', label: 'Desserts' },
];

export const CustomerDashboardPage: React.FC<CustomerDashboardPageProps> = ({
  session,
  meals,
  reservations,
  favoriteIds,
  initialTab = 'home',
  initialMealId = null,
  onToggleFavorite,
  onReserveMeal,
  onCancelReservation,
  onBackToLanding,
  onOpenOnboarding,
  onOpenVendorModal,
  onSignOut,
}) => {
  const [activeTab, setActiveTab] = useState<DashboardTab>(initialTab);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Detail & confirmation sub-views
  const [selectedMealId, setSelectedMealId] = useState<string | null>(initialMealId);
  const [detailQty, setDetailQty] = useState(1);
  const [activeConfirmation, setActiveConfirmation] = useState<Reservation | null>(null);
  const [focusedVendorForMap, setFocusedVendorForMap] = useState<string | null>(null);

  // Explore filters inside dashboard
  const [areaFilter, setAreaFilter] = useState<'all' | AreaKey>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | FoodCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'nearest' | 'price-low' | 'discount'>('nearest');

  // Notifications read state
  const [readNotifIds, setReadNotifIds] = useState<string[]>([]);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  // Live countdown ticker for Food Details
  const [secondsLeft, setSecondsLeft] = useState(4722); // 01h 18m 42s

  useEffect(() => {
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 60 ? prev - 1 : 4722));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (initialMealId) {
      setSelectedMealId(initialMealId);
      setActiveConfirmation(null);
      setDetailQty(1);
    }
  }, [initialMealId]);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const formatCountdown = (totalSecs: number) => {
    const h = Math.floor(totalSecs / 3600);
    const m = Math.floor((totalSecs % 3600) / 60);
    const s = totalSecs % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(h)}h ${pad(m)}m ${pad(s)}s`;
  };

  const selectedMeal = useMemo(
    () => (selectedMealId ? meals.find((m) => m.id === selectedMealId) || null : null),
    [meals, selectedMealId]
  );

  const getDiscountPct = (meal: SurplusMeal) =>
    Math.round(((meal.originalPrice - meal.replatePrice) / meal.originalPrice) * 100);

  const initials = useMemo(() => {
    const parts = session.name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'RP';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }, [session.name]);

  const universityShort =
    session.preferences?.university?.split(' (')[0] || 'Christ University';
  const areaZone = session.preferences?.areaZone || 'Koramangala & Hostel 4';
  const cravings = session.preferences?.cravings || ['Desi Meals', 'Pure Veg'];

  const savedRupeesTotal = useMemo(() => {
    const baseWalletSaved = 1480;
    const sessionSavings = reservations.reduce((acc, r) => {
      const meal = meals.find((m) => m.id === r.mealId);
      const orig = r.originalTotalPrice ?? (meal ? meal.originalPrice * r.quantity : r.totalPrice * 2.5);
      return acc + Math.max(0, Math.round(orig - r.totalPrice));
    }, 0);
    return baseWalletSaved + sessionSavings;
  }, [reservations, meals]);

  const totalMealsSavedCount = 12 + reservations.reduce((acc, r) => acc + r.quantity, 0);

  const filteredExploreMeals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = meals.filter((meal) => {
      if (areaFilter !== 'all' && meal.area !== areaFilter) return false;
      if (categoryFilter !== 'all' && meal.category !== categoryFilter) return false;
      if (q) {
        const hit =
          meal.dishName.toLowerCase().includes(q) ||
          meal.vendorName.toLowerCase().includes(q) ||
          meal.neighborhood.toLowerCase().includes(q) ||
          meal.dietLabel.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price-low') return a.replatePrice - b.replatePrice;
      if (sortBy === 'discount') return getDiscountPct(b) - getDiscountPct(a);
      return a.distanceKm - b.distanceKm;
    });
  }, [meals, areaFilter, categoryFilter, searchQuery, sortBy]);

  const personalizedFeed = useMemo(() => {
    return meals
      .filter((m) => m.platesLeft > 0)
      .sort((a, b) => {
        const aScore =
          (cravings.includes('Pure Veg') && a.isVeg ? 2 : 0) +
          (cravings.includes('Bakery') && a.category === 'bakery' ? 2 : 0) +
          (cravings.includes('Desi Meals') && (a.category === 'mess' || a.category === 'restaurants') ? 2 : 0);
        const bScore =
          (cravings.includes('Pure Veg') && b.isVeg ? 2 : 0) +
          (cravings.includes('Bakery') && b.category === 'bakery' ? 2 : 0) +
          (cravings.includes('Desi Meals') && (b.category === 'mess' || b.category === 'restaurants') ? 2 : 0);
        return bScore - aScore || a.distanceKm - b.distanceKm;
      })
      .slice(0, 6);
  }, [meals, cravings]);

  const favoriteMeals = useMemo(
    () => meals.filter((m) => favoriteIds.includes(m.id)),
    [meals, favoriteIds]
  );

  const notifications = useMemo(() => {
    const base = [
      {
        id: 'notif-1',
        title: 'Fresh evening batch live near Hostel 4',
        body: 'Annapurna Mess just listed 6 Homestyle Dal & Roti Thali plates at 65% off.',
        time: '12 mins ago',
        mealId: 'meal-1',
      },
      {
        id: 'notif-2',
        title: 'Bakery closing window starts soon',
        body: 'Crumb & Crust Bakehouse butter croissants are ready for pickup by 8:45 PM.',
        time: '28 mins ago',
        mealId: 'meal-2',
      },
      {
        id: 'notif-3',
        title: 'Campus Chai Adda happy hour',
        body: 'Samosa & Kulhad Chai Combo dropped to ₹30 (70% off) near University Gate.',
        time: '45 mins ago',
        mealId: 'meal-5',
      },
    ];
    if (reservations.length > 0) {
      return [
        {
          id: `notif-res-${reservations[0].id}`,
          title: `Pickup code ${reservations[0].code} ready`,
          body: `Collect ${reservations[0].quantity} × ${reservations[0].dishName} at ${reservations[0].vendorName} (${reservations[0].pickupWindow}).`,
          time: 'Just now',
          mealId: reservations[0].mealId,
        },
        ...base.slice(0, 2),
      ];
    }
    return base;
  }, [reservations]);

  const unreadCount = notifications.filter((n) => !readNotifIds.includes(n.id)).length;

  const openMealDetails = (meal: SurplusMeal) => {
    setSelectedMealId(meal.id);
    setDetailQty(1);
    setActiveConfirmation(null);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleClaimFromDetail = () => {
    if (!selectedMeal || selectedMeal.platesLeft <= 0) return;
    const qty = Math.min(detailQty, selectedMeal.platesLeft);
    const newReservation = onReserveMeal(selectedMeal, qty);
    setActiveConfirmation(newReservation);
    setSelectedMealId(null);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleTabChange = (tab: DashboardTab) => {
    setActiveTab(tab);
    setSelectedMealId(null);
    setActiveConfirmation(null);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const navItems: Array<{
    id: DashboardTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    { id: 'home', label: 'Home', icon: <Home className="h-4 w-4" /> },
    { id: 'explore', label: 'Explore Food', icon: <UtensilsCrossed className="h-4 w-4" /> },
    { id: 'map', label: 'Nearby Map', icon: <MapIcon className="h-4 w-4" /> },
    {
      id: 'bookings',
      label: 'My Bookings',
      icon: <ReceiptText className="h-4 w-4" />,
      badge: reservations.length > 0 ? reservations.length : undefined,
    },
    { id: 'favorites', label: 'Favorites', icon: <Heart className="h-4 w-4" /> },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: <Bell className="h-4 w-4" />,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    { id: 'profile', label: 'Profile', icon: <UserIcon className="h-4 w-4" /> },
  ];

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between gap-6 p-6">
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => handleTabChange('home')}
            className="flex items-center gap-2 text-left"
          >
            <span className="font-archivo text-xl tracking-tight text-[#214B38]">replate</span>
            <span className="rounded-full border border-[#214B38] bg-[#E3FF78] px-2 py-0.5 text-[11px] font-bold text-[#214B38]">
              SAVE
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-full border border-[#214B38] p-1 text-[#214B38] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Customer primary navigation" className="flex flex-col gap-1.5">
          {navItems.map((item) => {
            const isActive =
              !selectedMeal &&
              !activeConfirmation &&
              activeTab === item.id;
            const isFoodDetailActive = Boolean(selectedMeal) && item.id === 'explore';
            const isConfirmActive = Boolean(activeConfirmation) && item.id === 'bookings';
            const highlighted = isActive || isFoodDetailActive || isConfirmActive;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTabChange(item.id)}
                aria-current={highlighted ? 'page' : undefined}
                className={`flex w-full items-center justify-between rounded-full px-4 py-2.5 text-left text-sm font-bold whitespace-nowrap transition-colors ${
                  highlighted
                    ? 'border-2 border-[#214B38] bg-[#E3FF78] text-[#214B38]'
                    : 'border-2 border-transparent text-[#214B38] hover:bg-[#F4EFDF]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full border border-[#214B38] bg-[#3567D6] px-1.5 text-xs font-bold text-white tabular-nums">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1 rounded-[16px] border-2 border-[#214B38] bg-[#F4EFDF] p-4">
          <span className="text-[11px] font-bold tracking-wide text-[#002B74] uppercase">
            Your Impact
          </span>
          <p className="font-display text-lg font-extrabold text-[#214B38] tabular-nums">
            {totalMealsSavedCount} Meals Saved
          </p>
          <p className="text-xs font-medium text-[#49473B] tabular-nums">
            ₹{savedRupeesTotal.toLocaleString('en-IN')} kept in your wallet
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-[#CBC6B7] pt-3">
          <button
            type="button"
            onClick={() => handleTabChange('profile')}
            className="flex min-w-0 items-center gap-2.5 text-left"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[#214B38] bg-[#3567D6] text-xs font-bold text-white">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#214B38]">{session.name}</p>
              <p className="truncate text-xs text-[#49473B]">Student • Campus ID</p>
            </div>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sign out"
            title="Sign out"
            className="rounded-full p-1.5 text-[#49473B] hover:bg-[#FFEDE8] hover:text-[#99452C]"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  // Sub-view 1: Booking Confirmation (Matching Screen 2 of attachment 2)
  const renderBookingConfirmation = (reservation: Reservation) => {
    const meal = meals.find((m) => m.id === reservation.mealId);
    const digits = reservation.code.replace(/[^0-9]/g, '').slice(0, 4).padEnd(4, '0').split('');
    const mealImage = reservation.imageUrl || meal?.imageUrl;

    return (
      <div className="flex flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b-2 border-[#214B38] bg-[#F4EFDF] px-4 py-3 sm:px-8">
          <button
            type="button"
            onClick={() => {
              setActiveConfirmation(null);
              handleTabChange('explore');
            }}
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#214B38] bg-white px-4 py-1.5 text-xs font-bold text-[#214B38] hover:bg-[#FAFFE3]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Deals</span>
          </button>
          <button
            type="button"
            onClick={onBackToLanding}
            className="text-xs font-bold text-[#214B38] hover:underline"
          >
            Public Site ↗
          </button>
        </header>

        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-4 py-8 sm:px-8">
          <div className="w-full overflow-hidden rounded-[24px] border-2 border-[#214B38] bg-white">
            {/* Lime Confirmation Banner */}
            <div className="flex items-center justify-between gap-4 border-b-2 border-[#214B38] bg-[#E3FF78] p-6">
              <div className="flex flex-col gap-1.5">
                <span className="inline-flex self-start rounded-full border border-[#214B38] bg-white px-3 py-0.5 text-[11px] font-bold tracking-wide text-[#214B38] uppercase">
                  RESERVATION CONFIRMED
                </span>
                <h1 className="font-archivo text-2xl leading-tight text-[#214B38] uppercase sm:text-[2.25rem]">
                  MEAL SAVED! GO GRAB IT.
                </h1>
              </div>
              <BadgeCheck className="h-10 w-10 shrink-0 text-[#214B38]" aria-hidden="true" />
            </div>

            <div className="flex flex-col gap-6 p-6 sm:p-8">
              {/* 4-Digit Pickup Code Ticket */}
              <div className="flex flex-col items-center gap-3 rounded-[20px] border-2 border-dashed border-[#214B38] bg-[#F4EFDF] p-6 text-center">
                <span className="text-xs font-bold tracking-wide text-[#002B74] uppercase">
                  YOUR 4-DIGIT PICKUP CODE
                </span>
                <div
                  className="flex items-center gap-2.5 tabular-nums sm:gap-3"
                  aria-label={`Pickup code ${digits.join(' ')}`}
                >
                  {digits.map((digit, idx) => (
                    <span
                      key={idx}
                      className="flex h-14 w-14 items-center justify-center rounded-[14px] border-2 border-[#214B38] bg-white font-archivo text-3xl text-[#214B38] sm:h-16 sm:w-16 sm:text-4xl"
                    >
                      {digit}
                    </span>
                  ))}
                </div>
                <p className="text-xs font-medium text-[#49473B] sm:text-sm">
                  Show this code at the counter when collecting your meal.
                </p>
              </div>

              {/* Meal & Pickup Summary */}
              <div className="flex items-center gap-4 rounded-[16px] border-2 border-[#214B38] bg-[#FAF7EE] p-4">
                {mealImage && !imgErrors[`conf-${reservation.id}`] ? (
                  <img
                    src={mealImage}
                    alt={reservation.dishName}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setImgErrors((prev) => ({ ...prev, [`conf-${reservation.id}`]: true }))
                    }
                    className="h-20 w-20 shrink-0 rounded-[12px] border border-[#214B38] object-cover"
                  />
                ) : (
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[12px] border border-[#214B38] bg-[#E3FF78] p-2 text-center text-xs font-bold text-[#214B38]">
                    RePlate
                  </div>
                )}
                <div className="flex flex-1 flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-base font-extrabold text-[#214B38]">
                      {reservation.dishName} (x{reservation.quantity})
                    </h2>
                    <span className="font-display text-lg font-extrabold text-[#214B38] tabular-nums">
                      ₹{reservation.totalPrice}
                    </span>
                  </div>
                  <p className="text-xs text-[#49473B] sm:text-sm">
                    {reservation.vendorName} • {reservation.neighborhood}
                    {meal ? ` • ${meal.distanceKm} km away` : ''}
                  </p>
                  <p className="text-xs font-bold text-[#3567D6] tabular-nums">
                    Collect by {reservation.pickupWindow.replace('Pickup by ', 'Today, ')}
                  </p>
                </div>
              </div>

              {/* Pickup Instructions */}
              <div className="flex flex-col gap-1">
                <h3 className="font-display text-sm font-extrabold text-[#214B38]">
                  Pickup Instructions
                </h3>
                <p className="text-sm leading-relaxed text-[#49473B]">
                  1. Arrive at {reservation.vendorName} ({reservation.neighborhood}) during{' '}
                  {reservation.pickupWindow}. 2. Share code{' '}
                  <span className="font-mono font-bold text-[#214B38]">{digits.join('')}</span>{' '}
                  with the counter staff. 3. Bring your own bag if possible—let&apos;s keep waste
                  low!
                </p>
              </div>

              {/* Actions */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    setFocusedVendorForMap(reservation.vendorName);
                    setActiveConfirmation(null);
                    setActiveTab('map');
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-[#214B38] bg-white px-5 py-2.5 text-sm font-bold text-[#214B38] hover:bg-[#F4EFDF]"
                >
                  <Compass className="h-4 w-4" />
                  <span>Get Directions</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveConfirmation(null);
                    setActiveTab('bookings');
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-[#214B38] bg-[#214B38] px-5 py-2.5 text-sm font-bold text-white hover:opacity-95"
                >
                  <span>View My Bookings</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  };

  // Sub-view 2: Food Details (Matching Screen 1 of attachment 2)
  const renderFoodDetails = (meal: SurplusMeal) => {
    const discountPct = getDiscountPct(meal);
    const isFav = favoriteIds.includes(meal.id);
    const soldOut = meal.platesLeft <= 0;

    return (
      <div className="flex flex-1 flex-col">
        {/* Contextual Detail Header */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b-2 border-[#214B38] bg-[#F4EFDF] px-4 py-3 sm:px-8">
          <button
            type="button"
            onClick={() => setSelectedMealId(null)}
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#214B38] bg-white px-4 py-1.5 text-xs font-bold text-[#214B38] hover:bg-[#FAFFE3]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Deals</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleFavorite(meal.id)}
            aria-label={isFav ? 'Remove from favorites' : 'Save to favorites'}
            aria-pressed={isFav}
            className={`inline-flex items-center gap-1.5 rounded-full border-2 border-[#214B38] px-4 py-1.5 text-xs font-bold transition-colors ${
              isFav ? 'bg-[#FFD9E5] text-[#214B38]' : 'bg-white text-[#214B38] hover:bg-[#FFD9E5]'
            }`}
          >
            <Heart className={`h-4 w-4 ${isFav ? 'fill-[#214B38]' : ''}`} />
            <span>{isFav ? 'Saved' : 'Save Meal'}</span>
          </button>
        </header>

        <main className="mx-auto grid w-full max-w-6xl grid-cols-1 items-start gap-8 px-4 py-8 sm:px-8 lg:grid-cols-12">
          {/* Left Column: Photo, Story & Vendor Info */}
          <div className="flex flex-col gap-6 lg:col-span-7">
            <div className="relative overflow-hidden rounded-[20px] border-2 border-[#214B38] bg-white">
              {!imgErrors[`detail-${meal.id}`] ? (
                <img
                  src={meal.imageUrl}
                  alt={meal.dishName}
                  referrerPolicy="no-referrer"
                  onError={() => setImgErrors((prev) => ({ ...prev, [`detail-${meal.id}`]: true }))}
                  className="h-72 w-full object-cover sm:h-96"
                />
              ) : (
                <div className="flex h-72 w-full items-center justify-center bg-[#FAFFE3] p-6 text-center font-archivo text-2xl text-[#214B38] sm:h-96">
                  {meal.dishName}
                </div>
              )}
              <span className="absolute top-4 left-4 inline-flex -rotate-2 items-center rounded-[8px] border-2 border-[#214B38] bg-[#E3FF78] px-3 py-1 text-sm font-bold text-[#214B38] tabular-nums">
                -{discountPct}% OFF
              </span>
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full border border-[#214B38] bg-[#CDFBE1] px-3 py-0.5 text-xs font-bold text-[#0A3826]">
                  {meal.isVeg ? 'Pure Veg' : 'Non-Veg'}
                </span>
                <span className="inline-flex items-center rounded-full border border-[#214B38] bg-white px-3 py-0.5 text-xs font-bold text-[#214B38]">
                  {meal.vendorType}
                </span>
                <span className="inline-flex items-center rounded-full border border-[#3567D6] bg-white px-3 py-0.5 text-xs font-bold text-[#3567D6]">
                  Verified {meal.vendorType} Partner
                </span>
              </div>

              <h1
                className="font-archivo text-3xl leading-[1.05] text-[#214B38] uppercase sm:text-[2.5rem]"
                style={{ textWrap: 'balance' }}
              >
                {meal.dishName}
              </h1>

              <p className="text-base leading-relaxed text-[#49473B]">{meal.description}</p>
            </div>

            {/* Vendor Card */}
            <section
              aria-label="Vendor details"
              className="flex flex-wrap items-center justify-between gap-4 rounded-[16px] border-2 border-[#214B38] bg-white p-5 sm:p-6"
            >
              <div className="flex flex-col gap-1">
                <span className="text-[11px] font-bold tracking-wide text-[#002B74] uppercase">
                  Verified Food Partner
                </span>
                <h2 className="font-display text-lg font-extrabold text-[#214B38]">
                  {meal.vendorName}
                </h2>
                <p className="text-sm text-[#49473B]">
                  {meal.neighborhood} • {meal.distanceKm} km from your location
                </p>
              </div>
              <div className="shrink-0 rounded-[12px] border border-[#214B38] bg-[#FAFFE3] px-4 py-2 text-right">
                <p className="font-display text-lg font-extrabold text-[#214B38] tabular-nums">
                  {meal.rating ?? 4.8} ★
                </p>
                <p className="text-xs font-bold text-[#49473B] tabular-nums">
                  {meal.pickupsCount ?? 142} pickups
                </p>
              </div>
            </section>
          </div>

          {/* Right Column: Claim Meal Booking Panel */}
          <aside className="flex flex-col gap-6 rounded-[20px] border-2 border-[#214B38] bg-white p-6 lg:sticky lg:top-24 lg:col-span-5">
            <div className="flex items-baseline justify-between border-b border-[#CBC6B7] pb-4">
              <div className="flex items-baseline gap-2.5 tabular-nums">
                <span className="font-archivo text-4xl text-[#214B38]">₹{meal.replatePrice}</span>
                <span className="font-display text-lg font-bold text-[#49473B] line-through">
                  ₹{meal.originalPrice}
                </span>
              </div>
              <span className="inline-flex items-center rounded-full border border-[#214B38] bg-[#F58DB8] px-3 py-1 text-xs font-bold text-[#0A3826] tabular-nums">
                {soldOut ? 'Sold out' : `${meal.platesLeft} portions left`}
              </span>
            </div>

            {/* Pickup & Expiry Details */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-3 rounded-[14px] border border-[#214B38] bg-[#F4EFDF] p-4">
                <Clock className="h-5 w-5 shrink-0 text-[#214B38]" aria-hidden="true" />
                <div>
                  <p className="text-xs font-bold text-[#49473B]">Pickup Window</p>
                  <p className="font-display text-sm font-extrabold text-[#214B38] tabular-nums">
                    Today • {meal.pickupWindow}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-[14px] border border-[#3567D6] bg-[#EEF0FF] p-4">
                <Timer className="h-5 w-5 shrink-0 text-[#3567D6]" aria-hidden="true" />
                <div>
                  <p className="text-xs font-bold text-[#002B74]">Expires In</p>
                  <p className="font-display text-sm font-extrabold text-[#002B74] tabular-nums">
                    {formatCountdown(secondsLeft)}
                  </p>
                </div>
              </div>
            </div>

            {/* Quantity Selector */}
            {!soldOut && (
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[#214B38]">Portions to reserve</span>
                <div className="inline-flex items-center rounded-full border-2 border-[#214B38] bg-[#F4EFDF]">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setDetailQty((q) => Math.max(1, q - 1))}
                    className="flex h-10 w-10 items-center justify-center font-display text-lg font-extrabold text-[#214B38]"
                  >
                    −
                  </button>
                  <span className="w-10 text-center font-display text-base font-extrabold text-[#214B38] tabular-nums">
                    {detailQty}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() =>
                      setDetailQty((q) => Math.min(Math.min(meal.platesLeft, 5), q + 1))
                    }
                    className="flex h-10 w-10 items-center justify-center font-display text-lg font-extrabold text-[#214B38]"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            {/* Primary Claim Meal CTA */}
            <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={soldOut}
                onClick={handleClaimFromDetail}
                className={`inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-[#214B38] px-6 py-3.5 text-sm font-bold transition-transform ${
                  soldOut
                    ? 'cursor-not-allowed bg-[#EFEAD9] text-[#49473B]'
                    : 'bg-[#E3FF78] text-[#214B38] hover:-translate-y-0.5'
                }`}
              >
                <span>
                  {soldOut
                    ? 'All Portions Claimed'
                    : `Claim Meal • ₹${meal.replatePrice * detailQty}`}
                </span>
                {!soldOut && <Zap className="h-4 w-4" aria-hidden="true" />}
              </button>
              <p className="text-center text-xs text-[#49473B]">
                Generates an instant 4-digit pickup code. Collect during {meal.pickupWindow}.
              </p>
            </div>
          </aside>
        </main>
      </div>
    );
  };

  const renderMealCard = (meal: SurplusMeal) => {
    const discountPct = getDiscountPct(meal);
    const soldOut = meal.platesLeft <= 0;
    const isFav = favoriteIds.includes(meal.id);

    return (
      <article
        key={meal.id}
        className="flex flex-col justify-between overflow-hidden rounded-[16px] border-2 border-[#214B38] bg-white transition-transform duration-150 hover:-translate-y-0.5"
      >
        <div>
          <div className="relative h-44 overflow-hidden border-b-2 border-[#214B38] bg-[#EFEAD9]">
            {!imgErrors[meal.id] ? (
              <img
                src={meal.imageUrl}
                alt={meal.dishName}
                referrerPolicy="no-referrer"
                onError={() => setImgErrors((prev) => ({ ...prev, [meal.id]: true }))}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-[#FAFFE3] p-4 text-center">
                <span className="font-display text-base font-extrabold text-[#214B38]">
                  {meal.dishName}
                </span>
              </div>
            )}
            <span className="absolute top-3 left-3 rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-2.5 py-0.5 text-xs font-bold text-[#214B38] tabular-nums">
              -{discountPct}% OFF
            </span>
            <button
              type="button"
              onClick={() => onToggleFavorite(meal.id)}
              aria-label={isFav ? `Unsave ${meal.dishName}` : `Save ${meal.dishName}`}
              className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full border border-[#214B38] bg-white text-[#214B38] hover:bg-[#FFD9E5]"
            >
              <Heart className={`h-4 w-4 ${isFav ? 'fill-[#214B38]' : ''}`} />
            </button>
          </div>

          <div className="flex flex-col gap-1 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold tracking-[0.4px] text-[#002B74] uppercase">
                {meal.dietLabel}
              </span>
              <span className="text-[11px] font-bold text-[#49473B] tabular-nums">
                {meal.distanceKm} km
              </span>
            </div>
            <h3 className="font-display text-base leading-snug font-extrabold text-[#214B38]">
              {meal.dishName}
            </h3>
            <p className="text-sm text-[#49473B]">
              {meal.vendorName} · {meal.neighborhood}
            </p>
            <div className="flex items-center gap-1.5 pt-1 text-xs font-bold text-[#214B38] tabular-nums">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              <span>
                {meal.pickupWindow} • {soldOut ? 'Sold out' : `${meal.platesLeft} left`}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-[#CBC6B7] px-4 pt-3 pb-4">
          <div className="flex items-baseline gap-1.5 tabular-nums">
            <span className="font-display text-lg font-extrabold text-[#214B38]">
              ₹{meal.replatePrice}
            </span>
            <span className="text-sm text-[#49473B] line-through">₹{meal.originalPrice}</span>
          </div>
          <button
            type="button"
            onClick={() => openMealDetails(meal)}
            className={`rounded-full border-2 border-[#214B38] px-4 py-1 text-xs font-bold transition-transform hover:-translate-y-0.5 ${
              soldOut ? 'bg-[#EFEAD9] text-[#49473B]' : 'bg-[#E3FF78] text-[#214B38]'
            }`}
          >
            {soldOut ? 'Details' : 'View Meal →'}
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="bg-explore-grid flex min-h-screen text-[#214B38]">
      {/* Persistent Desktop Left Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 self-start border-r-2 border-[#214B38] bg-white lg:block">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#214B38]/60"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 border-r-2 border-[#214B38] bg-white">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Top Bar */}
        {!selectedMeal && !activeConfirmation && (
          <div className="sticky top-0 z-20 flex items-center justify-between border-b-2 border-[#214B38] bg-white px-4 py-3 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex items-center gap-2 rounded-full border-2 border-[#214B38] bg-[#F4EFDF] px-3 py-1.5 text-xs font-bold text-[#214B38]"
            >
              <Menu className="h-4 w-4" />
              <span>Menu</span>
            </button>
            <span className="font-archivo text-lg text-[#214B38]">replate</span>
            <button
              type="button"
              onClick={() => handleTabChange('bookings')}
              className="rounded-full border border-[#214B38] bg-[#E3FF78] px-3 py-1 text-xs font-bold text-[#214B38] tabular-nums"
            >
              Passes ({reservations.length})
            </button>
          </div>
        )}

        {activeConfirmation ? (
          renderBookingConfirmation(activeConfirmation)
        ) : selectedMeal ? (
          renderFoodDetails(selectedMeal)
        ) : (
          <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-6 sm:px-8 sm:py-8">
            {/* TAB: HOME (Customer Dashboard Feed) */}
            {activeTab === 'home' && (
              <>
                <section className="flex flex-col justify-between gap-5 rounded-[24px] border-2 border-[#214B38] bg-[#3567D6] p-6 text-white sm:p-8 md:flex-row md:items-center">
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-[#214B38] bg-[#E3FF78] px-3 py-0.5 text-[11px] font-bold text-[#214B38] uppercase">
                        STUDENT FEED • {universityShort}
                      </span>
                      <span className="text-xs font-semibold text-white/90">{areaZone}</span>
                    </div>
                    <h1
                      className="font-archivo text-3xl leading-[1.06] text-white uppercase sm:text-[2.5rem]"
                      style={{ textWrap: 'balance' }}
                    >
                      HEY {session.name.split(' ')[0].toUpperCase()}, TONIGHT&apos;S SURPLUS IS LIVE.
                    </h1>
                    <p className="max-w-xl text-sm text-white/90">
                      Showing your top matches for {cravings.join(', ')} around {areaZone}. Claim a
                      plate before kitchen closing windows shut.
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={onOpenOnboarding}
                      className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#214B38] bg-white px-4 py-2 text-xs font-bold text-[#214B38] hover:bg-[#FAFFE3]"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Edit Campus &amp; Tastes</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTabChange('explore')}
                      className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-5 py-2 text-xs font-bold text-[#214B38]"
                    >
                      <span>Browse All Meals</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </section>

                {/* Active Reservation Banner if user has bookings */}
                {reservations.length > 0 && (
                  <section className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border-2 border-[#214B38] bg-[#E3FF78] p-5">
                    <div>
                      <span className="text-[11px] font-bold tracking-wide text-[#214B38] uppercase">
                        ACTIVE PICKUP PASS READY
                      </span>
                      <h2 className="font-display text-lg font-extrabold text-[#214B38]">
                        Code {reservations[0].code} — {reservations[0].quantity} ×{' '}
                        {reservations[0].dishName}
                      </h2>
                      <p className="text-xs font-medium text-[#214B38]">
                        {reservations[0].vendorName} • {reservations[0].pickupWindow}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveConfirmation(reservations[0])}
                      className="rounded-full border-2 border-[#214B38] bg-[#214B38] px-5 py-2 text-xs font-bold text-white"
                    >
                      Open Pickup Ticket →
                    </button>
                  </section>
                )}

                {/* Dashboard Stats Strip */}
                <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-[16px] border-2 border-[#214B38] bg-white p-5">
                    <span className="text-xs font-bold text-[#002B74] uppercase">
                      Active Bookings
                    </span>
                    <p className="mt-1 font-archivo text-3xl text-[#214B38] tabular-nums">
                      {reservations.length}
                    </p>
                    <p className="mt-0.5 text-xs text-[#49473B]">
                      {reservations.length > 0
                        ? 'Ready for counter collection'
                        : 'Claim any surplus meal below'}
                    </p>
                  </div>
                  <div className="rounded-[16px] border-2 border-[#214B38] bg-white p-5">
                    <span className="text-xs font-bold text-[#002B74] uppercase">
                      Meals Saved Total
                    </span>
                    <p className="mt-1 font-archivo text-3xl text-[#214B38] tabular-nums">
                      {totalMealsSavedCount}
                    </p>
                    <p className="mt-0.5 text-xs text-[#49473B]">
                      Across campus &amp; Koramangala
                    </p>
                  </div>
                  <div className="rounded-[16px] border-2 border-[#214B38] bg-white p-5">
                    <span className="text-xs font-bold text-[#002B74] uppercase">
                      Money Kept in Wallet
                    </span>
                    <p className="mt-1 font-archivo text-3xl text-[#214B38] tabular-nums">
                      ₹{savedRupeesTotal.toLocaleString('en-IN')}
                    </p>
                    <p className="mt-0.5 text-xs text-[#49473B]">
                      50–70% saved on every plate
                    </p>
                  </div>
                </section>

                {/* Recommended Meals Near Zone */}
                <section className="flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-archivo text-2xl text-[#214B38] uppercase">
                        RECOMMENDED NEAR {areaZone.toUpperCase()}
                      </h2>
                      <p className="text-sm text-[#49473B]">
                        Click any meal to view full ingredients, pickup countdown, and claim.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleTabChange('explore')}
                      className="text-xs font-bold text-[#3567D6] hover:underline"
                    >
                      View all {meals.length} meals →
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {personalizedFeed.map(renderMealCard)}
                  </div>
                </section>
              </>
            )}

            {/* TAB: EXPLORE FOOD */}
            {activeTab === 'explore' && (
              <>
                <div className="flex flex-col gap-2">
                  <h1 className="font-archivo text-3xl text-[#214B38] uppercase sm:text-4xl">
                    EXPLORE SURPLUS FOOD.
                  </h1>
                  <p className="text-sm text-[#49473B]">
                    Filter by area, kitchen type, or price. Click any dish to reserve your portion.
                  </p>
                </div>

                <section className="flex flex-col gap-4 rounded-[20px] border-2 border-[#214B38] bg-white p-4">
                  <div className="flex flex-col items-stretch gap-3 md:flex-row md:items-center">
                    <div className="flex shrink-0 items-center gap-2 rounded-full border-2 border-[#214B38] bg-[#F4EFDF] px-4 py-2">
                      <MapPin className="h-4 w-4 text-[#002B74]" />
                      <select
                        aria-label="Filter by area"
                        value={areaFilter}
                        onChange={(e) => setAreaFilter(e.target.value as 'all' | AreaKey)}
                        className="bg-transparent text-xs font-bold text-[#214B38] focus:outline-none"
                      >
                        {(Object.keys(AREA_LABELS) as Array<'all' | AreaKey>).map((key) => (
                          <option key={key} value={key}>
                            {AREA_LABELS[key]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <label className="relative flex flex-1 items-center">
                      <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#214B38]" />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search thali, croissants, biryani, mess..."
                        className="w-full rounded-full border-2 border-[#214B38] bg-[#F4EFDF] py-2 pr-4 pl-10 text-sm text-[#214B38] placeholder:text-[#49473B] focus:border-[#3567D6] focus:outline-none"
                      />
                    </label>

                    <div className="flex shrink-0 items-center gap-2 rounded-full border-2 border-[#214B38] bg-[#F4EFDF] px-4 py-2">
                      <ArrowUpDown className="h-4 w-4 text-[#214B38]" />
                      <select
                        aria-label="Sort meals"
                        value={sortBy}
                        onChange={(e) =>
                          setSortBy(e.target.value as 'nearest' | 'price-low' | 'discount')
                        }
                        className="bg-transparent text-xs font-bold text-[#214B38] focus:outline-none"
                      >
                        <option value="nearest">Nearest First</option>
                        <option value="price-low">Lowest Price</option>
                        <option value="discount">Biggest Discount</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#CBC6B7] pt-3">
                    <div className="flex flex-wrap gap-2">
                      {CATEGORY_TABS.map((cat) => {
                        const active = categoryFilter === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setCategoryFilter(cat.id)}
                            className={`rounded-full px-3.5 py-1 text-xs font-bold transition-colors ${
                              active
                                ? 'border-2 border-[#214B38] bg-[#214B38] text-white'
                                : 'border border-[#214B38] bg-[#F4EFDF] text-[#214B38] hover:bg-[#FAFFE3]'
                            }`}
                          >
                            {cat.label}
                          </button>
                        );
                      })}
                    </div>
                    <span className="text-xs font-bold text-[#49473B] tabular-nums">
                      Showing {filteredExploreMeals.length} of {meals.length}
                    </span>
                  </div>
                </section>

                {filteredExploreMeals.length === 0 ? (
                  <div className="rounded-[20px] border-2 border-[#214B38] bg-white p-8 text-center">
                    <p className="font-display text-lg font-extrabold text-[#214B38]">
                      No meals match those filters right now.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setAreaFilter('all');
                        setCategoryFilter('all');
                        setSearchQuery('');
                      }}
                      className="mt-4 rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-5 py-2 text-xs font-bold text-[#214B38]"
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {filteredExploreMeals.map(renderMealCard)}
                  </div>
                )}
              </>
            )}

            {/* TAB: NEARBY MAP & PICKUP ZONES */}
            {activeTab === 'map' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h1 className="font-archivo text-3xl text-[#214B38] uppercase">
                      NEARBY PICKUP ZONES.
                    </h1>
                    <p className="text-sm text-[#49473B]">
                      {focusedVendorForMap
                        ? `Directions highlight for ${focusedVendorForMap}`
                        : `Food partners ranked by walking distance from ${areaZone}.`}
                    </p>
                  </div>
                  {focusedVendorForMap && (
                    <button
                      type="button"
                      onClick={() => setFocusedVendorForMap(null)}
                      className="rounded-full border border-[#214B38] bg-white px-4 py-1.5 text-xs font-bold text-[#214B38]"
                    >
                      Show all zones
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {(['campus', 'koramangala', 'indiranagar'] as AreaKey[]).map((zoneKey) => {
                    const zoneMeals = meals.filter((m) => m.area === zoneKey);
                    return (
                      <section
                        key={zoneKey}
                        className="flex flex-col gap-3 rounded-[20px] border-2 border-[#214B38] bg-white p-5"
                      >
                        <div className="flex items-center justify-between border-b border-[#CBC6B7] pb-3">
                          <div>
                            <span className="text-[11px] font-bold text-[#3567D6] uppercase">
                              {zoneKey === 'campus'
                                ? '0.2 – 0.4 km walk'
                                : zoneKey === 'koramangala'
                                ? '0.6 – 0.9 km walk'
                                : '1.1 – 1.4 km ride'}
                            </span>
                            <h2 className="font-display text-base font-extrabold text-[#214B38]">
                              {AREA_LABELS[zoneKey]}
                            </h2>
                          </div>
                          <span className="rounded-full border border-[#214B38] bg-[#E3FF78] px-2.5 py-0.5 text-xs font-bold text-[#214B38] tabular-nums">
                            {zoneMeals.length}
                          </span>
                        </div>

                        <div className="flex flex-col gap-2.5">
                          {zoneMeals.map((meal) => {
                            const highlighted =
                              focusedVendorForMap &&
                              meal.vendorName.toLowerCase() === focusedVendorForMap.toLowerCase();
                            return (
                              <button
                                key={meal.id}
                                type="button"
                                onClick={() => openMealDetails(meal)}
                                className={`flex items-center justify-between gap-2 rounded-[12px] border p-3 text-left transition-colors ${
                                  highlighted
                                    ? 'border-2 border-[#3567D6] bg-[#EEF0FF]'
                                    : 'border-[#CBC6B7] bg-[#FAF7EE] hover:border-[#214B38]'
                                }`}
                              >
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-extrabold text-[#214B38]">
                                    {meal.vendorName}
                                  </p>
                                  <p className="truncate text-[11px] text-[#49473B]">
                                    {meal.neighborhood} · {meal.dishName}
                                  </p>
                                </div>
                                <span className="shrink-0 font-mono text-xs font-bold text-[#214B38] tabular-nums">
                                  {meal.distanceKm} km
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </section>
                    );
                  })}
                </div>
              </>
            )}

            {/* TAB: MY BOOKINGS */}
            {activeTab === 'bookings' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h1 className="font-archivo text-3xl text-[#214B38] uppercase">
                      MY BOOKINGS &amp; PICKUP CODES.
                    </h1>
                    <p className="text-sm text-[#49473B]">
                      Show your 4-digit pickup code at the partner counter before pickup closes.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleTabChange('explore')}
                    className="rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-5 py-2 text-xs font-bold text-[#214B38]"
                  >
                    Reserve Another Plate
                  </button>
                </div>

                {reservations.length === 0 ? (
                  <div className="rounded-[20px] border-2 border-[#214B38] bg-white p-10 text-center">
                    <p className="font-display text-xl font-extrabold text-[#214B38]">
                      No active meal reservations yet
                    </p>
                    <p className="mt-1 text-sm text-[#49473B]">
                      Pick any surplus meal from Explore Food to generate your 4-digit pickup pass.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleTabChange('explore')}
                      className="mt-5 rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-6 py-2.5 text-xs font-bold text-[#214B38]"
                    >
                      Explore Surplus Food →
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-4">
                    {reservations.map((res) => (
                      <div
                        key={res.id}
                        className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border-2 border-[#214B38] bg-white p-5"
                      >
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-2">
                            <span className="rounded-full border border-[#214B38] bg-[#E3FF78] px-3 py-0.5 font-mono text-xs font-bold text-[#214B38]">
                              CODE: {res.code}
                            </span>
                            <span className="text-xs font-bold text-[#3567D6]">
                              {res.pickupWindow}
                            </span>
                          </div>
                          <h2 className="font-display text-lg font-extrabold text-[#214B38]">
                            {res.quantity} × {res.dishName}
                          </h2>
                          <p className="text-sm text-[#49473B]">
                            {res.vendorName} • {res.neighborhood}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <div className="text-right">
                            <p className="text-[11px] font-bold text-[#49473B] uppercase">
                              Pay at pickup
                            </p>
                            <p className="font-display text-xl font-extrabold text-[#214B38] tabular-nums">
                              ₹{res.totalPrice}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => setActiveConfirmation(res)}
                            className="rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-4 py-2 text-xs font-bold text-[#214B38]"
                          >
                            View Ticket
                          </button>

                          <button
                            type="button"
                            onClick={() => onCancelReservation(res.id)}
                            aria-label={`Release reservation ${res.code}`}
                            className="inline-flex items-center gap-1 rounded-full border border-[#214B38] bg-[#F4EFDF] px-3.5 py-2 text-xs font-bold text-[#214B38] hover:bg-[#FFEDE8] hover:text-[#99452C]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Release</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {/* TAB: FAVORITES */}
            {activeTab === 'favorites' && (
              <>
                <div>
                  <h1 className="font-archivo text-3xl text-[#214B38] uppercase">
                    SAVED FAVORITE MEALS.
                  </h1>
                  <p className="text-sm text-[#49473B]">
                    Quick access to the messes, bakeries, and restaurants you bookmark.
                  </p>
                </div>

                {favoriteMeals.length === 0 ? (
                  <div className="rounded-[20px] border-2 border-[#214B38] bg-white p-10 text-center">
                    <p className="font-display text-xl font-extrabold text-[#214B38]">
                      You haven&apos;t saved any meals yet
                    </p>
                    <p className="mt-1 text-sm text-[#49473B]">
                      Tap the heart icon on any meal card or click &ldquo;Save Meal&rdquo; on Food
                      Details.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleTabChange('explore')}
                      className="mt-5 rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-6 py-2.5 text-xs font-bold text-[#214B38]"
                    >
                      Browse Surplus Food →
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {favoriteMeals.map(renderMealCard)}
                  </div>
                )}
              </>
            )}

            {/* TAB: NOTIFICATIONS */}
            {activeTab === 'notifications' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h1 className="font-archivo text-3xl text-[#214B38] uppercase">
                      NOTIFICATIONS &amp; ALERTS.
                    </h1>
                    <p className="text-sm text-[#49473B]">
                      Surplus batch drops and pickup reminders around {areaZone}.
                    </p>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setReadNotifIds(notifications.map((n) => n.id))}
                      className="rounded-full border-2 border-[#214B38] bg-white px-4 py-1.5 text-xs font-bold text-[#214B38] hover:bg-[#FAFFE3]"
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="flex flex-col gap-3">
                  {notifications.map((n) => {
                    const isRead = readNotifIds.includes(n.id);
                    const linkedMeal = meals.find((m) => m.id === n.mealId);
                    return (
                      <div
                        key={n.id}
                        className={`flex flex-wrap items-center justify-between gap-4 rounded-[16px] border-2 border-[#214B38] p-5 ${
                          isRead ? 'bg-white' : 'bg-[#EEF0FF]'
                        }`}
                      >
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-2">
                            {!isRead && (
                              <span className="rounded-full bg-[#3567D6] px-2 py-0.5 text-[10px] font-bold text-white uppercase">
                                New
                              </span>
                            )}
                            <span className="text-xs font-bold text-[#49473B]">{n.time}</span>
                          </div>
                          <h2 className="font-display text-base font-extrabold text-[#214B38]">
                            {n.title}
                          </h2>
                          <p className="text-sm text-[#49473B]">{n.body}</p>
                        </div>

                        {linkedMeal && (
                          <button
                            type="button"
                            onClick={() => {
                              setReadNotifIds((prev) =>
                                prev.includes(n.id) ? prev : [...prev, n.id]
                              );
                              openMealDetails(linkedMeal);
                            }}
                            className="shrink-0 rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-4 py-2 text-xs font-bold text-[#214B38]"
                          >
                            View Meal →
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {/* TAB: PROFILE */}
            {activeTab === 'profile' && (
              <>
                <div>
                  <h1 className="font-archivo text-3xl text-[#214B38] uppercase">
                    ACCOUNT &amp; CAMPUS PROFILE.
                  </h1>
                  <p className="text-sm text-[#49473B]">
                    Manage your campus preferences, impact metrics, and session.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <section className="flex flex-col gap-4 rounded-[20px] border-2 border-[#214B38] bg-white p-6 lg:col-span-7">
                    <div className="flex items-center gap-4 border-b border-[#CBC6B7] pb-4">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#214B38] bg-[#3567D6] font-archivo text-xl text-white">
                        {initials}
                      </div>
                      <div>
                        <h2 className="font-display text-xl font-extrabold text-[#214B38]">
                          {session.name}
                        </h2>
                        <p className="text-sm text-[#49473B]">{session.email}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="rounded-[12px] border border-[#214B38] bg-[#F4EFDF] p-3.5">
                        <p className="text-[11px] font-bold text-[#002B74] uppercase">
                          University / Campus
                        </p>
                        <p className="mt-1 text-sm font-bold text-[#214B38]">{universityShort}</p>
                      </div>
                      <div className="rounded-[12px] border border-[#214B38] bg-[#F4EFDF] p-3.5">
                        <p className="text-[11px] font-bold text-[#002B74] uppercase">
                          Preferred Area Zone
                        </p>
                        <p className="mt-1 text-sm font-bold text-[#214B38]">{areaZone}</p>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-bold text-[#214B38] uppercase">Saved Cravings</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {cravings.map((c) => (
                          <span
                            key={c}
                            className="rounded-full border border-[#214B38] bg-[#E3FF78] px-3 py-1 text-xs font-bold text-[#214B38]"
                          >
                            {c}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3 pt-2">
                      <button
                        type="button"
                        onClick={onOpenOnboarding}
                        className="rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-5 py-2 text-xs font-bold text-[#214B38]"
                      >
                        Update Campus &amp; Cravings
                      </button>
                      <button
                        type="button"
                        onClick={onBackToLanding}
                        className="rounded-full border-2 border-[#214B38] bg-white px-5 py-2 text-xs font-bold text-[#214B38]"
                      >
                        View Public Landing Page
                      </button>
                      <button
                        type="button"
                        onClick={onSignOut}
                        className="rounded-full border-2 border-[#99452C] bg-[#FFEDE8] px-5 py-2 text-xs font-bold text-[#99452C]"
                      >
                        Sign Out
                      </button>
                    </div>
                  </section>

                  <section className="flex flex-col justify-between gap-4 rounded-[20px] border-2 border-[#214B38] bg-[#3567D6] p-6 text-white lg:col-span-5">
                    <div>
                      <span className="rounded-full border border-[#214B38] bg-[#E3FF78] px-3 py-0.5 text-[11px] font-bold text-[#214B38] uppercase">
                        For Food Businesses
                      </span>
                      <h2 className="mt-3 font-archivo text-2xl leading-tight uppercase">
                        RUN A MESS OR BAKERY?
                      </h2>
                      <p className="mt-2 text-sm text-white/90">
                        Switch to the Partner portal anytime to list surplus trays and earn extra
                        revenue before closing time.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenVendorModal}
                      className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-5 py-2.5 text-xs font-bold text-[#214B38]"
                    >
                      List Surplus Food →
                    </button>
                  </section>
                </div>
              </>
            )}
          </main>
        )}
      </div>
    </div>
  );
};
