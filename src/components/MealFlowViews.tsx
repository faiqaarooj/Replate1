import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Clock,
  Compass,
  Heart,
  Timer,
  Zap,
} from 'lucide-react';
import { CurrencyCode, FoodCategory, formatMoney, Reservation, SurplusMeal } from '../data/surplusMeals';

const CATEGORY_DISPLAY_LABEL: Record<FoodCategory, string> = {
  mess: 'Desi Meals',
  restaurants: 'Desi Meals',
  bakery: 'Bakery',
  cafe: 'Café & Snacks',
  desserts: 'Desserts',
};

export function formatCountdownFull(totalSecs: number): string {
  const h = Math.floor(totalSecs / 3600);
  const m = Math.floor((totalSecs % 3600) / 60);
  const s = totalSecs % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(h)}h ${pad(m)}m ${pad(s)}s`;
}

export function formatCountdownShort(totalSecs: number): string {
  const h = Math.floor(totalSecs / 3600);
  const m = Math.floor((totalSecs % 3600) / 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(h)}h ${pad(m)}m`;
}

export function extractClosingTime(pickupWindow: string): string {
  return pickupWindow.replace(/^Pickup by\s*/i, '').trim() || '9:30 PM';
}

interface FoodDetailsViewProps {
  meal: SurplusMeal;
  isFavorite: boolean;
  secondsLeft: number;
  currency?: CurrencyCode;
  onBack: () => void;
  onToggleFavorite: (mealId: string) => void;
  onClaim: (meal: SurplusMeal, quantity: number) => void;
}

