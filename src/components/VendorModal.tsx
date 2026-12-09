import React, { useState } from 'react';
import { X, ArrowUpRight, Check } from 'lucide-react';
import {
  AREA_LABELS,
  AreaKey,
  CurrencyCode,
  FoodCategory,
  formatMoney,
  fromInputPrice,
  HERO_CROISSANTS_IMAGE,
  HERO_THALI_IMAGE,
  KRAFT_BOWL_IMAGE,
  SurplusMeal,
  toInputPrice,
  VendorType,
} from '../data/surplusMeals';

interface VendorModalProps {
  isOpen: boolean;
  currency?: CurrencyCode;
  defaultLocation?: string;
  onClose: () => void;
  onAddSurplusMeal: (meal: SurplusMeal) => void;
  onViewListings: () => void;
}

const VENDOR_TYPES: VendorType[] = ['Restaurant', 'Cafe', 'Bakery', 'Hostel Mess'];
const AREA_OPTIONS: AreaKey[] = ['campus', 'central', 'market'];

export const VendorModal: React.FC<VendorModalProps> = ({
  isOpen,
  currency = 'PKR',
  defaultLocation = '',
  onClose,
  onAddSurplusMeal,
  onViewListings,
}) => {
  const [vendorName, setVendorName] = useState('');
  const [vendorType, setVendorType] = useState<VendorType>('Restaurant');
  const [area, setArea] = useState<AreaKey>('central');
  const [neighborhood, setNeighborhood] = useState(defaultLocation);
  const [dishName, setDishName] = useState('');
  const [originalPrice, setOriginalPrice] = useState(() => toInputPrice(520, currency));
  const [replatePrice, setReplatePrice] = useState(() => toInputPrice(180, currency));
  const [platesLeft, setPlatesLeft] = useState('6');
  const [pickupWindow, setPickupWindow] = useState('Pickup by 9:30 PM');
  const [isVeg, setIsVeg] = useState(true);
  const [description, setDescription] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [publishedMeal, setPublishedMeal] = useState<SurplusMeal | null>(null);

  if (!isOpen) return null;

  const orig = Number(originalPrice);
  const discounted = Number(replatePrice);
  const discountPct =
    orig > 0 && discounted > 0 && discounted < orig
      ? Math.round(((orig - discounted) / orig) * 100)
      : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!vendorName.trim() || !dishName.trim() || !neighborhood.trim()) {
      setErrorMsg('Please fill in business name, neighborhood, and dish title.');
      return;
    }
    if (!Number.isFinite(orig) || !Number.isFinite(discounted) || orig <= 0 || discounted <= 0) {
      setErrorMsg('Please enter valid meal prices.');
      return;
    }
    if (discounted >= orig) {
      setErrorMsg('RePlate price must be lower than the original menu price.');
      return;
    }
    const qty = Number(platesLeft);
    if (!Number.isFinite(qty) || qty < 1) {
      setErrorMsg('Please enter at least 1 surplus plate.');
      return;
    }

    const imageByType: Record<VendorType, string> = {
      Restaurant: HERO_THALI_IMAGE,
      Bakery: HERO_CROISSANTS_IMAGE,
      Cafe: KRAFT_BOWL_IMAGE,
      'Hostel Mess': HERO_THALI_IMAGE,
    };

    const categoryByType: Record<VendorType, FoodCategory> = {
      Restaurant: 'restaurants',
      Bakery: 'bakery',
      Cafe: 'cafe',
      'Hostel Mess': 'mess',
    };

    const labelPrefix = vendorType === 'Cafe' ? 'CAFÉ & SNACKS' : vendorType.toUpperCase();

    const newMeal: SurplusMeal = {
      id: `vendor-${Date.now()}`,
      dishName: dishName.trim(),
      vendorName: vendorName.trim(),
      vendorType,
      category: categoryByType[vendorType],
      area,
      neighborhood: neighborhood.trim(),
      distanceKm: 0.7,
      originalPrice: fromInputPrice(orig, currency),
      replatePrice: fromInputPrice(discounted, currency),
      platesLeft: Math.round(qty),
      pickupWindow: pickupWindow.trim() || 'Pickup by 9:30 PM',
      isVeg,
      dietLabel: `${labelPrefix} • ${isVeg ? 'VEG' : 'NON-VEG'}`,
      description:
        description.trim() ||
        `Fresh surplus batch from ${vendorName.trim()} packed ready for evening pickup.`,
      imageUrl: imageByType[vendorType],
    };

    onAddSurplusMeal(newMeal);
    setPublishedMeal(newMeal);
  };

  const resetAndClose = () => {
    setPublishedMeal(null);
    setErrorMsg('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#101420]/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vendor-modal-title"
    >
      <div className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#101420]/15 bg-[#F6F6F3] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#101420]/10 bg-[#2454EE] px-6 py-5 text-white">
          <div>
            <p className="text-xs font-bold tracking-wider text-[#D9FF54] uppercase">
              For Restaurants & Food Partners
            </p>
            <h2 id="vendor-modal-title" className="font-display text-xl font-extrabold">
              List Surplus Food on RePlate
            </h2>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close food partner modal"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white hover:text-[#101420]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          {publishedMeal ? (
            <div className="rounded-2xl border border-[#101420]/12 bg-white p-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#D9FF54] text-[#101420]">
                <Check className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-display text-xl font-extrabold text-[#101420]">
                Surplus batch is live!
              </h3>
              <p className="mt-2 text-sm text-[#101420]/75">
                {publishedMeal.platesLeft} plates of{' '}
                <span className="font-semibold text-[#101420]">{publishedMeal.dishName}</span> from{' '}
                {publishedMeal.vendorName} are now listed at{' '}
                <span className="font-mono font-bold text-[#2454EE]">
                  {formatMoney(publishedMeal.replatePrice, currency)}
                </span>{' '}
                for pickup during {publishedMeal.pickupWindow}.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setPublishedMeal(null);
                    onClose();
                    onViewListings();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#2454EE] px-5 py-2.5 text-xs font-bold text-white"
                >
                  View in Explorer
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPublishedMeal(null);
                    setDishName('');
                    setDescription('');
                  }}
                  className="rounded-full border border-[#101420]/20 bg-white px-5 py-2.5 text-xs font-bold text-[#101420]"
                >
                  Add Another Batch
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-xs text-[#101420]/70">
                Made for restaurants, cafes, bakeries, and hostel messes. Recover value from
                unsold portions instead of throwing good food away.
              </p>

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800"
                >
                  {errorMsg}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#101420]" htmlFor="vendor-name">
                    Business Name
                  </label>
                  <input
                    id="vendor-name"
                    type="text"
                    required
                    value={vendorName}
                    onChange={(e) => setVendorName(e.target.value)}
                    placeholder="e.g. Saffron Street Kitchen"
                    className="h-11 w-full rounded-xl border border-[#101420]/15 bg-white px-3.5 text-sm text-[#101420] focus:border-[#2454EE] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#101420]" htmlFor="vendor-type">
                    Partner Type
                  </label>
                  <select
                    id="vendor-type"
                    value={vendorType}
                    onChange={(e) => setVendorType(e.target.value as VendorType)}
                    className="h-11 w-full rounded-xl border border-[#101420]/15 bg-white px-3.5 text-sm text-[#101420] focus:border-[#2454EE] focus:outline-none"
                  >
                    {VENDOR_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#101420]" htmlFor="dish-name">
                  Surplus Meal / Box Title
                </label>
                <input
                  id="dish-name"
                  type="text"
                  required
                  value={dishName}
                  onChange={(e) => setDishName(e.target.value)}
                  placeholder="e.g. Evening Veg Thali"
                  className="h-11 w-full rounded-xl border border-[#101420]/15 bg-white px-3.5 text-sm text-[#101420] focus:border-[#2454EE] focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#101420]" htmlFor="vendor-zone">
                    Area Zone
                  </label>
                  <select
                    id="vendor-zone"
                    value={area}
                    onChange={(e) => setArea(e.target.value as AreaKey)}
                    className="h-11 w-full rounded-xl border border-[#101420]/15 bg-white px-3.5 text-sm text-[#101420] focus:border-[#2454EE] focus:outline-none"
                  >
                    {AREA_OPTIONS.map((key) => (
                      <option key={key} value={key}>
                        {AREA_LABELS[key]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#101420]" htmlFor="vendor-area">
                    Neighborhood / Street
                  </label>
                  <input
                    id="vendor-area"
                    type="text"
                    required
                    value={neighborhood}
                    onChange={(e) => setNeighborhood(e.target.value)}
                    placeholder="e.g. Gulberg Block H or Central Market"
                    className="h-11 w-full rounded-xl border border-[#101420]/15 bg-white px-3.5 text-sm text-[#101420] focus:border-[#2454EE] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#101420]" htmlFor="orig-price">
                    Original Price ({currency})
                  </label>
                  <input
                    id="orig-price"
                    type="number"
                    min={currency === 'USD' ? '0.50' : '20'}
                    step={currency === 'USD' ? '0.25' : '1'}
                    required
                    value={originalPrice}
                    onChange={(e) => setOriginalPrice(e.target.value)}
                    className="h-11 w-full rounded-xl border border-[#101420]/15 bg-white px-3.5 font-mono text-sm text-[#101420] tabular-nums focus:border-[#2454EE] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#101420]" htmlFor="replate-price">
                    RePlate Price ({currency})
                  </label>
                  <input
                    id="replate-price"
                    type="number"
                    min={currency === 'USD' ? '0.25' : '10'}
                    step={currency === 'USD' ? '0.25' : '1'}
                    required
                    value={replatePrice}
                    onChange={(e) => setReplatePrice(e.target.value)}
                    className="h-11 w-full rounded-xl border border-[#101420]/15 bg-white px-3.5 font-mono text-sm text-[#101420] tabular-nums focus:border-[#2454EE] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#101420]" htmlFor="plates-left">
                    Plates Available
                  </label>
                  <input
                    id="plates-left"
                    type="number"
                    min="1"
                    max="100"
                    required
                    value={platesLeft}
                    onChange={(e) => setPlatesLeft(e.target.value)}
                    className="h-11 w-full rounded-xl border border-[#101420]/15 bg-white px-3.5 font-mono text-sm text-[#101420] tabular-nums focus:border-[#2454EE] focus:outline-none"
                  />
                </div>
              </div>

              {discountPct > 0 && (
                <p className="text-xs font-semibold text-[#2454EE]">
                  Student savings: <span className="font-mono tabular-nums">{discountPct}% off</span>{' '}
                  (RePlate recommends 50–70% off menu price)
                </p>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#101420]" htmlFor="pickup-window">
                    Collection Window
                  </label>
                  <input
                    id="pickup-window"
                    type="text"
                    required
                    value={pickupWindow}
                    onChange={(e) => setPickupWindow(e.target.value)}
                    placeholder="8:30 PM – 9:30 PM"
                    className="h-11 w-full rounded-xl border border-[#101420]/15 bg-white px-3.5 text-sm text-[#101420] focus:border-[#2454EE] focus:outline-none"
                  />
                </div>

                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={() => setIsVeg((prev) => !prev)}
                    aria-pressed={isVeg}
                    className={`h-11 w-full rounded-xl border px-4 text-xs font-bold transition-colors ${
                      isVeg
                        ? 'border-[#15803D] bg-[#D9FF54] text-[#101420]'
                        : 'border-[#101420]/15 bg-white text-[#101420]'
                    }`}
                  >
                    {isVeg ? 'Dietary: Pure Veg ✓' : 'Dietary: Contains Non-Veg'}
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#101420]" htmlFor="meal-notes">
                  What’s in the plate? (Optional)
                </label>
                <textarea
                  id="meal-notes"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe portions, packaging, or allergen notes..."
                  className="w-full rounded-xl border border-[#101420]/15 bg-white p-3.5 text-sm text-[#101420] focus:border-[#2454EE] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="h-11 rounded-full px-5 text-xs font-bold text-[#101420]/70 hover:text-[#101420]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#D9FF54] px-6 text-xs font-extrabold text-[#101420] transition-transform hover:scale-[1.02]"
                >
                  Publish Surplus Batch
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
