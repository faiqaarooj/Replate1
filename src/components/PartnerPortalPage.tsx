import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  HeartHandshake,
  History,
  LayoutDashboard,
  Menu,
  Minus,
  Package,
  Plus,
  PlusCircle,
  ReceiptText,
  Settings,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  AREA_LABELS,
  AreaKey,
  BAKERY_BAG_IMAGE,
  CurrencyCode,
  FoodCategory,
  formatMoney,
  fromInputPrice,
  HERO_CROISSANTS_IMAGE,
  HERO_THALI_IMAGE,
  INITIAL_PARTNER_QUEUE_SEED,
  KRAFT_BOWL_IMAGE,
  Reservation,
  SurplusMeal,
  toInputPrice,
  VendorAssignedConfig,
  VendorType,
} from '../data/surplusMeals';

export interface PartnerProfile {
  vendorName: string;
  vendorType: VendorType;
  area: AreaKey;
  neighborhood: string;
  assignedConfig?: VendorAssignedConfig;
}

export type PartnerTab =
  | 'overview'
  | 'create'
  | 'manage'
  | 'reservations'
  | 'verify'
  | 'donations'
  | 'history'
  | 'settings';

interface PartnerPortalPageProps {
  partner: PartnerProfile | null;
  meals: SurplusMeal[];
  reservations: Reservation[];
  currency?: CurrencyCode;
  onChangeCurrency?: (next: CurrencyCode) => void;
  initialTab?: PartnerTab;
  onSetPartner: (profile: PartnerProfile | null) => void;
  onAddSurplusMeal: (meal: SurplusMeal) => void;
  onUpdateMeal: (mealId: string, patch: Partial<SurplusMeal>) => void;
  onUpdateMealPlates: (mealId: string, nextPlates: number) => void;
  onRemoveMeal: (mealId: string) => void;
  onReserveMeal: (meal: SurplusMeal, quantity: number) => Reservation;
  onMarkCollected: (reservationId: string) => void;
  onViewCustomerList: () => void;
  onBackToLanding: () => void;
}

const VENDOR_TYPES: VendorType[] = ['Restaurant', 'Bakery', 'Cafe', 'Hostel Mess'];
const AREA_KEYS: AreaKey[] = ['campus', 'central', 'market'];

const PHOTO_OPTIONS = [
  { label: 'Homestyle Thali', src: HERO_THALI_IMAGE, alt: 'Homestyle Dal and Roti Thali' },
  { label: 'Butter Croissants', src: HERO_CROISSANTS_IMAGE, alt: 'French Butter Croissants' },
  { label: 'Samosa & Chai', src: BAKERY_BAG_IMAGE, alt: 'Samosa and Kulhad Chai Pack' },
  { label: 'Veg Pulao Bowl', src: KRAFT_BOWL_IMAGE, alt: 'Evening Veg Pulao Bowl' },
];

const CATEGORY_BOXES: Array<{
  id: string;
  title: string;
  subtitle: string;
  photoIdx: number;
  tagId: string;
  presets: Array<{ name: string; desc: string; orig: string; disc: string }>;
}> = [
  {
    id: 'meals',
    title: 'Hot Meals & Thalis',
    subtitle: 'Dal, rice, rotis & curries',
    photoIdx: 0,
    tagId: 'desi',
    presets: [
      {
        name: 'Homestyle Dal & Roti Thali',
        desc: 'Yellow tadka dal, seasonal sabzi, steamed basmati rice, and 2 whole-wheat rotis packed fresh.',
        orig: '520',
        disc: '180',
      },
      {
        name: 'Evening Paneer Rice Box',
        desc: 'Paneer masala with jeera rice and fresh cucumber salad packed warm before close.',
        orig: '600',
        disc: '210',
      },
    ],
  },
  {
    id: 'bakery',
    title: 'Bakery & Pastries',
    subtitle: 'Croissants, loaves & buns',
    photoIdx: 1,
    tagId: 'bakery',
    presets: [
      {
        name: 'Assorted Butter Croissants (Box of 3)',
        desc: 'Flaky French-butter croissants baked this morning, packed in parchment paper.',
        orig: '720',
        disc: '260',
      },
      {
        name: 'Evening Artisan Bread & Bun Bag',
        desc: 'Fresh sourdough loaf and herb buns remaining from today’s bake.',
        orig: '620',
        disc: '210',
      },
    ],
  },
  {
    id: 'snacks',
    title: 'Snacks & Chai Packs',
    subtitle: 'Samosas, puffs & sandwiches',
    photoIdx: 2,
    tagId: 'snacks',
    presets: [
      {
        name: 'Evening Samosa & Chai Pack',
        desc: 'Crispy potato samosas with mint chutney and hot ginger chai.',
        orig: '320',
        disc: '110',
      },
      {
        name: 'Grilled Sandwich Combo Box',
        desc: '2 toasted veg club sandwiches with spicy green chutney.',
        orig: '420',
        disc: '150',
      },
    ],
  },
  {
    id: 'bowls',
    title: 'Rice Bowls & Combos',
    subtitle: 'Single-pack evening bowls',
    photoIdx: 3,
    tagId: 'desi',
    presets: [
      {
        name: 'Evening Veg Pulao Bowl',
        desc: 'Spiced basmati pulao with roasted veggies and cool mint raita.',
        orig: '480',
        disc: '170',
      },
      {
        name: 'Rajma Chawal Comfort Bowl',
        desc: 'Slow-simmered Kashmiri rajma over steamed rice in a sealed kraft bowl.',
        orig: '450',
        disc: '160',
      },
    ],
  },
];

const QTY_PRESETS = ['5', '10', '15', '20'];
const TIME_PRESETS = [
  { label: '8:30 PM', value: '20:30' },
  { label: '9:00 PM', value: '21:00' },
  { label: '9:30 PM', value: '21:30' },
  { label: '10:00 PM', value: '22:00' },
];
const DISCOUNT_PRESETS = [
  { label: '50% OFF', pct: 50 },
  { label: '60% OFF', pct: 60 },
  { label: '70% OFF', pct: 70 },
  { label: 'FREE (0)', pct: 100 },
];

const CREATE_STEPS = [
  { num: 1, label: 'Category & Photo' },
  { num: 2, label: 'Dish Details' },
  { num: 3, label: 'Plates & Window' },
  { num: 4, label: 'Price & Publish' },
] as const;

