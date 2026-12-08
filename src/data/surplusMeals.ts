export type VendorType = 'Restaurant' | 'Cafe' | 'Bakery' | 'Hostel Mess';
export type FoodCategory = 'mess' | 'bakery' | 'restaurants' | 'cafe' | 'desserts';
export type AreaKey = 'campus' | 'koramangala' | 'indiranagar';

export interface SurplusMeal {
  id: string;
  dishName: string;
  vendorName: string;
  vendorType: VendorType;
  category: FoodCategory;
  area: AreaKey;
  neighborhood: string;
  distanceKm: number;
  originalPrice: number;
  replatePrice: number;
  platesLeft: number;
  pickupWindow: string;
  isVeg: boolean;
  dietLabel: string;
  description: string;
  imageUrl: string;
  rating?: number;
  pickupsCount?: number;
  isFreeDonation?: boolean;
  mapX?: number;
  mapY?: number;
}

export interface Reservation {
  id: string;
  code: string;
  mealId: string;
  dishName: string;
  vendorName: string;
  neighborhood: string;
  pickupWindow: string;
  quantity: number;
  totalPrice: number;
  originalTotalPrice?: number;
  imageUrl?: string;
  reservedAt: string;
  status?: 'reserved' | 'collected';
  customerName?: string;
  collectedDateLabel?: string;
  ratingGiven?: number;
}

export interface CustomerPreferences {
  university: string;
  areaZone: string;
  cravings: string[];
  onboarded: boolean;
}

export interface VendorAssignedConfig {
  assignedHandler: string;
  assignedZone: string;
  areaKey: AreaKey;
  discountPolicy: string;
  pickupWindowAssigned: string;
  maxDailyBatches: number;
  checklist: {
    fssaiVerified: boolean;
    pinKitIssued: boolean;
    freeDonationEnabled: boolean;
    mapPinActive: boolean;
  };
  adminInstructions?: string;
  assignedAt?: string;
}

export interface VendorApplication {
  id: string;
  partnerName: string;
  vendorType: string;
  zone: string;
  docStatus: 'FSSAI Verified' | 'Doc Pending' | 'Doc Requested';
  decision: 'pending' | 'approved' | 'rejected' | 'doc_requested';
  contactName?: string;
  phone?: string;
  email?: string;
  streetAddress?: string;
  areaKey?: AreaKey;
  closingTime?: string;
  dailyPlatesEstimate?: string;
  fssaiNumber?: string;
  requestedRequirements?: string[];
  vendorNotes?: string;
  submittedAt?: string;
  assignedConfig?: VendorAssignedConfig;
}

export interface PlatformComplaint {
  id: string;
  code: string;
  title: string;
  vendorName: string;
  timeAgo: string;
  details: string;
  status: 'open' | 'resolved';
}

export const HERO_THALI_IMAGE = '/src/assets/images/hero_indian_thali_1796732174576.jpg';
export const HERO_CROISSANTS_IMAGE = '/src/assets/images/hero_butter_croissants_1796732173702.jpg';
export const BAKERY_BAG_IMAGE = '/src/assets/images/bakery_paper_bag_croissant_1796732178111.jpg';
export const KRAFT_BOWL_IMAGE = '/src/assets/images/kraft_grain_bowl_1796732175705.jpg';

export const AREA_LABELS: Record<'all' | AreaKey, string> = {
  all: 'All Areas (Koramangala & Campus)',
  campus: 'Christ University & Hostels',
  koramangala: 'Koramangala 4th–7th Block',
  indiranagar: 'Indiranagar & Domlur',
};

