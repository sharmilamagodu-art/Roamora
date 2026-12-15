import type {
  AddOnId,
  BookingAddOnOption,
  CartItem,
  ComfortTier,
  CouponRecord,
  MealPlanId,
  PriceBreakdown,
  RegionType,
  TravelPackage,
} from '../types/roamora';
import { getDestinationEnrichment } from './hiddenGemsAndRoutes';

export const DEFAULT_SEATS_PER_DATE = 10;
export const HOLD_DURATION_MS = 15 * 60 * 1000; // 15-minute checkout seat hold

/**
 * All Fridays from 18 Dec 2026 to 26 Mar 2027 (inclusive — 15 departures).
 */
export const FRIDAY_DEPARTURES: string[] = [
  '2026-12-18',
  '2026-12-25',
  '2027-01-01',
  '2027-01-08',
  '2027-01-15',
  '2027-01-22',
  '2027-01-29',
  '2027-02-05',
  '2027-02-12',
  '2027-02-19',
  '2027-02-26',
  '2027-03-05',
  '2027-03-12',
  '2027-03-19',
  '2027-03-26',
];

export const MEAL_PLAN_OPTIONS: {
  id: MealPlanId;
  label: string;
  shortLabel: string;
  extraPerPersonPerDay: number;
  note: string;
}[] = [
  {
    id: 'breakfast',
    label: 'Breakfast only (included)',
    shortLabel: 'Breakfast Only',
    extraPerPersonPerDay: 0,
    note: 'Included in base package price',
  },
  {
    id: 'half-board',
    label: 'Breakfast + Dinner (+₹500 / person / day)',
    shortLabel: 'Breakfast + Dinner',
    extraPerPersonPerDay: 500,
    note: 'Regional dinner added each day',
  },
  {
    id: 'all-meals',
    label: 'All meals (+₹900 / person / day)',
    shortLabel: 'All Meals (B/L/D)',
    extraPerPersonPerDay: 900,
    note: 'Breakfast, lunch, and dinner each day',
  },
];

export const BOOKING_ADD_ONS: BookingAddOnOption[] = [
  {
    id: 'journal',
    name: 'ROAMORA Travel Journal',
    priceInr: 299,
    unitLabel: 'per booking',
    description: 'Linen-bound route notebook with regional trail prompts.',
  },
  {
    id: 'backpack',
    name: 'Weatherproof Day Backpack (24L)',
    priceInr: 899,
    unitLabel: 'per booking',
    description: 'Lightweight trail pack delivered at trip check-in.',
  },
  {
    id: 'transfer',
    name: 'Airport / Station Pickup & Drop',
    priceInr: 799,
    unitLabel: 'per booking',
    description: 'Coordinated private transfer from the nearest hub.',
  },
  {
    id: 'insurance',
    name: 'Trip & Medical Travel Insurance',
    priceInr: 299,
    unitLabel: 'per paying traveller',
    description: 'Illustrative academic add-on cover for trip delays & health.',
  },
];

/**
 * Default coupons: keeps DEMO10, SAMPLE1500, SOLODEMO and adds
 * WELCOME10, STUDENT10, HIDDEN15, GROUP5 (one code per cart).
 */
