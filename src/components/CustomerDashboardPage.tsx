import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpDown,
  Bell,
  Clock,
  Heart,
  Home,
  Info,
  LogOut,
  Map as MapIcon,
  MapPin,
  Menu,
  Navigation,
  ReceiptText,
  Search,
  Sparkles,
  Star,
  Trash2,
  User as UserIcon,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { BookingConfirmationView, FoodDetailsView } from './MealFlowViews';
import {
  AREA_LABELS,
  CurrencyCode,
  FoodCategory,
  formatMoney,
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
  currency?: CurrencyCode;
  onChangeCurrency?: (next: CurrencyCode) => void;
  locationQuery?: string;
  onChangeLocationQuery?: (next: string) => void;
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
  currency: controlledCurrency,
  onChangeCurrency,
  locationQuery: controlledLocation,
  onChangeLocationQuery,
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

  // Currency & open Location Finder state
  const [localCurrency, setLocalCurrency] = useState<CurrencyCode>(controlledCurrency ?? 'PKR');
  const [localLocation, setLocalLocation] = useState(controlledLocation ?? '');
  const [locating, setLocating] = useState(false);

  const currency: CurrencyCode = controlledCurrency ?? localCurrency;
  const setCurrency = (next: CurrencyCode) => {
    setLocalCurrency(next);
    onChangeCurrency?.(next);
  };

  const locationText = controlledLocation !== undefined ? controlledLocation : localLocation;
  const setLocationText = (next: string) => {
    setLocalLocation(next);
    onChangeLocationQuery?.(next);
  };

  // Detail & confirmation sub-views
  const [selectedMealId, setSelectedMealId] = useState<string | null>(initialMealId);
  const [activeConfirmation, setActiveConfirmation] = useState<Reservation | null>(null);
  const [focusedVendorForMap, setFocusedVendorForMap] = useState<string | null>(null);

  // Explore filters inside dashboard
  const [categoryFilter, setCategoryFilter] = useState<'all' | FoodCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'nearest' | 'price-low' | 'discount'>('nearest');

  // Notifications read state
  const [readNotifIds, setReadNotifIds] = useState<string[]>([]);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  // Map & Distance Calculator state
  const [travelMode, setTravelMode] = useState<'walk' | 'cycle' | 'ride'>('walk');
  const [originPreset, setOriginPreset] = useState('50,52');
  const [mapOrigin, setMapOrigin] = useState<{ x: number; y: number }>({ x: 50, y: 52 });
  const [radiusKm, setRadiusKm] = useState(1.5);
  const [selectedMapVendorIdx, setSelectedMapVendorIdx] = useState(0);

  // My Bookings Active / Past tabs + Rating state
  const [bookingsSubTab, setBookingsSubTab] = useState<'active' | 'past'>('active');
  const [ratedMeals, setRatedMeals] = useState<Record<string, number>>({});
  const [ratingOpenId, setRatingOpenId] = useState<string | null>(null);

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
    }
  }, [initialMealId]);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const activeBookings = useMemo(
    () => reservations.filter((r) => r.status !== 'collected'),
    [reservations]
  );

  const pastBookings = useMemo(
    () => reservations.filter((r) => r.status === 'collected'),
    [reservations]
  );

  const mapVendors = useMemo(() => {
    const slots = [
      {
        mealId: 'meal-1',
        name: 'Hostel 4 Annapurna Mess',
        shortPin: 'Hostel 4',
        subtitle: 'Dal & Roti Thali',
        x: 22,
        y: 22,
        pinClass: 'bg-[#E3FF78] text-[#214B38]',
      },
      {
        mealId: 'meal-5',
        name: 'Campus Chai Adda',
        shortPin: 'Chai Adda',
        subtitle: 'Samosa & Chai',
        x: 34,
        y: 76,
        pinClass: 'bg-white text-[#214B38]',
      },
      {
        mealId: 'meal-2',
        name: 'Crumb & Crust Bakehouse',
        shortPin: 'Crumb & Crust',
        subtitle: 'Butter Croissants',
        x: 78,
        y: 20,
        pinClass: 'bg-[#F58DB8] text-[#0A3826]',
      },
      {
        mealId: 'meal-3',
        name: 'Spice Route Kitchen',
        shortPin: 'Spice Route',
        subtitle: 'Veg Dum Biryani',
        x: 80,
        y: 78,
        pinClass: 'bg-[#ED8668] text-[#0A3826]',
      },
    ];

    return slots.map((slot) => {
      const matchedMeal = meals.find((m) => m.id === slot.mealId) || meals[0];
      const dx = slot.x - mapOrigin.x;
      const dy = slot.y - mapOrigin.y;
      const km = Math.max(0.08, Math.sqrt(dx * dx + dy * dy) * 0.022);
      const speedKmh = travelMode === 'walk' ? 5 : travelMode === 'cycle' ? 15 : 25;
      const mins = Math.max(1, Math.round((km / speedKmh) * 60));
      const modeName = travelMode === 'walk' ? 'walk' : travelMode === 'cycle' ? 'cycle' : 'ride';
      return {
        ...slot,
        meal: matchedMeal,
        price: matchedMeal?.replatePrice ?? 180,
        km,
        mins,
        modeName,
      };
    });
  }, [meals, mapOrigin, travelMode]);

  useEffect(() => {
    if (focusedVendorForMap) {
      const idx = mapVendors.findIndex((v) =>
        v.name.toLowerCase().includes(focusedVendorForMap.toLowerCase().split('•')[0].trim())
      );
      if (idx >= 0) setSelectedMapVendorIdx(idx);
    }
  }, [focusedVendorForMap, mapVendors]);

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
    session.preferences?.university?.trim() || 'Local Campus & Area';
  const areaZone =
    locationText.trim() || session.preferences?.areaZone?.trim() || 'All Nearby Kitchens';
  const cravings = session.preferences?.cravings || ['Desi Meals', 'Pure Veg'];

  const savedWalletPkr = useMemo(() => {
    const baseWalletSaved = 4200;
    const sessionSavings = reservations.reduce((acc, r) => {
      const meal = meals.find((m) => m.id === r.mealId);
      const orig = r.originalTotalPrice ?? (meal ? meal.originalPrice * r.quantity : r.totalPrice * 2.5);
      return acc + Math.max(0, Math.round(orig - r.totalPrice));
    }, 0);
    return baseWalletSaved + sessionSavings;
  }, [reservations, meals]);

  const totalMealsSavedCount = 12 + reservations.reduce((acc, r) => acc + r.quantity, 0);

  const trimmedLocation = locationText.trim();
  const isGenericLocation =
    !trimmedLocation ||
    trimmedLocation.toLowerCase() === 'current area' ||
    trimmedLocation.toLowerCase().startsWith('near me');

  const literalLocationMatches = useMemo(() => {
    if (isGenericLocation) return meals;
    const loc = trimmedLocation.toLowerCase();
    return meals.filter(
      (m) =>
        m.neighborhood.toLowerCase().includes(loc) ||
        AREA_LABELS[m.area].toLowerCase().includes(loc) ||
        m.vendorName.toLowerCase().includes(loc)
    );
  }, [meals, trimmedLocation, isGenericLocation]);

  const usingBroadLocationMatch = !isGenericLocation && literalLocationMatches.length === 0;

  const filteredExploreMeals = useMemo(() => {
    const locationPool = isGenericLocation || usingBroadLocationMatch ? meals : literalLocationMatches;
    const q = searchQuery.trim().toLowerCase();
    const list = locationPool.filter((meal) => {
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
  }, [meals, literalLocationMatches, isGenericLocation, usingBroadLocationMatch, categoryFilter, searchQuery, sortBy]);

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
        body: `Samosa & Kulhad Chai Combo dropped to ${formatMoney(90, currency)} (68% off) near North Campus Gate.`,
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
  }, [reservations, currency]);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationText('Current Area');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      () => {
        setLocating(false);
        setLocationText('Current Area (GPS)');
      },
      () => {
        setLocating(false);
        setLocationText('Current Area');
      },
      { timeout: 3500 }
    );
  };

  const unreadCount = notifications.filter((n) => !readNotifIds.includes(n.id)).length;

  const openMealDetails = (meal: SurplusMeal) => {
    setSelectedMealId(meal.id);
    setActiveConfirmation(null);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleClaimFromDetail = (meal: SurplusMeal, qty: number) => {
    if (meal.platesLeft <= 0) return;
    const safeQty = Math.min(qty, meal.platesLeft);
    const newReservation = onReserveMeal(meal, safeQty);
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
      badge: activeBookings.length > 0 ? activeBookings.length : undefined,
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
        <div className="flex flex-col gap-2 rounded-[16px] border-2 border-[#214B38] bg-[#F4EFDF] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold tracking-wide text-[#002B74] uppercase">
              Your Impact
            </span>
            <div
              role="group"
              aria-label="Currency selector"
              className="inline-flex rounded-full border border-[#214B38] bg-white p-0.5 text-[10px] font-extrabold"
            >
              {(['PKR', 'USD'] as CurrencyCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setCurrency(code)}
                  className={`rounded-full px-2 py-0.5 transition-colors ${
                    currency === code ? 'bg-[#214B38] text-[#E3FF78]' : 'text-[#214B38]'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
          </div>
          <p className="font-display text-lg font-extrabold text-[#214B38] tabular-nums">
            {totalMealsSavedCount} Meals Saved
          </p>
          <p className="text-xs font-medium text-[#49473B] tabular-nums">
            {formatMoney(savedWalletPkr, currency)} kept in your wallet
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
              {formatMoney(meal.replatePrice, currency, { showFreeLabel: true })}
            </span>
            <span className="text-sm text-[#49473B] line-through">
              {formatMoney(meal.originalPrice, currency)}
            </span>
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
              Passes ({activeBookings.length})
            </button>
          </div>
        )}

        {activeConfirmation ? (
          <BookingConfirmationView
            reservation={activeConfirmation}
            meal={meals.find((m) => m.id === activeConfirmation.mealId)}
            currency={currency}
            secondsLeft={secondsLeft}
            isLoggedIn
            onBackToDeals={() => {
              setActiveConfirmation(null);
              handleTabChange('explore');
            }}
            onGetDirections={() => {
              setFocusedVendorForMap(activeConfirmation.vendorName);
              setActiveConfirmation(null);
              setActiveTab('map');
            }}
            onViewBookings={() => {
              setActiveConfirmation(null);
              setActiveTab('bookings');
            }}
            onBackToLanding={onBackToLanding}
          />
        ) : selectedMeal ? (
          <FoodDetailsView
            meal={selectedMeal}
            currency={currency}
            isFavorite={favoriteIds.includes(selectedMeal.id)}
            secondsLeft={secondsLeft}
            onBack={() => setSelectedMealId(null)}
            onToggleFavorite={onToggleFavorite}
            onClaim={handleClaimFromDetail}
          />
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
                {activeBookings.length > 0 && (
                  <section className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border-2 border-[#214B38] bg-[#E3FF78] p-5">
                    <div>
                      <span className="text-[11px] font-bold tracking-wide text-[#214B38] uppercase">
                        ACTIVE PICKUP PASS READY
                      </span>
                      <h2 className="font-display text-lg font-extrabold text-[#214B38]">
                        Code {activeBookings[0].code} — {activeBookings[0].quantity} ×{' '}
                        {activeBookings[0].dishName}
                      </h2>
                      <p className="text-xs font-medium text-[#214B38]">
                        {activeBookings[0].vendorName} • {activeBookings[0].pickupWindow}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveConfirmation(activeBookings[0])}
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
                      {activeBookings.length}
                    </p>
                    <p className="mt-0.5 text-xs text-[#49473B]">
                      {activeBookings.length > 0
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
                      Across active nearby kitchens
                    </p>
                  </div>
                  <div className="rounded-[16px] border-2 border-[#214B38] bg-white p-5">
                    <span className="text-xs font-bold text-[#002B74] uppercase">
                      Money Kept in Wallet
                    </span>
                    <p className="mt-1 font-archivo text-3xl text-[#214B38] tabular-nums">
                      {formatMoney(savedWalletPkr, currency)}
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
                    Search any location, filter by kitchen type, or switch between PKR and USD.
                  </p>
                </div>

                <section className="flex flex-col gap-4 rounded-[20px] border-2 border-[#214B38] bg-white p-4">
                  <div className="flex flex-col items-stretch gap-3 lg:flex-row lg:items-center">
                    <div className="relative flex flex-1 items-center rounded-full border-2 border-[#214B38] bg-[#F4EFDF] pr-2">
                      <MapPin className="pointer-events-none ml-3.5 h-4 w-4 shrink-0 text-[#002B74]" />
                      <input
                        type="text"
                        aria-label="Location finder"
                        value={locationText}
                        onChange={(e) => setLocationText(e.target.value)}
                        placeholder="Search any city, area, or campus..."
                        className="w-full min-w-0 bg-transparent px-2.5 py-2 text-sm font-medium text-[#214B38] placeholder:text-[#49473B] focus:outline-none"
                      />
                      {locationText && (
                        <button
                          type="button"
                          onClick={() => setLocationText('')}
                          aria-label="Clear location filter"
                          className="mr-1 rounded-full p-1 text-[#49473B] hover:bg-white hover:text-[#214B38]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleUseCurrentLocation}
                        disabled={locating}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#214B38] bg-white px-2.5 py-1 text-[11px] font-bold text-[#214B38] whitespace-nowrap hover:bg-[#E3FF78]"
                      >
                        <Navigation className="h-3 w-3" />
                        <span>{locating ? 'Locating...' : 'Near Me'}</span>
                      </button>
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

                    <div className="flex flex-wrap items-center gap-2">
                      <div
                        role="group"
                        aria-label="Display currency"
                        className="inline-flex shrink-0 items-center rounded-full border-2 border-[#214B38] bg-[#F4EFDF] p-0.5"
                      >
                        {(['PKR', 'USD'] as CurrencyCode[]).map((code) => (
                          <button
                            key={code}
                            type="button"
                            onClick={() => setCurrency(code)}
                            className={`rounded-full px-3 py-1 text-xs font-extrabold whitespace-nowrap transition-colors ${
                              currency === code
                                ? 'bg-[#214B38] text-[#E3FF78]'
                                : 'text-[#214B38] hover:bg-white'
                            }`}
                          >
                            {code}
                          </button>
                        ))}
                      </div>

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
                  </div>

                  {usingBroadLocationMatch && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#3567D6]/40 bg-[#EEF0FF] px-3.5 py-2 text-xs text-[#002B74]">
                      <span>
                        Showing live RePlate partner kitchens serving near{' '}
                        <strong>&ldquo;{trimmedLocation}&rdquo;</strong>.
                      </span>
                      <button
                        type="button"
                        onClick={() => setLocationText('')}
                        className="font-bold underline"
                      >
                        Show all locations
                      </button>
                    </div>
                  )}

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
                        setLocationText('');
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

            {/* TAB: MAP & DISTANCE CALCULATOR */}
            {activeTab === 'map' && (
              <>
                <header className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#214B38] pb-4">
                  <div>
                    <span className="inline-flex items-center rounded-full border border-[#3567D6] bg-white px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-[#3567D6] uppercase">
                      LIVE DISTANCE &amp; ETA
                    </span>
                    <h1 className="mt-1 font-archivo text-2xl leading-none text-[#214B38] uppercase sm:text-3xl">
                      MAP &amp; DISTANCE CALCULATOR
                    </h1>
                  </div>

                  {/* Travel Mode Selector */}
                  <div
                    role="group"
                    aria-label="Travel mode"
                    className="inline-flex gap-1 rounded-full border-2 border-[#214B38] bg-white p-1"
                  >
                    {(
                      [
                        { id: 'walk', label: 'Walk' },
                        { id: 'cycle', label: 'Cycle' },
                        { id: 'ride', label: 'Scooter' },
                      ] as const
                    ).map((mode) => {
                      const active = travelMode === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => setTravelMode(mode.id)}
                          aria-pressed={active}
                          className={`rounded-full px-4 py-1 text-xs font-bold transition-colors ${
                            active
                              ? 'bg-[#214B38] text-white'
                              : 'text-[#214B38] hover:bg-[#F4EFDF]'
                          }`}
                        >
                          {mode.label}
                        </button>
                      );
                    })}
                  </div>
                </header>

                <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
                  {/* Left Controls & Live Distance List */}
                  <section
                    aria-label="Origin and distance list"
                    className="flex flex-col gap-4 lg:col-span-5"
                  >
                    {/* Origin & Radius Box */}
                    <div className="flex flex-col gap-3 rounded-[16px] border-2 border-[#214B38] bg-white p-4">
                      <label className="flex flex-col gap-1">
                        <span className="text-[11px] font-bold text-[#214B38] uppercase">
                          Starting Point (or click map)
                        </span>
                        <select
                          value={originPreset}
                          onChange={(e) => {
                            const val = e.target.value;
                            setOriginPreset(val);
                            const [px, py] = val.split(',').map(Number);
                            if (Number.isFinite(px) && Number.isFinite(py)) {
                              setMapOrigin({ x: px, y: py });
                            }
                          }}
                          className="w-full rounded-[12px] border-2 border-[#214B38] bg-[#F4EFDF] px-3.5 py-2 text-sm font-bold text-[#214B38] focus:border-[#3567D6] focus:outline-none"
                        >
                          <option value="50,52">{areaZone} (Center)</option>
                          <option value="24,26">Campus Gate / Hostels</option>
                          <option value="65,34">City Center Plaza</option>
                          <option value="78,74">Market Square</option>
                          <option value="custom">Custom Map Pin ({Math.round(mapOrigin.x)}%, {Math.round(mapOrigin.y)}%)</option>
                        </select>
                      </label>

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xs font-bold text-[#214B38]">Max Radius</span>
                        <span className="text-xs font-bold text-[#3567D6] tabular-nums">
                          {radiusKm.toFixed(2).replace(/\.00$/, '')} km
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0.5"
                        max="2.5"
                        step="0.25"
                        value={radiusKm}
                        aria-label="Maximum distance radius in kilometers"
                        onChange={(e) => setRadiusKm(Number(e.target.value))}
                        className="w-full accent-[#214B38]"
                      />
                    </div>

                    {/* Selected Route Lime Card */}
                    {mapVendors[selectedMapVendorIdx] && (
                      <div className="flex items-center justify-between gap-3 rounded-[16px] border-2 border-[#214B38] bg-[#E3FF78] p-4">
                        <div className="min-w-0">
                          <span className="text-[11px] font-bold tracking-wide text-[#214B38] uppercase">
                            Selected Route
                          </span>
                          <h2 className="truncate font-display text-base font-extrabold text-[#214B38]">
                            {mapVendors[selectedMapVendorIdx].name}
                          </h2>
                          <p className="text-xs font-bold text-[#214B38] tabular-nums">
                            {mapVendors[selectedMapVendorIdx].km.toFixed(2)} km •{' '}
                            {mapVendors[selectedMapVendorIdx].mins} min{' '}
                            {mapVendors[selectedMapVendorIdx].modeName}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => openMealDetails(mapVendors[selectedMapVendorIdx].meal)}
                          className="shrink-0 rounded-full bg-[#214B38] px-4 py-2 text-xs font-bold text-white hover:opacity-95"
                        >
                          Claim {formatMoney(mapVendors[selectedMapVendorIdx].price, currency, { showFreeLabel: true })} →
                        </button>
                      </div>
                    )}

                    {/* Vendor Distance Cards */}
                    <div className="flex flex-col gap-2.5">
                      {mapVendors.map((v, idx) => {
                        const selected = idx === selectedMapVendorIdx;
                        const inRange = v.km <= radiusKm;
                        return (
                          <button
                            key={v.mealId}
                            type="button"
                            onClick={() => setSelectedMapVendorIdx(idx)}
                            className={`flex items-center justify-between gap-3 rounded-[16px] border-2 border-[#214B38] p-3.5 text-left transition-colors ${
                              selected
                                ? 'bg-[#FAFFE3]'
                                : inRange
                                ? 'bg-white hover:bg-[#FAF7EE]'
                                : 'bg-white/75 opacity-65 hover:opacity-100'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="truncate font-display text-sm font-extrabold text-[#214B38]">
                                {v.name}
                              </p>
                              <p className="truncate text-xs text-[#49473B]">
                                {v.subtitle} • {formatMoney(v.price, currency, { showFreeLabel: true })}
                                {!inRange && ' (Outside radius)'}
                              </p>
                            </div>
                            <span className="shrink-0 rounded-full border border-[#214B38] bg-white px-3 py-0.5 text-xs font-bold text-[#214B38] tabular-nums">
                              {v.km.toFixed(2)} km
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Right Interactive Map Canvas with Dotted Route & Distance Pill */}
                  <section
                    aria-label="Interactive distance map"
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const nx = Math.min(
                        92,
                        Math.max(8, ((e.clientX - rect.left) / rect.width) * 100)
                      );
                      const ny = Math.min(
                        90,
                        Math.max(10, ((e.clientY - rect.top) / rect.height) * 100)
                      );
                      setMapOrigin({ x: nx, y: ny });
                      setOriginPreset('custom');
                    }}
                    className="bg-explore-grid relative flex min-h-[440px] cursor-crosshair flex-col justify-between overflow-hidden rounded-[20px] border-2 border-[#214B38] bg-white p-5 lg:col-span-7"
                  >
                    <div className="pointer-events-none z-10 flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full border-2 border-[#214B38] bg-white px-3.5 py-1 text-xs font-bold text-[#214B38]">
                        Click anywhere on map to move origin
                      </span>
                      {mapVendors[selectedMapVendorIdx] && (
                        <span className="rounded-full border-2 border-[#214B38] bg-[#3567D6] px-3.5 py-1 text-xs font-bold text-white tabular-nums">
                          {mapVendors[selectedMapVendorIdx].km.toFixed(2)} km •{' '}
                          {mapVendors[selectedMapVendorIdx].mins} min{' '}
                          {mapVendors[selectedMapVendorIdx].modeName}
                        </span>
                      )}
                    </div>

                    {/* SVG Dotted Route & Radius Overlay */}
                    <svg
                      viewBox="0 0 100 100"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute inset-0 h-full w-full"
                    >
                      <circle
                        cx={mapOrigin.x}
                        cy={mapOrigin.y}
                        r={radiusKm * 21}
                        fill="rgba(227, 255, 120, 0.22)"
                        stroke="#214B38"
                        strokeWidth="0.45"
                        strokeDasharray="1.5 1.5"
                      />
                      {mapVendors[selectedMapVendorIdx] && (
                        <line
                          x1={mapOrigin.x}
                          y1={mapOrigin.y}
                          x2={mapVendors[selectedMapVendorIdx].x}
                          y2={mapVendors[selectedMapVendorIdx].y}
                          stroke="#3567D6"
                          strokeWidth="0.9"
                          strokeDasharray="2 2"
                          strokeLinecap="round"
                        />
                      )}
                    </svg>

                    {/* Pins Layer */}
                    <div className="relative my-4 flex-1">
                      <div
                        style={{ left: `${mapOrigin.x}%`, top: `${mapOrigin.y}%` }}
                        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#214B38] bg-[#3567D6] px-3 py-0.5 text-xs font-bold text-white shadow-sm"
                      >
                        You
                      </div>

                      {mapVendors.map((v, idx) => {
                        const selected = idx === selectedMapVendorIdx;
                        return (
                          <button
                            key={v.mealId}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedMapVendorIdx(idx);
                            }}
                            style={{ left: `${v.x}%`, top: `${v.y}%` }}
                            className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#214B38] px-3 py-1 text-xs font-bold whitespace-nowrap tabular-nums transition-transform hover:scale-105 ${
                              v.pinClass
                            } ${selected ? 'ring-3 ring-[#3567D6]' : ''}`}
                          >
                            {v.shortPin} • {formatMoney(v.price, currency, { showFreeLabel: true })}
                          </button>
                        );
                      })}
                    </div>

                    <div className="pointer-events-none z-10 flex items-center justify-between">
                      <span className="rounded-full border border-[#214B38] bg-white px-3 py-0.5 text-xs text-[#49473B]">
                        OpenStreetMap • Straight-line &amp; walking ETA
                      </span>
                    </div>
                  </section>
                </div>
              </>
            )}

            {/* TAB: MY BOOKINGS (ACTIVE / PAST) */}
            {activeTab === 'bookings' && (
              <>
                <header className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#214B38] pb-4">
                  <div>
                    <span className="inline-flex items-center rounded-full border border-[#3567D6] bg-white px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-[#3567D6] uppercase">
                      PICKUP PASSES
                    </span>
                    <h1 className="mt-1 font-archivo text-2xl leading-none text-[#214B38] uppercase sm:text-3xl">
                      MY BOOKINGS
                    </h1>
                  </div>

                  <div
                    role="tablist"
                    aria-label="Booking status filter"
                    className="inline-flex gap-1 rounded-full border-2 border-[#214B38] bg-white p-1"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={bookingsSubTab === 'active'}
                      onClick={() => setBookingsSubTab('active')}
                      className={`rounded-full px-4 py-1.5 text-xs font-bold tabular-nums transition-colors ${
                        bookingsSubTab === 'active'
                          ? 'bg-[#214B38] text-white'
                          : 'text-[#214B38] hover:bg-[#F4EFDF]'
                      }`}
                    >
                      Active ({activeBookings.length})
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={bookingsSubTab === 'past'}
                      onClick={() => setBookingsSubTab('past')}
                      className={`rounded-full px-4 py-1.5 text-xs font-bold tabular-nums transition-colors ${
                        bookingsSubTab === 'past'
                          ? 'bg-[#214B38] text-white'
                          : 'text-[#214B38] hover:bg-[#F4EFDF]'
                      }`}
                    >
                      Past ({pastBookings.length})
                    </button>
                  </div>
                </header>

                {bookingsSubTab === 'active' ? (
                  <section role="tabpanel" className="flex flex-col gap-5">
                    {activeBookings.length === 0 ? (
                      <div className="rounded-[20px] border-2 border-[#214B38] bg-white p-10 text-center">
                        <p className="font-display text-xl font-extrabold text-[#214B38]">
                          No active pickup passes right now
                        </p>
                        <p className="mt-1 text-sm text-[#49473B]">
                          Reserve any nearby surplus meal from Explore Food to get a 4-digit pickup
                          code.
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
                      activeBookings.map((res) => {
                        const mealRef = meals.find((m) => m.id === res.mealId);
                        const pinFour = res.code.replace(/[^0-9]/g, '').padStart(4, '0');
                        const hrs = Math.floor(secondsLeft / 3600);
                        const mins = Math.floor((secondsLeft % 3600) / 60);
                        return (
                          <article
                            key={res.id}
                            className="overflow-hidden rounded-[22px] border-2 border-[#214B38] bg-white"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#214B38] bg-[#E3FF78] px-5 py-2.5">
                              <span className="text-xs font-bold tracking-wide text-[#214B38] uppercase">
                                READY FOR COLLECTION
                              </span>
                              <span className="text-xs font-bold text-[#214B38] tabular-nums">
                                Expires in {String(hrs).padStart(2, '0')}h{' '}
                                {String(mins).padStart(2, '0')}m
                              </span>
                            </div>

                            <div className="flex flex-col justify-between gap-6 p-5 sm:flex-row sm:items-center sm:p-6">
                              <div className="flex items-center gap-4">
                                <img
                                  src={res.imageUrl || mealRef?.imageUrl}
                                  alt={res.dishName}
                                  referrerPolicy="no-referrer"
                                  className="h-24 w-24 shrink-0 rounded-[14px] border-2 border-[#214B38] object-cover"
                                />
                                <div className="flex flex-col gap-1">
                                  <h2 className="font-display text-lg font-extrabold text-[#214B38]">
                                    {res.dishName} (x{res.quantity})
                                  </h2>
                                  <p className="text-sm text-[#49473B]">
                                    {res.vendorName} • {mealRef?.distanceKm ?? 0.3} km away
                                  </p>
                                  <p className="text-xs font-bold text-[#3567D6] tabular-nums">
                                    {res.pickupWindow} • {formatMoney(res.totalPrice, currency, { showFreeLabel: true })}
                                  </p>
                                  <div className="mt-1.5 flex flex-wrap gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setActiveConfirmation(res)}
                                      className="rounded-full border border-[#214B38] bg-[#F4EFDF] px-3.5 py-1 text-xs font-bold text-[#214B38] hover:bg-[#E3FF78]"
                                    >
                                      View Full Pass
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onCancelReservation(res.id)}
                                      aria-label={`Release reservation ${pinFour}`}
                                      className="inline-flex items-center gap-1 rounded-full border border-[#CBC6B7] bg-white px-3 py-1 text-xs font-bold text-[#49473B] hover:border-[#99452C] hover:bg-[#FFEDE8] hover:text-[#99452C]"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                      <span>Release</span>
                                    </button>
                                  </div>
                                </div>
                              </div>

                              <div className="shrink-0 rounded-[20px] border-2 border-dashed border-[#214B38] bg-[#F4EFDF] px-7 py-4 text-center">
                                <span className="text-[11px] font-bold tracking-wide text-[#002B74] uppercase">
                                  PICKUP CODE
                                </span>
                                <p className="mt-0.5 font-archivo text-4xl leading-none text-[#214B38] tabular-nums">
                                  {pinFour}
                                </p>
                              </div>
                            </div>
                          </article>
                        );
                      })
                    )}

                    <div className="flex items-start gap-3 rounded-[16px] border border-[#3567D6] bg-[#EEF0FF] p-4">
                      <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#3567D6]" />
                      <p className="text-sm text-[#002B74]">
                        Please collect your meal before 9:30 PM. Uncollected no-shows trigger a
                        24-hour reservation cooldown so surplus food isn&apos;t wasted.
                      </p>
                    </div>
                  </section>
                ) : (
                  <section role="tabpanel" className="flex flex-col gap-4">
                    {pastBookings.length === 0 ? (
                      <div className="rounded-[20px] border-2 border-[#214B38] bg-white p-10 text-center">
                        <p className="font-display text-lg font-extrabold text-[#214B38]">
                          No past pickups yet
                        </p>
                      </div>
                    ) : (
                      pastBookings.map((res) => {
                        const givenRating = ratedMeals[res.id] || res.ratingGiven;
                        const mealRef = meals.find((m) => m.id === res.mealId);
                        return (
                          <article
                            key={res.id}
                            className="flex flex-col gap-3 rounded-[16px] border-2 border-[#214B38] bg-white p-4 sm:p-5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-4">
                              <div className="flex items-center gap-4">
                                <img
                                  src={res.imageUrl || mealRef?.imageUrl}
                                  alt={res.dishName}
                                  referrerPolicy="no-referrer"
                                  className="h-16 w-16 shrink-0 rounded-[8px] border border-[#214B38] object-cover"
                                />
                                <div>
                                  <h2 className="font-display text-base font-extrabold text-[#214B38]">
                                    {res.dishName}
                                  </h2>
                                  <p className="text-xs text-[#49473B] sm:text-sm">
                                    {res.vendorName} • {res.collectedDateLabel || 'Collected'}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-2.5">
                                <span className="rounded-full border border-[#214B38] bg-[#E3FF78] px-3 py-0.5 text-xs font-bold text-[#214B38]">
                                  Collected
                                </span>
                                {givenRating ? (
                                  <span className="inline-flex items-center gap-1 rounded-full border border-[#214B38] bg-[#FAFFE3] px-3 py-1 text-xs font-bold text-[#214B38]">
                                    <Star className="h-3.5 w-3.5 fill-[#214B38]" />
                                    {givenRating}/5 Rated
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setRatingOpenId(ratingOpenId === res.id ? null : res.id)
                                    }
                                    className="rounded-full border border-[#214B38] bg-white px-4 py-1 text-xs font-bold text-[#214B38] hover:bg-[#F4EFDF]"
                                  >
                                    Rate Meal
                                  </button>
                                )}
                              </div>
                            </div>

                            {ratingOpenId === res.id && !givenRating && (
                              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#214B38] bg-[#FAF7EE] px-4 py-2.5">
                                <span className="text-xs font-bold text-[#214B38]">
                                  How was this surplus batch?
                                </span>
                                <div className="flex items-center gap-1.5">
                                  {[1, 2, 3, 4, 5].map((star) => (
                                    <button
                                      key={star}
                                      type="button"
                                      onClick={() => {
                                        setRatedMeals((prev) => ({ ...prev, [res.id]: star }));
                                        setRatingOpenId(null);
                                      }}
                                      aria-label={`Rate ${star} out of 5 stars`}
                                      className="rounded-full border border-[#214B38] bg-white px-2.5 py-1 text-xs font-bold text-[#214B38] hover:bg-[#E3FF78]"
                                    >
                                      {star} ★
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}
                          </article>
                        );
                      })
                    )}
                  </section>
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

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="rounded-[12px] border border-[#214B38] bg-[#F4EFDF] p-3.5">
                        <p className="text-[11px] font-bold text-[#002B74] uppercase">
                          Saved Location
                        </p>
                        <p className="mt-1 text-sm font-bold text-[#214B38]">{areaZone}</p>
                      </div>
                      <div className="rounded-[12px] border border-[#214B38] bg-[#F4EFDF] p-3.5">
                        <p className="text-[11px] font-bold text-[#002B74] uppercase">
                          Campus / Landmark
                        </p>
                        <p className="mt-1 text-sm font-bold text-[#214B38]">{universityShort}</p>
                      </div>
                      <div className="rounded-[12px] border border-[#214B38] bg-[#F4EFDF] p-3.5">
                        <p className="text-[11px] font-bold text-[#002B74] uppercase">
                          Display Currency
                        </p>
                        <div className="mt-1 inline-flex rounded-full border border-[#214B38] bg-white p-0.5 text-xs font-extrabold">
                          {(['PKR', 'USD'] as CurrencyCode[]).map((code) => (
                            <button
                              key={code}
                              type="button"
                              onClick={() => setCurrency(code)}
                              className={`rounded-full px-3 py-0.5 transition-colors ${
                                currency === code ? 'bg-[#214B38] text-[#E3FF78]' : 'text-[#214B38]'
                              }`}
                            >
                              {code}
                            </button>
                          ))}
                        </div>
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
