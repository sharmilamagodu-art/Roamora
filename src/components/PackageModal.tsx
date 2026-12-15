import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bus,
  Calendar,
  Check,
  Clock,
  Images,
  MapPin,
  Minus,
  Plus,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import type {
  AddOnId,
  CartItem,
  ComfortTier,
  FoodPreferenceType,
  MealPlanId,
  TravelPackage,
} from '../types/roamora';
import { getAttractionImage, getDishImage } from '../data/visualMedia';
import {
  BOOKING_ADD_ONS,
  FRIDAY_DEPARTURES,
  MEAL_PLAN_OPTIONS,
  calculatePackagePrice,
  formatDepartureDate,
  getDurationOptions,
  getHotelUpgradePerAdultPerNight,
  getPackageBasePriceInr,
} from '../data/bookingEngine';
import {
  generateBusSeatLabels,
  getCoachInfoForPackage,
  getPackageAmenities,
  getStopsForPackage,
} from '../data/busAndStops';
import { useStore } from '../context/StoreContext';
import { ResilientImage } from './ResilientImage';
import { StayTierGalleryModal } from './StayTierGalleryModal';

interface PackageModalProps {
  pkg: TravelPackage | null;
  onClose: () => void;
  onEnquire: (pkg: TravelPackage) => void;
  onViewDestination: (destinationId: string) => void;
  onGoToCheckout: () => void;
}

const TIER_LABELS: Record<ComfortTier, string> = {
  '3-star-style': '3-Star Comfort',
  '4-star-style': '4-Star Comfort',
  '5-star-style': '5-Star Comfort',
};

const FOOD_PREFS: FoodPreferenceType[] = ['Veg', 'Non-veg', 'Jain', 'Vegan'];

