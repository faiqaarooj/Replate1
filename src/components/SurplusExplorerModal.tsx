import React, { useMemo, useState } from 'react';
import { X, Search, MapPin, Clock, Check, ArrowUpRight, Trash2 } from 'lucide-react';
import { CurrencyCode, formatMoney, Reservation, SurplusMeal, VendorType } from '../data/surplusMeals';

interface SurplusExplorerModalProps {
  isOpen: boolean;
  currency?: CurrencyCode;
  onClose: () => void;
  meals: SurplusMeal[];
  reservations: Reservation[];
  initialVendorFilter?: string;
  onReserveMeal: (meal: SurplusMeal, quantity: number) => Reservation;
  onCancelReservation: (reservationId: string) => void;
  onOpenVendorModal: () => void;
}

const VENDOR_FILTERS: Array<'All' | VendorType> = [
  'All',
  'Restaurant',
  'Cafe',
  'Bakery',
  'Hostel Mess',
];

export const SurplusExplorerModal: React.FC<SurplusExplorerModalProps> = ({
  isOpen,
  currency = 'PKR',
  onClose,
  meals,
  reservations,
  initialVendorFilter = '',
  onReserveMeal,
  onCancelReservation,
  onOpenVendorModal,
}) => {
  const [activeTab, setActiveTab] = useState<'browse' | 'reservations'>('browse');
  const [vendorFilter, setVendorFilter] = useState<'All' | VendorType>('All');
  const [vegOnly, setVegOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState(initialVendorFilter);
  const [selectedQuantities, setSelectedQuantities] = useState<Record<string, number>>({});
  const [recentPass, setRecentPass] = useState<Reservation | null>(null);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  React.useEffect(() => {
    if (isOpen) {
      setSearchQuery(initialVendorFilter);
      setRecentPass(null);
      setActiveTab('browse');
    }
  }, [isOpen, initialVendorFilter]);

  const filteredMeals = useMemo(() => {
    return meals.filter((meal) => {
      if (vendorFilter !== 'All' && meal.vendorType !== vendorFilter) return false;
      if (vegOnly && !meal.isVeg) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matches =
          meal.dishName.toLowerCase().includes(q) ||
          meal.vendorName.toLowerCase().includes(q) ||
          meal.neighborhood.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [meals, vendorFilter, vegOnly, searchQuery]);

  if (!isOpen) return null;

  const handleReserve = (meal: SurplusMeal) => {
    const qty = selectedQuantities[meal.id] ?? 1;
    const pass = onReserveMeal(meal, qty);
    setRecentPass(pass);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#101420]/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="explorer-modal-title"
    >
      <div className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#101420]/15 bg-[#F6F6F3] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#101420]/10 bg-white px-6 py-5">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#2454EE] uppercase">
              Nearby Surplus Meals
            </p>
            <h2
              id="explorer-modal-title"
              className="font-display text-2xl font-extrabold tracking-tight text-[#101420]"
            >
              Reserve a plate before pickup closes
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center rounded-xl bg-[#F0F0EC] p-1">
              <button
                type="button"
                onClick={() => setActiveTab('browse')}
                className={`whitespace-nowrap rounded-lg px-4 py-2 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-[#2454EE] ${
                  activeTab === 'browse'
                    ? 'bg-[#2454EE] text-white'
                    : 'text-[#101420]/75 hover:text-[#101420]'
                }`}
              >
                Available Plates ({filteredMeals.filter((m) => m.platesLeft > 0).length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('reservations')}
                className={`whitespace-nowrap rounded-lg px-4 py-2 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-[#2454EE] ${
                  activeTab === 'reservations'
                    ? 'bg-[#2454EE] text-white'
                    : 'text-[#101420]/75 hover:text-[#101420]'
                }`}
              >
                My Passes ({reservations.length})
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close surplus food explorer"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#101420]/15 bg-white text-[#101420] transition-colors hover:bg-[#101420] hover:text-white focus-visible:outline-2 focus-visible:outline-[#2454EE]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Reservation Confirmation Banner */}
        {recentPass && activeTab === 'browse' && (
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#101420]/10 bg-[#D9FF54] px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#101420] text-[#D9FF54]">
                <Check className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#101420]">
                  Plate reserved at {recentPass.vendorName} — Pickup Code{' '}
                  <span className="font-mono font-semibold underline">{recentPass.code}</span>
                </p>
                <p className="text-xs text-[#101420]/80">
                  {recentPass.quantity} × {recentPass.dishName} · Collect during {recentPass.pickupWindow}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('reservations')}
              className="whitespace-nowrap rounded-full bg-[#101420] px-4 py-2 text-xs font-bold text-white transition-transform hover:scale-[1.02]"
            >
              View Pickup Pass
            </button>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'browse' ? (
            <>
              {/* Filter Bar */}
              <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#101420]/45" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search dish, restaurant, bakery, or area..."
                    className="h-11 w-full rounded-xl border border-[#101420]/15 bg-white pr-4 pl-10 text-sm text-[#101420] placeholder:text-[#101420]/45 focus:border-[#2454EE] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex flex-wrap items-center gap-1 rounded-xl bg-white p-1 border border-[#101420]/10">
                    {VENDOR_FILTERS.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setVendorFilter(cat)}
                        className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                          vendorFilter === cat
                            ? 'bg-[#101420] text-white'
                            : 'text-[#101420]/70 hover:text-[#101420]'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setVegOnly((prev) => !prev)}
                    aria-pressed={vegOnly}
                    className={`whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                      vegOnly
                        ? 'border-[#15803D] bg-[#D9FF54] text-[#101420]'
                        : 'border-[#101420]/15 bg-white text-[#101420]/80 hover:border-[#101420]'
                    }`}
                  >
                    {vegOnly ? 'Veg Only ✓' : 'Veg Only'}
                  </button>
                </div>
              </div>

              {/* Meals Grid */}
              {filteredMeals.length === 0 ? (
                <div className="rounded-2xl border border-[#101420]/10 bg-white p-10 text-center">
                  <p className="font-display text-lg font-bold text-[#101420]">
                    No surplus plates match those filters right now.
                  </p>
                  <p className="mt-1 text-sm text-[#101420]/65">
                    Try clearing your search or checking all food partner categories.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setVendorFilter('All');
                      setVegOnly(false);
                      setSearchQuery('');
                    }}
                    className="mt-4 rounded-full bg-[#2454EE] px-5 py-2.5 text-xs font-bold text-white"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid gap-5 md:grid-cols-2">
                  {filteredMeals.map((meal) => {
                    const discountPct = Math.round(
                      ((meal.originalPrice - meal.replatePrice) / meal.originalPrice) * 100
                    );
                    const qty = selectedQuantities[meal.id] ?? 1;
                    const soldOut = meal.platesLeft <= 0;

                    return (
                      <article
                        key={meal.id}
                        className="flex flex-col overflow-hidden rounded-2xl border border-[#101420]/12 bg-white transition-transform duration-150 hover:-translate-y-0.5"
                      >
                        <div className="relative h-44 w-full overflow-hidden bg-[#ECECE6]">
                          {!imgErrors[meal.id] ? (
                            <img
                              src={meal.imageUrl}
                              alt={`${meal.dishName} from ${meal.vendorName}`}
                              referrerPolicy="no-referrer"
                              onError={() => setImgErrors((prev) => ({ ...prev, [meal.id]: true }))}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full flex-col items-center justify-center bg-[#D9FF54]/30 p-4 text-center">
                              <span className="font-display text-base font-bold text-[#101420]">
                                {meal.dishName}
                              </span>
                              <span className="text-xs text-[#101420]/70">{meal.vendorName}</span>
                            </div>
                          )}
                          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
                          <div className="absolute right-3 bottom-3 left-3 flex items-end justify-between text-white">
                            <div>
                              <p className="text-xs font-medium text-white/85">
                                {meal.vendorType} · {meal.neighborhood} · {meal.distanceKm} km
                              </p>
                              <h3 className="font-display text-lg font-extrabold leading-tight">
                                {meal.vendorName}
                              </h3>
                            </div>
                            <span className="font-mono text-xs font-semibold text-[#D9FF54] tabular-nums">
                              {discountPct}% OFF
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-1 flex-col justify-between p-5">
                          <div>
                            <div className="flex items-start justify-between gap-3">
                              <h4 className="font-display text-base font-bold text-[#101420]">
                                {meal.dishName}
                              </h4>
                              <span className="shrink-0 text-xs font-semibold text-[#101420]/65">
                                {meal.isVeg ? 'Veg' : 'Non-Veg'}
                              </span>
                            </div>
                            <p className="mt-1.5 text-sm leading-relaxed text-[#101420]/70">
                              {meal.description}
                            </p>
                            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#101420]/70">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3.5 w-3.5 text-[#2454EE]" />
                                {meal.pickupWindow}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3.5 w-3.5 text-[#2454EE]" />
                                <span className="font-mono tabular-nums">
                                  {meal.platesLeft}
                                </span>{' '}
                                plates left
                              </span>
                            </div>
                          </div>

                          <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#101420]/10 pt-4">
                            <div className="flex items-baseline gap-2">
                              <span className="font-mono text-xl font-bold text-[#101420] tabular-nums">
                                {formatMoney(meal.replatePrice, currency, { showFreeLabel: true })}
                              </span>
                              <span className="font-mono text-xs text-[#101420]/45 line-through tabular-nums">
                                {formatMoney(meal.originalPrice, currency)}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              {!soldOut && (
                                <select
                                  aria-label={`Quantity for ${meal.dishName}`}
                                  value={qty}
                                  onChange={(e) =>
                                    setSelectedQuantities((prev) => ({
                                      ...prev,
                                      [meal.id]: Number(e.target.value),
                                    }))
                                  }
                                  className="h-10 rounded-xl border border-[#101420]/15 bg-[#F6F6F3] px-2.5 font-mono text-xs font-semibold text-[#101420] tabular-nums focus:border-[#2454EE] focus:outline-none"
                                >
                                  {Array.from(
                                    { length: Math.min(meal.platesLeft, 4) },
                                    (_, i) => i + 1
                                  ).map((n) => (
                                    <option key={n} value={n}>
                                      {n} plate{n > 1 ? 's' : ''}
                                    </option>
                                  ))}
                                </select>
                              )}
                              <button
                                type="button"
                                disabled={soldOut}
                                onClick={() => handleReserve(meal)}
                                className={`inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-[#2454EE] ${
                                  soldOut
                                    ? 'cursor-not-allowed bg-[#101420]/10 text-[#101420]/40'
                                    : 'bg-[#2454EE] text-white hover:bg-[#183EC2]'
                                }`}
                              >
                                {soldOut ? 'Sold Out' : 'Reserve Plate'}
                                {!soldOut && <ArrowUpRight className="h-3.5 w-3.5" />}
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#101420]/10 bg-white px-5 py-4">
                <p className="text-xs text-[#101420]/75">
                  Run a restaurant, cafe, bakery, or hostel mess with extra plates today?
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenVendorModal();
                  }}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#D9FF54] px-4 py-2 text-xs font-bold text-[#101420] transition-transform hover:scale-[1.02]"
                >
                  List surplus food
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              {reservations.length === 0 ? (
                <div className="rounded-2xl border border-[#101420]/10 bg-white p-10 text-center">
                  <p className="font-display text-lg font-bold text-[#101420]">
                    No active pickup passes yet
                  </p>
                  <p className="mt-1 text-sm text-[#101420]/65">
                    Reserve a surplus plate from nearby food partners to get your collection code.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('browse')}
                    className="mt-4 rounded-full bg-[#2454EE] px-5 py-2.5 text-xs font-bold text-white"
                  >
                    Browse Available Plates
                  </button>
                </div>
              ) : (
                reservations.map((res) => (
                  <div
                    key={res.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#101420]/12 bg-white p-5"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#2454EE]">
                        Pickup Code:{' '}
                        <span className="font-mono text-sm font-bold text-[#101420]">
                          {res.code}
                        </span>
                      </p>
                      <h3 className="mt-1 font-display text-lg font-bold text-[#101420]">
                        {res.quantity} × {res.dishName}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#101420]/70">
                        {res.vendorName} · {res.neighborhood} · Collect {res.pickupWindow}
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-xs text-[#101420]/60">Pay at pickup</p>
                        <p className="font-mono text-lg font-bold text-[#101420] tabular-nums">
                          {formatMoney(res.totalPrice, currency, { showFreeLabel: true })}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onCancelReservation(res.id)}
                        aria-label={`Cancel reservation ${res.code}`}
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#101420]/15 px-3 text-xs font-semibold text-[#101420]/75 transition-colors hover:border-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Release
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