export const DEFAULT_COUPONS: CouponRecord[] = [
  {
    code: 'DEMO10',
    label: '10% Demo Savings',
    type: 'percent',
    value: 10,
    expiresAt: '2027-06-30',
    active: true,
    eligibility: '10% off any package booking (illustrative code)',
  },
  {
    code: 'SAMPLE1500',
    label: '₹1,500 Off Orders ≥ ₹10,000',
    type: 'flat',
    value: 1500,
    minOrderInr: 10000,
    expiresAt: '2027-06-30',
    active: true,
    eligibility: 'Flat ₹1,500 off carts ₹10,000 or above',
  },
  {
    code: 'SOLODEMO',
    label: '₹1,000 Solo Traveller Relief',
    type: 'flat',
    value: 1000,
    soloOnly: true,
    expiresAt: '2027-06-30',
    active: true,
    eligibility: 'Valid for solo bookings (1 adult, no children)',
  },
  {
    code: 'WELCOME10',
    label: '10% Welcome Offer',
    type: 'percent',
    value: 10,
    expiresAt: '2027-06-30',
    active: true,
    eligibility: '10% off for new ROAMORA travellers',
  },
  {
    code: 'STUDENT10',
    label: '10% Student Discount',
    type: 'percent',
    value: 10,
    expiresAt: '2027-06-30',
    active: true,
    eligibility: '10% off with valid college/university ID at check-in',
  },
  {
    code: 'HIDDEN15',
    label: '15% Hidden Gem Explorer',
    type: 'percent',
    value: 15,
    hiddenGemOnly: true,
    expiresAt: '2027-06-30',
    active: true,
    eligibility: '15% off Lesser-Known or Offbeat destinations',
  },
  {
    code: 'GROUP5',
    label: '5% Group Savings (4+ Pax)',
    type: 'percent',
    value: 5,
    minTravellers: 4,
    expiresAt: '2027-06-30',
    active: true,
    eligibility: '5% off bookings with 4 or more paying travellers',
  },
];

/**
 * Fallback illustrative base prices (per adult, twin sharing, 3-star, breakfast included)
 * for packages originally listed as "Enquiry-Based", so every package in the 30-item
 * catalogue supports end-to-end e-commerce booking.
 */
const ILLUSTRATIVE_BASE_PRICES: Record<string, number> = {
  'pkg-kolukkumalai-sunrise': 5499,
  'pkg-gandikota-canyon': 4299,
  'pkg-tirthan-retreat': 11499,
  'pkg-majuli-cultural': 10999,
  'pkg-dzukou-trek': 9499,
  'pkg-ziro-cultural': 13999,
  'pkg-goa-coastal': 9999,
  'pkg-ha-giang-loop': 29999,
  'pkg-bali-sidemen': 34999,
  'pkg-fulidhoo-island': 31999,
  'pkg-ella-sri-lanka': 27999,
  'pkg-paro-bhutan': 36999,
  'pkg-sapa-vietnam': 32999,
  'pkg-nusa-penida': 26999,
  'pkg-kyoto-arashiyama': 54999,
};

export function getPackageBasePriceInr(pkg: TravelPackage): number {
  if (pkg.indicativePriceInr !== null && pkg.indicativePriceInr > 0) {
    return pkg.indicativePriceInr;
  }
  return ILLUSTRATIVE_BASE_PRICES[pkg.id] ?? (pkg.region === 'International' ? 29999 : 8999);
}

export function getDurationOptions(pkg: TravelPackage): { nights: number; days: number; label: string }[] {
  const base = Math.max(1, pkg.nights);
  const candidates = Array.from(
    new Set([Math.max(1, base - 1), base, base + 1, base + 2]),
  ).sort((a, b) => a - b);
  return candidates.map((n) => ({
    nights: n,
    days: n + 1,
    label: `${n + 1} Days / ${n} ${n === 1 ? 'Night' : 'Nights'}${n === base ? ' (Standard)' : ''}`,
  }));
}

export function getHotelUpgradePerAdultPerNight(
  region: RegionType,
  tier: ComfortTier,
): number {
  if (tier === '3-star-style') return 0;
  if (region === 'International') {
    return tier === '4-star-style' ? 2500 : 6000;
  }
  return tier === '4-star-style' ? 1200 : 3000;
}

export function getSingleRoomSupplementPerNight(
  region: RegionType,
  tier: ComfortTier,
): number {
  if (region === 'International') {
    if (tier === '3-star-style') return 2000;
    if (tier === '4-star-style') return 3500;
    return 7000;
  }
  if (tier === '3-star-style') return 800;
  if (tier === '4-star-style') return 1500;
  return 3000;
}

