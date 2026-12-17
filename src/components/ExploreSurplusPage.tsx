import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpDown,
  Clock,
  LocateFixed,
  MapPin,
  Search,
  Ticket,
  Trash2,
  X,
} from 'lucide-react';
import {
  AREA_LABELS,
  CurrencyCode,
  FoodCategory,
  formatMoney,
  Reservation,
  SurplusMeal,
} from '../data/surplusMeals';
import { UserSession } from './LoginModal';
import { BookingConfirmationView, FoodDetailsView } from './MealFlowViews';

interface ExploreSurplusPageProps {
  meals: SurplusMeal[];
  reservations: Reservation[];
  favoriteIds: string[];
  initialSearch?: string;
  locationQuery?: string;
  onChangeLocationQuery?: (next: string) => void;
  currency?: CurrencyCode;
  onChangeCurrency?: (next: CurrencyCode) => void;
  session: UserSession | null;
  onBackToLanding: () => void;
  onOpenLogin: () => void;
  onOpenSignUp?: () => void;
  onOpenDashboard?: (tab?: 'home' | 'map' | 'bookings') => void;
  onOpenVendorModal: () => void;
  onToggleFavorite: (mealId: string) => void;
  onReserveMeal: (meal: SurplusMeal, quantity: number) => Reservation;
  onCancelReservation: (reservationId: string) => void;
}

type CategoryFilter = 'all' | FoodCategory;
type SortOption = 'nearest' | 'price-low' | 'discount';

const CATEGORY_TABS: Array<{ id: CategoryFilter; label: string; mobileLabel: string }> = [
  { id: 'all', label: 'All Meals', mobileLabel: 'All' },
  { id: 'mess', label: 'Hostel Mess', mobileLabel: 'Mess' },
  { id: 'bakery', label: 'Bakery', mobileLabel: 'Bakery' },
  { id: 'restaurants', label: 'Restaurants', mobileLabel: 'Restaurants' },
  { id: 'cafe', label: 'Café & Snacks', mobileLabel: 'Café' },
  { id: 'desserts', label: 'Desserts', mobileLabel: 'Desserts' },
];

