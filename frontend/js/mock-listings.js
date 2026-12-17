/**
 * TEMPORARY DEMONSTRATION DATA — PHASE 1 FRONTEND PREVIEW ONLY
 * -------------------------------------------------------------------------
 * These 10 Lahore surplus food listings are static mock records used strictly
 * to verify UI layout, filtering, currency formatting (PKR), and logged-out
 * reservation redirect behavior prior to FastAPI backend integration (Phase 4).
 *
 * Prices are represented in PKR whole units for readability alongside minor
 * units (paisa) to mirror the PRD Section 9.1 database schema.
 */

export const IS_TEMPORARY_MOCK_DATA = true;

export const TEMP_LAHORE_LISTINGS = [
  {
    id: "lhr-101",
    title: "Artisan Sourdough & Croissant Evening Box",
    vendorName: "Loaf & Crumb Bakery",
    area: "Gulberg",
    pickupAddress: "Main Boulevard, Block K, Gulberg II, Lahore",
    category: "Bakery",
    description: "One country sourdough loaf plus three butter croissants baked this morning.",
    originalPricePkr: 1450,
    discountedPricePkr: 650,
    currencyCode: "PKR",
    availableQuantity: 5,
    pickupWindow: "Today, 8:30 PM – 10:00 PM",
    imageUrl: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Fresh butter croissants and crusty sourdough bread"
  },
  {
    id: "lhr-102",
    title: "Chicken Dum Biryani Single Meal Pack",
    vendorName: "Dastarkhwan Kitchen",
    area: "Johar Town",
    pickupAddress: "Block G-1 Market, Johar Town, Lahore",
    category: "Meals & Rice",
    description: "Aromatic basmati chicken biryani portion served with raita from evening dinner service.",
    originalPricePkr: 780,
    discountedPricePkr: 390,
    currencyCode: "PKR",
    availableQuantity: 8,
    pickupWindow: "Today, 9:15 PM – 10:45 PM",
    imageUrl: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Spiced chicken dum biryani garnished with herbs"
  },
  {
    id: "lhr-103",
    title: "Grilled Panini & Cold Brew Combo",
    vendorName: "Third Wave Roasters",
    area: "DHA",
    pickupAddress: "Sector Y Commercial, DHA Phase 3, Lahore",
    category: "Café & Snacks",
    description: "Prepared smoked chicken pesto panini paired with a bottled house cold brew.",
    originalPricePkr: 1300,
    discountedPricePkr: 600,
    currencyCode: "PKR",
    availableQuantity: 3,
    pickupWindow: "Today, 8:00 PM – 9:30 PM",
    imageUrl: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Toasted panini sandwich on a wooden board"
  },
  {
    id: "lhr-104",
    title: "Dinner Thali: Daal Makhni, Chicken Qorma & 2 Rotis",
    vendorName: "PDC Campus Dining Mess",
    area: "DHA",
    pickupAddress: "Sector U Gate 2 Collection Desk, DHA Phase 5, Lahore",
    category: "Campus & Mess",
    description: "Balanced evening mess tray packed hygienically in food-grade containers.",
    originalPricePkr: 620,
    discountedPricePkr: 280,
    currencyCode: "PKR",
    availableQuantity: 11,
    pickupWindow: "Today, 8:45 PM – 10:00 PM",
    imageUrl: "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80",
    imageAlt: "South Asian curry bowls with flatbread"
  },
  {
    id: "lhr-105",
    title: "Assorted Savory Patties & Puff Box (6 pcs)",
    vendorName: "Heritage Bakers & Sweets",
    area: "Mall Road",
    pickupAddress: "Shahrah-e-Quaid-e-Azam, Near Regal Chowk, Mall Road, Lahore",
    category: "Bakery",
    description: "Mix of chicken patties, vegetable puffs, and cheese rolls from the afternoon batch.",
    originalPricePkr: 840,
    discountedPricePkr: 400,
    currencyCode: "PKR",
    availableQuantity: 6,
    pickupWindow: "Today, 7:45 PM – 9:15 PM",
    imageUrl: "https://images.unsplash.com/photo-1608198093002-ad4e005484ec?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Golden baked flaky savory pastries"
  },
  {
    id: "lhr-106",
    title: "Beef Chapli Kabab & Afghani Pulao Box",
    vendorName: "Khyber Charsi Tikka & Pulao",
    area: "Model Town",
    pickupAddress: "C-Block Central Commercial Market, Model Town, Lahore",
    category: "Meals & Rice",
    description: "Generous Kabuli pulao topped with carrots, raisins, and one seared chapli kabab.",
    originalPricePkr: 1150,
    discountedPricePkr: 550,
    currencyCode: "PKR",
    availableQuantity: 4,
    pickupWindow: "Today, 9:30 PM – 11:00 PM",
    imageUrl: "https://images.unsplash.com/photo-1633945274405-b6c8069047b0?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Rice pilaf served with grilled spiced kebab"
  },
  {
    id: "lhr-107",
    title: "Mediterranean Mezze & Hummus Salad Bowl",
    vendorName: "Olive & Basil Café",
    area: "Gulberg",
    pickupAddress: "MM Alam Road, Gulberg III, Lahore",
    category: "Café & Snacks",
    description: "Fresh chickpea salad, house hummus, olives, grilled pita wedges, and lemon dressing.",
    originalPricePkr: 1250,
    discountedPricePkr: 580,
    currencyCode: "PKR",
    availableQuantity: 2,
    pickupWindow: "Today, 8:30 PM – 9:45 PM",
    imageUrl: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Fresh vegetable and chickpea salad bowl"
  },
  {
    id: "lhr-108",
    title: "Fudge Brownie & Cinnamon Roll Duo",
    vendorName: "Sugar & Whisk Patisserie",
    area: "Garden Town",
    pickupAddress: "Barkat Market Civic Center, Garden Town, Lahore",
    category: "Bakery",
    description: "Two Belgian chocolate brownies and two glazed cinnamon rolls from today's display.",
    originalPricePkr: 1100,
    discountedPricePkr: 490,
    currencyCode: "PKR",
    availableQuantity: 7,
    pickupWindow: "Today, 8:15 PM – 10:15 PM",
    imageUrl: "https://images.unsplash.com/photo-1509365465985-25d11c17e812?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Glazed cinnamon rolls and chocolate brownies"
  },
  {
    id: "lhr-109",
    title: "Hostel Mess Evening Curry: Palak Paneer & Rice",
    vendorName: "Scholars Hostel Kitchen",
    area: "Johar Town",
    pickupAddress: "Maulana Shaukat Ali Road Service Lane, Johar Town, Lahore",
    category: "Campus & Mess",
    description: "Freshly cooked spinach and cottage cheese curry with steamed zeera rice.",
    originalPricePkr: 520,
    discountedPricePkr: 240,
    currencyCode: "PKR",
    availableQuantity: 9,
    pickupWindow: "Today, 8:30 PM – 9:45 PM",
    imageUrl: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Spinach paneer curry with steamed rice"
  },
  {
    id: "lhr-110",
    title: "Roast Chicken Quiche & Berry Muffin Box",
    vendorName: "Kettle & Crumb Café",
    area: "Model Town",
    pickupAddress: "Link Road Commercial Area, Model Town, Lahore",
    category: "Café & Snacks",
    description: "One slice of savory roast chicken quiche and two blueberry crumb muffins.",
    originalPricePkr: 980,
    discountedPricePkr: 460,
    currencyCode: "PKR",
    availableQuantity: 3,
    pickupWindow: "Today, 8:00 PM – 9:30 PM",
    imageUrl: "https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&w=800&q=80",
    imageAlt: "Baked savory pastry and berry muffins"
  }
];

export function findMockListingById(listingId) {
  if (!listingId || typeof listingId !== "string") return null;
  return TEMP_LAHORE_LISTINGS.find((item) => item.id === listingId) || null;
}

export function formatPkr(amount) {
  return `PKR ${Number(amount).toLocaleString("en-PK")}`;
}