export const INITIAL_RESERVATIONS: Reservation[] = [
  {
    id: 'res-seed-4821',
    code: 'RP-4821',
    mealId: 'meal-1',
    dishName: 'Homestyle Dal & Roti Thali',
    vendorName: 'Annapurna Mess • Hostel 4',
    neighborhood: 'Christ University Campus',
    pickupWindow: 'Pickup Today by 9:30 PM',
    quantity: 1,
    totalPrice: 65,
    originalTotalPrice: 185,
    imageUrl: HERO_THALI_IMAGE,
    reservedAt: '2026-12-08T19:45:00.000Z',
    status: 'reserved',
    customerName: 'Ananya Sharma',
  },
  {
    id: 'res-seed-past-1',
    code: 'RP-2910',
    mealId: 'meal-2',
    dishName: 'French Butter Croissants (3)',
    vendorName: 'Crumb & Crust Bakehouse',
    neighborhood: 'Koramangala 4th Block',
    pickupWindow: 'Pickup by 8:45 PM',
    quantity: 1,
    totalPrice: 120,
    originalTotalPrice: 300,
    imageUrl: HERO_CROISSANTS_IMAGE,
    reservedAt: '2026-12-04T19:15:00.000Z',
    status: 'collected',
    customerName: 'Ananya Sharma',
    collectedDateLabel: 'Collected Dec 4',
  },
  {
    id: 'res-seed-past-2',
    code: 'RP-6304',
    mealId: 'meal-7',
    dishName: 'Paneer Tikka Rice Bowl',
    vendorName: "Nawab's Express",
    neighborhood: 'Domlur Flyover',
    pickupWindow: 'Pickup by 10:15 PM',
    quantity: 1,
    totalPrice: 105,
    originalTotalPrice: 290,
    imageUrl: KRAFT_BOWL_IMAGE,
    reservedAt: '2026-12-02T20:10:00.000Z',
    status: 'collected',
    customerName: 'Ananya Sharma',
    collectedDateLabel: 'Collected Dec 2',
  },
];

export const INITIAL_PARTNER_QUEUE_SEED: Reservation[] = [
  {
    id: 'pq-7194',
    code: 'RP-7194',
    mealId: 'meal-5',
    dishName: 'Samosa & Kulhad Chai Combo',
    vendorName: 'Annapurna Mess • Hostel 4',
    neighborhood: 'Christ University Campus',
    pickupWindow: '8:30 PM',
    quantity: 2,
    totalPrice: 60,
    originalTotalPrice: 200,
    imageUrl: BAKERY_BAG_IMAGE,
    reservedAt: '2026-12-08T19:50:00.000Z',
    status: 'reserved',
    customerName: 'Rohan Kulkarni',
  },
  {
    id: 'pq-3052',
    code: 'RP-3052',
    mealId: 'meal-3',
    dishName: 'Evening Veg Pulao Bowl',
    vendorName: 'Annapurna Mess • Hostel 4',
    neighborhood: 'Christ University Campus',
    pickupWindow: '10:00 PM',
    quantity: 1,
    totalPrice: 80,
    originalTotalPrice: 200,
    imageUrl: KRAFT_BOWL_IMAGE,
    reservedAt: '2026-12-08T19:10:00.000Z',
    status: 'collected',
    customerName: 'Meera Patel',
    collectedDateLabel: 'Collected Today',
  },
];