export const FoodDetailsView: React.FC<FoodDetailsViewProps> = ({
  meal,
  isFavorite,
  secondsLeft,
  currency = 'PKR',
  onBack,
  onToggleFavorite,
  onClaim,
}) => {
  const [qty, setQty] = useState(1);
  const [imgFailed, setImgFailed] = useState(false);

  React.useEffect(() => {
    setQty(1);
    setImgFailed(false);
  }, [meal.id]);

  const discountPct = Math.round(
    ((meal.originalPrice - meal.replatePrice) / meal.originalPrice) * 100
  );
  const soldOut = meal.platesLeft <= 0;
  const safeQty = soldOut ? 1 : Math.min(qty, meal.platesLeft);
  const closingTime = extractClosingTime(meal.pickupWindow);

  return (
    <div className="bg-explore-grid flex flex-1 flex-col text-[#214B38]">
      {/* Contextual Detail Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b-2 border-[#214B38] bg-[#F4EFDF] px-4 py-3 sm:px-8 sm:py-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#214B38] bg-white px-4 py-1.5 text-sm font-bold text-[#214B38] transition-colors hover:bg-[#FAFFE3]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Deals</span>
        </button>

        <button
          type="button"
          onClick={() => onToggleFavorite(meal.id)}
          aria-label={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
          aria-pressed={isFavorite}
          className={`inline-flex items-center gap-1.5 rounded-full border-2 border-[#214B38] px-4 py-1.5 text-sm font-bold transition-colors ${
            isFavorite
              ? 'bg-[#FFD9E5] text-[#214B38]'
              : 'bg-white text-[#214B38] hover:bg-[#FFD9E5]'
          }`}
        >
          <Heart className={`h-4 w-4 ${isFavorite ? 'fill-[#214B38]' : ''}`} aria-hidden="true" />
          <span>{isFavorite ? 'Saved' : 'Save Meal'}</span>
        </button>
      </header>

      <main className="mx-auto grid w-full max-w-6xl grid-cols-1 items-start gap-8 px-4 py-6 sm:px-8 sm:py-8 lg:grid-cols-12">
        {/* Left Column: Photo, Story & Vendor Info */}
        <div className="flex flex-col gap-6 lg:col-span-7">
          <div className="relative overflow-hidden rounded-[20px] border-2 border-[#214B38] bg-white">
            {!imgFailed ? (
              <img
                src={meal.imageUrl}
                alt={meal.dishName}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-72 w-full object-cover sm:h-96"
              />
            ) : (
              <div className="flex h-72 w-full items-center justify-center bg-[#FAFFE3] p-6 text-center font-archivo text-2xl text-[#214B38] sm:h-96">
                {meal.dishName}
              </div>
            )}
            <span className="absolute top-4 left-4 inline-flex -rotate-2 items-center rounded-[6px] border-2 border-[#214B38] bg-[#E3FF78] px-3.5 py-1 text-sm font-bold text-[#214B38] tabular-nums">
              -{discountPct}% OFF
            </span>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center rounded-full border border-[#214B38] bg-[#CDFBE1] px-3 py-0.5 text-xs font-bold text-[#0A3826]">
                {meal.isVeg ? 'Pure Veg' : 'Non-Veg'}
              </span>
              <span className="inline-flex items-center rounded-full border border-[#214B38] bg-white px-3 py-0.5 text-xs font-bold text-[#214B38]">
                {CATEGORY_DISPLAY_LABEL[meal.category]}
              </span>
              <span className="inline-flex items-center rounded-full border border-[#3567D6] bg-white px-3 py-0.5 text-xs font-bold text-[#3567D6]">
                {meal.vendorType} Partner
              </span>
            </div>

            <h1
              className="font-archivo text-3xl leading-[1.06] text-[#214B38] uppercase sm:text-[2.5rem] sm:leading-[1.05]"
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
              <span className="text-xs font-bold tracking-[0.25px] text-[#002B74] uppercase">
                Verified Food Partner
              </span>
              <h2 className="font-display text-lg font-bold text-[#214B38]">{meal.vendorName}</h2>
              <p className="text-sm text-[#49473B]">
                {meal.neighborhood} • {meal.distanceKm} km from your location
              </p>
            </div>
            <div className="shrink-0 rounded-[16px] border border-[#214B38] bg-[#FAFFE3] px-4 py-2 text-right">
              <p className="font-display text-lg font-bold text-[#214B38] tabular-nums">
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
              <span className="font-archivo text-[2.25rem] leading-none text-[#214B38] sm:text-[2.5rem]">
                {formatMoney(meal.replatePrice, currency, { showFreeLabel: true })}
              </span>
              <span className="font-display text-lg font-bold text-[#49473B] line-through">
                {formatMoney(meal.originalPrice, currency)}
              </span>
            </div>
            <span className="inline-flex items-center rounded-full border border-[#214B38] bg-[#F58DB8] px-3 py-1 text-xs font-bold text-[#0A3826] tabular-nums">
              {soldOut ? 'Sold out' : `${meal.platesLeft} portions left`}
            </span>
          </div>

          {/* Pickup & Expiry Details */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-3 rounded-[16px] border border-[#214B38] bg-[#F4EFDF] p-4">
              <Clock className="h-5 w-5 shrink-0 text-[#214B38]" aria-hidden="true" />
              <div>
                <p className="text-xs font-bold text-[#49473B]">Pickup Window</p>
                <p className="font-display text-base font-bold text-[#214B38] tabular-nums">
                  Today, {meal.pickupWindow}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-[16px] border border-[#3567D6] bg-[#EEF0FF] p-4">
              <Timer className="h-5 w-5 shrink-0 text-[#3567D6]" aria-hidden="true" />
              <div>
                <p className="text-xs font-bold text-[#002B74]">Expires In</p>
                <p className="font-display text-base font-bold text-[#002B74] tabular-nums">
                  {formatCountdownFull(secondsLeft)}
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
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="flex h-10 w-10 items-center justify-center font-display text-lg font-bold text-[#214B38]"
                >
                  −
                </button>
                <span className="w-10 text-center font-display text-base font-bold text-[#214B38] tabular-nums">
                  {safeQty}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() =>
                    setQty((q) => Math.min(Math.min(meal.platesLeft, 5), q + 1))
                  }
                  className="flex h-10 w-10 items-center justify-center font-display text-lg font-bold text-[#214B38]"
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
              onClick={() => onClaim(meal, safeQty)}
              className={`inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-[#214B38] px-6 py-4 text-sm font-bold transition-transform duration-150 ${
                soldOut
                  ? 'cursor-not-allowed bg-[#EFEAD9] text-[#49473B]'
                  : 'bg-[#E3FF78] text-[#214B38] hover:-translate-y-0.5'
              }`}
            >
              <span>
                {soldOut
                  ? 'All Portions Claimed'
                  : `Claim Meal • ${formatMoney(meal.replatePrice * safeQty, currency, { showFreeLabel: true })}`}
              </span>
              {!soldOut && <Zap className="h-4 w-4" aria-hidden="true" />}
            </button>
            <p className="text-center text-sm text-[#49473B]">
              Generates an instant 4-digit pickup code. Collect before {closingTime}.
            </p>
          </div>
        </aside>
      </main>
    </div>
  );
};

interface BookingConfirmationViewProps {
  reservation: Reservation;
  meal?: SurplusMeal;
  secondsLeft: number;
  isLoggedIn?: boolean;
  currency?: CurrencyCode;
  onBackToDeals: () => void;
  onGetDirections: () => void;
  onViewBookings: () => void;
  onBackToLanding?: () => void;
  onOpenSignUp?: () => void;
}

export const BookingConfirmationView: React.FC<BookingConfirmationViewProps> = ({
  reservation,
  meal,
  secondsLeft,
  isLoggedIn = true,
  currency = 'PKR',
  onBackToDeals,
  onGetDirections,
  onViewBookings,
  onBackToLanding,
  onOpenSignUp,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [directionsNotice, setDirectionsNotice] = useState(false);

  const digits = reservation.code.replace(/[^0-9]/g, '').slice(0, 4).padEnd(4, '0').split('');
  const mealImage = reservation.imageUrl || meal?.imageUrl;
  const closingTime = extractClosingTime(reservation.pickupWindow);

  const handleDirections = () => {
    if (isLoggedIn) {
      onGetDirections();
    } else {
      setDirectionsNotice((prev) => !prev);
      onGetDirections();
    }
  };

  return (
    <div className="bg-explore-grid flex flex-1 flex-col text-[#214B38]">
      <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b-2 border-[#214B38] bg-[#F4EFDF] px-4 py-3 sm:px-8">
        <button
          type="button"
          onClick={onBackToDeals}
          className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#214B38] bg-white px-4 py-1.5 text-xs font-bold text-[#214B38] hover:bg-[#FAFFE3]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Deals</span>
        </button>

        {onBackToLanding && (
          <button
            type="button"
            onClick={onBackToLanding}
            className="text-xs font-bold text-[#214B38] hover:underline"
          >
            Public Site ↗
          </button>
        )}
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-4 py-8 sm:px-8">
        <div className="w-full overflow-hidden rounded-[24px] border-2 border-[#214B38] bg-white">
          {/* Playful Editorial Confirmation Banner */}
          <div className="flex items-center justify-between gap-4 border-b-2 border-[#214B38] bg-[#E3FF78] p-6">
            <div className="flex flex-col gap-1.5">
              <span className="inline-flex self-start rounded-full border border-[#214B38] bg-white px-3 py-0.5 text-xs font-bold tracking-[0.25px] text-[#214B38] uppercase">
                RESERVATION CONFIRMED
              </span>
              <h1 className="font-archivo text-2xl leading-tight text-[#214B38] uppercase sm:text-[2.5rem] sm:leading-[1.05]">
                MEAL SAVED! GO GRAB IT.
              </h1>
            </div>
            <BadgeCheck className="h-10 w-10 shrink-0 text-[#214B38]" aria-hidden="true" />
          </div>

          <div className="flex flex-col gap-6 p-6 sm:p-8">
            {/* 4-Digit Pickup Code Ticket */}
            <div className="flex flex-col items-center gap-2.5 rounded-[20px] border-2 border-dashed border-[#214B38] bg-[#F4EFDF] p-6 text-center">
              <span className="text-xs font-bold tracking-[0.25px] text-[#002B74] uppercase">
                YOUR 4-DIGIT PICKUP CODE
              </span>
              <div
                className="flex items-center gap-2.5 tabular-nums sm:gap-3"
                aria-label={`Pickup code ${digits.join(' ')}`}
              >
                {digits.map((digit, idx) => (
                  <span
                    key={idx}
                    className="flex h-14 w-14 items-center justify-center rounded-[16px] border-2 border-[#214B38] bg-white font-archivo text-3xl text-[#214B38] sm:h-16 sm:w-16 sm:text-[2.5rem]"
                  >
                    {digit}
                  </span>
                ))}
              </div>
              <p className="text-sm text-[#49473B]">
                Show this code at the counter when collecting your meal.
              </p>
            </div>

            {/* Meal & Pickup Summary */}
            <div className="flex items-center gap-4 rounded-[16px] border-2 border-[#214B38] bg-[#FAF7EE] p-4">
              {mealImage && !imgFailed ? (
                <img
                  src={mealImage}
                  alt={reservation.dishName}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-20 w-20 shrink-0 rounded-[16px] border border-[#214B38] object-cover"
                />
              ) : (
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[16px] border border-[#214B38] bg-[#E3FF78] p-2 text-center text-xs font-bold text-[#214B38]">
                  RePlate
                </div>
              )}
              <div className="flex flex-1 flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-[#214B38]">
                    {reservation.dishName} (x{reservation.quantity})
                  </h2>
                  <span className="font-display text-lg font-bold text-[#214B38] tabular-nums">
                    {formatMoney(reservation.totalPrice, currency, { showFreeLabel: true })}
                  </span>
                </div>
                <p className="text-sm text-[#49473B]">
                  {reservation.vendorName} • {reservation.neighborhood}
                  {meal ? ` • ${meal.distanceKm} km away` : ''}
                </p>
                <p className="text-xs font-bold text-[#3567D6] tabular-nums">
                  Collect by Today, {closingTime} ({formatCountdownShort(secondsLeft)} left)
                </p>
              </div>
            </div>

            {/* Optional Pre-Login Directions Card */}
            {directionsNotice && (
              <div className="rounded-[16px] border border-[#3567D6] bg-[#EEF0FF] p-4 text-sm text-[#002B74]">
                <p className="font-bold">Pickup Counter Address</p>
                <p className="mt-1">
                  {reservation.vendorName} — {reservation.neighborhood}
                  {meal ? ` (${meal.distanceKm} km away)` : ''}. Look for the
                  RePlate Pickup Desk near the main counter.
                </p>
              </div>
            )}

            {/* Pickup Instructions */}
            <div className="flex flex-col gap-1">
              <h3 className="font-display text-base font-bold text-[#214B38]">
                Pickup Instructions
              </h3>
              <p className="text-sm leading-relaxed text-[#49473B]">
                1. Arrive at {reservation.vendorName} ({reservation.neighborhood}) before{' '}
                {closingTime}. 2. Share code{' '}
                <span className="font-mono font-bold text-[#214B38]">{digits.join('')}</span> with
                the counter staff. 3. Bring your own bag if possible—let&apos;s keep waste low!
              </p>
            </div>

            {/* Actions */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleDirections}
                className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-[#214B38] bg-white px-6 py-2.5 text-sm font-bold text-[#214B38] hover:bg-[#F4EFDF]"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>Get Directions</span>
              </button>
              <button
                type="button"
                onClick={onViewBookings}
                className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-[#214B38] bg-[#214B38] px-6 py-2.5 text-sm font-bold text-white hover:opacity-95"
              >
                <span>View My Bookings</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {!isLoggedIn && onOpenSignUp && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#214B38] bg-[#FAF7EE] px-4 py-3">
                <p className="text-xs font-medium text-[#49473B]">
                  Pass saved on this device. Sign in to sync bookings &amp; track your savings.
                </p>
                <button
                  type="button"
                  onClick={onOpenSignUp}
                  className="shrink-0 rounded-full border border-[#214B38] bg-[#E3FF78] px-3.5 py-1 text-xs font-bold text-[#214B38]"
                >
                  Save to Account →
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