export function calculatePackagePrice(params: {
  pkg: TravelPackage;
  nights: number;
  adults: number;
  children: number;
  infants: number;
  hotelTier: ComfortTier;
  mealPlan: MealPlanId;
  addOns: AddOnId[];
}): PriceBreakdown {
  const { pkg, nights, adults, children, infants, hotelTier, mealPlan, addOns } = params;
  const safeAdults = Math.max(1, Math.floor(adults));
  const safeChildren = Math.max(0, Math.floor(children));
  const safeInfants = Math.max(0, Math.floor(infants));
  const safeNights = Math.max(1, Math.floor(nights));
  const days = safeNights + 1;
  const payingTravellers = safeAdults + safeChildren;

  // Scale listed base price proportionally when user picks an extended/shorter duration
  const listedBase = getPackageBasePriceInr(pkg);
  const basePerAdult =
    safeNights === pkg.nights
      ? listedBase
      : Math.round((listedBase / Math.max(1, pkg.nights)) * safeNights);

  const hotelUpgradePerAdultPerNight = getHotelUpgradePerAdultPerNight(pkg.region, hotelTier);
  const hotelUpgradePerAdult = hotelUpgradePerAdultPerNight * safeNights;

  const baseAdultsTotal = basePerAdult * safeAdults;
  const hotelUpgradeAdultsTotal = hotelUpgradePerAdult * safeAdults;

  // Children 5-11 pay 70% of adult package + hotel tier rate; infants under 5 free
  const childrenUnitRate = Math.round((basePerAdult + hotelUpgradePerAdult) * 0.7);
  const childrenTotal = childrenUnitRate * safeChildren;

  // Single-room supplement per night when adults are odd
  const hasOddAdults = safeAdults % 2 === 1;
  const singleRoomSupplementPerNight = getSingleRoomSupplementPerNight(pkg.region, hotelTier);
  const singleRoomSupplementTotal = hasOddAdults
    ? singleRoomSupplementPerNight * safeNights
    : 0;

  // Meal plan per paying person per day
  const mealOption =
    MEAL_PLAN_OPTIONS.find((m) => m.id === mealPlan) ?? MEAL_PLAN_OPTIONS[0];
  const mealPerPersonPerDay = mealOption.extraPerPersonPerDay;
  const mealTotal = mealPerPersonPerDay * payingTravellers * days;

  // Add-ons
  let addOnsTotal = 0;
  for (const id of addOns) {
    const opt = BOOKING_ADD_ONS.find((a) => a.id === id);
    if (!opt) continue;
    addOnsTotal += id === 'insurance' ? opt.priceInr * payingTravellers : opt.priceInr;
  }

  const subtotal =
    baseAdultsTotal +
    hotelUpgradeAdultsTotal +
    childrenTotal +
    singleRoomSupplementTotal +
    mealTotal +
    addOnsTotal;

  // GST 5% included inside listed/total price
  const taxableAmount = Math.round(subtotal / 1.05);
  const gstAmount = subtotal - taxableAmount;

  // 20% deposit now, 80% balance later
  const depositAmount = Math.round(subtotal * 0.2);
  const balanceAmount = subtotal - depositAmount;

  return {
    basePerAdult,
    baseAdultsTotal,
    hotelUpgradePerAdultPerNight,
    hotelUpgradeAdultsTotal,
    childrenUnitRate,
    childrenTotal,
    infantsCount: safeInfants,
    singleRoomSupplementPerNight,
    singleRoomSupplementTotal,
    hasOddAdults,
    mealPerPersonPerDay,
    mealTotal,
    addOnsTotal,
    subtotal,
    taxableAmount,
    gstAmount,
    depositAmount,
    balanceAmount,
    payingTravellers,
    days,
    nights: safeNights,
  };
}

