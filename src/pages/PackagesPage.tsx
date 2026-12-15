import { FormEvent, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bus,
  CheckCircle2,
  Images,
  ShieldAlert,
  ShoppingBag,
  Tag,
} from 'lucide-react';
import { getTravelScope, type TravelScope } from '../data/destinations';
import { getDestinationEnrichment } from '../data/hiddenGemsAndRoutes';
import {
  FRIDAY_DEPARTURES,
  calculatePackagePrice,
  formatDepartureDate,
  getPackageBasePriceInr,
} from '../data/bookingEngine';
import {
  generateBusSeatLabels,
  getPackageRouteMeta,
} from '../data/busAndStops';
import { useStore } from '../context/StoreContext';
import { ComfortTier, DiscoveryStatus, TravelPackage } from '../types/roamora';
import { ResilientImage } from '../components/ResilientImage';
import { StayTierGalleryModal } from '../components/StayTierGalleryModal';

interface CouponResult {
  valid: boolean;
  reason?: string;
  code?: string;
  label?: string;
  originalPriceInr?: number;
  discountAmountInr?: number;
  revisedPriceInr?: number;
  note?: string;
}

interface PackagesPageProps {
  onSelectPackage: (pkg: TravelPackage) => void;
  onEnquirePackage: (pkg: TravelPackage) => void;
  onOpenBusBookings?: () => void;
}