function formatTime24To12(time24: string): string {
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return '9:30 PM';
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export const PartnerPortalPage: React.FC<PartnerPortalPageProps> = ({
  partner,
  meals,
  reservations,
  currency: controlledCurrency,
  onChangeCurrency,
  initialTab = 'overview',
  onSetPartner,
  onAddSurplusMeal,
  onUpdateMeal,
  onUpdateMealPlates,
  onRemoveMeal,
  onReserveMeal,
  onMarkCollected,
  onViewCustomerList,
  onBackToLanding,
}) => {
  const [localCurrency, setLocalCurrency] = useState<CurrencyCode>(controlledCurrency ?? 'PKR');
  const currency: CurrencyCode = controlledCurrency ?? localCurrency;
  const setCurrency = (next: CurrencyCode) => {
    setLocalCurrency(next);
    onChangeCurrency?.(next);
  };

  const activePartner: PartnerProfile = partner || {
    vendorName: 'Hostel 4 Annapurna Mess',
    vendorType: 'Hostel Mess',
    area: 'campus',
    neighborhood: 'University Gate Road',
    assignedConfig: {
      assignedHandler: 'Campus Ops · Sara N.',
      assignedZone: 'University Gate Road',
      areaKey: 'campus',
      discountPolicy: '50–70% Standard Surplus',
      pickupWindowAssigned: '8:30 PM – 9:30 PM',
      maxDailyBatches: 25,
      checklist: {
        fssaiVerified: true,
        pinKitIssued: true,
        freeDonationEnabled: true,
        mapPinActive: true,
      },
      adminInstructions:
        'Pack surplus evening thalis 30 mins before mess close and verify 4-digit PIN before handover.',
    },
  };

  const [activeTab, setActiveTab] = useState<PartnerTab>(initialTab);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Local seed queue state for partner-only entries so verification works smoothly
  const [localPartnerQueue, setLocalPartnerQueue] = useState<Reservation[]>(INITIAL_PARTNER_QUEUE_SEED);

  // Step-by-step Create Food Listing state
  const [createStep, setCreateStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedCategoryBox, setSelectedCategoryBox] = useState<string>('meals');
  const [photoIndex, setPhotoIndex] = useState(0);
  const [dishName, setDishName] = useState('Homestyle Dal & Roti Thali');
  const [description, setDescription] = useState(
    'Yellow tadka dal, seasonal sabzi, steamed basmati rice, and 2 whole-wheat rotis packed fresh.'
  );
  const [selectedTags, setSelectedTags] = useState<string[]>(['desi', 'veg']);
  const [originalPrice, setOriginalPrice] = useState(() => toInputPrice(520, currency));
  const [replatePrice, setReplatePrice] = useState(() => toInputPrice(180, currency));
  const [availableQty, setAvailableQty] = useState('10');
  const [deadlineTime, setDeadlineTime] = useState('21:30');
  const [createError, setCreateError] = useState('');
  const [publishedBanner, setPublishedBanner] = useState<SurplusMeal | null>(null);
  const prevCurrencyRef = useRef<CurrencyCode>(currency);

  React.useEffect(() => {
    if (prevCurrencyRef.current !== currency) {
      const oldCurrency = prevCurrencyRef.current;
      const origPkrValue = fromInputPrice(Number(originalPrice) || 0, oldCurrency);
      const discPkrValue = fromInputPrice(Number(replatePrice) || 0, oldCurrency);
      setOriginalPrice(toInputPrice(origPkrValue || 520, currency));
      setReplatePrice(toInputPrice(discPkrValue, currency));
      prevCurrencyRef.current = currency;
    }
  }, [currency, originalPrice, replatePrice]);

  React.useEffect(() => {
    setActiveTab(initialTab);
    if (initialTab === 'create') {
      setCreateStep(1);
      setCreateError('');
      setPublishedBanner(null);
    }
  }, [initialTab]);

  // 4-Digit PIN Verifier state
  const [pinDigits, setPinDigits] = useState<[string, string, string, string]>(['4', '8', '2', '1']);
  const pinInputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const [verifyFeedback, setVerifyFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Donation banner state
  const [donationSuccessId, setDonationSuccessId] = useState<string | null>(null);

  // Partner Settings edit state
  const [editShopName, setEditShopName] = useState(activePartner.vendorName);
  const [editShopType, setEditShopType] = useState<VendorType>(activePartner.vendorType);
  const [editShopArea, setEditShopArea] = useState<AreaKey>(activePartner.area);
  const [editShopNeighborhood, setEditShopNeighborhood] = useState(activePartner.neighborhood);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState('');

  React.useEffect(() => {
    setEditShopName(activePartner.vendorName);
    setEditShopType(activePartner.vendorType);
    setEditShopArea(activePartner.area);
    setEditShopNeighborhood(activePartner.neighborhood);
  }, [
    activePartner.vendorName,
    activePartner.vendorType,
    activePartner.area,
    activePartner.neighborhood,
  ]);

  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  // Match partner's meals (Annapurna Mess also includes campus demo dishes for cohesive overview)
  const partnerMeals = useMemo(() => {
    const target = activePartner.vendorName.trim().toLowerCase();
    const isDemoCampus = target.includes('annapurna');
    const matched = meals.filter((m) => {
      const mVendor = m.vendorName.trim().toLowerCase();
      if (mVendor === target || mVendor.includes(target) || target.includes(mVendor)) return true;
      if (isDemoCampus && (m.id === 'meal-1' || m.id === 'meal-5' || m.id === 'meal-3')) return true;
      return false;
    });
    return matched;
  }, [meals, activePartner.vendorName]);

  // Combined partner reservations queue (global student reservations matching this partner + local queue seeds)
  const combinedQueue = useMemo(() => {
    const partnerMealIds = new Set(partnerMeals.map((m) => m.id));
    const target = activePartner.vendorName.trim().toLowerCase();
    const isDemoCampus = target.includes('annapurna');

    const globalMatches = reservations.filter((r) => {
      const rVendor = r.vendorName.trim().toLowerCase();
      return (
        partnerMealIds.has(r.mealId) ||
        rVendor.includes(target) ||
        target.includes(rVendor) ||
        (isDemoCampus && r.code.replace(/[^0-9]/g, '') === '4821')
      );
    });

    const merged = [...globalMatches];
    if (isDemoCampus) {
      localPartnerQueue.forEach((seedItem) => {
        if (!merged.some((m) => m.code === seedItem.code)) {
          merged.push(seedItem);
        }
      });
    }
    return merged;
  }, [reservations, localPartnerQueue, partnerMeals, activePartner.vendorName]);

  const waitingPickups = useMemo(
    () => combinedQueue.filter((r) => r.status !== 'collected'),
    [combinedQueue]
  );

  const collectedPickups = useMemo(
    () => combinedQueue.filter((r) => r.status === 'collected'),
    [combinedQueue]
  );

  const urgentBatch = useMemo(() => {
    return (
      partnerMeals.find((m) => m.id === 'meal-5' && m.platesLeft > 0) ||
      partnerMeals.find((m) => m.platesLeft > 0 && !m.isFreeDonation) ||
      partnerMeals[0]
    );
  }, [partnerMeals]);

  const totalRevenueToday = useMemo(() => {
    const liveCollected = collectedPickups.reduce((sum, r) => sum + r.totalPrice, 0);
    return 7800 + liveCollected;
  }, [collectedPickups]);

  const portionsSoldToday = useMemo(() => {
    const qtySum = combinedQueue.reduce((sum, r) => sum + r.quantity, 0);
    return 40 + qtySum;
  }, [combinedQueue]);

  // Live calculations for Create Listing
  const origNum = Number(originalPrice);
  const discNum = Number(replatePrice);
  const origPkr = fromInputPrice(Number.isFinite(origNum) ? origNum : 0, currency);
  const discPkr = fromInputPrice(Number.isFinite(discNum) ? discNum : 0, currency);
  const qtyNum = Number(availableQty);
  const autoDiscountPct =
    origPkr > 0 && discPkr >= 0 && discPkr < origPkr
      ? Math.round(((origPkr - discPkr) / origPkr) * 100)
      : 0;
  const formattedDeadline = formatTime24To12(deadlineTime);
  const selectedPhoto = PHOTO_OPTIONS[photoIndex % PHOTO_OPTIONS.length];
  const previewIsVeg = !selectedTags.includes('nonveg');

  const toggleListingTag = (tagId: string) => {
    if (tagId === 'veg') {
      setSelectedTags((prev) => [...prev.filter((t) => t !== 'nonveg'), 'veg']);
      return;
    }
    if (tagId === 'nonveg') {
      setSelectedTags((prev) => [...prev.filter((t) => t !== 'veg'), 'nonveg']);
      return;
    }
    setSelectedTags((prev) =>
      prev.includes(tagId) ? prev.filter((t) => t !== tagId) : [...prev, tagId]
    );
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');
    if (!dishName.trim()) {
      setCreateError('Please enter a food name.');
      return;
    }
    if (!Number.isFinite(origNum) || origNum <= 0 || !Number.isFinite(discNum) || discNum < 0) {
      setCreateError('Please enter valid meal prices.');
      return;
    }
    if (discPkr >= origPkr) {
      setCreateError('Discounted price must be lower than original price.');
      return;
    }
    if (!Number.isFinite(qtyNum) || qtyNum < 1) {
      setCreateError('Please enter at least 1 available portion.');
      return;
    }

    let derivedCategory: FoodCategory = 'mess';
    if (selectedTags.includes('bakery')) derivedCategory = 'bakery';
    else if (selectedTags.includes('snacks')) derivedCategory = 'cafe';
    else if (activePartner.vendorType === 'Restaurant') derivedCategory = 'restaurants';
    else if (activePartner.vendorType === 'Bakery') derivedCategory = 'bakery';
    else if (activePartner.vendorType === 'Cafe') derivedCategory = 'cafe';

    const newMeal: SurplusMeal = {
      id: `vendor-${Date.now()}`,
      dishName: dishName.trim(),
      vendorName: activePartner.vendorName,
      vendorType: activePartner.vendorType,
      category: derivedCategory,
      area: activePartner.area,
      neighborhood: activePartner.neighborhood,
      distanceKm: activePartner.area === 'campus' ? 0.3 : 0.7,
      originalPrice: origPkr,
      replatePrice: discPkr,
      platesLeft: Math.round(qtyNum),
      pickupWindow: `Pickup by ${formattedDeadline}`,
      isVeg: previewIsVeg,
      dietLabel: `${activePartner.vendorType.toUpperCase()} • ${previewIsVeg ? 'VEG' : 'NON-VEG'}`,
      description:
        description.trim() || `Fresh surplus batch from ${activePartner.vendorName} packed for pickup.`,
      imageUrl: selectedPhoto.src,
      rating: 4.9,
      pickupsCount: 1,
      isFreeDonation: discPkr === 0,
    };

    onAddSurplusMeal(newMeal);
    setPublishedBanner(newMeal);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  // PIN verifier handlers
  const enteredPin = pinDigits.join('');
  const matchedReservation = useMemo(() => {
    if (enteredPin.length !== 4) return null;
    return (
      combinedQueue.find((r) => r.code.replace(/[^0-9]/g, '') === enteredPin) || null
    );
  }, [enteredPin, combinedQueue]);

  const handlePinBoxChange = (index: number, raw: string) => {
    const clean = raw.replace(/[^0-9]/g, '').slice(-1);
    const next: [string, string, string, string] = [...pinDigits] as [
      string,
      string,
      string,
      string,
    ];
    next[index] = clean;
    setPinDigits(next);
    setVerifyFeedback(null);
    if (clean && index < 3) {
      pinInputRefs.current[index + 1]?.focus();
    }
  };

  const handlePinKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !pinDigits[index] && index > 0) {
      pinInputRefs.current[index - 1]?.focus();
    }
  };

  const markReservationCollected = (res: Reservation) => {
    const isGlobal = reservations.some((r) => r.id === res.id);
    if (isGlobal) {
      onMarkCollected(res.id);
    } else {
      setLocalPartnerQueue((prev) =>
        prev.map((r) =>
          r.id === res.id ? { ...r, status: 'collected', collectedDateLabel: 'Collected Today' } : r
        )
      );
    }
  };

  const handleVerifyPinButton = () => {
    setVerifyFeedback(null);
    if (enteredPin.length !== 4) {
      setVerifyFeedback({
        type: 'error',
        message: 'Enter all 4 digits of the student’s pickup code.',
      });
      return;
    }
    if (!matchedReservation) {
      setVerifyFeedback({
        type: 'error',
        message: `No reservation matches code #${enteredPin}. Check the queue below.`,
      });
      return;
    }
    if (matchedReservation.status === 'collected') {
      setVerifyFeedback({
        type: 'error',
        message: `Code #${enteredPin} (${matchedReservation.customerName || 'Student'}) was already marked collected.`,
      });
      return;
    }
    markReservationCollected(matchedReservation);
    setVerifyFeedback({
      type: 'success',
      message: `Code #${enteredPin} verified! Hand over ${matchedReservation.dishName} (x${matchedReservation.quantity}) to ${matchedReservation.customerName || 'Customer'} and collect ${formatMoney(matchedReservation.totalPrice, currency, { showFreeLabel: true })}.`,
    });
  };

  const handleSelectPickupCode = (code: string) => {
    const digits = code.replace(/[^0-9]/g, '').padStart(4, '0').slice(0, 4);
    setPinDigits([digits[0], digits[1], digits[2], digits[3]]);
    setVerifyFeedback(null);
    setActiveTab('verify');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleMarkFreeNow = (meal: SurplusMeal) => {
    onUpdateMeal(meal.id, {
      replatePrice: 0,
      isFreeDonation: true,
      dietLabel: `FREE DONATION • ${meal.isVeg ? 'VEG' : 'NON-VEG'}`,
    });
    setDonationSuccessId(meal.id);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editShopName.trim() || !editShopNeighborhood.trim()) return;
    onSetPartner({
      vendorName: editShopName.trim(),
      vendorType: editShopType,
      area: editShopArea,
      neighborhood: editShopNeighborhood.trim(),
      assignedConfig: activePartner.assignedConfig,
    });
    setSettingsSavedMsg('Partner kitchen details updated.');
  };

  const handleSimulateOrder = () => {
    const targetMeal = partnerMeals.find((m) => m.platesLeft > 0) || partnerMeals[0];
    if (!targetMeal) return;
    if (targetMeal.platesLeft <= 0) onUpdateMealPlates(targetMeal.id, 3);
    const created = onReserveMeal({ ...targetMeal, platesLeft: Math.max(1, targetMeal.platesLeft) }, 1);
    const digits = created.code.replace(/[^0-9]/g, '');
    setPinDigits([digits[0], digits[1], digits[2], digits[3]]);
    setVerifyFeedback({
      type: 'success',
      message: `Simulated student reservation #${digits} created and loaded into the verifier.`,
    });
  };

  const navItems: Array<{
    id: PartnerTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'create', label: 'Create Listing', icon: <PlusCircle className="h-4 w-4" /> },
    { id: 'manage', label: 'Manage Listings', icon: <Package className="h-4 w-4" /> },
    {
      id: 'reservations',
      label: 'Reservations',
      icon: <ReceiptText className="h-4 w-4" />,
      badge: waitingPickups.length,
    },
    { id: 'verify', label: 'Verify Pickup', icon: <ShieldCheck className="h-4 w-4" /> },
    { id: 'donations', label: 'Free Donations', icon: <HeartHandshake className="h-4 w-4" /> },
    { id: 'history', label: 'Listing History', icon: <History className="h-4 w-4" /> },
    { id: 'settings', label: 'Partner Settings', icon: <Settings className="h-4 w-4" /> },
  ];

  const renderSidebar = () => (
    <div className="flex h-full flex-col justify-between gap-6 p-6">
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="flex items-center gap-2 text-left"
          >
            <span className="font-archivo text-xl tracking-tight text-[#214B38]">replate</span>
            <span className="rounded-full border border-[#214B38] bg-[#3567D6] px-2 py-0.5 text-[11px] font-bold text-white uppercase">
              PARTNER
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close partner menu"
            className="rounded-full border border-[#214B38] p-1 text-[#214B38] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Vendor primary navigation" className="flex flex-col gap-1">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  if (item.id === 'create') {
                    setCreateStep(1);
                    setCreateError('');
                  }
                  setPublishedBanner(null);
                  setMobileNavOpen(false);
                  window.scrollTo({ top: 0, behavior: 'instant' });
                }}
                aria-current={active ? 'page' : undefined}
                className={`flex w-full items-center justify-between rounded-full px-4 py-2 text-left text-sm font-bold whitespace-nowrap transition-colors ${
                  active
                    ? 'border-2 border-[#214B38] bg-[#E3FF78] text-[#214B38]'
                    : 'border-2 border-transparent text-[#214B38] hover:bg-[#F4EFDF]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full border border-[#214B38] bg-[#3567D6] px-1.5 text-xs font-bold text-white tabular-nums">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1 rounded-[16px] border-2 border-[#214B38] bg-[#F4EFDF] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold tracking-wide text-[#002B74] uppercase">
              Partner Status
            </span>
            <span className="rounded-full border border-[#214B38] bg-[#E3FF78] px-2 py-0.5 text-[11px] font-bold text-[#214B38]">
              Verified
            </span>
          </div>
          <p className="truncate font-display text-sm font-extrabold text-[#214B38]">
            {activePartner.vendorName}
          </p>
          <p className="truncate text-xs text-[#49473B]">
            {activePartner.vendorType === 'Hostel Mess'
              ? 'Campus Dining Partner'
              : `${activePartner.vendorType} Partner`}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs font-bold">
          <button
            type="button"
            onClick={onViewCustomerList}
            className="text-[#3567D6] hover:underline"
          >
            Customer Feed ↗
          </button>
          <button
            type="button"
            onClick={onBackToLanding}
            className="text-[#49473B] hover:text-[#214B38] hover:underline"
          >
            Home
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="bg-explore-grid flex min-h-screen text-[#214B38]">
      {/* Desktop Left Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 self-start overflow-y-auto border-r-2 border-[#214B38] bg-white lg:block">
        {renderSidebar()}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#214B38]/60"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 overflow-y-auto border-r-2 border-[#214B38] bg-white">
            {renderSidebar()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#214B38] bg-[#F4EFDF] px-4 py-3.5 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open partner navigation"
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#214B38] bg-white px-3 py-1.5 text-xs font-bold text-[#214B38] lg:hidden"
            >
              <Menu className="h-4 w-4" />
              <span>Menu</span>
            </button>
            <div>
              <span className="inline-flex items-center rounded-full border border-[#3567D6] bg-white px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-[#3567D6] uppercase">
                {activeTab === 'create'
                  ? 'NEW SURPLUS BATCH'
                  : activeTab === 'verify'
                  ? 'COUNTER HANDOFF'
                  : 'VENDOR PORTAL'}
              </span>
              <h1 className="mt-1 font-archivo text-xl leading-none text-[#214B38] uppercase sm:text-2xl">
                {activeTab === 'overview' && 'SURPLUS TO SOLD.'}
                {activeTab === 'create' && 'CREATE FOOD LISTING'}
                {activeTab === 'manage' && 'MANAGE LISTINGS'}
                {activeTab === 'reservations' && 'ACTIVE RESERVATIONS'}
                {activeTab === 'verify' && 'PICKUP CODE VERIFICATION'}
                {activeTab === 'donations' && 'FREE FOOD DONATIONS'}
                {activeTab === 'history' && 'LISTING HISTORY'}
                {activeTab === 'settings' && 'PARTNER SETTINGS'}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="group"
              aria-label="Currency selector"
              className="inline-flex rounded-full border-2 border-[#214B38] bg-white p-0.5 text-xs font-extrabold"
            >
              {(['PKR', 'USD'] as CurrencyCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setCurrency(code)}
                  className={`rounded-full px-3 py-1 transition-colors ${
                    currency === code ? 'bg-[#214B38] text-[#E3FF78]' : 'text-[#214B38]'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('verify')}
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#214B38] bg-white px-4 py-2 text-xs font-bold text-[#214B38] hover:bg-[#FAFFE3]"
            >
              <ClipboardCheck className="h-4 w-4" />
              <span>Verify Code</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPublishedBanner(null);
                setCreateStep(1);
                setCreateError('');
                setActiveTab('create');
              }}
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-5 py-2 text-xs font-bold text-[#214B38] transition-transform hover:-translate-y-0.5"
            >
              <Plus className="h-4 w-4" />
              <span>Post Surplus Batch</span>
            </button>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-7 px-4 py-6 sm:px-8 sm:py-8">
          {/* SCREEN 1: VENDOR OVERVIEW DASHBOARD */}
          {activeTab === 'overview' && (
            <>
              {/* KPI Summary Row */}
              <section
                aria-label="Today's vendor metrics"
                className="grid grid-cols-1 gap-5 md:grid-cols-3"
              >
                <article className="flex flex-col gap-2 rounded-[16px] border-2 border-[#214B38] bg-white p-6">
                  <span className="text-xs font-bold tracking-wide text-[#49473B] uppercase">
                    Revenue Recovered Today
                  </span>
                  <p className="font-archivo text-4xl leading-none text-[#214B38] tabular-nums">
                    {formatMoney(totalRevenueToday, currency)}
                  </p>
                  <span className="inline-flex self-start rounded-full border border-[#214B38] bg-[#E3FF78] px-3 py-0.5 text-xs font-bold text-[#214B38] tabular-nums">
                    +18% vs yesterday
                  </span>
                </article>

                <article className="flex flex-col gap-2 rounded-[16px] border-2 border-[#214B38] bg-white p-6">
                  <span className="text-xs font-bold tracking-wide text-[#49473B] uppercase">
                    Surplus Portions Sold
                  </span>
                  <p className="font-archivo text-4xl leading-none text-[#214B38] tabular-nums">
                    {portionsSoldToday}
                  </p>
                  <span className="text-sm text-[#49473B] tabular-nums">
                    Across {partnerMeals.filter((m) => m.platesLeft > 0).length} active evening
                    batches
                  </span>
                </article>

                <article className="flex flex-col gap-2 rounded-[16px] border-2 border-[#214B38] bg-white p-6">
                  <span className="text-xs font-bold tracking-wide text-[#49473B] uppercase">
                    Pending Customer Pickups
                  </span>
                  <p className="font-archivo text-4xl leading-none text-[#214B38] tabular-nums">
                    {waitingPickups.length}
                  </p>
                  <span className="inline-flex self-start rounded-full border border-[#3567D6] bg-[#EEF0FF] px-3 py-0.5 text-xs font-bold text-[#002B74] tabular-nums">
                    Next expiry in 12 mins
                  </span>
                </article>
              </section>

              {/* Admin-Assigned Setup Strip */}
              {activePartner.assignedConfig && (
                <section
                  aria-label="Admin assigned kitchen setup"
                  className="flex flex-col gap-3 rounded-[16px] border-2 border-[#214B38] bg-[#FAF7EE] p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-[#3567D6]" />
                      <span className="font-display text-sm font-extrabold text-[#214B38]">
                        Admin-Assigned Requirements &amp; Rules
                      </span>
                    </div>
                    <span className="rounded-full border border-[#214B38] bg-[#E3FF78] px-3 py-0.5 text-[11px] font-bold text-[#214B38]">
                      Coordinator: {activePartner.assignedConfig.assignedHandler}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-4">
                    <div>
                      <span className="font-bold text-[#49473B] uppercase">Assigned Zone</span>
                      <p className="mt-0.5 font-bold text-[#214B38]">
                        {activePartner.assignedConfig.assignedZone}
                      </p>
                    </div>
                    <div>
                      <span className="font-bold text-[#49473B] uppercase">Discount Policy</span>
                      <p className="mt-0.5 font-bold text-[#214B38]">
                        {activePartner.assignedConfig.discountPolicy}
                      </p>
                    </div>
                    <div>
                      <span className="font-bold text-[#49473B] uppercase">Pickup Window</span>
                      <p className="mt-0.5 font-bold text-[#214B38] tabular-nums">
                        {activePartner.assignedConfig.pickupWindowAssigned}
                      </p>
                    </div>
                    <div>
                      <span className="font-bold text-[#49473B] uppercase">Daily Batch Cap</span>
                      <p className="mt-0.5 font-bold text-[#214B38] tabular-nums">
                        Up to {activePartner.assignedConfig.maxDailyBatches} plates/day
                      </p>
                    </div>
                  </div>
                </section>
              )}

              {/* Final 15-Minute Free Food / Donation Banner */}
              {urgentBatch && (
                <section
                  aria-label="Final 15-minute expiry alert"
                  className="flex flex-col items-start justify-between gap-4 rounded-[20px] border-2 border-[#214B38] bg-[#F58DB8] p-6 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-[#214B38] bg-white text-[#214B38]">
                      <HeartHandshake className="h-6 w-6" />
                    </div>
                    <div>
                      <h2 className="font-display text-lg font-extrabold text-[#0A3826]">
                        {urgentBatch.isFreeDonation || donationSuccessId === urgentBatch.id
                          ? `Free Rescue Live: ${urgentBatch.dishName} (${urgentBatch.platesLeft} left)`
                          : `Final 15 Minutes: ${urgentBatch.dishName} (${urgentBatch.platesLeft} left)`}
                      </h2>
                      <p className="text-sm text-[#0A3826]">
                        {urgentBatch.isFreeDonation || donationSuccessId === urgentBatch.id
                          ? 'Remaining portions are now marked Free Food so nearby customers can rescue them immediately.'
                          : 'Expires at 8:30 PM. Mark remaining portions as Free Food so nearby customers can rescue them before closing.'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={urgentBatch.isFreeDonation}
                    onClick={() => handleMarkFreeNow(urgentBatch)}
                    className={`shrink-0 rounded-full border-2 border-[#214B38] px-6 py-2.5 text-sm font-bold ${
                      urgentBatch.isFreeDonation
                        ? 'bg-[#E3FF78] text-[#214B38]'
                        : 'bg-[#214B38] text-white hover:opacity-95'
                    }`}
                  >
                    {urgentBatch.isFreeDonation ? 'Marked Free ✓' : 'Mark Free Now'}
                  </button>
                </section>
              )}

              {/* Active Inventory + Quick Pickup Queue */}
              <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                {/* Active Food Listings */}
                <section
                  aria-labelledby="active-listings-title"
                  className="overflow-hidden rounded-[16px] border-2 border-[#214B38] bg-white lg:col-span-8"
                >
                  <header className="flex items-center justify-between border-b-2 border-[#214B38] bg-[#FAF7EE] px-5 py-4">
                    <h2
                      id="active-listings-title"
                      className="font-display text-lg font-extrabold text-[#214B38]"
                    >
                      Active Food Listings
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('manage')}
                      className="text-xs font-bold text-[#3567D6] hover:underline"
                    >
                      Manage All →
                    </button>
                  </header>

                  <div className="divide-y divide-[#CBC6B7]">
                    {partnerMeals.map((meal, idx) => (
                      <div
                        key={meal.id}
                        className="flex flex-wrap items-center justify-between gap-4 p-4"
                      >
                        <div className="flex items-center gap-4">
                          {!imgErrors[meal.id] ? (
                            <img
                              src={meal.imageUrl}
                              alt={meal.dishName}
                              referrerPolicy="no-referrer"
                              onError={() => setImgErrors((p) => ({ ...p, [meal.id]: true }))}
                              className="h-14 w-14 shrink-0 rounded-[8px] border border-[#214B38] object-cover"
                            />
                          ) : (
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[8px] border border-[#214B38] bg-[#FAFFE3] text-[10px] font-bold">
                              RePlate
                            </div>
                          )}
                          <div>
                            <h3 className="font-display text-base font-extrabold text-[#214B38]">
                              {meal.dishName}
                            </h3>
                            <p className="text-sm text-[#49473B] tabular-nums">
                              {meal.isFreeDonation || meal.replatePrice === 0 ? (
                                <span className="font-bold text-[#0A3826]">FREE Rescue</span>
                              ) : (
                                <>{formatMoney(meal.replatePrice, currency)}</>
                              )}{' '}
                              (was {formatMoney(meal.originalPrice, currency)}) •{' '}
                              {idx === 1 ? 'Expires in 12 mins' : meal.pickupWindow}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <span
                            className={`rounded-full border border-[#214B38] px-3 py-0.5 text-xs font-bold tabular-nums ${
                              idx === 1 || meal.platesLeft <= 4
                                ? 'bg-[#ED8668] text-[#0A3826]'
                                : 'bg-[#E3FF78] text-[#214B38]'
                            }`}
                          >
                            {meal.platesLeft} left
                          </span>
                          <button
                            type="button"
                            onClick={() => setActiveTab('manage')}
                            className="rounded-full border border-[#214B38] bg-white px-3 py-1 text-xs font-bold text-[#214B38] hover:bg-[#F4EFDF]"
                          >
                            Edit
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Pending Pickup Queue */}
                <section
                  aria-labelledby="pickup-queue-title"
                  className="overflow-hidden rounded-[16px] border-2 border-[#214B38] bg-white lg:col-span-4"
                >
                  <header className="border-b-2 border-[#214B38] bg-[#FAF7EE] px-5 py-4">
                    <h2
                      id="pickup-queue-title"
                      className="font-display text-lg font-extrabold text-[#214B38]"
                    >
                      Next Pickups
                    </h2>
                  </header>

                  <div className="flex flex-col gap-2.5 p-4">
                    {combinedQueue.slice(0, 4).map((order) => {
                      const digits = order.code.replace(/[^0-9]/g, '');
                      const done = order.status === 'collected';
                      return (
                        <button
                          key={order.id}
                          type="button"
                          onClick={() => handleSelectPickupCode(order.code)}
                          className="flex w-full items-center justify-between gap-2 rounded-[10px] border border-[#214B38] bg-[#F4EFDF] p-3 text-left transition-colors hover:bg-[#FAFFE3]"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-[#214B38]">
                              {order.customerName || 'Student Customer'}
                            </p>
                            <p className="truncate text-xs text-[#49473B] tabular-nums">
                              {order.dishName.split(' ').slice(0, 2).join(' ')} x{order.quantity} •{' '}
                              {formatMoney(order.totalPrice, currency, { showFreeLabel: true })}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-[8px] px-2.5 py-1 font-archivo text-sm tabular-nums ${
                              done
                                ? 'border border-[#214B38] bg-[#E3FF78] text-[#214B38]'
                                : 'bg-[#3567D6] text-white'
                            }`}
                          >
                            {digits}
                          </span>
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => setActiveTab('verify')}
                      className="mt-1 w-full rounded-full bg-[#214B38] py-2.5 text-center text-sm font-bold text-white hover:opacity-95"
                    >
                      Open Code Verifier →
                    </button>
                  </div>
                </section>
              </div>
            </>
          )}

          {/* SCREEN 2: STEP-BY-STEP BOX WIZARD FOR VENDOR LISTINGS */}
          {activeTab === 'create' && (
            <>
              {publishedBanner ? (
                <section className="mx-auto flex w-full max-w-3xl flex-col gap-6 rounded-[24px] border-2 border-[#214B38] bg-white p-6 sm:p-8">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-[#214B38] bg-[#E3FF78] text-[#214B38]">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="font-mono text-xs font-bold text-[#3567D6] uppercase">
                        Batch Published
                      </p>
                      <h2 className="mt-1 font-archivo text-2xl text-[#214B38] uppercase">
                        {publishedBanner.dishName} IS LIVE!
                      </h2>
                      <p className="mt-1 text-sm text-[#49473B] tabular-nums">
                        {publishedBanner.platesLeft} portions listed at{' '}
                        {publishedBanner.replatePrice === 0
                          ? 'Free Rescue'
                          : formatMoney(publishedBanner.replatePrice, currency)}{' '}
                        ({publishedBanner.pickupWindow}).
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3 border-t border-[#CBC6B7] pt-5">
                    <button
                      type="button"
                      onClick={() => setActiveTab('overview')}
                      className="rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-6 py-2.5 text-xs font-extrabold text-[#214B38]"
                    >
                      Go to Dashboard Overview
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPublishedBanner(null);
                        setCreateStep(1);
                        setCreateError('');
                      }}
                      className="rounded-full border-2 border-[#214B38] bg-white px-5 py-2.5 text-xs font-bold text-[#214B38] hover:bg-[#FAF7EE]"
                    >
                      + Post Another Batch
                    </button>
                    <button
                      type="button"
                      onClick={onViewCustomerList}
                      className="rounded-full border-2 border-[#214B38] bg-[#214B38] px-5 py-2.5 text-xs font-bold text-white"
                    >
                      View Customer Feed ↗
                    </button>
                  </div>
                </section>
              ) : (
                <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
                  {/* Left Step-by-Step Boxes */}
                  <form
                    onSubmit={handleCreateSubmit}
                    className="flex flex-col gap-6 rounded-[24px] border-2 border-[#214B38] bg-white p-6 sm:p-8 lg:col-span-7"
                  >
                    {/* Step Header + Skip to Overview */}
                    <div className="border-b border-[#CBC6B7] pb-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-[#3567D6] uppercase tabular-nums">
                          Step {createStep} of 4 · {CREATE_STEPS[createStep - 1].label}
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveTab('overview')}
                          className="text-xs font-bold text-[#49473B] underline underline-offset-4 hover:text-[#214B38]"
                        >
                          Skip to Dashboard Overview →
                        </button>
                      </div>

                      <div className="mt-3 grid grid-cols-4 gap-2">
                        {CREATE_STEPS.map((s) => {
                          const active = createStep === s.num;
                          const done = createStep > s.num;
                          return (
                            <button
                              key={s.num}
                              type="button"
                              onClick={() => {
                                setCreateError('');
                                setCreateStep(s.num);
                              }}
                              className={`rounded-[10px] border-2 px-2.5 py-2 text-left transition-colors ${
                                active
                                  ? 'border-[#214B38] bg-[#E3FF78] text-[#214B38]'
                                  : done
                                  ? 'border-[#214B38] bg-[#FAF7EE] text-[#214B38]'
                                  : 'border-[#CBC6B7] bg-white text-[#49473B]'
                              }`}
                            >
                              <span className="block font-mono text-[10px] font-bold tabular-nums">
                                0{s.num}
                              </span>
                              <span className="mt-0.5 block truncate text-[11px] font-bold">
                                {s.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {createError && (
                      <div
                        role="alert"
                        className="rounded-xl border-2 border-[#99452C] bg-[#FFEDE8] px-4 py-3 text-xs font-bold text-[#99452C]"
                      >
                        {createError}
                      </div>
                    )}

                    {/* SCREEN 1: Category & Photo Boxes */}
                    {createStep === 1 && (
                      <div className="flex flex-col gap-5">
                        <div>
                          <h2 className="font-display text-xl font-extrabold text-[#214B38]">
                            What surplus batch are you posting?
                          </h2>
                          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            {CATEGORY_BOXES.map((box) => {
                              const selected = selectedCategoryBox === box.id;
                              return (
                                <button
                                  key={box.id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedCategoryBox(box.id);
                                    setPhotoIndex(box.photoIdx);
                                    const firstPreset = box.presets[0];
                                    setDishName(firstPreset.name);
                                    setDescription(firstPreset.desc);
                                    setOriginalPrice(toInputPrice(Number(firstPreset.orig), currency));
                                    setReplatePrice(toInputPrice(Number(firstPreset.disc), currency));
                                    setSelectedTags((prev) => [
                                      box.tagId,
                                      prev.includes('nonveg') ? 'nonveg' : 'veg',
                                    ]);
                                  }}
                                  className={`flex items-start justify-between gap-2 rounded-[14px] border-2 p-4 text-left transition-colors ${
                                    selected
                                      ? 'border-[#214B38] bg-[#E3FF78] text-[#214B38]'
                                      : 'border-[#214B38]/40 bg-[#FAF7EE] text-[#214B38] hover:border-[#214B38]'
                                  }`}
                                >
                                  <div>
                                    <p className="font-display text-sm font-extrabold">
                                      {box.title}
                                    </p>
                                    <p className="mt-0.5 text-xs text-[#49473B]">{box.subtitle}</p>
                                  </div>
                                  {selected && <Check className="mt-0.5 h-4 w-4 shrink-0" />}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div>
                          <span className="text-xs font-bold text-[#214B38] uppercase">
                            Dietary Choice
                          </span>
                          <div className="mt-2 grid grid-cols-2 gap-3">
                            <button
                              type="button"
                              onClick={() => toggleListingTag('veg')}
                              className={`rounded-[12px] border-2 py-2.5 text-xs font-extrabold transition-colors ${
                                previewIsVeg
                                  ? 'border-[#214B38] bg-[#CDFBE1] text-[#0A3826]'
                                  : 'border-[#214B38]/40 bg-white text-[#214B38]'
                              }`}
                            >
                              Pure Veg
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleListingTag('nonveg')}
                              className={`rounded-[12px] border-2 py-2.5 text-xs font-extrabold transition-colors ${
                                !previewIsVeg
                                  ? 'border-[#214B38] bg-[#FFEDE8] text-[#99452C]'
                                  : 'border-[#214B38]/40 bg-white text-[#214B38]'
                              }`}
                            >
                              Non-Veg
                            </button>
                          </div>
                        </div>

                        <div>
                          <span className="text-xs font-bold text-[#214B38] uppercase">
                            Pick Cover Photo
                          </span>
                          <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                            {PHOTO_OPTIONS.map((pic, idx) => {
                              const selected = photoIndex === idx;
                              return (
                                <button
                                  key={pic.label}
                                  type="button"
                                  onClick={() => setPhotoIndex(idx)}
                                  className={`overflow-hidden rounded-[12px] border-2 text-left transition-transform ${
                                    selected
                                      ? 'border-[#3567D6] ring-2 ring-[#3567D6]/30'
                                      : 'border-[#214B38]/40 hover:border-[#214B38]'
                                  }`}
                                >
                                  <img
                                    src={pic.src}
                                    alt={pic.alt}
                                    referrerPolicy="no-referrer"
                                    className="h-16 w-full object-cover"
                                  />
                                  <span className="block truncate bg-[#FAF7EE] px-2 py-1 text-[11px] font-bold text-[#214B38]">
                                    {pic.label}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* SCREEN 2: Dish Name & Contents Boxes */}
                    {createStep === 2 && (
                      <div className="flex flex-col gap-5">
                        <div>
                          <h2 className="font-display text-xl font-extrabold text-[#214B38]">
                            Name your dish
                          </h2>
                          <p className="mt-1 text-xs text-[#49473B]">
                            Tap a quick preset box or type your own dish name.
                          </p>
                          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            {(
                              CATEGORY_BOXES.find((b) => b.id === selectedCategoryBox) ||
                              CATEGORY_BOXES[0]
                            ).presets.map((preset) => {
                              const selected = dishName === preset.name;
                              return (
                                <button
                                  key={preset.name}
                                  type="button"
                                  onClick={() => {
                                    setDishName(preset.name);
                                    setDescription(preset.desc);
                                    setOriginalPrice(toInputPrice(Number(preset.orig), currency));
                                    setReplatePrice(toInputPrice(Number(preset.disc), currency));
                                  }}
                                  className={`rounded-[12px] border-2 p-3 text-left transition-colors ${
                                    selected
                                      ? 'border-[#214B38] bg-[#E3FF78] text-[#214B38]'
                                      : 'border-[#214B38]/40 bg-[#FAF7EE] text-[#214B38] hover:border-[#214B38]'
                                  }`}
                                >
                                  <p className="text-xs font-extrabold">{preset.name}</p>
                                  <p className="mt-0.5 text-[11px] text-[#49473B] tabular-nums">
                                    Suggested {formatMoney(Number(preset.disc), currency)} (was{' '}
                                    {formatMoney(Number(preset.orig), currency)})
                                  </p>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <label className="flex flex-col gap-1.5">
                          <span className="text-xs font-bold text-[#214B38] uppercase">
                            Dish Name *
                          </span>
                          <input
                            type="text"
                            required
                            value={dishName}
                            onChange={(e) => setDishName(e.target.value)}
                            className="w-full rounded-[12px] border-2 border-[#214B38] bg-white px-4 py-3 text-sm font-medium text-[#214B38] focus:border-[#3567D6] focus:outline-none"
                          />
                        </label>

                        <label className="flex flex-col gap-1.5">
                          <span className="text-xs font-bold text-[#214B38] uppercase">
                            What&apos;s Inside the Pack?
                          </span>
                          <textarea
                            rows={2}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className="w-full rounded-[12px] border-2 border-[#214B38] bg-white px-4 py-2.5 text-sm text-[#214B38] focus:border-[#3567D6] focus:outline-none"
                          />
                        </label>
                      </div>
                    )}

                    {/* SCREEN 3: Plates & Pickup Window Boxes */}
                    {createStep === 3 && (
                      <div className="flex flex-col gap-5">
                        <div>
                          <h2 className="font-display text-xl font-extrabold text-[#214B38]">
                            How many plates &amp; when to collect?
                          </h2>
                          <span className="mt-3 block text-xs font-bold text-[#214B38] uppercase">
                            Tap Available Portions
                          </span>
                          <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                            {QTY_PRESETS.map((qty) => {
                              const selected = availableQty === qty;
                              return (
                                <button
                                  key={qty}
                                  type="button"
                                  onClick={() => setAvailableQty(qty)}
                                  className={`rounded-[12px] border-2 py-3.5 text-center text-sm font-extrabold tabular-nums transition-colors ${
                                    selected
                                      ? 'border-[#214B38] bg-[#E3FF78] text-[#214B38]'
                                      : 'border-[#214B38]/40 bg-[#FAF7EE] text-[#214B38] hover:border-[#214B38]'
                                  }`}
                                >
                                  {qty} plates
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <label className="flex flex-col gap-1.5">
                          <span className="text-xs font-bold text-[#49473B]">
                            Or enter custom quantity
                          </span>
                          <input
                            type="number"
                            min="1"
                            max="200"
                            value={availableQty}
                            onChange={(e) => setAvailableQty(e.target.value)}
                            className="w-full rounded-[12px] border-2 border-[#214B38] bg-white px-4 py-2.5 text-sm font-bold text-[#214B38] tabular-nums focus:border-[#3567D6] focus:outline-none"
                          />
                        </label>

                        <div>
                          <span className="text-xs font-bold text-[#214B38] uppercase">
                            Pickup Deadline Window
                          </span>
                          <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                            {TIME_PRESETS.map((tp) => {
                              const selected = deadlineTime === tp.value;
                              return (
                                <button
                                  key={tp.value}
                                  type="button"
                                  onClick={() => setDeadlineTime(tp.value)}
                                  className={`rounded-[12px] border-2 py-3 text-center text-xs font-extrabold tabular-nums transition-colors ${
                                    selected
                                      ? 'border-[#214B38] bg-[#214B38] text-white'
                                      : 'border-[#214B38]/40 bg-white text-[#214B38] hover:bg-[#FAF7EE]'
                                  }`}
                                >
                                  By {tp.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* SCREEN 4: Price & Discount Boxes */}
                    {createStep === 4 && (
                      <div className="flex flex-col gap-5">
                        <div>
                          <h2 className="font-display text-xl font-extrabold text-[#214B38]">
                            Set your fair surplus price
                          </h2>
                          <p className="mt-1 text-xs text-[#49473B]">
                            Choose a discount box or type your own final price.
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                          {DISCOUNT_PRESETS.map((dp) => {
                            const computedPkr =
                              dp.pct === 100
                                ? 0
                                : Math.max(25, Math.round((origPkr || 520) * (1 - dp.pct / 100)));
                            const computed = toInputPrice(computedPkr, currency);
                            const selected = replatePrice === computed;
                            return (
                              <button
                                key={dp.label}
                                type="button"
                                onClick={() => setReplatePrice(computed)}
                                className={`rounded-[12px] border-2 py-3 text-center text-xs font-extrabold tabular-nums transition-colors ${
                                  selected
                                    ? 'border-[#214B38] bg-[#E3FF78] text-[#214B38]'
                                    : 'border-[#214B38]/40 bg-[#FAF7EE] text-[#214B38] hover:border-[#214B38]'
                                }`}
                              >
                                {dp.label}
                              </button>
                            );
                          })}
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <label className="flex flex-col gap-1 rounded-[14px] border-2 border-[#214B38]/30 bg-[#FAF7EE] p-4">
                            <span className="text-xs font-bold text-[#214B38] uppercase">
                              Original Price ({currency})
                            </span>
                            <input
                              type="number"
                              min={currency === 'USD' ? '0.50' : '20'}
                              step={currency === 'USD' ? '0.25' : '1'}
                              value={originalPrice}
                              onChange={(e) => setOriginalPrice(e.target.value)}
                              className="mt-1 w-full rounded-[10px] border-2 border-[#214B38] bg-white px-3.5 py-2.5 text-sm font-bold text-[#214B38] tabular-nums focus:border-[#3567D6] focus:outline-none"
                            />
                          </label>

                          <label className="flex flex-col gap-1 rounded-[14px] border-2 border-[#214B38]/30 bg-[#FAF7EE] p-4">
                            <span className="text-xs font-bold text-[#214B38] uppercase">
                              Discounted RePlate Price ({currency})
                            </span>
                            <input
                              type="number"
                              min="0"
                              step={currency === 'USD' ? '0.25' : '1'}
                              value={replatePrice}
                              onChange={(e) => setReplatePrice(e.target.value)}
                              className="mt-1 w-full rounded-[10px] border-2 border-[#214B38] bg-white px-3.5 py-2.5 text-sm font-bold text-[#214B38] tabular-nums focus:border-[#3567D6] focus:outline-none"
                            />
                          </label>
                        </div>
                      </div>
                    )}

                    {/* Step Navigation Controls */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#CBC6B7] pt-4">
                      {createStep > 1 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setCreateError('');
                            setCreateStep((prev) => (prev > 1 ? ((prev - 1) as 1 | 2 | 3 | 4) : prev));
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#214B38] bg-white px-5 py-2.5 text-xs font-bold text-[#214B38] hover:bg-[#FAF7EE]"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" />
                          <span>Back</span>
                        </button>
                      ) : (
                        <span className="text-xs font-medium text-[#49473B]">
                          Quick 4-step batch setup
                        </span>
                      )}

                      {createStep < 4 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setCreateError('');
                            if (createStep === 2 && !dishName.trim()) {
                              setCreateError('Please enter a food name.');
                              return;
                            }
                            if (createStep === 3 && (!Number.isFinite(qtyNum) || qtyNum < 1)) {
                              setCreateError('Please enter at least 1 available portion.');
                              return;
                            }
                            setCreateStep((prev) => (prev < 4 ? ((prev + 1) as 1 | 2 | 3 | 4) : prev));
                          }}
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
                          <span>Publish Surplus Batch</span>
                          <CheckCircle2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </form>

                  {/* Right Live Customer Preview */}
                  <aside className="flex flex-col gap-3 lg:sticky lg:top-24 lg:col-span-5">
                  <span className="inline-flex self-start rounded-full border border-[#3567D6] bg-white px-3 py-1 text-xs font-bold text-[#3567D6] uppercase">
                    LIVE CUSTOMER PREVIEW
                  </span>

                  <article className="flex flex-col overflow-hidden rounded-[16px] border-2 border-[#214B38] bg-white">
                    <div className="relative">
                      <img
                        src={selectedPhoto.src}
                        alt={dishName || 'Meal preview'}
                        referrerPolicy="no-referrer"
                        className="h-52 w-full border-b-2 border-[#214B38] object-cover"
                      />
                      <span className="absolute top-3 left-3 inline-flex -rotate-2 items-center rounded-[6px] border-2 border-[#214B38] bg-[#E3FF78] px-2.5 py-1 text-xs font-bold text-[#214B38] tabular-nums">
                        {autoDiscountPct === 100 ? 'FREE' : `-${autoDiscountPct}% OFF`}
                      </span>
                    </div>

                    <div className="flex flex-col gap-2.5 p-5">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full border border-[#214B38] px-2.5 py-0.5 text-xs font-bold ${
                            previewIsVeg
                              ? 'bg-[#CDFBE1] text-[#0A3826]'
                              : 'bg-[#FFEDE8] text-[#99452C]'
                          }`}
                        >
                          {previewIsVeg ? 'Veg' : 'Non-Veg'}
                        </span>
                        <span className="truncate text-xs font-bold text-[#49473B]">
                          {activePartner.vendorName}
                        </span>
                      </div>

                      <h2 className="font-display text-base font-extrabold text-[#214B38]">
                        {dishName || 'Your Dish Name'}
                      </h2>

                      <p className="text-sm text-[#49473B]">
                        {description || 'Description will appear here for nearby students.'}
                      </p>

                      <div className="flex items-baseline justify-between border-t border-[#CBC6B7] pt-3">
                        <div className="flex items-baseline gap-2 tabular-nums">
                          <span className="font-display text-lg font-extrabold text-[#214B38]">
                            {formatMoney(discPkr, currency, { showFreeLabel: true })}
                          </span>
                          <span className="text-sm text-[#49473B] line-through">
                            {formatMoney(origPkr, currency)}
                          </span>
                        </div>
                        <span className="text-xs font-bold text-[#3567D6] tabular-nums">
                          {qtyNum || 0} left • By {formattedDeadline}
                        </span>
                      </div>
                    </div>
                  </article>
                </aside>
              </div>
              )}
            </>
          )}

          {/* SCREEN 3: PICKUP CODE VERIFICATION */}
          {activeTab === 'verify' && (
            <>
              {/* 4-Digit PIN Verification Card */}
              <section
                aria-labelledby="pin-verify-title"
                className="grid grid-cols-1 items-center gap-7 rounded-[24px] border-2 border-[#214B38] bg-white p-6 sm:p-8 lg:grid-cols-12"
              >
                <div className="flex flex-col gap-4 lg:col-span-7">
                  <h2
                    id="pin-verify-title"
                    className="font-display text-2xl font-extrabold text-[#214B38]"
                  >
                    Enter Customer&apos;s 4-Digit Code
                  </h2>
                  <p className="text-sm text-[#49473B]">
                    Ask the customer for their pickup PIN from their RePlate pass. Verification is
                    rate-limited to 5 attempts per booking.
                  </p>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {[0, 1, 2, 3].map((idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          pinInputRefs.current[idx] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={pinDigits[idx]}
                        onChange={(e) => handlePinBoxChange(idx, e.target.value)}
                        onKeyDown={(e) => handlePinKeyDown(idx, e)}
                        aria-label={`Digit ${idx + 1}`}
                        className="h-16 w-16 rounded-[16px] border-2 border-[#214B38] bg-[#F4EFDF] text-center font-archivo text-3xl text-[#214B38] tabular-nums focus:border-[#3567D6] focus:outline-none"
                      />
                    ))}

                    <button
                      type="button"
                      onClick={() => {
                        setPinDigits(['', '', '', '']);
                        setVerifyFeedback(null);
                        pinInputRefs.current[0]?.focus();
                      }}
                      className="ml-1 rounded-full border border-[#CBC6B7] px-3 py-1.5 text-xs font-bold text-[#49473B] hover:border-[#214B38] hover:text-[#214B38]"
                    >
                      Clear
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={handleVerifyPinButton}
                      className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-7 py-3 text-sm font-bold text-[#214B38] transition-transform hover:-translate-y-0.5"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Verify &amp; Mark Collected</span>
                    </button>

                    {partnerMeals.length > 0 && (
                      <button
                        type="button"
                        onClick={handleSimulateOrder}
                        className="rounded-full border border-[#214B38] bg-[#F4EFDF] px-4 py-2.5 text-xs font-bold text-[#214B38] hover:bg-[#FAFFE3]"
                      >
                        + Simulate Student Order
                      </button>
                    )}
                  </div>

                  {verifyFeedback && (
                    <div
                      role="status"
                      className={`rounded-[14px] border-2 px-4 py-3 text-xs font-bold ${
                        verifyFeedback.type === 'success'
                          ? 'border-[#214B38] bg-[#CDFBE1] text-[#0A3826]'
                          : 'border-[#99452C] bg-[#FFEDE8] text-[#99452C]'
                      }`}
                    >
                      {verifyFeedback.message}
                    </div>
                  )}
                </div>

                {/* Matched Reservation Preview */}
                <div
                  className={`flex flex-col gap-2.5 rounded-[20px] border-2 border-[#214B38] p-6 lg:col-span-5 ${
                    matchedReservation ? 'bg-[#FAFFE3]' : 'bg-[#F4EFDF]'
                  }`}
                >
                  {matchedReservation ? (
                    <>
                      <div className="flex items-center justify-between">
                        <span
                          className={`rounded-full border border-[#214B38] px-3 py-0.5 text-xs font-bold ${
                            matchedReservation.status === 'collected'
                              ? 'bg-[#CDFBE1] text-[#0A3826]'
                              : 'bg-[#E3FF78] text-[#214B38]'
                          }`}
                        >
                          {matchedReservation.status === 'collected'
                            ? 'ALREADY COLLECTED'
                            : 'CODE MATCHED'}
                        </span>
                        <span className="font-bold text-[#3567D6] tabular-nums">
                          #{matchedReservation.code.replace(/[^0-9]/g, '')}
                        </span>
                      </div>
                      <h3 className="font-display text-lg font-extrabold text-[#214B38]">
                        {matchedReservation.customerName || 'Student Customer'}
                      </h3>
                      <p className="text-sm text-[#214B38]">
                        {matchedReservation.dishName} (x{matchedReservation.quantity})
                      </p>
                      <div className="flex items-center justify-between border-t border-[#214B38] pt-3 tabular-nums">
                        <span className="text-xs font-bold text-[#49473B]">Amount</span>
                        <span className="font-display text-lg font-extrabold text-[#214B38]">
                          {formatMoney(matchedReservation.totalPrice, currency, { showFreeLabel: true })}
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="py-4 text-center">
                      <p className="text-xs font-bold text-[#002B74] uppercase">
                        {enteredPin.length === 4 ? 'NO MATCH FOUND' : 'WAITING FOR 4-DIGIT PIN'}
                      </p>
                      <p className="mt-1 text-sm text-[#49473B]">
                        {enteredPin.length === 4
                          ? `No reservation found for #${enteredPin}. Click any pending order below to load its PIN.`
                          : 'Type the 4 digits from the customer pass or click a row below.'}
                      </p>
                    </div>
                  )}
                </div>
              </section>

              {/* Active Reservations Table */}
              <section
                aria-labelledby="reservations-table-title"
                className="overflow-hidden rounded-[16px] border-2 border-[#214B38] bg-white"
              >
                <header className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#214B38] bg-[#FAF7EE] px-5 py-4">
                  <h2
                    id="reservations-table-title"
                    className="font-display text-lg font-extrabold text-[#214B38]"
                  >
                    Active Reservations Queue
                  </h2>
                  <span className="text-xs font-bold text-[#49473B] tabular-nums">
                    Showing {combinedQueue.length} counter reservations ({waitingPickups.length}{' '}
                    pending)
                  </span>
                </header>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead className="border-b border-[#CBC6B7] bg-[#F4EFDF]">
                      <tr>
                        <th className="p-4 text-xs font-bold text-[#214B38] uppercase">Customer</th>
                        <th className="p-4 text-xs font-bold text-[#214B38] uppercase">
                          Meal Item
                        </th>
                        <th className="p-4 text-xs font-bold text-[#214B38] uppercase">Qty</th>
                        <th className="p-4 text-xs font-bold text-[#214B38] uppercase">Deadline</th>
                        <th className="p-4 text-xs font-bold text-[#214B38] uppercase">Status</th>
                        <th className="p-4 text-right text-xs font-bold text-[#214B38] uppercase">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#CBC6B7]">
                      {combinedQueue.map((row) => {
                        const isCollected = row.status === 'collected';
                        const digits = row.code.replace(/[^0-9]/g, '');
                        return (
                          <tr key={row.id} className="hover:bg-[#FAF7EE]">
                            <td className="p-4">
                              <button
                                type="button"
                                onClick={() => handleSelectPickupCode(row.code)}
                                className="text-left font-bold text-[#214B38] hover:text-[#3567D6]"
                              >
                                {row.customerName || 'Student Customer'}
                                <span className="ml-2 font-mono text-xs text-[#3567D6]">
                                  #{digits}
                                </span>
                              </button>
                            </td>
                            <td className="p-4 text-sm text-[#49473B]">{row.dishName}</td>
                            <td className="p-4 text-sm font-bold text-[#214B38] tabular-nums">
                              {row.quantity}
                            </td>
                            <td className="p-4 text-sm text-[#214B38] tabular-nums">
                              {row.pickupWindow.replace('Pickup Today by ', '').replace('Pickup by ', '')}
                            </td>
                            <td className="p-4">
                              {isCollected ? (
                                <span className="rounded-full border border-[#214B38] bg-[#E3FF78] px-3 py-0.5 text-xs font-bold text-[#214B38]">
                                  Collected
                                </span>
                              ) : (
                                <span className="rounded-full border border-[#3567D6] bg-[#EEF0FF] px-3 py-0.5 text-xs font-bold text-[#002B74]">
                                  Awaiting Pickup
                                </span>
                              )}
                            </td>
                            <td className="p-4 text-right">
                              {isCollected ? (
                                <span className="text-xs font-bold text-[#49473B]">Done</span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => markReservationCollected(row)}
                                  className="rounded-full border border-[#214B38] bg-[#E3FF78] px-4 py-1 text-xs font-bold text-[#214B38] hover:bg-[#D9FF54]"
                                >
                                  Mark Collected
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}

          {/* TAB: MANAGE LISTINGS */}
          {activeTab === 'manage' && (
            <section className="flex flex-col gap-4">
              {partnerMeals.length === 0 ? (
                <div className="rounded-[20px] border-2 border-[#214B38] bg-white p-10 text-center">
                  <p className="font-display text-lg font-extrabold text-[#214B38]">
                    No active food listings yet
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('create')}
                    className="mt-4 rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-6 py-2.5 text-xs font-bold text-[#214B38]"
                  >
                    Create Food Listing →
                  </button>
                </div>
              ) : (
                partnerMeals.map((meal) => (
                  <div
                    key={meal.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border-2 border-[#214B38] bg-white p-5"
                  >
                    <div className="flex items-center gap-4">
                      <img
                        src={meal.imageUrl}
                        alt={meal.dishName}
                        referrerPolicy="no-referrer"
                        className="h-16 w-16 shrink-0 rounded-[10px] border border-[#214B38] object-cover"
                      />
                      <div>
                        <h2 className="font-display text-base font-extrabold text-[#214B38]">
                          {meal.dishName}
                        </h2>
                        <p className="text-xs text-[#49473B]">
                          {meal.isFreeDonation || meal.replatePrice === 0 ? (
                            <strong className="text-[#0A3826]">FREE Rescue</strong>
                          ) : (
                            <>
                              Sale Price: <strong className="text-[#214B38]">{formatMoney(meal.replatePrice, currency)}</strong>
                            </>
                          )}{' '}
                          (Original {formatMoney(meal.originalPrice, currency)}) ·{' '}
                          <Clock className="inline h-3 w-3" /> {meal.pickupWindow}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div className="inline-flex items-center rounded-full border-2 border-[#214B38] bg-[#F4EFDF]">
                        <button
                          type="button"
                          aria-label={`Decrease plates for ${meal.dishName}`}
                          onClick={() =>
                            onUpdateMealPlates(meal.id, Math.max(0, meal.platesLeft - 1))
                          }
                          className="flex h-9 w-9 items-center justify-center text-[#214B38]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-20 px-2 text-center text-xs font-bold text-[#214B38] tabular-nums">
                          {meal.platesLeft > 0 ? `${meal.platesLeft} left` : 'Sold out'}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase plates for ${meal.dishName}`}
                          onClick={() => onUpdateMealPlates(meal.id, meal.platesLeft + 1)}
                          className="flex h-9 w-9 items-center justify-center text-[#214B38]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {!meal.isFreeDonation && meal.platesLeft > 0 && (
                        <button
                          type="button"
                          onClick={() => handleMarkFreeNow(meal)}
                          className="rounded-full border border-[#214B38] bg-[#FFD9E5] px-3.5 py-2 text-xs font-bold text-[#0A3826] hover:bg-[#F58DB8]"
                        >
                          Mark Free
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onRemoveMeal(meal.id)}
                        className="inline-flex h-9 items-center gap-1 rounded-full border border-[#214B38] bg-[#FAF7EE] px-3 text-xs font-bold text-[#214B38] hover:bg-[#FFEDE8] hover:text-[#99452C]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </section>
          )}

          {/* TAB: RESERVATIONS */}
          {activeTab === 'reservations' && (
            <section className="overflow-hidden rounded-[16px] border-2 border-[#214B38] bg-white">
              <header className="flex items-center justify-between border-b-2 border-[#214B38] bg-[#FAF7EE] px-5 py-4">
                <h2 className="font-display text-lg font-extrabold text-[#214B38]">
                  Customer Reservations ({combinedQueue.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('verify')}
                  className="rounded-full border border-[#214B38] bg-[#E3FF78] px-4 py-1 text-xs font-bold text-[#214B38]"
                >
                  Open PIN Verifier →
                </button>
              </header>
              <div className="divide-y divide-[#CBC6B7]">
                {combinedQueue.map((row) => {
                  const digits = row.code.replace(/[^0-9]/g, '');
                  const done = row.status === 'collected';
                  return (
                    <div
                      key={row.id}
                      className="flex flex-wrap items-center justify-between gap-4 p-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-[6px] bg-[#3567D6] px-2.5 py-0.5 font-mono text-xs font-bold text-white">
                            #{digits}
                          </span>
                          <span className="font-bold text-[#214B38]">
                            {row.customerName || 'Student Customer'}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-[#49473B]">
                          {row.quantity} × {row.dishName} · {formatMoney(row.totalPrice, currency, { showFreeLabel: true })} · {row.pickupWindow}
                        </p>
                      </div>
                      {done ? (
                        <span className="rounded-full border border-[#214B38] bg-[#E3FF78] px-3 py-1 text-xs font-bold text-[#214B38]">
                          Collected ✓
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleSelectPickupCode(row.code)}
                          className="rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-4 py-1.5 text-xs font-bold text-[#214B38]"
                        >
                          Verify PIN →
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* TAB: FREE DONATIONS */}
          {activeTab === 'donations' && (
            <section className="flex flex-col gap-5">
              <div className="rounded-[20px] border-2 border-[#214B38] bg-[#F58DB8] p-6">
                <h2 className="font-display text-xl font-extrabold text-[#0A3826]">
                  Final 15-Minute Zero-Waste Free Donations
                </h2>
                <p className="mt-1 text-sm text-[#0A3826]">
                  Drop any remaining batch to free rescue in the final 15 minutes before kitchen
                  close so nearby customers or volunteers can claim it for free.
                </p>
              </div>

              <div className="flex flex-col gap-3">
                {partnerMeals
                  .filter((m) => m.platesLeft > 0)
                  .map((meal) => (
                    <div
                      key={meal.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-[16px] border-2 border-[#214B38] bg-white p-5"
                    >
                      <div>
                        <h3 className="font-display text-base font-extrabold text-[#214B38]">
                          {meal.dishName} ({meal.platesLeft} left)
                        </h3>
                        <p className="text-xs text-[#49473B]">
                          Current price:{' '}
                          <strong>
                            {meal.isFreeDonation || meal.replatePrice === 0
                              ? 'FREE DONATION'
                              : formatMoney(meal.replatePrice, currency)}
                          </strong>{' '}
                          · {meal.pickupWindow}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={meal.isFreeDonation}
                        onClick={() => handleMarkFreeNow(meal)}
                        className={`rounded-full border-2 border-[#214B38] px-5 py-2 text-xs font-bold ${
                          meal.isFreeDonation
                            ? 'bg-[#E3FF78] text-[#214B38]'
                            : 'bg-[#214B38] text-white'
                        }`}
                      >
                        {meal.isFreeDonation ? 'Free Donation Live ✓' : 'Convert to Free Food'}
                      </button>
                    </div>
                  ))}
              </div>
            </section>
          )}

          {/* TAB: LISTING HISTORY */}
          {activeTab === 'history' && (
            <section className="overflow-hidden rounded-[16px] border-2 border-[#214B38] bg-white">
              <header className="border-b-2 border-[#214B38] bg-[#FAF7EE] px-5 py-4">
                <h2 className="font-display text-lg font-extrabold text-[#214B38]">
                  Recent Completed Handovers &amp; Batches
                </h2>
              </header>
              <div className="divide-y divide-[#CBC6B7]">
                {collectedPickups.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-4 p-4"
                  >
                    <div>
                      <p className="font-display text-sm font-extrabold text-[#214B38]">
                        #{item.code.replace(/[^0-9]/g, '')} · {item.dishName} (x{item.quantity})
                      </p>
                      <p className="text-xs text-[#49473B]">
                        Picked up by {item.customerName || 'Customer'} ·{' '}
                        {formatMoney(item.totalPrice, currency, { showFreeLabel: true })} collected
                      </p>
                    </div>
                    <span className="rounded-full border border-[#214B38] bg-[#CDFBE1] px-3 py-0.5 text-xs font-bold text-[#0A3826]">
                      Fulfilled ✓
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* TAB: PARTNER SETTINGS */}
          {activeTab === 'settings' && (
            <section className="rounded-[20px] border-2 border-[#214B38] bg-white p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#CBC6B7] pb-4">
                <div>
                  <h2 className="font-display text-xl font-extrabold text-[#214B38]">
                    Kitchen &amp; Counter Details
                  </h2>
                  <p className="text-xs text-[#49473B]">
                    Edit your display name, kitchen type, or pickup landmark shown to students.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onBackToLanding}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#214B38] bg-[#F4EFDF] px-4 py-1.5 text-xs font-bold text-[#214B38]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Public Landing Page</span>
                </button>
              </div>

              {settingsSavedMsg && (
                <div className="mt-4 rounded-xl border-2 border-[#214B38] bg-[#CDFBE1] px-4 py-3 text-xs font-bold text-[#0A3826]">
                  {settingsSavedMsg}
                </div>
              )}

              <form onSubmit={handleSaveSettings} className="mt-5 flex max-w-xl flex-col gap-4">
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-bold text-[#214B38]">Kitchen / Shop Name</span>
                  <input
                    type="text"
                    value={editShopName}
                    onChange={(e) => setEditShopName(e.target.value)}
                    className="rounded-[12px] border-2 border-[#214B38] bg-white px-4 py-2.5 text-sm text-[#214B38] focus:border-[#3567D6] focus:outline-none"
                  />
                </label>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-bold text-[#214B38]">Place Type</span>
                    <select
                      value={editShopType}
                      onChange={(e) => setEditShopType(e.target.value as VendorType)}
                      className="rounded-[12px] border-2 border-[#214B38] bg-[#F4EFDF] px-3.5 py-2.5 text-sm font-bold text-[#214B38]"
                    >
                      {VENDOR_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-bold text-[#214B38]">Area Zone</span>
                    <select
                      value={editShopArea}
                      onChange={(e) => setEditShopArea(e.target.value as AreaKey)}
                      className="rounded-[12px] border-2 border-[#214B38] bg-[#F4EFDF] px-3.5 py-2.5 text-sm font-bold text-[#214B38]"
                    >
                      {AREA_KEYS.map((k) => (
                        <option key={k} value={k}>
                          {AREA_LABELS[k]}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-bold text-[#214B38]">
                    Location / City &amp; Area Landmark
                  </span>
                  <input
                    type="text"
                    value={editShopNeighborhood}
                    onChange={(e) => setEditShopNeighborhood(e.target.value)}
                    placeholder="e.g. Gulberg Main Boulevard, Lahore"
                    className="rounded-[12px] border-2 border-[#214B38] bg-white px-4 py-2.5 text-sm text-[#214B38] focus:border-[#3567D6] focus:outline-none"
                  />
                </label>

                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="submit"
                    className="rounded-full border-2 border-[#214B38] bg-[#E3FF78] px-6 py-2.5 text-xs font-bold text-[#214B38]"
                  >
                    Save Kitchen Details
                  </button>
                </div>
              </form>

              {activePartner.assignedConfig && (
                <div className="mt-6 max-w-xl rounded-[16px] border-2 border-[#214B38] bg-[#F4EFDF] p-5">
                  <p className="font-mono text-[11px] font-bold text-[#3567D6] uppercase">
                    Assigned by RePlate Admin
                  </p>
                  <p className="mt-1 text-sm font-bold text-[#214B38]">
                    {activePartner.assignedConfig.discountPolicy} ·{' '}
                    {activePartner.assignedConfig.pickupWindowAssigned}
                  </p>
                  {activePartner.assignedConfig.adminInstructions && (
                    <p className="mt-1.5 text-xs text-[#49473B]">
                      {activePartner.assignedConfig.adminInstructions}
                    </p>
                  )}
                </div>
              )}
            </section>
          )}
        </main>
      </div>
    </div>
  );
};