export const ExploreSurplusPage: React.FC<ExploreSurplusPageProps> = ({
  meals,
  reservations,
  favoriteIds,
  initialSearch = '',
  locationQuery: controlledLocation,
  onChangeLocationQuery,
  currency: controlledCurrency,
  onChangeCurrency,
  session,
  onBackToLanding,
  onOpenLogin,
  onOpenSignUp,
  onOpenDashboard,
  onOpenVendorModal,
  onToggleFavorite,
  onReserveMeal,
  onCancelReservation,
}) => {
  const [localLocation, setLocalLocation] = useState(controlledLocation ?? '');
  const [localCurrency, setLocalCurrency] = useState<CurrencyCode>(controlledCurrency ?? 'PKR');
  const [locating, setLocating] = useState(false);

  const locationText = controlledLocation !== undefined ? controlledLocation : localLocation;
  const setLocationText = (next: string) => {
    setLocalLocation(next);
    onChangeLocationQuery?.(next);
  };

  const currency: CurrencyCode = controlledCurrency ?? localCurrency;
  const setCurrency = (next: CurrencyCode) => {
    setLocalCurrency(next);
    onChangeCurrency?.(next);
  };

  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [sortBy, setSortBy] = useState<SortOption>('nearest');
  const [selectedMealId, setSelectedMealId] = useState<string | null>(null);
  const [confirmedPass, setConfirmedPass] = useState<Reservation | null>(null);
  const [passesModalOpen, setPassesModalOpen] = useState(false);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(4722);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 60 ? prev - 1 : 4722));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  React.useEffect(() => {
    setSearchQuery(initialSearch);
  }, [initialSearch]);

  const getDiscountPct = (meal: SurplusMeal) =>
    Math.round(((meal.originalPrice - meal.replatePrice) / meal.originalPrice) * 100);

  const trimmedLocation = locationText.trim();
  const isGenericCurrentLocation =
    !trimmedLocation ||
    trimmedLocation.toLowerCase() === 'current area' ||
    trimmedLocation.toLowerCase().startsWith('near me');

  const literalLocationMatches = useMemo(() => {
    if (isGenericCurrentLocation) return meals;
    const loc = trimmedLocation.toLowerCase();
    return meals.filter(
      (m) =>
        m.neighborhood.toLowerCase().includes(loc) ||
        AREA_LABELS[m.area].toLowerCase().includes(loc) ||
        m.vendorName.toLowerCase().includes(loc)
    );
  }, [meals, trimmedLocation, isGenericCurrentLocation]);

  const usingBroadAreaMatch = !isGenericCurrentLocation && literalLocationMatches.length === 0;

  const areaScopedMeals = useMemo(() => {
    if (isGenericCurrentLocation || usingBroadAreaMatch) return meals;
    return literalLocationMatches;
  }, [meals, isGenericCurrentLocation, usingBroadAreaMatch, literalLocationMatches]);

  const liveMealsCount = useMemo(
    () => areaScopedMeals.filter((m) => m.platesLeft > 0).length,
    [areaScopedMeals]
  );

  const totalPortionsLeft = useMemo(
    () => areaScopedMeals.reduce((sum, m) => sum + Math.max(0, m.platesLeft), 0),
    [areaScopedMeals]
  );

  const filteredMeals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = areaScopedMeals.filter((meal) => {
      if (categoryFilter !== 'all' && meal.category !== categoryFilter) return false;
      if (q) {
        const matches =
          meal.dishName.toLowerCase().includes(q) ||
          meal.vendorName.toLowerCase().includes(q) ||
          meal.neighborhood.toLowerCase().includes(q) ||
          meal.dietLabel.toLowerCase().includes(q) ||
          meal.description.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price-low') return a.replatePrice - b.replatePrice;
      if (sortBy === 'discount') return getDiscountPct(b) - getDiscountPct(a);
      return a.distanceKm - b.distanceKm;
    });
  }, [areaScopedMeals, categoryFilter, searchQuery, sortBy]);

  const selectedMeal = useMemo(
    () => (selectedMealId ? meals.find((m) => m.id === selectedMealId) || null : null),
    [meals, selectedMealId]
  );

  const handleOpenMeal = (meal: SurplusMeal) => {
    setSelectedMealId(meal.id);
    setConfirmedPass(null);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleClaimPlate = (meal: SurplusMeal, qty: number) => {
    if (meal.platesLeft <= 0) return;
    const safeQty = Math.min(qty, meal.platesLeft);
    const pass = onReserveMeal(meal, safeQty);
    setConfirmedPass(pass);
    setSelectedMealId(null);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const resetAllFilters = () => {
    setLocationText('');
    setCategoryFilter('all');
    setSearchQuery('');
    setSortBy('nearest');
  };

  return (
    <div className="bg-explore-grid flex min-h-screen flex-col pb-20 text-[#214B38] md:pb-0">
      {/* Public Pre-Login Header */}
      <header className="sticky top-0 z-30 border-b-2 border-[#214B38] bg-[#3567D6] text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 md:px-8 md:py-4">
          <div className="flex items-center gap-4 lg:gap-6">
            <button
              type="button"
              onClick={onBackToLanding}
              className="flex items-center gap-2 text-left focus-visible:outline-2 focus-visible:outline-[#E3FF78]"
            >
              <span className="font-archivo text-xl tracking-tight text-white sm:text-2xl">
                replate
              </span>
              <span className="rounded-full border border-[#214B38] bg-[#E3FF78] px-2 py-0.5 text-[11px] font-bold tracking-wide text-[#214B38] uppercase">
                OPEN
              </span>
            </button>

            <nav aria-label="Explore navigation" className="hidden items-center gap-4 md:flex">
              <button
                type="button"
                onClick={onBackToLanding}
                className="inline-flex items-center gap-1 text-xs font-bold text-white/95 whitespace-nowrap hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Home
              </button>
              <span
                aria-current="page"
                className="rounded-full border border-[#214B38] bg-[#E3FF78] px-3.5 py-1 text-xs font-bold text-[#214B38] whitespace-nowrap"
              >
                Explore Food
              </span>
              <button
                type="button"
                onClick={onOpenVendorModal}
                className="inline-flex items-center gap-1 text-xs font-bold text-white/95 whitespace-nowrap hover:underline"
              >
                For food partners ↗
              </button>
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {reservations.length > 0 && (
              <button
                type="button"
                onClick={() => setPassesModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#214B38] bg-[#EEF0FF] px-3 py-1.5 text-xs font-bold text-[#214B38] whitespace-nowrap transition-transform hover:-translate-y-0.5"
              >
                <Ticket className="h-3.5 w-3.5" />
                <span>Passes ({reservations.length})</span>
              </button>
            )}

            {session ? (
              <button
                type="button"
                onClick={() => (onOpenDashboard ? onOpenDashboard('home') : onOpenLogin())}
                className="rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-4 py-1.5 text-xs font-bold text-[#214B38] whitespace-nowrap transition-transform hover:-translate-y-0.5"
              >
                {session.name} · Dashboard
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="rounded-full border-2 border-[#214B38] bg-white px-3.5 py-1.5 text-xs font-bold text-[#214B38] whitespace-nowrap transition-transform hover:-translate-y-0.5 sm:px-4"
                >
                  Log in
                </button>
                <button
                  type="button"
                  onClick={onOpenSignUp || onOpenLogin}
                  className="rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-3.5 py-1.5 text-xs font-bold text-[#214B38] whitespace-nowrap transition-transform hover:-translate-y-0.5 sm:px-4"
                >
                  Sign up free
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content or Full-Page Meal Detail / Booking Confirmation */}
      {confirmedPass ? (
        <BookingConfirmationView
          reservation={confirmedPass}
          meal={meals.find((m) => m.id === confirmedPass.mealId)}
          secondsLeft={secondsLeft}
          isLoggedIn={Boolean(session)}
          currency={currency}
          onBackToDeals={() => setConfirmedPass(null)}
          onGetDirections={() => {
            if (session && onOpenDashboard) {
              setConfirmedPass(null);
              onOpenDashboard('map');
            }
          }}
          onViewBookings={() => {
            if (session && onOpenDashboard) {
              setConfirmedPass(null);
              onOpenDashboard('bookings');
            } else {
              setPassesModalOpen(true);
            }
          }}
          onBackToLanding={onBackToLanding}
          onOpenSignUp={onOpenSignUp || onOpenLogin}
        />
      ) : selectedMeal ? (
        <FoodDetailsView
          meal={selectedMeal}
          isFavorite={favoriteIds.includes(selectedMeal.id)}
          secondsLeft={secondsLeft}
          currency={currency}
          onBack={() => setSelectedMealId(null)}
          onToggleFavorite={onToggleFavorite}
          onClaim={handleClaimPlate}
        />
      ) : (
        <main id="catalog" className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 md:gap-8 md:px-8 md:py-8">
        {/* Hero / Title Banner */}
        <section
          aria-labelledby="explore-heading"
          className="grid grid-cols-1 items-end gap-5 lg:grid-cols-12 lg:gap-6"
        >
          <div className="flex flex-col gap-2.5 lg:col-span-8">
            <h1
              id="explore-heading"
              className="font-archivo text-[2rem] leading-[1.04] tracking-[-0.03em] text-[#214B38] uppercase sm:text-[2.75rem] lg:text-[3.25rem]"
              style={{ textWrap: 'balance' }}
            >
              EXPLORE ALL SURPLUS FOOD.
            </h1>
            <p className="max-w-prose text-sm leading-relaxed text-[#49473B] sm:text-base">
              Browse every live meal across nearby kitchens, bakeries, cafés, and hostel messes in{' '}
              {currency === 'PKR' ? 'PKR (Rs)' : 'USD ($)'} before signing in.
            </p>
          </div>

          {/* Live Count Callout Card */}
          <div className="flex flex-col gap-1 rounded-[20px] border-2 border-[#214B38] bg-[#E3FF78] p-5 sm:p-6 lg:col-span-4">
            <span className="truncate text-xs font-bold tracking-[0.3px] text-[#214B38] uppercase">
              LIVE TONIGHT • {trimmedLocation ? trimmedLocation.toUpperCase() : 'ALL LOCATIONS'}
            </span>
            <p className="font-archivo text-3xl leading-[1.08] tracking-tight text-[#214B38] tabular-nums sm:text-[2.5rem]">
              {liveMealsCount} MEALS
            </p>
            <p className="text-sm font-medium text-[#214B38] tabular-nums">
              {totalPortionsLeft} portions left • 50–70% off menu price
            </p>
          </div>
        </section>

        {/* Search, Location Finder, Currency & Category Filter Bar */}
        <section
          aria-label="Filter surplus food"
          className="flex flex-col gap-4 rounded-[20px] border-2 border-[#214B38] bg-white p-4"
        >
          <div className="flex flex-col items-stretch gap-3 lg:flex-row lg:items-center">
            {/* Open Location Finder Search Bar */}
            <div className="relative flex flex-1 items-center">
              <MapPin
                className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#3567D6]"
                aria-hidden="true"
              />
              <input
                id="location-finder"
                type="text"
                aria-label="Location finder search bar"
                value={locationText}
                onChange={(e) => setLocationText(e.target.value)}
                placeholder="Location finder (city, campus, area)..."
                className="w-full rounded-full border-2 border-[#214B38] bg-[#F4EFDF] py-2 pr-24 pl-10 text-sm font-semibold text-[#214B38] placeholder:font-normal placeholder:text-[#49473B] focus:border-[#3567D6] focus:bg-white focus:outline-none"
              />
              <div className="absolute right-2 flex items-center gap-1">
                {locationText && (
                  <button
                    type="button"
                    onClick={() => setLocationText('')}
                    aria-label="Clear location"
                    className="flex h-6 w-6 items-center justify-center rounded-full text-[#49473B] hover:bg-[#214B38]/10 hover:text-[#214B38]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  disabled={locating}
                  onClick={() => {
                    setLocating(true);
                    if (typeof navigator !== 'undefined' && navigator.geolocation) {
                      navigator.geolocation.getCurrentPosition(
                        (pos) => {
                          setLocationText(
                            `Near Me (${pos.coords.latitude.toFixed(2)}, ${pos.coords.longitude.toFixed(2)})`
                          );
                          setLocating(false);
                        },
                        () => {
                          setLocationText('Current Area');
                          setLocating(false);
                        },
                        { timeout: 3500 }
                      );
                    } else {
                      setLocationText('Current Area');
                      setLocating(false);
                    }
                  }}
                  title="Use my current location"
                  className="inline-flex items-center gap-1 rounded-full border border-[#214B38] bg-white px-2.5 py-1 text-[11px] font-bold text-[#214B38] hover:bg-[#E3FF78]"
                >
                  <LocateFixed className="h-3 w-3 text-[#3567D6]" />
                  <span>{locating ? '...' : 'Near Me'}</span>
                </button>
              </div>
            </div>

            {/* Dish Search Input */}
            <label className="relative flex flex-1 items-center">
              <span className="sr-only">Search all surplus meals</span>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#214B38]"
              />
              <input
                id="food-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dish, restaurant, or bakery..."
                className="w-full rounded-full border-2 border-[#214B38] bg-[#F4EFDF] py-2 pr-4 pl-10 text-sm text-[#214B38] placeholder:text-[#49473B] focus:border-[#3567D6] focus:bg-white focus:outline-none"
              />
            </label>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Currency Switcher: PKR (Default) | USD */}
              <div
                role="group"
                aria-label="Currency selector"
                className="inline-flex shrink-0 rounded-full border-2 border-[#214B38] bg-[#F4EFDF] p-0.5"
              >
                {(['PKR', 'USD'] as const).map((code) => {
                  const active = currency === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setCurrency(code)}
                      aria-pressed={active}
                      className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-extrabold transition-colors ${
                        active ? 'bg-[#3567D6] text-white' : 'text-[#214B38] hover:bg-white'
                      }`}
                    >
                      {code}
                    </button>
                  );
                })}
              </div>

              {/* Sort Select */}
              <div className="flex shrink-0 items-center gap-2 rounded-full border-2 border-[#214B38] bg-[#F4EFDF] px-4 py-2">
                <ArrowUpDown className="h-4 w-4 shrink-0 text-[#214B38]" aria-hidden="true" />
                <select
                  id="sort-select"
                  aria-label="Sort meals"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="cursor-pointer bg-transparent pr-1 text-xs font-bold text-[#214B38] focus:outline-none"
                >
                  <option value="nearest">Nearest First</option>
                  <option value="price-low">Lowest Price</option>
                  <option value="discount">Biggest Discount</option>
                </select>
              </div>
            </div>
          </div>

          {usingBroadAreaMatch && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#3567D6] bg-[#EEF0FF] px-3.5 py-2 text-xs font-bold text-[#002B74]">
              <span>
                Showing live RePlate partner kitchens serving near “{trimmedLocation}”.
              </span>
              <button
                type="button"
                onClick={() => setLocationText('')}
                className="underline hover:text-[#214B38]"
              >
                Clear location
              </button>
            </div>
          )}

          {/* Category Chips */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#CBC6B7] pt-3">
            <div
              className="flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:pb-0"
              role="group"
              aria-label="Food categories"
            >
              {CATEGORY_TABS.map((tab) => {
                const isActive = categoryFilter === tab.id;
                const countLabel = tab.id === 'all' ? ` (${meals.length})` : '';
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCategoryFilter(tab.id)}
                    aria-pressed={isActive}
                    className={`shrink-0 rounded-full px-4 py-1 text-xs font-bold whitespace-nowrap transition-colors ${
                      isActive
                        ? 'border-2 border-[#214B38] bg-[#214B38] text-white'
                        : 'border border-[#214B38] bg-[#F4EFDF] text-[#214B38] hover:bg-[#FAFFE3]'
                    }`}
                  >
                    <span className="hidden sm:inline">
                      {tab.label}
                      {countLabel}
                    </span>
                    <span className="sm:hidden">
                      {tab.mobileLabel}
                      {countLabel}
                    </span>
                  </button>
                );
              })}
            </div>
            <span className="text-xs font-bold text-[#49473B] tabular-nums">
              Showing {filteredMeals.length} of {meals.length} surplus meals
            </span>
          </div>
        </section>

        {/* Full Surplus Food Grid */}
        <section aria-label="All available surplus meals">
          {filteredMeals.length === 0 ? (
            <div className="rounded-[20px] border-2 border-[#214B38] bg-white p-10 text-center">
              <p className="font-archivo text-xl text-[#214B38] uppercase">
                NO SURPLUS PLATES MATCH THOSE FILTERS.
              </p>
              <p className="mt-2 text-sm text-[#49473B]">
                Try switching back to All Areas or clearing your search to view every live kitchen
                and hostel mess nearby.
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="mt-5 rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-6 py-2 text-xs font-bold text-[#214B38] transition-transform hover:-translate-y-0.5"
              >
                Show All Meals
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredMeals.map((meal) => {
                const discountPct = getDiscountPct(meal);
                const soldOut = meal.platesLeft <= 0;

                return (
                  <article
                    key={meal.id}
                    className="flex flex-col justify-between overflow-hidden rounded-[16px] border-2 border-[#214B38] bg-white transition-transform duration-150 hover:-translate-y-0.5"
                  >
                    <div>
                      <div className="relative h-48 overflow-hidden border-b-2 border-[#214B38] bg-[#EFEAD9]">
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
                            <span className="mt-1 text-xs text-[#49473B]">{meal.vendorName}</span>
                          </div>
                        )}
                        <span className="absolute top-3 left-3 rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-2.5 py-0.5 text-xs font-bold text-[#214B38] tabular-nums">
                          -{discountPct}% OFF
                        </span>
                        <span className="absolute top-3 right-3 rounded-full border border-[#214B38] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#214B38] tabular-nums">
                          {meal.distanceKm} km
                        </span>
                      </div>

                      <div className="flex flex-col gap-1 p-4">
                        <span className="text-[11px] font-bold tracking-[0.4px] text-[#002B74] uppercase">
                          {meal.dietLabel}
                        </span>
                        <h2 className="font-display text-base leading-snug font-extrabold text-[#214B38]">
                          {meal.dishName}
                        </h2>
                        <p className="text-sm text-[#49473B]">
                          {meal.vendorName} · {meal.neighborhood}
                        </p>
                        <div className="flex items-center gap-1.5 pt-1 text-xs font-bold text-[#214B38] tabular-nums">
                          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>
                            {meal.pickupWindow} •{' '}
                            {soldOut ? 'Sold out' : `${meal.platesLeft} left`}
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
                        onClick={() => handleOpenMeal(meal)}
                        className={`rounded-full border-2 border-[#214B38] px-4 py-1 text-xs font-bold transition-transform duration-150 hover:-translate-y-0.5 ${
                          soldOut
                            ? 'bg-[#EFEAD9] text-[#49473B]'
                            : 'bg-[#E3FF78] text-[#214B38]'
                        }`}
                      >
                        {soldOut ? 'Details' : 'View Meal →'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Bottom Pre-Login Conversion Strip */}
        <section className="flex flex-col items-start justify-between gap-5 rounded-[20px] border-2 border-[#214B38] bg-[#3567D6] p-6 text-white md:flex-row md:items-center md:p-8">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-bold tracking-[0.4px] text-[#E3FF78] uppercase">
              {session ? `SIGNED IN AS ${session.name.toUpperCase()}` : 'FOUND SOMETHING GOOD?'}
            </span>
            <h2 className="font-archivo text-2xl leading-tight tracking-tight text-white uppercase sm:text-[2.25rem]">
              {session ? 'READY TO CLAIM YOUR NEXT PLATE.' : 'LOG IN TO CLAIM YOUR PLATE.'}
            </h2>
            <p className="max-w-prose text-sm text-white/95">
              {session
                ? 'Select any surplus meal above to reserve your plate and unlock a 4-digit Pickup Code.'
                : 'Create a free student or diner account in 30 seconds to reserve any meal and receive your 4-digit Pickup Code.'}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {reservations.length > 0 && (
              <button
                type="button"
                onClick={() => setPassesModalOpen(true)}
                className="rounded-full border-2 border-[#214B38] bg-white px-5 py-2.5 text-sm font-bold text-[#214B38] transition-transform hover:-translate-y-0.5"
              >
                My Passes ({reservations.length})
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                session
                  ? onOpenDashboard
                    ? onOpenDashboard('home')
                    : onOpenVendorModal()
                  : (onOpenSignUp || onOpenLogin)()
              }
              className="rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-6 py-2.5 text-sm font-bold text-[#214B38] transition-transform hover:-translate-y-0.5"
            >
              {session ? 'Open My Dashboard ↗' : 'Log in / Sign up ↗'}
            </button>
          </div>
        </section>
        </main>
      )}

      {/* Footer */}
      {!selectedMeal && !confirmedPass && (
        <footer className="mt-auto border-t-2 border-[#214B38] bg-[#214B38] text-white">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-6 sm:flex-row sm:items-center sm:px-6 md:px-8">
            <div>
              <p className="font-archivo text-lg text-white">RePlate</p>
              <p className="text-xs text-white/85">Good food. A better next chapter.</p>
            </div>
            <div className="flex flex-wrap items-center gap-5 text-xs font-bold text-white">
              <button type="button" onClick={onBackToLanding} className="hover:underline">
                Landing
              </button>
              <button type="button" onClick={onOpenLogin} className="hover:underline">
                Student Login
              </button>
              <button type="button" onClick={onOpenVendorModal} className="hover:underline">
                Food Partners
              </button>
              <span className="font-normal text-white/75">© 2026 RePlate</span>
            </div>
          </div>
        </footer>
      )}

      {/* Mobile Sticky Bottom Pre-Login CTA Dock */}
      {!selectedMeal && !confirmedPass && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t-2 border-[#214B38] bg-[#3567D6] px-4 py-2.5 text-white md:hidden">
          <div className="flex flex-col">
            <span className="text-[11px] font-bold tracking-[0.4px] text-[#E3FF78] uppercase">
              {reservations.length > 0 ? `${reservations.length} ACTIVE PASS` : 'READY TO CLAIM?'}
            </span>
            <span className="text-xs text-white">
              {reservations.length > 0
                ? 'Tap to view your Pickup Code'
                : 'Log in to reserve & get Pickup Code'}
            </span>
          </div>
          {reservations.length > 0 ? (
            <button
              type="button"
              onClick={() => setPassesModalOpen(true)}
              className="shrink-0 rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-4 py-1.5 text-xs font-bold text-[#214B38]"
            >
              Passes ({reservations.length})
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="shrink-0 rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-4 py-1.5 text-xs font-bold text-[#214B38]"
            >
              Log in ↗
            </button>
          )}
        </div>
      )}

      {/* Active Pickup Passes Modal */}
      {passesModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#214B38]/65 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="passes-modal-title"
        >
          <div className="relative max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-[20px] border-2 border-[#214B38] bg-[#F4EFDF] shadow-2xl">
            <div className="flex items-center justify-between border-b-2 border-[#214B38] bg-[#3567D6] px-6 py-4 text-white">
              <div>
                <p className="text-[11px] font-bold text-[#E3FF78] uppercase">Active Pickup Codes</p>
                <h2 id="passes-modal-title" className="font-archivo text-xl uppercase">
                  MY RESERVED PLATES ({reservations.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPassesModalOpen(false)}
                aria-label="Close passes dialog"
                className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#214B38] bg-white text-[#214B38]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 p-6">
              {reservations.length === 0 ? (
                <div className="rounded-2xl border-2 border-[#214B38] bg-white p-6 text-center">
                  <p className="font-display text-base font-extrabold text-[#214B38]">
                    No active pickup passes yet
                  </p>
                  <p className="mt-1 text-xs text-[#49473B]">
                    Click “View Meal →” on any surplus listing to reserve a plate and receive your
                    4-digit pickup code.
                  </p>
                </div>
              ) : (
                reservations.map((res) => (
                  <div
                    key={res.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#214B38] bg-white p-4"
                  >
                    <div>
                      <span className="inline-block rounded-full border border-[#214B38] bg-[#E3FF78] px-2.5 py-0.5 font-mono text-xs font-bold text-[#214B38]">
                        {res.code}
                      </span>
                      <h3 className="mt-1.5 font-display text-base font-extrabold text-[#214B38]">
                        {res.quantity} × {res.dishName}
                      </h3>
                      <p className="text-xs text-[#49473B]">
                        {res.vendorName} · {res.neighborhood} · {res.pickupWindow}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="text-[11px] text-[#49473B]">Pay at pickup</p>
                        <p className="font-mono text-base font-bold text-[#214B38] tabular-nums">
                          {formatMoney(res.totalPrice, currency, { showFreeLabel: true })}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onCancelReservation(res.id)}
                        aria-label={`Release pass ${res.code}`}
                        className="inline-flex h-9 items-center gap-1 rounded-full border border-[#214B38] bg-[#F4EFDF] px-3 text-xs font-bold text-[#214B38] hover:bg-[#FFEDE8] hover:text-[#99452C]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Release
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
