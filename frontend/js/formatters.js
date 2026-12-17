/**
 * RePlate Currency, Discount & Pickup Window Formatters
 */

export function formatMoney(amount, currencyCode = "PKR") {
  const num = Number(amount);
  if (!Number.isFinite(num)) {
    return `${currencyCode} —`;
  }
  const hasFraction = Math.round(num * 100) % 100 !== 0;
  const formatted = num.toLocaleString("en-PK", {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2
  });
  return `${currencyCode} ${formatted}`;
}

export function calculateDiscountPercent(originalPrice, discountedPrice) {
  const orig = Number(originalPrice);
  const disc = Number(discountedPrice);
  if (!Number.isFinite(orig) || !Number.isFinite(disc) || orig <= 0 || orig <= disc) {
    return 0;
  }
  return Math.round(((orig - disc) / orig) * 100);
}

export function formatPickupWindow(startIso, endIso) {
  if (!startIso || !endIso) {
    return "See vendor pickup schedule";
  }
  const start = new Date(startIso);
  const end = new Date(endIso);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return "See vendor pickup schedule";
  }

  const now = new Date();
  const sameDayAsToday = start.toDateString() === now.toDateString();
  const sameStartEndDay = start.toDateString() === end.toDateString();

  const timeFmt = new Intl.DateTimeFormat("en-PK", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true
  });
  const dateFmt = new Intl.DateTimeFormat("en-PK", {
    month: "short",
    day: "numeric"
  });

  const dayPrefix = sameDayAsToday ? "Today" : dateFmt.format(start);
  if (sameStartEndDay) {
    return `${dayPrefix}, ${timeFmt.format(start)} – ${timeFmt.format(end)}`;
  }
  return `${dayPrefix}, ${timeFmt.format(start)} – ${dateFmt.format(end)}, ${timeFmt.format(end)}`;
}
