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
}

export interface CustomerPreferences {
  university: string;
  areaZone: string;
  cravings: string[];
  onboarded: boolean;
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