export const INITIAL_VENDOR_APPLICATIONS: VendorApplication[] = [
  {
    id: 'va-1',
    partnerName: 'Hostel 7 Night Canteen',
    vendorType: 'Hostel Mess',
    zone: 'North Campus',
    areaKey: 'campus',
    streetAddress: 'Block 7 Courtyard, Near North Gate',
    contactName: 'Suresh Menon',
    phone: '+91 98451 22410',
    email: 'hostel7.canteen@campus.edu',
    closingTime: '10:00 PM',
    dailyPlatesEstimate: '18–25 plates',
    fssaiNumber: 'FSSAI-21224019001482',
    requestedRequirements: ['Counter 4-Digit PIN Kit', 'Campus Gate Map Pin', 'Final 15m Free Rescue'],
    vendorNotes: 'Dinner surplus usually ready by 9:15 PM. Looking for campus pickup zone setup.',
    submittedAt: 'Today, 5:40 PM',
    docStatus: 'FSSAI Verified',
    decision: 'pending',
  },
  {
    id: 'va-2',
    partnerName: 'Bistro 42 Bakery',
    vendorType: 'Bakery',
    zone: 'Koramangala 4th Block',
    areaKey: 'koramangala',
    streetAddress: '42, 80 Feet Road, Koramangala 4th Block',
    contactName: 'Nadia Dsouza',
    phone: '+91 99002 67812',
    email: 'nadia@bistro42.in',
    closingTime: '9:00 PM',
    dailyPlatesEstimate: '10–15 pastry boxes',
    fssaiNumber: 'FSSAI-11223005008731',
    requestedRequirements: ['Counter 4-Digit PIN Kit', '50–70% Discount Guidance'],
    vendorNotes: 'Croissants, sourdough loaves, and tarts left after 8 PM.',
    submittedAt: 'Today, 4:15 PM',
    docStatus: 'FSSAI Verified',
    decision: 'pending',
  },
  {
    id: 'va-3',
    partnerName: 'Spice Route Express',
    vendorType: 'Restaurant',
    zone: 'Indiranagar',
    areaKey: 'indiranagar',
    streetAddress: '100 Feet Road, Near Metro Pillar 68',
    contactName: 'Karthik Rao',
    phone: '+91 97411 88320',
    email: 'ops@spicerouteexpress.in',
    closingTime: '10:30 PM',
    dailyPlatesEstimate: '12–18 biryani bowls',
    fssaiNumber: 'Pending Upload',
    requestedRequirements: ['FSSAI Review & Verification', 'Counter 4-Digit PIN Kit'],
    vendorNotes: 'Need admin guidance on pricing cap and hygiene certificate upload.',
    submittedAt: 'Yesterday, 7:20 PM',
    docStatus: 'Doc Pending',
    decision: 'pending',
  },
  {
    id: 'va-4',
    partnerName: 'South Mess Courtyard',
    vendorType: 'Hostel Mess',
    zone: 'Campus Gate 3',
    areaKey: 'campus',
    streetAddress: 'Gate 3 Annexe, SG Palya Side',
    contactName: 'Raghavendra Bhat',
    phone: '+91 98860 31405',
    email: 'southmess@campus.edu',
    closingTime: '9:30 PM',
    dailyPlatesEstimate: '25–30 thali packs',
    fssaiNumber: 'FSSAI-21224019002219',
    requestedRequirements: ['Final 15m Free Rescue', 'Campus Gate Map Pin'],
    vendorNotes: 'Would like automatic free-donation window at 9:15 PM.',
    submittedAt: 'Yesterday, 2:10 PM',
    docStatus: 'FSSAI Verified',
    decision: 'pending',
  },
  {
    id: 'va-5',
    partnerName: 'Kora Hearth Oven',
    vendorType: 'Bakery',
    zone: 'Koramangala 6th Block',
    areaKey: 'koramangala',
    streetAddress: '17th Main, Koramangala 6th Block',
    contactName: 'Tanya Kapoor',
    phone: '+91 96112 44019',
    email: 'hello@korahearth.in',
    closingTime: '9:15 PM',
    dailyPlatesEstimate: '8–12 loaf & bun bags',
    fssaiNumber: 'FSSAI-11223005009914',
    requestedRequirements: ['Counter 4-Digit PIN Kit', 'Storefront QR Standee'],
    vendorNotes: 'Ready to go live this week once pickup slot is assigned.',
    submittedAt: 'Dec 6, 6:05 PM',
    docStatus: 'FSSAI Verified',
    decision: 'pending',
  },
  {
    id: 'va-6',
    partnerName: 'GreenLeaf Salad Bar',
    vendorType: 'Cafe',
    zone: 'Domlur 100ft Rd',
    areaKey: 'indiranagar',
    streetAddress: '12th Main Junction, Domlur',
    contactName: 'Vikram Joshi',
    phone: '+91 98459 19044',
    email: 'vikram@greenleafbar.in',
    closingTime: '9:45 PM',
    dailyPlatesEstimate: '6–10 grain bowls',
    fssaiNumber: 'Pending Upload',
    requestedRequirements: ['FSSAI Review & Verification', 'Counter 4-Digit PIN Kit'],
    vendorNotes: 'Selling cold-pressed salads and grain bowls before close.',
    submittedAt: 'Dec 5, 3:50 PM',
    docStatus: 'Doc Pending',
    decision: 'pending',
  },
];

export const INITIAL_COMPLAINTS: PlatformComplaint[] = [
  {
    id: 'cmp-1',
    code: '#RPT-204',
    title: 'Portion smaller than listed',
    vendorName: 'Deccan Spice Kitchen',
    timeAgo: '25m ago',
    details: 'Customer reported 1 roti missing from evening thali pack. Vendor messaged for partial credit.',
    status: 'open',
  },
  {
    id: 'cmp-2',
    code: '#RPT-201',
    title: 'Pickup counter closed 10m early',
    vendorName: 'Cocoa Oven Bakery',
    timeAgo: '2h ago',
    details: 'Shutter was half down at 9:35 PM while pickup window closed at 9:45 PM.',
    status: 'open',
  },
];