export function evaluateCartCoupon(
  rawCode: string,
  cart: CartItem[],
  coupons: CouponRecord[],
): { valid: boolean; discountInr: number; coupon?: CouponRecord; message: string } {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return { valid: false, discountInr: 0, message: 'Enter a coupon code first.' };
  }
  if (cart.length === 0) {
    return { valid: false, discountInr: 0, message: 'Add a package to your cart first.' };
  }
  const coupon = coupons.find((c) => c.code.toUpperCase() === code);
  if (!coupon) {
    return { valid: false, discountInr: 0, message: `Coupon "${code}" is not recognised.` };
  }
  if (!coupon.active) {
    return { valid: false, discountInr: 0, message: `Coupon "${code}" is currently disabled.` };
  }
  const today = new Date().toISOString().slice(0, 10);
  if (coupon.expiresAt && coupon.expiresAt < today) {
    return {
      valid: false,
      discountInr: 0,
      message: `Coupon "${code}" expired on ${coupon.expiresAt}.`,
    };
  }

  const subtotal = cart.reduce((sum, item) => sum + item.breakdown.subtotal, 0);
  const totalAdults = cart.reduce((sum, item) => sum + item.adults, 0);
  const totalChildren = cart.reduce((sum, item) => sum + item.children, 0);
  const totalPaying = totalAdults + totalChildren;

  if (coupon.minOrderInr && subtotal < coupon.minOrderInr) {
    return {
      valid: false,
      discountInr: 0,
      message: `${code} requires a minimum cart total of ${formatInr(coupon.minOrderInr)}.`,
    };
  }
  if (coupon.soloOnly && !(cart.length === 1 && totalAdults === 1 && totalChildren === 0)) {
    return {
      valid: false,
      discountInr: 0,
      message: `${code} applies only to solo bookings (1 adult, no children).`,
    };
  }
  if (coupon.minTravellers && totalPaying < coupon.minTravellers) {
    return {
      valid: false,
      discountInr: 0,
      message: `${code} requires at least ${coupon.minTravellers} paying travellers.`,
    };
  }
  if (coupon.hiddenGemOnly) {
    const hasHidden = cart.some((item) => {
      const status = getDestinationEnrichment(item.destinationId)?.discoveryStatus;
      return status === 'Lesser-Known' || status === 'Offbeat';
    });
    if (!hasHidden) {
      return {
        valid: false,
        discountInr: 0,
        message: `${code} applies to Lesser-Known or Offbeat hidden gem destinations.`,
      };
    }
  }

  const discountInr =
    coupon.type === 'percent'
      ? Math.round((subtotal * coupon.value) / 100)
      : Math.min(coupon.value, subtotal);

  return {
    valid: true,
    discountInr,
    coupon,
    message: `${coupon.code} applied — ${coupon.label} (−${formatInr(discountInr)}).`,
  };
}

/**
 * Cancellation policy:
 * - > 7 days before departure: free cancellation (100% refund of paid amount)
 * - 3 to 7 days before departure: 50% refund of paid amount
 * - < 3 days before departure: no refund (0%)
 */
export function calculateCancellationRefund(
  departureDateStr: string,
  amountPaidInr: number,
  referenceDate = new Date(),
): {
  daysBeforeDeparture: number;
  refundPercent: number;
  refundAmountInr: number;
  tierLabel: string;
} {
  const dep = new Date(`${departureDateStr}T00:00:00`);
  const ref = new Date(referenceDate.toISOString().slice(0, 10) + 'T00:00:00');
  const diffMs = dep.getTime() - ref.getTime();
  const daysBeforeDeparture = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  let refundPercent = 0;
  let tierLabel = 'Within 3 days of departure — non-refundable';
  if (daysBeforeDeparture > 7) {
    refundPercent = 100;
    tierLabel = 'More than 7 days before departure — free cancellation (100% refund)';
  } else if (daysBeforeDeparture >= 3) {
    refundPercent = 50;
    tierLabel = '3 to 7 days before departure — 50% refund';
  }

  const refundAmountInr = Math.round((amountPaidInr * refundPercent) / 100);
  return {
    daysBeforeDeparture,
    refundPercent,
    refundAmountInr,
    tierLabel,
  };
}

export function getBalanceDueDate(departureDateStr: string): string {
  const d = new Date(`${departureDateStr}T00:00:00`);
  d.setDate(d.getDate() - 7);
  return d.toISOString().slice(0, 10);
}

export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function formatDepartureDate(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  return d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getDepartureKey(packageId: string, departureDate: string): string {
  return `${packageId}__${departureDate}`;
}