export function PackagesPage({
  onSelectPackage,
  onEnquirePackage,
  onOpenBusBookings,
}: PackagesPageProps) {
  const {
    addToCart,
    coupons,
    getSeatsLeft,
    getDepartureCapacity,
    getOccupiedSeatNumbers,
    allDestinations,
    allPackages,
    isAdmin,
    formatPrice,
    formatPriceText,
  } = useStore();
  const [scope, setScope] = useState<'All' | TravelScope>('All');
  const [pricingType, setPricingType] = useState<'All' | 'Priced' | 'Enquiry'>('All');
  const [comfortFilter, setComfortFilter] = useState<'All' | ComfortTier>('All');
  const [discoveryFilter, setDiscoveryFilter] = useState<'All' | DiscoveryStatus>('All');
  const [durationFilter, setDurationFilter] = useState<'All' | 'short' | 'medium' | 'long'>('All');
  const [stayPreviewPkg, setStayPreviewPkg] = useState<TravelPackage | null>(null);

  const handleQuickAdd = (pkg: TravelPackage) => {
    if (isAdmin) return;
    const dest = allDestinations.find((d) => d.id === pkg.destinationId);
    const tier: ComfortTier = dest?.availableTiers.includes('3-star-style')
      ? '3-star-style'
      : dest?.availableTiers[0] ?? pkg.comfortTier;
    const hotelOption =
      dest?.accommodationSummary.find((a) => a.tier === tier)?.options[0] ??
      `Standard ${tier.replace('-style', '')} Stay`;
    const firstDate =
      FRIDAY_DEPARTURES.find((d) => getSeatsLeft(pkg.id, d) >= 2) ??
      FRIDAY_DEPARTURES.find((d) => getSeatsLeft(pkg.id, d) >= 1) ??
      FRIDAY_DEPARTURES[0];
    const left = getSeatsLeft(pkg.id, firstDate);
    if (left <= 0) {
      onSelectPackage(pkg);
      return;
    }
    const adults = left >= 2 ? 2 : 1;
    const cap = getDepartureCapacity(pkg.id, firstDate);
    const occupied = new Set(getOccupiedSeatNumbers(pkg.id, firstDate));
    const availableSeats = generateBusSeatLabels(cap).filter((lbl) => !occupied.has(lbl)).slice(0, adults);
    const routeMeta = getPackageRouteMeta(pkg, cap);
    const breakdown = calculatePackagePrice({
      pkg,
      nights: pkg.nights,
      adults,
      children: 0,
      infants: 0,
      hotelTier: tier,
      mealPlan: 'breakfast',
      addOns: [],
    });
    addToCart(
      {
        id: `cart_${pkg.id}_${firstDate}_${Date.now().toString(36)}`,
        packageId: pkg.id,
        packageTitle: pkg.title,
        destinationId: pkg.destinationId,
        destinationName: pkg.destinationName,
        stateOrCountry: pkg.stateOrCountry,
        region: pkg.region,
        image: pkg.image,
        departureDate: firstDate,
        nights: pkg.nights,
        days: pkg.nights + 1,
        durationLabel: `${pkg.nights + 1}D / ${pkg.nights}N`,
        adults,
        children: 0,
        infants: 0,
        hotelTier: tier,
        hotelOption,
        mealPlan: 'breakfast',
        foodPreference: 'Veg',
        allergies: '',
        addOns: [],
        pickupStop: routeMeta.pickupStops[0],
        dropStop: routeMeta.dropStops[0],
        selectedSeats: availableSeats,
        coachCode: routeMeta.coach.coachCode,
        coachType: routeMeta.coach.coachType,
        amenities: routeMeta.amenities,
        breakdown,
        addedAt: new Date().toISOString(),
      },
      true,
    );
  };

  const pricedPackages = useMemo(
    () => allPackages.filter((p) => p.indicativePriceInr !== null),
    [allPackages],
  );
  const enquiryCount = allPackages.length - pricedPackages.length;
  const scopeCounts = useMemo(() => {
    let local = 0;
    let national = 0;
    let international = 0;
    for (const p of allPackages) {
      const dest = allDestinations.find((d) => d.id === p.destinationId);
      const s = getTravelScope(p.destinationId, p.region, dest?.travelScopeOverride);
      if (s === 'Local') local += 1;
      else if (s === 'National') national += 1;
      else international += 1;
    }
    return { all: allPackages.length, local, national, international };
  }, [allPackages, allDestinations]);
  const [couponCode, setCouponCode] = useState('DEMO10');
  const [couponPkgId, setCouponPkgId] = useState(pricedPackages[0]?.id ?? allPackages[0]?.id ?? '');
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponResult, setCouponResult] = useState<CouponResult | null>(null);

  const handleValidateCoupon = async (e: FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim() || couponLoading) return;
    setCouponLoading(true);
    setCouponResult(null);
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponCode.trim(), packageId: couponPkgId }),
      });
      const data = (await res.json()) as CouponResult;
      setCouponResult(data);
    } catch {
      setCouponResult({ valid: false, reason: 'Could not validate coupon right now.' });
    } finally {
      setCouponLoading(false);
    }
  };

  const filtered = useMemo(() => {
    return allPackages.filter((pkg) => {
      const dest = allDestinations.find((d) => d.id === pkg.destinationId);
      const pkgScope = getTravelScope(pkg.destinationId, pkg.region, dest?.travelScopeOverride);
      if (scope !== 'All' && pkgScope !== scope) return false;
      if (pricingType === 'Priced' && pkg.indicativePriceInr === null) return false;
      if (pricingType === 'Enquiry' && pkg.indicativePriceInr !== null) return false;
      if (comfortFilter !== 'All' && pkg.comfortTier !== comfortFilter) return false;
      if (discoveryFilter !== 'All') {
        const enr = getDestinationEnrichment(pkg.destinationId);
        const status = dest?.discoveryStatusOverride ?? enr?.discoveryStatus;
        if (status !== discoveryFilter) return false;
      }
      if (durationFilter === 'short' && pkg.nights > 3) return false;
      if (durationFilter === 'medium' && (pkg.nights < 4 || pkg.nights > 5)) return false;
      if (durationFilter === 'long' && pkg.nights < 6) return false;
      return true;
    });
  }, [allPackages, allDestinations, scope, pricingType, comfortFilter, discoveryFilter, durationFilter]);

  return (
    <div className="pb-24">
      <section className="bg-[#153C35] text-[#F7F5EF] py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-4">
          <p className="text-sm text-[#D8C7A7]">
            Travel Packages · {allPackages.length} Curated Templates
          </p>
          <h1 className="text-4xl sm:text-5xl font-semibold text-white">
            Curated sample itineraries &amp; templates.
          </h1>
          <p className="text-base sm:text-lg text-[#F7F5EF]/80 max-w-2xl leading-relaxed">
            Browse {scopeCounts.local} local South India getaways, {scopeCounts.national} national
            Indian trips, and {scopeCounts.international} international packages—including{' '}
            {pricedPackages.length} with illustrative INR demonstration pricing and {enquiryCount}{' '}
            tailored enquiry-based templates.
          </p>
          {onOpenBusBookings && (
            <div className="pt-2">
              <button
                type="button"
                onClick={onOpenBusBookings}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#D98254] hover:bg-[#C57044] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <Bus className="w-4 h-4" />
                <span>Bus Bookings &amp; Direct Seat Payment</span>
              </button>
            </div>
          )}
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-10 space-y-8">
        {isAdmin && (
          <div className="bg-[#D98254]/12 border border-[#D98254]/45 rounded-xl px-5 py-4 text-xs sm:text-sm text-[#153C35] dark:text-[#EEF1ED] flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-[#D98254] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <strong>Admin View-Only Mode Active: </strong>
              Admins can inspect package templates, coach amenities, and bus seat availability, but cannot book or purchase packages.
            </div>
          </div>
        )}

        <div className="bg-[#D8C7A7]/25 dark:bg-[#D8C7A7]/12 border border-[#D8C7A7] rounded-xl px-5 py-4 text-xs sm:text-sm text-[#202522]/85 dark:text-[#EEF1ED]/85 leading-relaxed">
          <strong className="text-[#153C35] dark:text-[#D8C7A7]">Academic MCA Website Project, illustrative prices: </strong>
          Listed price is per adult on twin sharing (3-star comfort, breakfast included, GST 5% included). Demo store: no real payment is taken.
        </div>

        {/* Multi-facet Package Classification Filters */}
        <div className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/12 dark:border-white/12 rounded-lg">
              {[
                { id: 'All' as const, label: `All (${scopeCounts.all})` },
                { id: 'Local' as const, label: `Local (${scopeCounts.local})` },
                { id: 'National' as const, label: `National (${scopeCounts.national})` },
                { id: 'International' as const, label: `International (${scopeCounts.international})` },
              ].map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setScope(r.id)}
                  className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                    scope === r.id
                      ? 'bg-[#153C35] text-white'
                      : 'text-[#202522]/75 dark:text-[#EEF1ED]/75 hover:text-[#153C35] dark:hover:text-[#F7F5EF]'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>

            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/12 dark:border-white/12 rounded-lg">
              {[
                { id: 'All', label: `All (${allPackages.length})` },
                { id: 'Priced', label: `Illustrative INR (${pricedPackages.length})` },
                { id: 'Enquiry', label: `Enquiry-Based (${enquiryCount})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPricingType(tab.id as 'All' | 'Priced' | 'Enquiry')}
                  className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                    pricingType === tab.id
                      ? 'bg-[#D98254] text-white'
                      : 'text-[#202522]/75 dark:text-[#EEF1ED]/75 hover:text-[#153C35] dark:hover:text-[#F7F5EF]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[#153C35]/10 dark:border-white/10 text-xs">
            <label className="space-y-1">
              <span className="font-medium text-[#153C35] dark:text-[#D8C7A7]">Comfort Tier</span>
              <select
                value={comfortFilter}
                onChange={(e) => setComfortFilter(e.target.value as 'All' | ComfortTier)}
                className="w-full px-3 py-2 rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/15 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
              >
                <option value="All">All Comfort Tiers</option>
                <option value="3-star-style">3-Star-Style Comfort</option>
                <option value="4-star-style">4-Star-Style Comfort</option>
                <option value="5-star-style">5-Star-Style Comfort</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-medium text-[#153C35] dark:text-[#D8C7A7]">
                Discovery Classification
              </span>
              <select
                value={discoveryFilter}
                onChange={(e) => setDiscoveryFilter(e.target.value as 'All' | DiscoveryStatus)}
                className="w-full px-3 py-2 rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/15 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
              >
                <option value="All">All Classifications</option>
                <option value="Lesser-Known">Lesser-Known Gems</option>
                <option value="Offbeat">Offbeat Escapes</option>
                <option value="Established">Established Destinations</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-medium text-[#153C35] dark:text-[#D8C7A7]">Trip Duration</span>
              <select
                value={durationFilter}
                onChange={(e) =>
                  setDurationFilter(e.target.value as 'All' | 'short' | 'medium' | 'long')
                }
                className="w-full px-3 py-2 rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/15 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
              >
                <option value="All">Any Duration</option>
                <option value="short">Short Escape (1–3 Nights)</option>
                <option value="medium">Mid-Length (4–5 Nights)</option>
                <option value="long">Extended Journey (6+ Nights)</option>
              </select>
            </label>
          </div>

          <div className="flex items-center justify-between text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65">
            <span>
              Showing <strong className="text-[#153C35] dark:text-[#D8C7A7]">{filtered.length}</strong>{' '}
              of {allPackages.length} curated packages
            </span>
            {(scope !== 'All' ||
              pricingType !== 'All' ||
              comfortFilter !== 'All' ||
              discoveryFilter !== 'All' ||
              durationFilter !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setScope('All');
                  setPricingType('All');
                  setComfortFilter('All');
                  setDiscoveryFilter('All');
                  setDurationFilter('All');
                }}
                className="text-[#D98254] font-medium hover:underline cursor-pointer"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-xl p-10 text-center space-y-2">
            <p className="text-base font-semibold text-[#153C35] dark:text-[#D8C7A7]">
              No packages match these exact filters.
            </p>
            <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65">
              Try relaxing the comfort tier, duration, or discovery classification filter.
            </p>
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filtered.map((pkg) => {
            const enr = getDestinationEnrichment(pkg.destinationId);
            const dest = allDestinations.find((d) => d.id === pkg.destinationId);
            const badgeStatus = dest?.discoveryStatusOverride ?? enr?.discoveryStatus;
            const pkgScope = getTravelScope(pkg.destinationId, pkg.region, dest?.travelScopeOverride);
            const nextDate =
              FRIDAY_DEPARTURES.find((d) => getSeatsLeft(pkg.id, d) > 0) ?? FRIDAY_DEPARTURES[0];
            const cap = getDepartureCapacity(pkg.id, nextDate);
            const seatsLeft = getSeatsLeft(pkg.id, nextDate);
            const routeMeta = getPackageRouteMeta(pkg, cap);
            const firstStop = routeMeta.pickupStops[0];
            return (
              <article
                key={pkg.id}
                className="flex flex-col bg-white dark:bg-[#15221F] border border-[#153C35]/10 dark:border-white/10 rounded-xl overflow-hidden"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#D8C7A7]/25 dark:bg-[#D8C7A7]/12">
                  <ResilientImage
                    src={pkg.image}
                    alt={pkg.imageAlt}
                    fallbackTitle={pkg.title}
                    className="w-full h-full object-cover"
                  />
                  {badgeStatus && (
                    <span className="absolute top-3 left-3 px-2.5 py-0.5 text-[10px] font-semibold rounded bg-[#0F2C27]/85 text-[#F7F5EF]">
                      {badgeStatus}
                    </span>
                  )}
                </div>

                <div className="flex flex-col flex-1 justify-between p-6 space-y-5">
                  <div className="space-y-2.5">
                    <p className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60">
                      {pkgScope} · {pkg.stateOrCountry} · {pkg.duration}
                    </p>
                    <h2 className="text-xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                      {pkg.title}
                    </h2>
                    <p className="text-sm text-[#202522]/75 dark:text-[#EEF1ED]/75 leading-relaxed">
                      {pkg.shortIntro}
                    </p>
                    <div className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65 pt-1 space-y-1">
                      <button
                        type="button"
                        onClick={() => setStayPreviewPkg(pkg)}
                        className="inline-flex items-center gap-1.5 text-left font-medium text-[#153C35] dark:text-[#D8C7A7] hover:text-[#D98254] underline underline-offset-4 cursor-pointer"
                      >
                        <Images className="w-3.5 h-3.5 shrink-0 text-[#D98254]" aria-hidden="true" />
                        <span>{pkg.stayLabel} (view rooms)</span>
                      </button>
                      <p>Meal plan: {pkg.mealPlan}</p>
                      <p className="flex items-start gap-1.5 text-[11px] text-[#153C35]/85 dark:text-[#D8C7A7]/90">
                        <Bus className="w-3.5 h-3.5 text-[#D98254] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          {routeMeta.coach.coachType} · {seatsLeft}/{cap} seats left ({formatDepartureDate(nextDate)})
                        </span>
                      </p>
                      {firstStop && (
                        <p className="text-[11px] text-[#202522]/60 dark:text-[#EEF1ED]/60 tabular-nums">
                          First pickup: {firstStop.city} ({firstStop.pickupTime}) · {routeMeta.amenities.slice(0, 3).join(' · ')}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#153C35]/10 dark:border-white/10 space-y-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[11px] text-[#202522]/60 dark:text-[#EEF1ED]/60">
                        Per adult · 3-star · B&amp;B
                      </span>
                      <span className="font-display text-xl font-semibold text-[#153C35] dark:text-[#D8C7A7] tabular-nums">
                        {formatPrice(getPackageBasePriceInr(pkg))}
                      </span>
                    </div>

                    {isAdmin ? (
                      <div className="grid grid-cols-1 gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectPackage(pkg)}
                          className="px-3 py-2.5 text-xs font-semibold text-[#153C35] dark:text-[#D8C7A7] bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/20 dark:border-white/20 rounded-lg hover:border-[#D98254] transition-colors cursor-pointer"
                        >
                          View Details (Admin View-Only)
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectPackage(pkg)}
                            className="px-3 py-2.5 text-xs font-semibold text-white bg-[#D98254] rounded-lg hover:bg-[#C57044] transition-colors whitespace-nowrap cursor-pointer"
                          >
                            Book Now
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickAdd(pkg)}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium text-[#153C35] dark:text-[#EEF1ED] border border-[#153C35]/25 dark:border-white/22 rounded-lg hover:bg-[#F7F5EF] dark:hover:bg-[#1C2F2B] transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Add to Cart</span>
                          </button>
                        </div>
                        <div className="flex items-center justify-between text-[11px] pt-0.5">
                          <button
                            type="button"
                            onClick={() => onSelectPackage(pkg)}
                            className="text-[#153C35] dark:text-[#D8C7A7] hover:underline cursor-pointer"
                          >
                            Photos &amp; Details
                          </button>
                          <button
                            type="button"
                            onClick={() => onEnquirePackage(pkg)}
                            className="text-[#202522]/65 dark:text-[#EEF1ED]/65 hover:text-[#D98254] underline underline-offset-2 cursor-pointer"
                          >
                            Custom Trip Enquiry
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        )}

        {/* Backend-Validated Demonstration Offers & Coupon Validator */}
        <section className="pt-8">
          <div className="bg-white dark:bg-[#15221F] border border-[#153C35]/14 dark:border-white/12 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#D98254] inline-flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Demonstration Offers &amp; Coupon Validator</span>
                </p>
                <h2 className="text-2xl sm:text-3xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                  Test sample coupon validation.
                </h2>
                <p className="text-xs sm:text-sm text-[#202522]/70 dark:text-[#EEF1ED]/70 max-w-2xl">
                  Validated on the backend (<code className="text-[11px]">/api/coupons/validate</code>)
                  for expiry, eligibility, and illustrative discount math. These are clearly labelled
                  academic test codes — not active commercial promotions.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {coupons.map((c) => {
                const isExpired = c.expiresAt < new Date().toISOString().slice(0, 10);
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => {
                      setCouponCode(c.code);
                      setCouponResult(null);
                    }}
                    className={`text-left p-4 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                      couponCode.toUpperCase() === c.code
                        ? 'border-[#D98254] bg-[#F7F5EF] dark:bg-[#0E1715]'
                        : 'border-[#153C35]/12 dark:border-white/12 bg-[#F7F5EF]/60 dark:bg-[#0E1715]/60 hover:border-[#D98254]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#153C35] text-white">
                        {c.code}
                      </span>
                      <span
                        className={`text-[10px] font-medium ${
                          isExpired ? 'text-[#991B1B] dark:text-[#FCA5A5]' : 'text-[#D98254]'
                        }`}
                      >
                        {isExpired ? 'Expired Test' : `Exp ${c.expiresAt}`}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                      {c.label}
                    </p>
                    <p className="text-[11px] text-[#202522]/65 dark:text-[#EEF1ED]/65">
                      {c.eligibility}
                    </p>
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={handleValidateCoupon}
              className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end pt-2 border-t border-[#153C35]/10 dark:border-white/10"
            >
              <div className="md:col-span-5 space-y-1">
                <label
                  htmlFor="coupon-pkg"
                  className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]"
                >
                  Select Sample Package
                </label>
                <select
                  id="coupon-pkg"
                  value={couponPkgId}
                  onChange={(e) => {
                    setCouponPkgId(e.target.value);
                    setCouponResult(null);
                  }}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                >
                  {allPackages.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({formatPriceText(p.priceDisplay)})
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-4 space-y-1">
                <label
                  htmlFor="coupon-code"
                  className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]"
                >
                  Demo Coupon Code
                </label>
                <input
                  id="coupon-code"
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="e.g. DEMO10"
                  className="w-full px-3.5 py-2.5 text-sm font-mono uppercase rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                />
              </div>
              <div className="md:col-span-3">
                <button
                  type="submit"
                  disabled={couponLoading || !couponCode.trim()}
                  className="w-full px-5 py-2.5 text-sm font-medium text-white bg-[#D98254] rounded-lg hover:bg-[#C57044] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {couponLoading ? 'Validating...' : 'Validate Code'}
                </button>
              </div>
            </form>

            {couponResult && (
              <div
                role="status"
                className={`p-4 rounded-xl border text-xs sm:text-sm flex items-start gap-3 ${
                  couponResult.valid
                    ? 'bg-[#153C35]/8 dark:bg-[#1E3B34]/40 border-[#153C35]/25 text-[#153C35] dark:text-[#EEF1ED]'
                    : 'bg-[#991B1B]/8 dark:bg-[#991B1B]/20 border-[#991B1B]/25 text-[#991B1B] dark:text-[#FCA5A5]'
                }`}
              >
                {couponResult.valid ? (
                  <CheckCircle2 className="w-5 h-5 text-[#D98254] shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                )}
                {couponResult.valid ? (
                  <div className="space-y-1">
                    <p className="font-semibold">
                      {couponResult.code} applied — {couponResult.label}
                    </p>
                    <p className="tabular-nums">
                      Illustrative base: {formatPrice(couponResult.originalPriceInr ?? 0)}{' '}
                      · Discount: −{formatPrice(couponResult.discountAmountInr ?? 0)} ·{' '}
                      <strong>
                        Revised indicative total: {formatPrice(couponResult.revisedPriceInr ?? 0)}
                      </strong>
                    </p>
                    <p className="text-[11px] opacity-75">{couponResult.note}</p>
                  </div>
                ) : (
                  <p>{couponResult.reason}</p>
                )}
              </div>
            )}
          </div>
        </section>
      </div>

      {stayPreviewPkg && (
        <StayTierGalleryModal
          open={Boolean(stayPreviewPkg)}
          destinationName={stayPreviewPkg.destinationName}
          tier={stayPreviewPkg.comfortTier}
          availableTiers={
            allDestinations.find((d) => d.id === stayPreviewPkg.destinationId)?.availableTiers ?? [
              stayPreviewPkg.comfortTier,
            ]
          }
          optionLabels={
            allDestinations
              .find((d) => d.id === stayPreviewPkg.destinationId)
              ?.accommodationSummary.find((a) => a.tier === stayPreviewPkg.comfortTier)?.options ?? []
          }
          onClose={() => setStayPreviewPkg(null)}
          onSelectTierForEnquiry={() => onEnquirePackage(stayPreviewPkg)}
        />
      )}
    </div>
  );
}