export const INITIAL_SURPLUS_MEALS: SurplusMeal[] = [
  {
    id: 'meal-1',
    dishName: 'Homestyle Dal & Roti Thali',
    vendorName: 'Annapurna Mess • Hostel 4',
    vendorType: 'Hostel Mess',
    category: 'mess',
    area: 'campus',
    neighborhood: 'Christ University Campus',
    distanceKm: 0.3,
    originalPrice: 185,
    replatePrice: 65,
    platesLeft: 6,
    pickupWindow: 'Pickup by 9:30 PM',
    isVeg: true,
    dietLabel: 'HOSTEL MESS • VEG',
    description: 'Steamed basmati rice, yellow dal tadka, seasonal sabzi, 3 soft rotis, and raita packed fresh from evening mess batch.',
    imageUrl: HERO_THALI_IMAGE,
    rating: 4.8,
    pickupsCount: 142,
  },
  {
    id: 'meal-2',
    dishName: 'French Butter Croissants (3)',
    vendorName: 'Crumb & Crust Bakehouse',
    vendorType: 'Bakery',
    category: 'bakery',
    area: 'koramangala',
    neighborhood: 'Koramangala 4th Block',
    distanceKm: 0.6,
    originalPrice: 300,
    replatePrice: 120,
    platesLeft: 4,
    pickupWindow: 'Pickup by 8:45 PM',
    isVeg: true,
    dietLabel: 'BAKERY • VEG',
    description: 'Three flaky laminated French butter croissants baked fresh this morning and sealed in a kraft bakery bag.',
    imageUrl: HERO_CROISSANTS_IMAGE,
    rating: 4.9,
    pickupsCount: 218,
  },
  {
    id: 'meal-3',
    dishName: 'Hyderabadi Veg Dum Biryani',
    vendorName: 'Spice Route Kitchen',
    vendorType: 'Restaurant',
    category: 'restaurants',
    area: 'koramangala',
    neighborhood: 'Koramangala 6th Block',
    distanceKm: 0.8,
    originalPrice: 260,
    replatePrice: 95,
    platesLeft: 5,
    pickupWindow: 'Pickup by 10:00 PM',
    isVeg: true,
    dietLabel: 'RESTAURANT • VEG',
    description: 'Fragrant saffron basmati rice slow-cooked with spiced vegetables, mint, fried onions, and cool cucumber raita.',
    imageUrl: HERO_THALI_IMAGE,
    rating: 4.7,
    pickupsCount: 184,
  },
  {
    id: 'meal-4',
    dishName: 'Avocado & Tofu Poke Bowl',
    vendorName: 'GreenBowl Studio',
    vendorType: 'Restaurant',
    category: 'restaurants',
    area: 'indiranagar',
    neighborhood: 'Indiranagar 12th Main',
    distanceKm: 1.1,
    originalPrice: 380,
    replatePrice: 140,
    platesLeft: 3,
    pickupWindow: 'Pickup by 9:15 PM',
    isVeg: true,
    dietLabel: 'RESTAURANT • VEGAN',
    description: 'Crispy sesame tofu, roasted sweet potato, charred cauliflower, brown rice, greens, and herb dressing in a kraft bowl.',
    imageUrl: KRAFT_BOWL_IMAGE,
    rating: 4.8,
    pickupsCount: 96,
  },
  {
    id: 'meal-5',
    dishName: 'Samosa & Kulhad Chai Combo',
    vendorName: 'Campus Chai Adda',
    vendorType: 'Cafe',
    category: 'cafe',
    area: 'campus',
    neighborhood: 'University Gate Road',
    distanceKm: 0.2,
    originalPrice: 100,
    replatePrice: 30,
    platesLeft: 9,
    pickupWindow: 'Pickup by 8:30 PM',
    isVeg: true,
    dietLabel: 'CAFÉ & SNACKS • VEG',
    description: 'Two crisp Punjabi aloo samosas with tamarind chutney paired with hot masala chai.',
    imageUrl: BAKERY_BAG_IMAGE,
    rating: 4.9,
    pickupsCount: 315,
  },
  {
    id: 'meal-6',
    dishName: 'Dark Chocolate Fudge Brownies (4)',
    vendorName: 'Cocoa Oven Bakery',
    vendorType: 'Bakery',
    category: 'desserts',
    area: 'koramangala',
    neighborhood: 'Koramangala 5th Block',
    distanceKm: 0.9,
    originalPrice: 280,
    replatePrice: 110,
    platesLeft: 2,
    pickupWindow: 'Pickup by 9:45 PM',
    isVeg: true,
    dietLabel: 'DESSERTS • VEG',
    description: 'Four rich 70% dark chocolate walnut brownies packed warm from the evening bake.',
    imageUrl: BAKERY_BAG_IMAGE,
    rating: 4.9,
    pickupsCount: 164,
  },
  {
    id: 'meal-7',
    dishName: 'Paneer Tikka Rice Bowl',
    vendorName: "Nawab's Express",
    vendorType: 'Restaurant',
    category: 'restaurants',
    area: 'indiranagar',
    neighborhood: 'Domlur Flyover',
    distanceKm: 1.3,
    originalPrice: 290,
    replatePrice: 105,
    platesLeft: 4,
    pickupWindow: 'Pickup by 10:15 PM',
    isVeg: true,
    dietLabel: 'RESTAURANT • VEG',
    description: 'Char-grilled smoky paneer tikka layered over jeera rice with mint chutney and pickled onions.',
    imageUrl: KRAFT_BOWL_IMAGE,
    rating: 4.6,
    pickupsCount: 112,
  },
  {
    id: 'meal-8',
    dishName: 'Evening Mess Combo (2 Sabzi + Rice)',
    vendorName: "St. Xavier's Hostel Mess",
    vendorType: 'Hostel Mess',
    category: 'mess',
    area: 'campus',
    neighborhood: 'Hostel Block B',
    distanceKm: 0.4,
    originalPrice: 160,
    replatePrice: 55,
    platesLeft: 8,
    pickupWindow: 'Pickup by 9:00 PM',
    isVeg: true,
    dietLabel: 'HOSTEL MESS • VEG',
    description: 'Generous student dinner plate with two homestyle curries, steamed rice, and 2 phulkas.',
    imageUrl: HERO_THALI_IMAGE,
    rating: 4.7,
    pickupsCount: 204,
  },
  {
    id: 'meal-9',
    dishName: 'Almond & Cinnamon Danishes (2)',
    vendorName: 'Maison Flour Bakery',
    vendorType: 'Bakery',
    category: 'bakery',
    area: 'indiranagar',
    neighborhood: 'Indiranagar 100ft Rd',
    distanceKm: 1.4,
    originalPrice: 240,
    replatePrice: 90,
    platesLeft: 3,
    pickupWindow: 'Pickup by 8:40 PM',
    isVeg: true,
    dietLabel: 'BAKERY • VEG',
    description: 'Flaky toasted-almond and cinnamon swirl pastries from the afternoon viennoiserie tray.',
    imageUrl: HERO_CROISSANTS_IMAGE,
    rating: 4.8,
    pickupsCount: 89,
  },
];

export const PARTNERED_RESTAURANTS = [
  { name: 'Annapurna Mess', type: 'Hostel Mess' as VendorType, area: 'Campus Hostel 4', avgDiscount: '65% off' },
  { name: 'Crumb & Crust Bakehouse', type: 'Bakery' as VendorType, area: 'Koramangala', avgDiscount: '60% off' },
  { name: 'Spice Route Kitchen', type: 'Restaurant' as VendorType, area: 'Koramangala', avgDiscount: '63% off' },
  { name: 'GreenBowl Studio', type: 'Restaurant' as VendorType, area: 'Indiranagar', avgDiscount: '63% off' },
  { name: 'Campus Chai Adda', type: 'Cafe' as VendorType, area: 'University Gate', avgDiscount: '70% off' },
  { name: 'Cocoa Oven Bakery', type: 'Bakery' as VendorType, area: 'Koramangala', avgDiscount: '61% off' },
];
