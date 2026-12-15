import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Bus,
  Calendar,
  Check,
  Clock,
  CreditCard,
  MapPin,
  Minus,
  Plus,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Tag,
  Users,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  FRIDAY_DEPARTURES,
  calculatePackagePrice,
  evaluateCartCoupon,
  formatDepartureDate,
  getBalanceDueDate,
} from '../data/bookingEngine';
import {
  formatStopLabel,
  generateBusSeatLabels,
  getCoachInfoForPackage,
  getPackageAmenities,
  getStopsForPackage,
} from '../data/busAndStops';
import type {
  CartItem,
  ComfortTier,
  PageRoute,
  PaymentMethod,
  PaymentMode,
  PaymentRecord,
  TravellerDetail,
} from '../types/roamora';
import { DemoPaymentModal } from '../components/DemoPaymentModal';
import { ResilientImage } from '../components/ResilientImage';

interface BusBookingsPageProps {
  onNavigate: (page: PageRoute) => void;
}

function buildPassengers(adults: number, children: number, infants: number): TravellerDetail[] {
  const list: TravellerDetail[] = [];
  for (let i = 0; i < adults; i++) {
    list.push({
      id: `bus-adult-${i + 1}`,
      category: 'Adult',
      fullName: '',
      age: i === 0 ? '28' : '26',
    });
  }
  for (let i = 0; i < children; i++) {
    list.push({
      id: `bus-child-${i + 1}`,
      category: 'Child (5-11)',
      fullName: '',
      age: '8',
    });
  }
  for (let i = 0; i < infants; i++) {
    list.push({
      id: `bus-infant-${i + 1}`,
      category: 'Infant (<5)',
      fullName: '',
      age: '2',
    });
  }
  return list;
}