export function PackageModal({
  pkg,
  onClose,
  onEnquire,
  onViewDestination,
  onGoToCheckout,
}: PackageModalProps) {
  const {
    addToCart,
    getSeatsLeft,
    getDepartureCapacity,
    getOccupiedSeatNumbers,
    allDestinations,
    isAdmin,
    formatPrice,
    preferredPaymentMode,
    setPreferredPaymentMode,
    preferredPaymentMethod,
    setPreferredPaymentMethod,
  } = useStore();
  const [dietFilter, setDietFilter] = useState<'All' | 'Vegetarian' | 'Non-Vegetarian'>('All');
  const [showRoomGallery, setShowRoomGallery] = useState(false);

  // Booking configurator state
  const [nights, setNights] = useState(2);
  const [departureDate, setDepartureDate] = useState(FRIDAY_DEPARTURES[0]);
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [infants, setInfants] = useState(0);
  const [hotelTier, setHotelTier] = useState<ComfortTier>('3-star-style');
  const [hotelOption, setHotelOption] = useState('');
  const [mealPlan, setMealPlan] = useState<MealPlanId>('breakfast');
  const [foodPreference, setFoodPreference] = useState<FoodPreferenceType>('Veg');
  const [allergies, setAllergies] = useState('');
  const [addOns, setAddOns] = useState<AddOnId[]>([]);
  const [pickupStopId, setPickupStopId] = useState('');
  const [dropStopId, setDropStopId] = useState('');
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [seatError, setSeatError] = useState('');

  const destObj = useMemo(
    () => (pkg ? allDestinations.find((d) => d.id === pkg.destinationId) : undefined),
    [pkg, allDestinations],
  );

  const availableTiers: ComfortTier[] = useMemo(() => {
    if (destObj?.availableTiers?.length) return destObj.availableTiers;
    return pkg ? [pkg.comfortTier] : ['3-star-style'];
  }, [destObj, pkg]);

  const durationOptions = useMemo(() => (pkg ? getDurationOptions(pkg) : []), [pkg]);

  const tierHotelOptions = useMemo(() => {
    const found = destObj?.accommodationSummary.find((a) => a.tier === hotelTier)?.options ?? [];
    return found.length > 0 ? found : [`Standard ${TIER_LABELS[hotelTier]} Property`];
  }, [destObj, hotelTier]);

  const { pickupStops, dropStops } = useMemo(
    () => (pkg ? getStopsForPackage(pkg) : { pickupStops: [], dropStops: [] }),
    [pkg],
  );

  const seatCapacity = pkg ? getDepartureCapacity(pkg.id, departureDate) : 10;
  const coachInfo = useMemo(
    () => (pkg ? getCoachInfoForPackage(pkg, seatCapacity) : null),
    [pkg, seatCapacity],
  );
  const amenities = useMemo(() => (pkg ? getPackageAmenities(pkg) : []), [pkg]);
  const allSeatLabels = useMemo(
    () => generateBusSeatLabels(seatCapacity, coachInfo?.layout ?? '2+1'),
    [seatCapacity, coachInfo?.layout],
  );
  const occupiedSeatNumbers = useMemo(
    () => (pkg ? getOccupiedSeatNumbers(pkg.id, departureDate) : []),
    [pkg, departureDate, getOccupiedSeatNumbers],
  );
  const occupiedSet = useMemo(() => new Set(occupiedSeatNumbers), [occupiedSeatNumbers]);

  // Reset form cleanly when package changes
  useEffect(() => {
    if (!pkg) return;
    setDietFilter('All');
    setShowRoomGallery(false);
    setNights(pkg.nights);
    const firstOpen =
      FRIDAY_DEPARTURES.find((d) => getSeatsLeft(pkg.id, d) >= 2) ??
      FRIDAY_DEPARTURES.find((d) => getSeatsLeft(pkg.id, d) >= 1) ??
      FRIDAY_DEPARTURES[0];
    setDepartureDate(firstOpen);
    setAdults(2);
    setChildren(0);
    setInfants(0);
    const initialTier = availableTiers.includes('3-star-style')
      ? '3-star-style'
      : availableTiers[0];
    setHotelTier(initialTier);
    setMealPlan('breakfast');
    setFoodPreference('Veg');
    setAllergies('');
    setAddOns([]);
    const pkgStops = getStopsForPackage(pkg);
    setPickupStopId(pkgStops.pickupStops[0]?.id ?? '');
    setDropStopId(pkgStops.dropStops[0]?.id ?? '');
    setSelectedSeats([]);
    setSeatError('');
  }, [pkg?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-sync selected bus seats to match paying traveller count & available seat map
  const payingTravellers = adults + children;
  useEffect(() => {
    if (!pkg) return;
    setSelectedSeats((prev) => {
      const validExisting = prev.filter((s) => allSeatLabels.includes(s) && !occupiedSet.has(s));
      if (validExisting.length === payingTravellers) {
        if (
          validExisting.length === prev.length &&
          validExisting.every((v, idx) => v === prev[idx])
        ) {
          return prev;
        }
        return validExisting;
      }
      if (validExisting.length > payingTravellers) {
        return validExisting.slice(0, payingTravellers);
      }
      const next = [...validExisting];
      for (const lbl of allSeatLabels) {
        if (next.length >= payingTravellers) break;
        if (!occupiedSet.has(lbl) && !next.includes(lbl)) {
          next.push(lbl);
        }
      }
      return next;
    });
  }, [pkg, payingTravellers, allSeatLabels, occupiedSet]);

  useEffect(() => {
    if (tierHotelOptions.length > 0 && !tierHotelOptions.includes(hotelOption)) {
      setHotelOption(tierHotelOptions[0]);
    }
  }, [tierHotelOptions, hotelOption]);

  useEffect(() => {
    if (!pkg) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !showRoomGallery) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [pkg, onClose, showRoomGallery]);

  const breakdown = useMemo(() => {
    if (!pkg) return null;
    return calculatePackagePrice({
      pkg,
      nights,
      adults,
      children,
      infants,
      hotelTier,
      mealPlan,
      addOns,
    });
  }, [pkg, nights, adults, children, infants, hotelTier, mealPlan, addOns]);

  if (!pkg || !breakdown) return null;

  const localFoods = destObj?.localFoods ?? [];
  const filteredFoods = localFoods.filter((dish) => {
    if (dietFilter === 'All') return true;
    return dish.diet === dietFilter || dish.diet === 'Both Available';
  });

  const seatsLeftForSelected = getSeatsLeft(pkg.id, departureDate);
  const isSoldOut = seatsLeftForSelected === 0;
  const exceedsSeats = payingTravellers > seatsLeftForSelected;
  const basePrice = getPackageBasePriceInr(pkg);
  const pickupStop = pickupStops.find((s) => s.id === pickupStopId) ?? pickupStops[0];
  const dropStop = dropStops.find((s) => s.id === dropStopId) ?? dropStops[0];

  const seatRows = useMemo(() => {
    const perRow = coachInfo?.layout === '2+2' ? 4 : 3;
    const rows: string[][] = [];
    for (let i = 0; i < allSeatLabels.length; i += perRow) {
      rows.push(allSeatLabels.slice(i, i + perRow));
    }
    return rows;
  }, [allSeatLabels, coachInfo?.layout]);

  const toggleBusSeat = (seatLabel: string) => {
    if (occupiedSet.has(seatLabel)) return;
    setSeatError('');
    setSelectedSeats((prev) => {
      if (prev.includes(seatLabel)) {
        return prev.filter((s) => s !== seatLabel);
      }
      if (prev.length >= payingTravellers) {
        return [...prev.slice(1), seatLabel];
      }
      return [...prev, seatLabel];
    });
  };

  const toggleAddOn = (id: AddOnId) => {
    setAddOns((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const buildCartItem = (): CartItem => ({
    id: `cart_${pkg.id}_${departureDate}_${Date.now().toString(36)}`,
    packageId: pkg.id,
    packageTitle: pkg.title,
    destinationId: pkg.destinationId,
    destinationName: pkg.destinationName,
    stateOrCountry: pkg.stateOrCountry,
    region: pkg.region,
    image: pkg.image,
    departureDate,
    nights,
    days: nights + 1,
    durationLabel: `${nights + 1}D / ${nights}N`,
    adults,
    children,
    infants,
    hotelTier,
    hotelOption: hotelOption || tierHotelOptions[0],
    mealPlan,
    foodPreference,
    allergies: allergies.trim(),
    addOns,
    pickupStop,
    dropStop,
    selectedSeats: selectedSeats.slice(0, payingTravellers),
    coachCode: coachInfo?.coachCode,
    coachType: coachInfo?.coachType,
    amenities,
    breakdown,
    addedAt: new Date().toISOString(),
  });

  const handleAddToCart = () => {
    if (isAdmin) return;
    if (isSoldOut || exceedsSeats) {
      setSeatError(
        isSoldOut
          ? 'This departure date is sold out. Please select another Friday.'
          : `Only ${seatsLeftForSelected} seat${seatsLeftForSelected === 1 ? '' : 's'} left on this bus (infants under 5 do not require a seat).`,
      );
      return;
    }
    if (selectedSeats.length < payingTravellers) {
      setSeatError(
        `Please select ${payingTravellers} bus seat${payingTravellers === 1 ? '' : 's'} on the seat map below.`,
      );
      return;
    }
    setSeatError('');
    addToCart(buildCartItem(), true);
    onClose();
  };

  const handleBookNow = () => {
    if (isAdmin) return;
    if (isSoldOut || exceedsSeats) {
      setSeatError(
        isSoldOut
          ? 'This departure date is sold out. Please select another Friday.'
          : `Only ${seatsLeftForSelected} seat${seatsLeftForSelected === 1 ? '' : 's'} left on this bus.`,
      );
      return;
    }
    if (selectedSeats.length < payingTravellers) {
      setSeatError(
        `Please select ${payingTravellers} bus seat${payingTravellers === 1 ? '' : 's'} on the seat map below.`,
      );
      return;
    }
    setSeatError('');
    addToCart(buildCartItem(), false);
    onClose();
    onGoToCheckout();
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-[#202522]/65 dark:bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-5 overflow-y-auto no-print"
        role="dialog"
        aria-modal="true"
        aria-labelledby="package-modal-title"
        onClick={onClose}
      >
        <div
          className="w-full max-w-5xl bg-white dark:bg-[#15221F] rounded-2xl border border-[#153C35]/15 dark:border-white/12 overflow-hidden max-h-[94vh] flex flex-col shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-3.5 bg-[#153C35] dark:bg-[#091210] text-[#F7F5EF] shrink-0">
            <p className="text-xs text-[#F7F5EF]/90 truncate">
              {pkg.region} · {pkg.stateOrCountry} · {pkg.duration} · Base {formatPrice(basePrice)}/adult (3-star, twin sharing)
            </p>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close package details"
              className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#F7F5EF]/80 hover:bg-white/10 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <div className="overflow-y-auto p-5 sm:p-7 space-y-7">
            {/* Hero + Title */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              <div className="lg:col-span-6 aspect-[16/10] w-full overflow-hidden rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715]">
                <ResilientImage
                  src={pkg.image}
                  alt={pkg.imageAlt}
                  fallbackTitle={pkg.title}
                  loading="eager"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="lg:col-span-6 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#D98254]">
                  {pkg.destinationName}, {pkg.stateOrCountry}
                </p>
                <h2
                  id="package-modal-title"
                  className="text-2xl sm:text-3xl font-semibold text-[#153C35] dark:text-[#F7F5EF]"
                >
                  {pkg.title}
                </h2>
                <p className="text-sm text-[#202522]/80 dark:text-[#EEF1ED]/85 leading-relaxed">
                  {pkg.shortIntro}
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <div className="px-3.5 py-2 rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/12 dark:border-white/10">
                    <p className="text-[10px] uppercase tracking-wider text-[#202522]/60 dark:text-[#EEF1ED]/60">
                      Listed base (3-star · B&amp;B · twin)
                    </p>
                    <p className="font-display text-xl font-bold text-[#153C35] dark:text-[#D8C7A7] tabular-nums">
                      {formatPrice(basePrice)} <span className="text-xs font-normal">/ adult</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowRoomGallery(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#153C35]/25 dark:border-white/20 text-[#153C35] dark:text-[#D8C7A7] hover:bg-[#F7F5EF] dark:hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <Images className="w-3.5 h-3.5 text-[#D98254]" aria-hidden="true" />
                    <span>View hotel &amp; room photos</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Coach & Included Tour Amenities */}
            <section className="rounded-xl border border-[#153C35]/14 dark:border-white/12 bg-[#F7F5EF] dark:bg-[#0E1715] p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Bus className="w-4 h-4 text-[#D98254]" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                    {coachInfo?.coachType ?? 'Executive Tourist Coach'}
                  </h3>
                </div>
                <span className="text-[11px] font-mono font-semibold text-[#153C35] dark:text-[#D8C7A7] tabular-nums">
                  {coachInfo?.coachCode} · {seatCapacity}-Seat Bus
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs text-[#202522]/85 dark:text-[#EEF1ED]/85">
                {amenities.map((item) => (
                  <div key={item} className="flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3 text-[#D98254] shrink-0" aria-hidden="true" />
                    <span className="truncate">{item}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Interactive Booking Configurator OR Admin View-Only Notice */}
            {isAdmin ? (
              <section className="rounded-2xl border-2 border-[#D98254]/45 bg-[#D98254]/10 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <ShieldAlert className="w-5 h-5 text-[#D98254] shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="space-y-1">
                    <h3 className="text-base font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                      Admin View-Only Mode — Booking Disabled
                    </h3>
                    <p className="text-xs text-[#202522]/80 dark:text-[#EEF1ED]/80 leading-relaxed">
                      Signed-in Admin accounts can inspect package attractions, regional food, coach routes, and stop timings, but cannot configure bookings, reserve bus seats, add to cart, or place orders.
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[11px] text-[#202522]/65 dark:text-[#EEF1ED]/65">
                    Seats left ({formatDepartureDate(departureDate)})
                  </p>
                  <p className="font-display text-lg font-bold text-[#153C35] dark:text-[#D8C7A7] tabular-nums">
                    {seatsLeftForSelected} / {seatCapacity}
                  </p>
                </div>
              </section>
            ) : (
            <section className="rounded-2xl border-2 border-[#153C35]/20 dark:border-[#D8C7A7]/25 bg-[#F7F5EF] dark:bg-[#0E1715] p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#153C35]/12 dark:border-white/10 pb-3">
                <div>
                  <h3 className="text-lg sm:text-xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                    Configure &amp; Book Package
                  </h3>
                  <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65">
                    Friday bus departures (18 Dec 2026 – 26 Mar 2027) · {seatCapacity} coach seats per date · GST 5% included
                  </p>
                </div>
                <span
                  className={`text-xs font-semibold px-2.5 py-1 rounded-md tabular-nums ${
                    isSoldOut
                      ? 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                      : seatsLeftForSelected <= 3
                        ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300'
                        : 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300'
                  }`}
                >
                  {isSoldOut
                    ? 'Sold Out'
                    : seatsLeftForSelected <= 3
                      ? `Only ${seatsLeftForSelected} seat${seatsLeftForSelected === 1 ? '' : 's'} left`
                      : `${seatsLeftForSelected} seats available`}
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left: Selectors */}
                <div className="lg:col-span-7 space-y-4 text-xs">
                  {/* Duration & Departure Date */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="space-y-1 block">
                      <span className="font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                        Duration
                      </span>
                      <select
                        value={nights}
                        onChange={(e) => setNights(Number(e.target.value))}
                        className="w-full px-3 py-2.5 rounded-lg bg-white dark:bg-[#15221F] border border-[#153C35]/20 dark:border-white/15 text-sm"
                      >
                        {durationOptions.map((opt) => (
                          <option key={opt.nights} value={opt.nights}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="space-y-1 block">
                      <span className="font-semibold text-[#153C35] dark:text-[#D8C7A7] inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#D98254]" />
                        Departure Date (Fridays)
                      </span>
                      <select
                        value={departureDate}
                        onChange={(e) => {
                          setDepartureDate(e.target.value);
                          setSeatError('');
                        }}
                        className="w-full px-3 py-2.5 rounded-lg bg-white dark:bg-[#15221F] border border-[#153C35]/20 dark:border-white/15 text-sm"
                      >
                        {FRIDAY_DEPARTURES.map((d) => {
                          const left = getSeatsLeft(pkg.id, d);
                          const status =
                            left === 0
                              ? 'Sold Out'
                              : left <= 3
                                ? `Only ${left} left`
                                : `${left} seats left`;
                          return (
                            <option key={d} value={d} disabled={left === 0}>
                              {formatDepartureDate(d)} — {status}
                            </option>
                          );
                        })}
                      </select>
                    </label>
                  </div>

                  {/* Members */}
                  <div className="space-y-1.5">
                    <span className="font-semibold text-[#153C35] dark:text-[#D8C7A7] inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-[#D98254]" />
                      Travellers ({payingTravellers} paying seat{payingTravellers === 1 ? '' : 's'})
                    </span>
                    <div className="grid grid-cols-3 gap-2.5">
                      {[
                        {
                          label: 'Adults (12+)',
                          sub: '100% rate',
                          val: adults,
                          min: 1,
                          max: 10,
                          set: setAdults,
                        },
                        {
                          label: 'Children (5–11)',
                          sub: '70% rate',
                          val: children,
                          min: 0,
                          max: 8,
                          set: setChildren,
                        },
                        {
                          label: 'Infants (<5)',
                          sub: 'Free · 0 seats',
                          val: infants,
                          min: 0,
                          max: 4,
                          set: setInfants,
                        },
                      ].map((row) => (
                        <div
                          key={row.label}
                          className="p-2.5 rounded-lg bg-white dark:bg-[#15221F] border border-[#153C35]/15 dark:border-white/15"
                        >
                          <p className="font-semibold text-[11px]">{row.label}</p>
                          <p className="text-[10px] text-[#202522]/60 dark:text-[#EEF1ED]/60">
                            {row.sub}
                          </p>
                          <div className="mt-2 flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() => {
                                row.set(Math.max(row.min, row.val - 1));
                                setSeatError('');
                              }}
                              aria-label={`Decrease ${row.label}`}
                              className="w-7 h-7 rounded-md border border-[#153C35]/20 dark:border-white/20 inline-flex items-center justify-center hover:bg-[#F7F5EF] dark:hover:bg-white/10 cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="font-semibold text-sm tabular-nums">{row.val}</span>
                            <button
                              type="button"
                              onClick={() => {
                                row.set(Math.min(row.max, row.val + 1));
                                setSeatError('');
                              }}
                              aria-label={`Increase ${row.label}`}
                              className="w-7 h-7 rounded-md border border-[#153C35]/20 dark:border-white/20 inline-flex items-center justify-center hover:bg-[#F7F5EF] dark:hover:bg-white/10 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Hotel Tier (ONLY supported tiers for this destination) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <span className="font-semibold text-[#153C35] dark:text-[#D8C7A7] block">
                        Hotel Type ({availableTiers.length} supported)
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {availableTiers.map((tier) => {
                          const upg = getHotelUpgradePerAdultPerNight(pkg.region, tier);
                          return (
                            <button
                              key={tier}
                              type="button"
                              onClick={() => setHotelTier(tier)}
                              className={`px-2.5 py-2 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                                hotelTier === tier
                                  ? 'bg-[#153C35] text-white border-[#153C35] dark:bg-[#D98254] dark:border-[#D98254]'
                                  : 'bg-white dark:bg-[#15221F] border-[#153C35]/20 dark:border-white/15'
                              }`}
                            >
                              {TIER_LABELS[tier]}
                              <span className="block text-[9px] opacity-80">
                                {upg === 0 ? 'Included' : `+${formatPrice(upg)}/adult/night`}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <label className="space-y-1.5 block">
                      <span className="font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                        Hotel Option
                      </span>
                      <select
                        value={hotelOption}
                        onChange={(e) => setHotelOption(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-lg bg-white dark:bg-[#15221F] border border-[#153C35]/20 dark:border-white/15 text-xs"
                      >
                        {tierHotelOptions.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {/* Boarding (Pickup) & Drop-off Bus Stops with Timings */}
                  <div className="p-3.5 rounded-xl bg-white dark:bg-[#15221F] border border-[#153C35]/15 dark:border-white/12 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#153C35] dark:text-[#D8C7A7] inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#D98254]" aria-hidden="true" />
                        Bus Boarding &amp; Drop-off Stops
                      </span>
                      <span className="text-[10px] text-[#202522]/60 dark:text-[#EEF1ED]/60 inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#D98254]" aria-hidden="true" />
                        Reported 15 mins prior
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="space-y-1 block">
                        <span className="text-[11px] font-medium text-[#202522]/75 dark:text-[#EEF1ED]/75">
                          Boarding Point (Outbound)
                        </span>
                        <select
                          value={pickupStop?.id ?? ''}
                          onChange={(e) => setPickupStopId(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-xs"
                        >
                          {pickupStops.map((stop) => (
                            <option key={stop.id} value={stop.id}>
                              {stop.city} — {stop.name} ({stop.pickupTime})
                            </option>
                          ))}
                        </select>
                        {pickupStop && (
                          <p className="text-[10px] text-[#202522]/65 dark:text-[#EEF1ED]/65">
                            Boarding <strong className="tabular-nums">{pickupStop.pickupTime}</strong> · {pickupStop.landmark}
                          </p>
                        )}
                      </label>

                      <label className="space-y-1 block">
                        <span className="text-[11px] font-medium text-[#202522]/75 dark:text-[#EEF1ED]/75">
                          Drop-off Point (Return)
                        </span>
                        <select
                          value={dropStop?.id ?? ''}
                          onChange={(e) => setDropStopId(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-xs"
                        >
                          {dropStops.map((stop) => (
                            <option key={stop.id} value={stop.id}>
                              {stop.city} — {stop.name} ({stop.dropTime})
                            </option>
                          ))}
                        </select>
                        {dropStop && (
                          <p className="text-[10px] text-[#202522]/65 dark:text-[#EEF1ED]/65">
                            Est. Drop <strong className="tabular-nums">{dropStop.dropTime}</strong> · {dropStop.landmark}
                          </p>
                        )}
                      </label>
                    </div>
                  </div>

                  {/* Interactive 2+1 Coach Seat Selection */}
                  <div className="p-3.5 rounded-xl bg-white dark:bg-[#15221F] border border-[#153C35]/15 dark:border-white/12 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-[#153C35] dark:text-[#D8C7A7] inline-flex items-center gap-1.5">
                          <Bus className="w-3.5 h-3.5 text-[#D98254]" aria-hidden="true" />
                          Select Bus Seats ({selectedSeats.length} / {payingTravellers} paying seats)
                        </span>
                        <p className="text-[10px] text-[#202522]/60 dark:text-[#EEF1ED]/60">
                          Selected seats deduct live from coach capacity on confirmation.
                        </p>
                      </div>
                      <div className="flex items-center gap-3 text-[10px]">
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2.5 h-2.5 rounded-xs border border-[#153C35]/35 bg-[#F7F5EF] dark:bg-[#0E1715]" />
                          Free
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2.5 h-2.5 rounded-xs bg-[#D98254]" />
                          Yours
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2.5 h-2.5 rounded-xs bg-[#202522]/25 dark:bg-white/20" />
                          Booked
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5 max-w-xs">
                      <div className="text-[10px] uppercase tracking-wider text-right text-[#202522]/55 dark:text-[#EEF1ED]/55 pb-1 border-b border-dashed border-[#153C35]/15 dark:border-white/15">
                        Front · Driver Cabin
                      </div>
                      {seatRows.map((rowSeats, rIdx) => (
                        <div key={rIdx} className="flex items-center gap-2">
                          <div className="flex gap-1.5">
                            {rowSeats.slice(0, 2).map((seat) => {
                              const booked = occupiedSet.has(seat);
                              const chosen = selectedSeats.includes(seat);
                              return (
                                <button
                                  key={seat}
                                  type="button"
                                  disabled={booked}
                                  onClick={() => toggleBusSeat(seat)}
                                  className={`w-11 py-1.5 rounded-md border text-[11px] font-semibold tabular-nums transition-colors ${
                                    booked
                                      ? 'bg-[#202522]/15 dark:bg-white/10 text-[#202522]/40 dark:text-[#EEF1ED]/35 border-transparent cursor-not-allowed line-through'
                                      : chosen
                                        ? 'bg-[#D98254] text-white border-[#D98254] cursor-pointer'
                                        : 'bg-[#F7F5EF] dark:bg-[#0E1715] text-[#153C35] dark:text-[#EEF1ED] border-[#153C35]/20 dark:border-white/15 hover:border-[#D98254] cursor-pointer'
                                  }`}
                                >
                                  {seat}
                                </button>
                              );
                            })}
                          </div>
                          <div className="w-4 text-center text-[9px] text-[#202522]/35 dark:text-[#EEF1ED]/35">
                            |
                          </div>
                          <div className="flex gap-1.5">
                            {rowSeats.slice(2).map((seat) => {
                              const booked = occupiedSet.has(seat);
                              const chosen = selectedSeats.includes(seat);
                              return (
                                <button
                                  key={seat}
                                  type="button"
                                  disabled={booked}
                                  onClick={() => toggleBusSeat(seat)}
                                  className={`w-11 py-1.5 rounded-md border text-[11px] font-semibold tabular-nums transition-colors ${
                                    booked
                                      ? 'bg-[#202522]/15 dark:bg-white/10 text-[#202522]/40 dark:text-[#EEF1ED]/35 border-transparent cursor-not-allowed line-through'
                                      : chosen
                                        ? 'bg-[#D98254] text-white border-[#D98254] cursor-pointer'
                                        : 'bg-[#F7F5EF] dark:bg-[#0E1715] text-[#153C35] dark:text-[#EEF1ED] border-[#153C35]/20 dark:border-white/15 hover:border-[#D98254] cursor-pointer'
                                  }`}
                                >
                                  {seat}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                    {selectedSeats.length > 0 && (
                      <p className="text-[11px] font-medium text-[#153C35] dark:text-[#D8C7A7] tabular-nums">
                        Assigned Coach Seats: {selectedSeats.join(', ')}
                      </p>
                    )}
                  </div>

                  {/* Meal Plan */}
                  <div className="space-y-1.5">
                    <span className="font-semibold text-[#153C35] dark:text-[#D8C7A7] block">
                      Meal Plan
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {MEAL_PLAN_OPTIONS.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setMealPlan(m.id)}
                          className={`text-left p-2.5 rounded-lg border cursor-pointer transition-colors ${
                            mealPlan === m.id
                              ? 'bg-[#153C35] text-white border-[#153C35] dark:bg-[#D98254] dark:border-[#D98254]'
                              : 'bg-white dark:bg-[#15221F] border-[#153C35]/18 dark:border-white/15'
                          }`}
                        >
                          <p className="font-semibold text-[11px]">{m.shortLabel}</p>
                          <p className="text-[10px] opacity-80">
                            {m.extraPerPersonPerDay === 0
                              ? 'Included'
                              : `+${formatPrice(m.extraPerPersonPerDay)}/pax/day`}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Food Preference + Allergies */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <span className="font-semibold text-[#153C35] dark:text-[#D8C7A7] block">
                        Food Preference
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {FOOD_PREFS.map((pref) => (
                          <button
                            key={pref}
                            type="button"
                            onClick={() => setFoodPreference(pref)}
                            className={`px-2.5 py-1.5 rounded-md border text-[11px] font-medium cursor-pointer ${
                              foodPreference === pref
                                ? 'bg-[#153C35] text-white border-[#153C35] dark:bg-[#D98254] dark:border-[#D98254]'
                                : 'bg-white dark:bg-[#15221F] border-[#153C35]/20 dark:border-white/15'
                            }`}
                          >
                            {pref}
                          </button>
                        ))}
                      </div>
                    </div>
                    <label className="space-y-1.5 block">
                      <span className="font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                        Allergies / Dietary Note (optional)
                      </span>
                      <input
                        type="text"
                        value={allergies}
                        onChange={(e) => setAllergies(e.target.value)}
                        placeholder="e.g. No peanuts, gluten-free"
                        className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-[#15221F] border border-[#153C35]/20 dark:border-white/15 text-xs"
                      />
                    </label>
                  </div>

                  {/* Add-ons */}
                  <div className="space-y-1.5">
                    <span className="font-semibold text-[#153C35] dark:text-[#D8C7A7] block">
                      Optional Add-ons
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {BOOKING_ADD_ONS.map((ao) => {
                        const checked = addOns.includes(ao.id);
                        return (
                          <label
                            key={ao.id}
                            className={`flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                              checked
                                ? 'bg-white dark:bg-[#15221F] border-[#D98254]'
                                : 'bg-white/70 dark:bg-[#15221F]/70 border-[#153C35]/15 dark:border-white/12'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleAddOn(ao.id)}
                              className="mt-0.5 accent-[#153C35]"
                            />
                            <span className="flex-1 min-w-0">
                              <span className="flex items-center justify-between gap-2 font-semibold text-[11px]">
                                <span className="truncate">{ao.name}</span>
                                <span className="text-[#D98254] shrink-0">
                                  +{formatPrice(ao.priceInr)}
                                </span>
                              </span>
                              <span className="text-[10px] text-[#202522]/60 dark:text-[#EEF1ED]/60 block">
                                {ao.unitLabel}
                              </span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Right: Live Price Breakdown */}
                <div className="lg:col-span-5 flex flex-col justify-between bg-white dark:bg-[#15221F] rounded-xl border border-[#153C35]/15 dark:border-white/12 p-4 sm:p-5 space-y-4">
                  <div className="space-y-2.5 text-xs">
                    <h4 className="font-serif text-base font-semibold text-[#153C35] dark:text-[#D8C7A7] border-b border-[#153C35]/10 dark:border-white/10 pb-2">
                      Live Price Breakdown
                    </h4>
                    <div className="flex justify-between">
                      <span>
                        Adults ({adults} × {formatPrice(breakdown.basePerAdult)})
                      </span>
                      <span className="tabular-nums font-medium">
                        {formatPrice(breakdown.baseAdultsTotal)}
                      </span>
                    </div>
                    {breakdown.hotelUpgradeAdultsTotal > 0 && (
                      <div className="flex justify-between">
                        <span>
                          Hotel upgrade ({adults}A × {nights}N ×{' '}
                          {formatPrice(breakdown.hotelUpgradePerAdultPerNight)})
                        </span>
                        <span className="tabular-nums font-medium">
                          {formatPrice(breakdown.hotelUpgradeAdultsTotal)}
                        </span>
                      </div>
                    )}
                    {children > 0 && (
                      <div className="flex justify-between">
                        <span>
                          Children 5–11 ({children} × 70% = {formatPrice(breakdown.childrenUnitRate)})
                        </span>
                        <span className="tabular-nums font-medium">
                          {formatPrice(breakdown.childrenTotal)}
                        </span>
                      </div>
                    )}
                    {infants > 0 && (
                      <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                        <span>Infants under 5 ({infants})</span>
                        <span>Free</span>
                      </div>
                    )}
                    {breakdown.hasOddAdults && (
                      <div className="flex justify-between">
                        <span>
                          Single-room supplement ({nights}N ×{' '}
                          {formatPrice(breakdown.singleRoomSupplementPerNight)})
                        </span>
                        <span className="tabular-nums font-medium">
                          {formatPrice(breakdown.singleRoomSupplementTotal)}
                        </span>
                      </div>
                    )}
                    {breakdown.mealTotal > 0 && (
                      <div className="flex justify-between">
                        <span>
                          Meals ({payingTravellers} pax × {breakdown.days}D ×{' '}
                          {formatPrice(breakdown.mealPerPersonPerDay)})
                        </span>
                        <span className="tabular-nums font-medium">
                          {formatPrice(breakdown.mealTotal)}
                        </span>
                      </div>
                    )}
                    {breakdown.addOnsTotal > 0 && (
                      <div className="flex justify-between">
                        <span>Selected add-ons ({addOns.length})</span>
                        <span className="tabular-nums font-medium">
                          {formatPrice(breakdown.addOnsTotal)}
                        </span>
                      </div>
                    )}

                    <div className="pt-2.5 border-t border-[#153C35]/12 dark:border-white/12 space-y-1">
                      <div className="flex justify-between text-[11px] text-[#202522]/65 dark:text-[#EEF1ED]/65">
                        <span>Taxable value</span>
                        <span className="tabular-nums">{formatPrice(breakdown.taxableAmount)}</span>
                      </div>
                      <div className="flex justify-between text-[11px] text-[#202522]/65 dark:text-[#EEF1ED]/65">
                        <span>GST 5% (included)</span>
                        <span className="tabular-nums">{formatPrice(breakdown.gstAmount)}</span>
                      </div>
                      <div className="flex justify-between text-base font-bold text-[#153C35] dark:text-[#F7F5EF] pt-1">
                        <span>Total (GST incl.)</span>
                        <span className="tabular-nums">{formatPrice(breakdown.subtotal)}</span>
                      </div>
                    </div>

                    <div className="rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] p-3 border border-[#153C35]/10 dark:border-white/10 space-y-2.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#153C35] dark:text-[#D8C7A7]">
                        Payment Option &amp; Method
                      </p>
                      <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setPreferredPaymentMode('deposit')}
                          className={`p-2 rounded-md border text-left transition-colors cursor-pointer ${
                            preferredPaymentMode === 'deposit'
                              ? 'border-[#D98254] bg-[#D98254]/10 text-[#153C35] dark:text-[#F7F5EF] font-semibold'
                              : 'border-[#153C35]/15 dark:border-white/15 text-[#202522]/75 dark:text-[#EEF1ED]/75'
                          }`}
                        >
                          <span className="block">20% Deposit</span>
                          <span className="tabular-nums font-bold text-[#D98254]">
                            {formatPrice(breakdown.depositAmount)}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreferredPaymentMode('full')}
                          className={`p-2 rounded-md border text-left transition-colors cursor-pointer ${
                            preferredPaymentMode === 'full'
                              ? 'border-[#D98254] bg-[#D98254]/10 text-[#153C35] dark:text-[#F7F5EF] font-semibold'
                              : 'border-[#153C35]/15 dark:border-white/15 text-[#202522]/75 dark:text-[#EEF1ED]/75'
                          }`}
                        >
                          <span className="block">Pay Full (100%)</span>
                          <span className="tabular-nums font-bold text-[#153C35] dark:text-[#D8C7A7]">
                            {formatPrice(breakdown.subtotal)}
                          </span>
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-1 text-[10px]">
                        {[
                          { id: 'upi-qr' as const, label: 'UPI QR' },
                          { id: 'bank-transfer' as const, label: 'Bank UTR' },
                          { id: 'demo-card' as const, label: 'Demo Card' },
                        ].map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setPreferredPaymentMethod(m.id)}
                            className={`py-1.5 px-1.5 rounded border font-semibold text-center transition-colors cursor-pointer ${
                              preferredPaymentMethod === m.id
                                ? 'bg-[#153C35] text-white border-[#153C35]'
                                : 'bg-white dark:bg-[#15221F] border-[#153C35]/15 dark:border-white/15 text-[#202522]/75 dark:text-[#EEF1ED]/75'
                            }`}
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>
                      {preferredPaymentMode === 'deposit' && (
                        <div className="flex justify-between text-[11px] text-[#202522]/65 dark:text-[#EEF1ED]/65 pt-0.5">
                          <span>Balance due 7 days before departure</span>
                          <span className="tabular-nums">{formatPrice(breakdown.balanceAmount)}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    {seatError && (
                      <p className="text-xs text-red-600 dark:text-red-400 font-medium">
                        {seatError}
                      </p>
                    )}
                    <button
                      type="button"
                      disabled={isSoldOut}
                      onClick={handleBookNow}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-[#D98254] rounded-lg hover:bg-[#C57044] disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <span className="tabular-nums">
                        {isSoldOut
                          ? 'Departure Sold Out'
                          : `Book & Pay ${formatPrice(
                              preferredPaymentMode === 'full'
                                ? breakdown.subtotal
                                : breakdown.depositAmount,
                            )}`}
                      </span>
                      {!isSoldOut && <ArrowRight className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      disabled={isSoldOut}
                      onClick={handleAddToCart}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#153C35] dark:text-[#EEF1ED] bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/25 dark:border-white/20 rounded-lg hover:bg-[#153C35]/5 dark:hover:bg-white/10 disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Add to Cart</span>
                    </button>
                    <p className="text-[10px] text-center text-[#202522]/55 dark:text-[#EEF1ED]/55">
                      Apply coupons (DEMO10, HIDDEN15, GROUP5, etc.) in Cart · Academic MCA Website Project, illustrative prices
                    </p>
                  </div>
                </div>
              </div>
            </section>
            )}

            {/* Places Included with Dedicated Photographs */}
            <div className="space-y-3">
              <div className="space-y-0.5">
                <h3 className="text-lg font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                  Places You&apos;ll Visit ({pkg.attractions.length})
                </h3>
                <p className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60">
                  Visual preview of included attractions in {pkg.destinationName}.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {pkg.attractions.map((place, idx) => {
                  const media = getAttractionImage(place, pkg.destinationId, idx);
                  return (
                    <div
                      key={place}
                      className="rounded-xl overflow-hidden bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/10 dark:border-white/10"
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#D8C7A7]/25">
                        <ResilientImage
                          src={media.src}
                          alt={media.caption}
                          fallbackTitle={place}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-2 left-2 px-1.5 py-0.5 text-[10px] font-semibold rounded bg-[#0F2C27]/80 text-white tabular-nums">
                          Stop {idx + 1}
                        </span>
                      </div>
                      <p className="p-2.5 text-xs font-semibold text-[#153C35] dark:text-[#F7F5EF] leading-snug">
                        {place}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Regional Food Preview with Veg / Non-Veg Classification */}
            {localFoods.length > 0 && (
              <div className="space-y-3 pt-2 border-t border-[#153C35]/10 dark:border-white/10">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div className="space-y-0.5">
                    <h3 className="text-lg font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                      Local Food in {pkg.destinationName}
                    </h3>
                    <p className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60">
                      Filter regional dishes by Veg or Non-Veg.
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1 p-1 bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/12 dark:border-white/12 rounded-lg">
                    {(['All', 'Vegetarian', 'Non-Vegetarian'] as const).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setDietFilter(opt)}
                        className={`px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer inline-flex items-center gap-1 ${
                          dietFilter === opt
                            ? 'bg-[#153C35] text-white dark:bg-[#D98254]'
                            : 'text-[#202522]/75 dark:text-[#EEF1ED]/75'
                        }`}
                      >
                        {opt === 'Vegetarian' && (
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        )}
                        {opt === 'Non-Vegetarian' && (
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                        )}
                        <span>
                          {opt === 'Non-Vegetarian' ? 'Non-Veg' : opt === 'Vegetarian' ? 'Veg' : 'All'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {filteredFoods.length === 0 ? (
                  <p className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60 p-4 rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715]">
                    No {dietFilter.toLowerCase()} dishes listed for {pkg.destinationName}.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {filteredFoods.map((dish) => {
                      const img = getDishImage(dish.name, dish.diet, pkg.destinationId);
                      const isVeg = dish.diet === 'Vegetarian';
                      const isNonVeg = dish.diet === 'Non-Vegetarian';
                      return (
                        <div
                          key={dish.name}
                          className="rounded-xl overflow-hidden bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/10 dark:border-white/10"
                        >
                          <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#D8C7A7]/25">
                            <ResilientImage
                              src={img.src}
                              alt={img.alt}
                              fallbackTitle={dish.name}
                              className="w-full h-full object-cover"
                            />
                            <span
                              className={`absolute top-2 right-2 px-2 py-0.5 text-[10px] font-semibold rounded ${
                                isVeg
                                  ? 'bg-emerald-900/85 text-emerald-100'
                                  : isNonVeg
                                    ? 'bg-rose-900/85 text-rose-100'
                                    : 'bg-[#0F2C27]/85 text-white'
                              }`}
                            >
                              {dish.diet}
                            </span>
                          </div>
                          <div className="p-3 space-y-1">
                            <p className="text-xs font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                              {dish.name}
                            </p>
                            <p className="text-[11px] text-[#202522]/70 dark:text-[#EEF1ED]/70 line-clamp-2">
                              {dish.description}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Included / Excluded */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2.5 bg-[#F7F5EF] dark:bg-[#0E1715] p-5 rounded-xl border border-transparent dark:border-white/8">
                <h3 className="text-base font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                  Included Services
                </h3>
                <ul className="space-y-2 text-sm text-[#202522]/85 dark:text-[#EEF1ED]/85">
                  {pkg.included.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check
                        className="w-4 h-4 text-[#153C35] dark:text-[#D8C7A7] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2.5 bg-[#F7F5EF] dark:bg-[#0E1715] p-5 rounded-xl border border-transparent dark:border-white/8">
                <h3 className="text-base font-semibold text-[#202522] dark:text-[#EEF1ED]">
                  Excluded Services
                </h3>
                <ul className="space-y-2 text-sm text-[#202522]/75 dark:text-[#EEF1ED]/75">
                  {pkg.excluded.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Minus
                        className="w-4 h-4 text-[#D98254] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-3.5 bg-[#F7F5EF] dark:bg-[#0E1715] border-t border-[#153C35]/12 dark:border-white/10 shrink-0">
            <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewDestination(pkg.destinationId);
                }}
                className="font-medium text-[#153C35] dark:text-[#D8C7A7] hover:underline underline-offset-4 cursor-pointer"
              >
                Read full {pkg.destinationName} guide
              </button>
              {!isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEnquire(pkg);
                  }}
                  className="text-[#D98254] font-medium hover:underline underline-offset-4 cursor-pointer"
                >
                  Custom Trip Enquiry
                </button>
              )}
            </div>

            {isAdmin ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D98254]/15 text-[#D98254] text-xs font-semibold">
                <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Admin View-Only (Booking Disabled)</span>
              </span>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isSoldOut}
                  onClick={handleAddToCart}
                  className="px-4 py-2 text-xs sm:text-sm font-medium text-[#153C35] dark:text-[#EEF1ED] border border-[#153C35]/25 dark:border-white/20 rounded-lg hover:bg-white dark:hover:bg-white/10 disabled:opacity-50 cursor-pointer"
                >
                  Add to Cart
                </button>
                <button
                  type="button"
                  disabled={isSoldOut}
                  onClick={handleBookNow}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#D98254] rounded-lg hover:bg-[#C57044] disabled:opacity-50 cursor-pointer"
                >
                  <span>Book Now · {formatPrice(breakdown.subtotal)}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <StayTierGalleryModal
        open={showRoomGallery}
        destinationName={pkg.destinationName}
        tier={hotelTier}
        availableTiers={availableTiers}
        optionLabels={tierHotelOptions}
        onClose={() => setShowRoomGallery(false)}
        onSelectTierForEnquiry={() => {
          setShowRoomGallery(false);
          onClose();
          onEnquire(pkg);
        }}
      />
    </>
  );
}