export function BusBookingsPage({ onNavigate }: BusBookingsPageProps) {
  const {
    user,
    userProfile,
    allPackages,
    allDestinations,
    coupons,
    siteSettings,
    isAdmin,
    getDepartureCapacity,
    getBookedSeats,
    getOccupiedSeatNumbers,
    getSeatsLeft,
    placeOrder,
    formatPrice,
  } = useStore();

  const bookableRoutes = useMemo(
    () => allPackages.filter((p) => p.indicativePriceInr !== null),
    [allPackages],
  );

  const [selectedPkgId, setSelectedPkgId] = useState<string>(
    bookableRoutes[0]?.id ?? allPackages[0]?.id ?? '',
  );
  const selectedPkg = useMemo(
    () =>
      bookableRoutes.find((p) => p.id === selectedPkgId) ??
      bookableRoutes[0] ??
      allPackages[0],
    [bookableRoutes, allPackages, selectedPkgId],
  );

  const [departureDate, setDepartureDate] = useState<string>(FRIDAY_DEPARTURES[0]);
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [infants, setInfants] = useState(0);
  const [pickupStopId, setPickupStopId] = useState('');
  const [dropStopId, setDropStopId] = useState('');
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);

  const [contactName, setContactName] = useState(
    userProfile?.displayName || user?.displayName || '',
  );
  const [contactEmail, setContactEmail] = useState(
    user?.email || userProfile?.email || '',
  );
  const [contactPhone, setContactPhone] = useState(userProfile?.phone || '');
  const [specialRequests, setSpecialRequests] = useState('');
  const [passengers, setPassengers] = useState<TravellerDetail[]>(() =>
    buildPassengers(2, 0, 0),
  );

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string>('');
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [paymentMode, setPaymentMode] = useState<PaymentMode>('deposit');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi-qr');
  const [formError, setFormError] = useState('');
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const destObj = useMemo(
    () => allDestinations.find((d) => d.id === selectedPkg?.destinationId),
    [allDestinations, selectedPkg?.destinationId],
  );

  const { pickupStops, dropStops } = useMemo(
    () => (selectedPkg ? getStopsForPackage(selectedPkg) : { pickupStops: [], dropStops: [] }),
    [selectedPkg],
  );

  useEffect(() => {
    if (!selectedPkg) return;
    const stops = getStopsForPackage(selectedPkg);
    setPickupStopId(stops.pickupStops[0]?.id ?? '');
    setDropStopId(stops.dropStops[0]?.id ?? '');
    const openDate =
      FRIDAY_DEPARTURES.find((d) => getSeatsLeft(selectedPkg.id, d) >= 2) ??
      FRIDAY_DEPARTURES.find((d) => getSeatsLeft(selectedPkg.id, d) >= 1) ??
      FRIDAY_DEPARTURES[0];
    setDepartureDate(openDate);
    setSelectedSeats([]);
    setFormError('');
  }, [selectedPkg?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const capacity = selectedPkg ? getDepartureCapacity(selectedPkg.id, departureDate) : 10;
  const bookedCount = selectedPkg ? getBookedSeats(selectedPkg.id, departureDate) : 0;
  const seatsLeft = selectedPkg ? getSeatsLeft(selectedPkg.id, departureDate) : 0;
  const coachInfo = useMemo(
    () => (selectedPkg ? getCoachInfoForPackage(selectedPkg, capacity) : null),
    [selectedPkg, capacity],
  );
  const amenities = useMemo(
    () => (selectedPkg ? getPackageAmenities(selectedPkg) : []),
    [selectedPkg],
  );
  const allSeatLabels = useMemo(
    () => generateBusSeatLabels(capacity, coachInfo?.layout ?? '2+1'),
    [capacity, coachInfo?.layout],
  );
  const occupiedSeatNumbers = useMemo(
    () => (selectedPkg ? getOccupiedSeatNumbers(selectedPkg.id, departureDate) : []),
    [selectedPkg, departureDate, getOccupiedSeatNumbers],
  );
  const occupiedSet = useMemo(() => new Set(occupiedSeatNumbers), [occupiedSeatNumbers]);

  const payingTravellers = adults + children;

  useEffect(() => {
    setPassengers((prev) => {
      const next = buildPassengers(adults, children, infants);
      return next.map((slot, idx) =>
        prev[idx] && prev[idx].category === slot.category
          ? { ...slot, fullName: prev[idx].fullName, age: prev[idx].age }
          : slot,
      );
    });
  }, [adults, children, infants]);

  // Keep selected bus seats aligned with paying traveller count & live availability
  useEffect(() => {
    setSelectedSeats((prev) => {
      const valid = prev.filter((s) => allSeatLabels.includes(s) && !occupiedSet.has(s));
      if (valid.length === payingTravellers) {
        if (valid.length === prev.length && valid.every((v, i) => v === prev[i])) return prev;
        return valid;
      }
      if (valid.length > payingTravellers) return valid.slice(0, payingTravellers);
      const next = [...valid];
      for (const lbl of allSeatLabels) {
        if (next.length >= payingTravellers) break;
        if (!occupiedSet.has(lbl) && !next.includes(lbl)) next.push(lbl);
      }
      return next;
    });
  }, [payingTravellers, allSeatLabels, occupiedSet]);

  const seatRows = useMemo(() => {
    const perRow = coachInfo?.layout === '2+2' ? 4 : 3;
    const rows: string[][] = [];
    for (let i = 0; i < allSeatLabels.length; i += perRow) {
      rows.push(allSeatLabels.slice(i, i + perRow));
    }
    return rows;
  }, [allSeatLabels, coachInfo?.layout]);

  const pickupStop = pickupStops.find((s) => s.id === pickupStopId) ?? pickupStops[0];
  const dropStop = dropStops.find((s) => s.id === dropStopId) ?? dropStops[0];

  const hotelTier: ComfortTier = destObj?.availableTiers.includes('3-star-style')
    ? '3-star-style'
    : destObj?.availableTiers[0] ?? selectedPkg?.comfortTier ?? '3-star-style';
  const hotelOption =
    destObj?.accommodationSummary.find((a) => a.tier === hotelTier)?.options[0] ??
    selectedPkg?.stayLabel ??
    'Standard Boutique Coach Package';

  const breakdown = useMemo(() => {
    if (!selectedPkg) return null;
    return calculatePackagePrice({
      pkg: selectedPkg,
      nights: selectedPkg.nights,
      adults,
      children,
      infants,
      hotelTier,
      mealPlan: 'breakfast',
      addOns: [],
    });
  }, [selectedPkg, adults, children, infants, hotelTier]);

  const draftBusCartItem: CartItem | null = useMemo(() => {
    if (!selectedPkg || !breakdown) return null;
    return {
      id: `bus_${selectedPkg.id}_${departureDate}_${Date.now().toString(36)}`,
      packageId: selectedPkg.id,
      packageTitle: `${selectedPkg.title} (Coach & Stay)`,
      destinationId: selectedPkg.destinationId,
      destinationName: selectedPkg.destinationName,
      stateOrCountry: selectedPkg.stateOrCountry,
      region: selectedPkg.region,
      image: selectedPkg.image,
      departureDate,
      nights: selectedPkg.nights,
      days: selectedPkg.nights + 1,
      durationLabel: `${selectedPkg.nights + 1}D / ${selectedPkg.nights}N`,
      adults,
      children,
      infants,
      hotelTier,
      hotelOption,
      mealPlan: 'breakfast',
      foodPreference: 'Veg',
      allergies: '',
      addOns: [],
      pickupStop,
      dropStop,
      selectedSeats: selectedSeats.slice(0, payingTravellers),
      coachCode: coachInfo?.coachCode,
      coachType: coachInfo?.coachType,
      amenities,
      breakdown,
      addedAt: new Date().toISOString(),
    };
  }, [
    selectedPkg,
    breakdown,
    departureDate,
    adults,
    children,
    infants,
    hotelTier,
    hotelOption,
    pickupStop,
    dropStop,
    selectedSeats,
    payingTravellers,
    coachInfo,
    amenities,
  ]);

  const couponEval = useMemo(() => {
    if (!draftBusCartItem || !appliedCoupon) return null;
    return evaluateCartCoupon(appliedCoupon, [draftBusCartItem], coupons);
  }, [draftBusCartItem, appliedCoupon, coupons]);

  const subtotalInr = breakdown?.subtotal ?? 0;
  const discountInr = couponEval?.valid ? couponEval.discountInr : 0;
  const totalInr = Math.max(0, subtotalInr - discountInr);
  const gstInr = totalInr - Math.round(totalInr / 1.05);
  const depositInr = Math.round((totalInr * (siteSettings.depositPercent || 20)) / 100);
  const balanceAfterDepositInr = Math.max(0, totalInr - depositInr);
  const amountDueNowInr = paymentMode === 'full' ? totalInr : depositInr;

  const toggleSeat = (lbl: string) => {
    if (isAdmin || occupiedSet.has(lbl)) return;
    setFormError('');
    setSelectedSeats((prev) => {
      if (prev.includes(lbl)) return prev.filter((s) => s !== lbl);
      if (prev.length >= payingTravellers) return [...prev.slice(1), lbl];
      return [...prev, lbl];
    });
  };

  const handleApplyCoupon = () => {
    if (!draftBusCartItem || !couponInput.trim()) return;
    const res = evaluateCartCoupon(couponInput.trim(), [draftBusCartItem], coupons);
    if (res.valid) {
      setAppliedCoupon(couponInput.trim().toUpperCase());
      setCouponMsg({ ok: true, text: res.message });
    } else {
      setAppliedCoupon('');
      setCouponMsg({ ok: false, text: res.message });
    }
  };

  const handleProceedToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (isAdmin) return;
    if (seatsLeft <= 0 || payingTravellers > seatsLeft) {
      setFormError(
        seatsLeft <= 0
          ? 'This coach departure is sold out. Please pick another Friday.'
          : `Only ${seatsLeft} seat(s) left on this coach.`,
      );
      return;
    }
    if (selectedSeats.length < payingTravellers) {
      setFormError(`Please select ${payingTravellers} bus seat(s) on the interactive seat map.`);
      return;
    }
    if (contactName.trim().length < 2) {
      setFormError('Please enter the primary booker name.');
      return;
    }
    if (!contactEmail.includes('@') || contactEmail.trim().length < 5) {
      setFormError('Please enter a valid contact email for ticket & voucher delivery.');
      return;
    }
    if (contactPhone.trim().length < 7) {
      setFormError('Please enter a valid contact phone number.');
      return;
    }
    for (let i = 0; i < passengers.length; i++) {
      const p = passengers[i];
      if (p.fullName.trim().length < 2) {
        setFormError(`Please enter full name for Passenger ${i + 1} (${p.category}).`);
        return;
      }
      const ageNum = Number(p.age);
      if (!Number.isFinite(ageNum) || ageNum < 0 || ageNum > 110) {
        setFormError(`Please enter a valid age for ${p.fullName || `Passenger ${i + 1}`}.`);
        return;
      }
    }
    setFormError('');
    setPayModalOpen(true);
  };

  const handlePaymentComplete = async (record: PaymentRecord) => {
    if (!draftBusCartItem) return;
    setPayModalOpen(false);
    setSubmitting(true);
    try {
      const res = await placeOrder({
        contactName,
        contactEmail,
        contactPhone,
        pickupCity: pickupStop?.city || 'Bengaluru',
        specialRequests,
        travellers: passengers,
        paymentMode,
        paymentMethod: record.method,
        paymentRecord: record,
        overrideItems: [draftBusCartItem],
        couponCodeOverride: couponEval?.valid ? couponEval.coupon?.code : null,
      });
      if (!res.ok) {
        setFormError(res.error || 'Could not confirm bus booking.');
        return;
      }
      onNavigate('order-confirmation');
    } finally {
      setSubmitting(false);
    }
  };

  if (!selectedPkg || !breakdown) return null;

  return (
    <div className="pb-24">
      <section className="bg-[#153C35] text-[#F7F5EF] py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-3">
          <p className="text-xs uppercase tracking-widest text-[#D8C7A7] flex items-center gap-2">
            <Bus className="w-4 h-4" />
            Coach Departures · Shared Live Seat Inventory &amp; Direct Payment
          </p>
          <h1 className="text-3xl sm:text-5xl font-semibold text-white">
            Bus Bookings &amp; Seat Selection
          </h1>
          <p className="text-sm sm:text-base text-[#F7F5EF]/80 max-w-2xl leading-relaxed">
            Reserve coach seats directly with boarding &amp; return drop-off stop timings, onboard
            amenities, and instant UPI QR, bank transfer, or demo card payment. Seats stay
            synchronized across all package and bus bookings.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-8 space-y-6">
        {isAdmin && (
          <div className="bg-[#D98254]/12 border border-[#D98254]/45 rounded-xl px-5 py-4 text-xs sm:text-sm text-[#153C35] dark:text-[#EEF1ED] flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-[#D98254] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <strong>Admin View-Only Mode Active: </strong>
              Admins can inspect coach schedules, seat availability, boarding timings, and
              amenities, but seat booking and payment are disabled for Admin accounts.
            </div>
          </div>
        )}

        <form onSubmit={handleProceedToPayment} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left column: Coach route, seat map, stops, passenger manifest & payment */}
          <div className="lg:col-span-8 space-y-6">
            {/* 1. Coach Route & Departure Selector */}
            <section className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                  1. Select Coach Route &amp; Friday Departure
                </h2>
                <span className="text-xs font-mono font-semibold text-[#D98254]">
                  {coachInfo?.coachCode} · {coachInfo?.layout} Layout
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <label className="space-y-1.5 block">
                  <span className="text-xs font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                    Destination &amp; Coach Route
                  </span>
                  <select
                    value={selectedPkg.id}
                    onChange={(e) => setSelectedPkgId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/20 dark:border-white/15 text-sm"
                  >
                    {bookableRoutes.map((pkg) => (
                      <option key={pkg.id} value={pkg.id}>
                        {pkg.destinationName} — {pkg.title} ({pkg.duration})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1.5 block">
                  <span className="text-xs font-semibold text-[#153C35] dark:text-[#D8C7A7] flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#D98254]" />
                    Departure Date (Friday)
                  </span>
                  <select
                    value={departureDate}
                    onChange={(e) => setDepartureDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/20 dark:border-white/15 text-sm"
                  >
                    {FRIDAY_DEPARTURES.map((d) => {
                      const left = getSeatsLeft(selectedPkg.id, d);
                      return (
                        <option key={d} value={d}>
                          {formatDepartureDate(d)} — {left === 0 ? 'Sold out' : `${left} seats open`}
                        </option>
                      );
                    })}
                  </select>
                </label>
              </div>

              {/* Route Preview & Coach Metadata */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center p-4 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/10 dark:border-white/10">
                <div className="md:col-span-4 aspect-[16/10] rounded-lg overflow-hidden bg-[#D8C7A7]/20">
                  <ResilientImage
                    src={selectedPkg.image}
                    alt={selectedPkg.imageAlt}
                    fallbackTitle={selectedPkg.destinationName}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="md:col-span-8 space-y-2 text-xs">
                  <p className="font-semibold text-sm text-[#153C35] dark:text-[#F7F5EF]">
                    {coachInfo?.coachType}
                  </p>
                  <div className="flex flex-wrap gap-4 tabular-nums">
                    <span>
                      Coach Capacity: <strong>{capacity}</strong>
                    </span>
                    <span>
                      Booked: <strong>{bookedCount}</strong>
                    </span>
                    <span className={seatsLeft <= 3 ? 'text-amber-700 dark:text-amber-300 font-bold' : 'text-emerald-700 dark:text-emerald-300 font-bold'}>
                      Seats Available: {seatsLeft}
                    </span>
                  </div>
                  <div className="pt-1">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#202522]/60 dark:text-[#EEF1ED]/60 mb-1.5 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-[#D98254]" />
                      Included Bus &amp; Coach Amenities ({amenities.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {amenities.map((am) => (
                        <span
                          key={am}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 text-[11px]"
                        >
                          <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                          {am}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Boarding & Drop-off Stop Selectors with Timings */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1.5">
                  <label className="font-semibold text-[#153C35] dark:text-[#D8C7A7] flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#D98254]" />
                    Boarding Pickup Point &amp; Timing
                  </label>
                  <select
                    value={pickupStopId}
                    disabled={isAdmin}
                    onChange={(e) => setPickupStopId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/20 dark:border-white/15 disabled:opacity-60"
                  >
                    {pickupStops.map((s) => (
                      <option key={s.id} value={s.id}>
                        {formatStopLabel(s, 'pickup')}
                      </option>
                    ))}
                  </select>
                  {pickupStop && (
                    <p className="text-[11px] text-[#202522]/65 dark:text-[#EEF1ED]/65 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#D98254]" />
                      Departs at <strong>{pickupStop.pickupTime}</strong> · {pickupStop.landmark}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-[#153C35] dark:text-[#D8C7A7] flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    Return Drop-off Point &amp; Timing
                  </label>
                  <select
                    value={dropStopId}
                    disabled={isAdmin}
                    onChange={(e) => setDropStopId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/20 dark:border-white/15 disabled:opacity-60"
                  >
                    {dropStops.map((s) => (
                      <option key={s.id} value={s.id}>
                        {formatStopLabel(s, 'drop')}
                      </option>
                    ))}
                  </select>
                  {dropStop && (
                    <p className="text-[11px] text-[#202522]/65 dark:text-[#EEF1ED]/65 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                      Arrives approx. <strong>{dropStop.dropTime}</strong> · {dropStop.landmark}
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* 2. Interactive Seat Selection */}
            <section className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-serif text-xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                  2. Travellers &amp; Interactive Bus Seat Map
                </h2>
                <span className="text-xs font-mono text-[#D98254] font-semibold">
                  {selectedSeats.length > 0
                    ? `Selected Seats: ${selectedSeats.join(', ')}`
                    : 'No seats selected'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                {[
                  {
                    label: 'Adults (12+)',
                    value: adults,
                    min: 1,
                    max: 8,
                    set: setAdults,
                  },
                  {
                    label: 'Children (5–11)',
                    value: children,
                    min: 0,
                    max: 6,
                    set: setChildren,
                  },
                  {
                    label: 'Infants (<5 · Lap)',
                    value: infants,
                    min: 0,
                    max: 4,
                    set: setInfants,
                  },
                ].map((c) => (
                  <div
                    key={c.label}
                    className="flex items-center justify-between p-3 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/10 dark:border-white/10"
                  >
                    <span className="font-medium">{c.label}</span>
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isAdmin || c.value <= c.min}
                        onClick={() => c.set(Math.max(c.min, c.value - 1))}
                        className="w-7 h-7 rounded-lg bg-white dark:bg-[#15221F] border border-[#153C35]/20 flex items-center justify-center disabled:opacity-40 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-5 text-center font-bold tabular-nums">{c.value}</span>
                      <button
                        type="button"
                        disabled={isAdmin || c.value >= c.max}
                        onClick={() => c.set(Math.min(c.max, c.value + 1))}
                        className="w-7 h-7 rounded-lg bg-white dark:bg-[#15221F] border border-[#153C35]/20 flex items-center justify-center disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/10 dark:border-white/10 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                    Pick {payingTravellers} seat{payingTravellers === 1 ? '' : 's'} (Front Driver ↑)
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-3 h-3 rounded border border-[#153C35]/30 bg-white dark:bg-[#15221F]" />{' '}
                      Open
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-3 h-3 rounded bg-[#D98254]" /> Selected
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-3 h-3 rounded bg-slate-300 dark:bg-white/15" /> Booked
                    </span>
                  </div>
                </div>

                <div className="space-y-2 max-w-md mx-auto">
                  {seatRows.map((row, rIdx) => (
                    <div key={rIdx} className="flex items-center justify-center gap-2">
                      {row.map((lbl, cIdx) => {
                        const isOccupied = occupiedSet.has(lbl);
                        const isSelected = selectedSeats.includes(lbl);
                        return (
                          <div key={lbl} className="flex items-center gap-2">
                            {cIdx === 2 && coachInfo?.layout === '2+1' && (
                              <div className="w-6 text-center text-[10px] text-[#202522]/30 dark:text-[#EEF1ED]/30">
                                |
                              </div>
                            )}
                            <button
                              type="button"
                              disabled={isAdmin || isOccupied}
                              onClick={() => toggleSeat(lbl)}
                              className={`w-12 h-9 rounded-lg text-xs font-mono font-semibold border transition-colors ${
                                isOccupied
                                  ? 'bg-slate-200 dark:bg-white/10 border-slate-300 dark:border-white/10 text-slate-400 cursor-not-allowed line-through'
                                  : isSelected
                                    ? 'bg-[#D98254] border-[#D98254] text-white cursor-pointer'
                                    : 'bg-white dark:bg-[#15221F] border-[#153C35]/20 dark:border-white/20 hover:border-[#D98254] cursor-pointer'
                              }`}
                            >
                              {lbl}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* 3. Booker Contact & Passenger Manifest */}
            {!isAdmin && (
              <>
                <section className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-2xl p-6 space-y-4">
                  <h2 className="font-serif text-xl font-semibold text-[#153C35] dark:text-[#D8C7A7] flex items-center gap-2">
                    <Users className="w-5 h-5 text-[#D98254]" />
                    3. Primary Booker &amp; Passenger Manifest
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                    <label className="space-y-1 block">
                      <span className="text-xs font-medium">Primary Booker Name *</span>
                      <input
                        type="text"
                        required
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="Full name"
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/20 dark:border-white/15"
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="text-xs font-medium">Email (for ticket &amp; receipt) *</span>
                      <input
                        type="email"
                        required
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/20 dark:border-white/15"
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="text-xs font-medium">Phone / WhatsApp *</span>
                      <input
                        type="tel"
                        required
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/20 dark:border-white/15"
                      />
                    </label>
                  </div>

                  <div className="space-y-2.5 pt-1">
                    {passengers.map((p, idx) => (
                      <div
                        key={p.id}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center p-3 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/10 dark:border-white/10"
                      >
                        <div className="sm:col-span-3 text-xs">
                          <p className="font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                            Passenger {idx + 1}
                          </p>
                          <p className="text-[11px] text-[#202522]/65 dark:text-[#EEF1ED]/65">
                            {p.category}
                            {p.category !== 'Infant (<5)' && selectedSeats[idx]
                              ? ` · Seat ${selectedSeats[idx]}`
                              : ''}
                          </p>
                        </div>
                        <div className="sm:col-span-6">
                          <input
                            type="text"
                            required
                            value={p.fullName}
                            onChange={(e) =>
                              setPassengers((prev) =>
                                prev.map((x) =>
                                  x.id === p.id ? { ...x, fullName: e.target.value } : x,
                                ),
                              )
                            }
                            placeholder="Full name as on ID"
                            className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#15221F] border border-[#153C35]/20 dark:border-white/15"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <input
                            type="number"
                            required
                            min={0}
                            max={110}
                            value={p.age}
                            onChange={(e) =>
                              setPassengers((prev) =>
                                prev.map((x) =>
                                  x.id === p.id ? { ...x, age: e.target.value } : x,
                                ),
                              )
                            }
                            placeholder="Age"
                            className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#15221F] border border-[#153C35]/20 dark:border-white/15"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <label className="space-y-1 block text-xs">
                    <span className="font-medium">Boarding Notes / Special Requests (optional)</span>
                    <input
                      type="text"
                      value={specialRequests}
                      onChange={(e) => setSpecialRequests(e.target.value)}
                      placeholder="Extra luggage, senior seating assistance, or dietary note..."
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/20 dark:border-white/15 text-sm"
                    />
                  </label>
                </section>

                {/* 4. Bus Booking Payment Schedule & Methods */}
                <section className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-2xl p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-serif text-xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                      4. Bus Booking Payment
                    </h2>
                    <span className="text-[11px] font-medium px-2.5 py-1 rounded bg-amber-100 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200">
                      Demo store: no real payment is taken
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setPaymentMode('deposit')}
                      className={`text-left p-4 rounded-xl border-2 transition-colors cursor-pointer ${
                        paymentMode === 'deposit'
                          ? 'border-[#D98254] bg-[#D98254]/8'
                          : 'border-[#153C35]/15 dark:border-white/15 bg-[#F7F5EF] dark:bg-[#0E1715]'
                      }`}
                    >
                      <p className="text-xs font-semibold text-[#D98254]">
                        {siteSettings.depositPercent}% Deposit Now
                      </p>
                      <p className="font-display text-2xl font-bold text-[#153C35] dark:text-[#F7F5EF] mt-0.5 tabular-nums">
                        {formatPrice(depositInr)}
                      </p>
                      <p className="text-[11px] text-[#202522]/65 dark:text-[#EEF1ED]/65 mt-1">
                        Remaining {formatPrice(balanceAfterDepositInr)} due by{' '}
                        {getBalanceDueDate(departureDate)}.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentMode('full')}
                      className={`text-left p-4 rounded-xl border-2 transition-colors cursor-pointer ${
                        paymentMode === 'full'
                          ? 'border-[#D98254] bg-[#D98254]/8'
                          : 'border-[#153C35]/15 dark:border-white/15 bg-[#F7F5EF] dark:bg-[#0E1715]'
                      }`}
                    >
                      <p className="text-xs font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                        Pay in Full (100%)
                      </p>
                      <p className="font-display text-2xl font-bold text-[#153C35] dark:text-[#F7F5EF] mt-0.5 tabular-nums">
                        {formatPrice(totalInr)}
                      </p>
                      <p className="text-[11px] text-[#202522]/65 dark:text-[#EEF1ED]/65 mt-1">
                        Zero balance due · Immediate confirmed ticket.
                      </p>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {[
                      {
                        id: 'upi-qr' as const,
                        title: 'Pay by UPI (QR)',
                        Icon: QrCode,
                        desc: `Sample QR code & UPI ID ${siteSettings.upiId} with 12-digit UTR reference submission.`,
                      },
                      {
                        id: 'bank-transfer' as const,
                        title: 'Pay by bank transfer',
                        Icon: Building2,
                        desc: 'DEMO NEFT/IMPS bank details with reference/UTR ID verification.',
                      },
                      {
                        id: 'demo-card' as const,
                        title: 'Demo card payment',
                        Icon: CreditCard,
                        desc: 'Browser-validated card form with test cards and simulated OTP (123456).',
                      },
                    ].map(({ id, title, Icon, desc }) => (
                      <label
                        key={id}
                        className={`flex items-start gap-3 p-4 rounded-xl border-2 cursor-pointer transition-colors ${
                          paymentMethod === id
                            ? 'border-[#153C35] dark:border-[#D8C7A7] bg-[#F7F5EF] dark:bg-[#0E1715]'
                            : 'border-[#153C35]/15 dark:border-white/12'
                        }`}
                      >
                        <input
                          type="radio"
                          name="busPaymentMethod"
                          checked={paymentMethod === id}
                          onChange={() => setPaymentMethod(id)}
                          className="mt-1 accent-[#153C35]"
                        />
                        <div className="space-y-0.5 text-xs">
                          <p className="font-semibold text-sm text-[#153C35] dark:text-[#F7F5EF] flex items-center gap-1.5">
                            <Icon className="w-4 h-4 text-[#D98254]" />
                            {title}
                          </p>
                          <p className="text-[#202522]/70 dark:text-[#EEF1ED]/70">{desc}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                </section>
              </>
            )}
          </div>

          {/* Right sticky summary */}
          <aside className="lg:col-span-4 bg-white dark:bg-[#15221F] border border-[#153C35]/15 dark:border-white/12 rounded-2xl p-6 space-y-4 sticky top-24">
            <h2 className="font-serif text-xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
              Coach &amp; Fare Summary
            </h2>

            <div className="space-y-2 text-xs pb-3 border-b border-[#153C35]/10 dark:border-white/10">
              <p className="font-semibold text-sm text-[#153C35] dark:text-[#D8C7A7]">
                {selectedPkg.title}
              </p>
              <p className="text-[#202522]/75 dark:text-[#EEF1ED]/75">
                {formatDepartureDate(departureDate)} · {selectedPkg.duration}
              </p>
              <p className="font-mono text-[11px]">
                Coach: <strong>{coachInfo?.coachCode}</strong> · Seats:{' '}
                <strong className="text-[#D98254]">
                  {selectedSeats.join(', ') || 'None'}
                </strong>
              </p>
              {pickupStop && (
                <p className="text-[11px] text-[#202522]/70 dark:text-[#EEF1ED]/70">
                  Boarding: {formatStopLabel(pickupStop, 'pickup')}
                </p>
              )}
              {dropStop && (
                <p className="text-[11px] text-[#202522]/70 dark:text-[#EEF1ED]/70">
                  Return Drop: {formatStopLabel(dropStop, 'drop')}
                </p>
              )}
            </div>

            {!isAdmin && (
              <div className="space-y-2 pb-3 border-b border-[#153C35]/10 dark:border-white/10">
                <label className="text-[11px] font-semibold text-[#153C35] dark:text-[#D8C7A7] flex items-center gap-1">
                  <Tag className="w-3.5 h-3.5 text-[#D98254]" />
                  Apply Coupon (e.g. DEMO10)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Coupon code"
                    className="flex-1 px-3 py-1.5 text-xs uppercase rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/20 dark:border-white/15"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#153C35] text-white cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
                {couponMsg && (
                  <p
                    className={`text-[11px] ${
                      couponMsg.ok
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {couponMsg.text}
                  </p>
                )}
              </div>
            )}

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span>
                  {adults}A{children > 0 ? ` · ${children}C` : ''}
                  {infants > 0 ? ` · ${infants}I` : ''} (Coach + Stay)
                </span>
                <span className="tabular-nums font-medium">{formatPrice(subtotalInr)}</span>
              </div>
              {discountInr > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-medium">
                  <span>Coupon ({appliedCoupon})</span>
                  <span className="tabular-nums">−{formatPrice(discountInr)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#202522]/60 dark:text-[#EEF1ED]/60">
                <span>Includes GST (5%)</span>
                <span className="tabular-nums">{formatPrice(gstInr)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-[#153C35] dark:text-[#F7F5EF] pt-2 border-t border-[#153C35]/12 dark:border-white/12">
                <span>Total Booking Value</span>
                <span className="tabular-nums">{formatPrice(totalInr)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-[#D98254] pt-1">
                <span>
                  {paymentMode === 'full'
                    ? 'Payable Now (100%)'
                    : `Payable Now (${siteSettings.depositPercent}% Deposit)`}
                </span>
                <span className="tabular-nums">{formatPrice(amountDueNowInr)}</span>
              </div>
            </div>

            {formError && (
              <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/35 border border-red-200 dark:border-red-500/35 text-xs text-red-700 dark:text-red-200 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            {isAdmin ? (
              <div className="p-3 rounded-xl bg-[#D98254]/12 border border-[#D98254]/40 text-xs text-[#153C35] dark:text-[#EEF1ED] text-center font-semibold">
                Admin View-Only — Booking &amp; Payment Disabled
              </div>
            ) : (
              <button
                type="submit"
                disabled={submitting || seatsLeft <= 0 || payingTravellers > seatsLeft}
                className="w-full py-3 px-4 rounded-xl bg-[#D98254] text-white text-sm font-semibold hover:bg-[#C57044] disabled:opacity-50 cursor-pointer"
              >
                {submitting
                  ? 'Confirming seats…'
                  : seatsLeft <= 0
                    ? 'Departure Sold Out'
                    : paymentMethod === 'upi-qr'
                      ? `Pay ${formatPrice(amountDueNowInr)} via UPI QR`
                      : paymentMethod === 'bank-transfer'
                        ? `Pay ${formatPrice(amountDueNowInr)} via Bank Transfer`
                        : `Pay ${formatPrice(amountDueNowInr)} via Demo Card`}
              </button>
            )}

            <div className="flex items-start gap-2 text-[11px] text-[#202522]/65 dark:text-[#EEF1ED]/65 pt-2 border-t border-[#153C35]/10 dark:border-white/10">
              <ShieldCheck className="w-4 h-4 text-[#153C35] dark:text-[#D8C7A7] shrink-0 mt-0.5" />
              <span>
                Confirmed seats immediately deduct from the shared coach departure inventory.
                Printable receipt &amp; boarding voucher issued after payment.
              </span>
            </div>
          </aside>
        </form>
      </div>

      <DemoPaymentModal
        open={payModalOpen}
        initialMethod={paymentMethod}
        allowMethodSwitch
        kind={paymentMode === 'full' ? 'full' : 'deposit'}
        amountInr={amountDueNowInr}
        totalOrderInr={totalInr}
        previouslyPaidInr={0}
        label={
          paymentMode === 'full'
            ? `Bus & Stay Full Payment — ${selectedPkg.destinationName}`
            : `Bus & Stay ${siteSettings.depositPercent}% Deposit — ${selectedPkg.destinationName}`
        }
        onClose={() => setPayModalOpen(false)}
        onComplete={handlePaymentComplete}
      />
    </div>
  );
}
