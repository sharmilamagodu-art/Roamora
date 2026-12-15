import { useMemo, useState } from 'react';
import {
  BarChart3,
  IndianRupee,
  Layers,
  MapPin,
  TrendingUp,
} from 'lucide-react';
import { FRIDAY_DEPARTURES, formatDepartureDate } from '../data/bookingEngine';
import { getTravelScope, type TravelScope } from '../data/destinations';
import { useStore } from '../context/StoreContext';
import type { BookingOrder, Destination, TravelPackage } from '../types/roamora';

interface AdminAnalyticsChartsProps {
  orders: BookingOrder[];
  destinations: Destination[];
  packages: TravelPackage[];
  getDepartureCapacity: (packageId: string, departureDate: string) => number;
  getBookedSeats: (packageId: string, departureDate: string) => number;
  getHeldSeats: (packageId: string, departureDate: string, excludeOwnSession?: boolean) => number;
  onJumpToDepartures?: (packageId: string) => void;
}

type RevenueChartMode = 'timeline' | 'methods';
type ScopeFilter = 'All' | TravelScope;

export function AdminAnalyticsCharts({
  orders,
  destinations,
  packages,
  getDepartureCapacity,
  getBookedSeats,
  getHeldSeats,
  onJumpToDepartures,
}: AdminAnalyticsChartsProps) {
  const { formatPrice } = useStore();
  const [revenueMode, setRevenueMode] = useState<RevenueChartMode>('timeline');
  const [hoveredBucketIdx, setHoveredBucketIdx] = useState<number | null>(null);
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>('All');

  // 1. Booking Revenue Trends (timeline by date + payment method split)
  const revenueAnalytics = useMemo(() => {
    const dayMap = new Map<
      string,
      {
        key: string;
        label: string;
        verifiedInr: number;
        pendingInr: number;
        orderCount: number;
      }
    >();

    const methodMap: Record<
      'upi-qr' | 'bank-transfer' | 'demo-card',
      { label: string; verifiedInr: number; pendingInr: number; count: number }
    > = {
      'upi-qr': { label: 'UPI (QR)', verifiedInr: 0, pendingInr: 0, count: 0 },
      'bank-transfer': { label: 'Bank Transfer', verifiedInr: 0, pendingInr: 0, count: 0 },
      'demo-card': { label: 'Demo Card', verifiedInr: 0, pendingInr: 0, count: 0 },
    };

    let totalBookedGross = 0;
    let totalVerified = 0;
    let totalPending = 0;
    let totalBalanceDue = 0;

    for (const order of orders) {
      const dateKey = (order.createdAt || '').slice(0, 10) || new Date().toISOString().slice(0, 10);
      const parsed = new Date(dateKey);
      const label = Number.isNaN(parsed.getTime())
        ? dateKey
        : parsed.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });

      const bucket = dayMap.get(dateKey) ?? {
        key: dateKey,
        label,
        verifiedInr: 0,
        pendingInr: 0,
        orderCount: 0,
      };
      bucket.orderCount += 1;

      if (order.status !== 'Cancelled' && order.status !== 'Refunded') {
        totalBookedGross += order.totalInr;
        totalBalanceDue += order.balanceDueInr;
      }

      const payments = order.payments ?? [];
      if (payments.length > 0) {
        for (const p of payments) {
          const m = methodMap[p.method] ?? methodMap['upi-qr'];
          m.count += 1;
          if (p.status === 'Verified') {
            bucket.verifiedInr += p.amountInr;
            m.verifiedInr += p.amountInr;
            totalVerified += p.amountInr;
          } else if (p.status === 'Submitted') {
            bucket.pendingInr += p.amountInr;
            m.pendingInr += p.amountInr;
            totalPending += p.amountInr;
          }
        }
      } else if (
        order.status !== 'Cancelled' &&
        order.status !== 'Refunded' &&
        order.status !== 'Payment submitted: awaiting verification'
      ) {
        bucket.verifiedInr += order.amountPaidInr;
        const m = methodMap[order.paymentMethod] ?? methodMap['upi-qr'];
        m.count += 1;
        m.verifiedInr += order.amountPaidInr;
        totalVerified += order.amountPaidInr;
      }

      dayMap.set(dateKey, bucket);
    }

    const timeline = Array.from(dayMap.values())
      .sort((a, b) => a.key.localeCompare(b.key))
      .slice(-8);

    const methods = Object.entries(methodMap).map(([id, item]) => ({
      id,
      ...item,
      totalInr: item.verifiedInr + item.pendingInr,
    }));

    const maxTimelineVal = Math.max(
      10000,
      ...timeline.map((b) => b.verifiedInr + b.pendingInr),
    );
    const maxMethodVal = Math.max(10000, ...methods.map((m) => m.totalInr));

    return {
      timeline,
      methods,
      maxTimelineVal,
      maxMethodVal,
      totalBookedGross,
      totalVerified,
      totalPending,
      totalBalanceDue,
    };
  }, [orders]);

  // 2. Inventory Distribution Across Destinations
  const inventoryAnalytics = useMemo(() => {
    const destScopeMap = new Map<string, TravelScope>();
    const scopeCounts: Record<TravelScope, { places: number; capacity: number; booked: number }> = {
      Local: { places: 0, capacity: 0, booked: 0 },
      National: { places: 0, capacity: 0, booked: 0 },
      International: { places: 0, capacity: 0, booked: 0 },
    };

    for (const d of destinations) {
      const scope = getTravelScope(d.id, d.region, d.travelScopeOverride);
      destScopeMap.set(d.id, scope);
      scopeCounts[scope].places += 1;
    }

    const byDestination = new Map<
      string,
      {
        destinationId: string;
        destinationName: string;
        stateOrCountry: string;
        scope: TravelScope;
        primaryPackageId: string;
        packageCount: number;
        totalCapacity: number;
        bookedSeats: number;
        heldSeats: number;
        availableSeats: number;
        lowSeatWindows: number;
      }
    >();

    for (const pkg of packages) {
      const destObj = destinations.find((d) => d.id === pkg.destinationId);
      const scope: TravelScope =
        destScopeMap.get(pkg.destinationId) ??
        getTravelScope(pkg.destinationId, pkg.region, destObj?.travelScopeOverride);

      let pkgCap = 0;
      let pkgBooked = 0;
      let pkgHeld = 0;
      let pkgLowCount = 0;

      for (const date of FRIDAY_DEPARTURES) {
        const cap = getDepartureCapacity(pkg.id, date);
        const booked = getBookedSeats(pkg.id, date);
        const held = getHeldSeats(pkg.id, date, false);
        const left = Math.max(0, cap - booked - held);
        pkgCap += cap;
        pkgBooked += booked;
        pkgHeld += held;
        if (left <= 3) pkgLowCount += 1;
      }

      scopeCounts[scope].capacity += pkgCap;
      scopeCounts[scope].booked += pkgBooked;

      const existing = byDestination.get(pkg.destinationId) ?? {
        destinationId: pkg.destinationId,
        destinationName: pkg.destinationName,
        stateOrCountry: pkg.stateOrCountry,
        scope,
        primaryPackageId: pkg.id,
        packageCount: 0,
        totalCapacity: 0,
        bookedSeats: 0,
        heldSeats: 0,
        availableSeats: 0,
        lowSeatWindows: 0,
      };
      existing.packageCount += 1;
      existing.totalCapacity += pkgCap;
      existing.bookedSeats += pkgBooked;
      existing.heldSeats += pkgHeld;
      existing.availableSeats += Math.max(0, pkgCap - pkgBooked - pkgHeld);
      existing.lowSeatWindows += pkgLowCount;
      byDestination.set(pkg.destinationId, existing);
    }

    const rows = Array.from(byDestination.values())
      .filter((r) => scopeFilter === 'All' || r.scope === scopeFilter)
      .sort(
        (a, b) =>
          b.bookedSeats + b.heldSeats - (a.bookedSeats + a.heldSeats) ||
          b.totalCapacity - a.totalCapacity ||
          a.destinationName.localeCompare(b.destinationName),
      );

    const totalPlaces = destinations.length || 1;
    const totalSeatsAll =
      scopeCounts.Local.capacity +
      scopeCounts.National.capacity +
      scopeCounts.International.capacity;
    const totalBookedAll =
      scopeCounts.Local.booked +
      scopeCounts.National.booked +
      scopeCounts.International.booked;

    return {
      scopeCounts,
      rows,
      totalPlaces,
      totalSeatsAll,
      totalBookedAll,
    };
  }, [destinations, packages, scopeFilter, getDepartureCapacity, getBookedSeats, getHeldSeats]);

  const activeBucket =
    hoveredBucketIdx !== null ? revenueAnalytics.timeline[hoveredBucketIdx] ?? null : null;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* LEFT PANEL: BOOKING REVENUE TRENDS */}
      <section className="xl:col-span-6 rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-6 flex flex-col justify-between space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider font-semibold text-[#D98254] flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5" />
              Revenue Analytics
            </p>
            <h2 className="font-serif text-xl font-semibold text-[#153C35] dark:text-[#F7F5EF] mt-0.5">
              Booking Revenue Trends
            </h2>
            <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65 mt-0.5">
              Verified receipts vs awaiting verification across checkout &amp; balance payments
            </p>
          </div>

          <div
            className="inline-flex rounded-lg border border-[#153C35]/15 dark:border-white/15 bg-[#F7F5EF] dark:bg-[#0E1715] p-0.5 text-xs"
            role="tablist"
            aria-label="Revenue chart view"
          >
            <button
              type="button"
              role="tab"
              aria-selected={revenueMode === 'timeline'}
              onClick={() => setRevenueMode('timeline')}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                revenueMode === 'timeline'
                  ? 'bg-[#153C35] text-white dark:bg-[#D98254]'
                  : 'text-[#202522]/75 dark:text-[#EEF1ED]/75'
              }`}
            >
              Daily Trend
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={revenueMode === 'methods'}
              onClick={() => setRevenueMode('methods')}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                revenueMode === 'methods'
                  ? 'bg-[#153C35] text-white dark:bg-[#D98254]'
                  : 'text-[#202522]/75 dark:text-[#EEF1ED]/75'
              }`}
            >
              By Method
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-3 gap-3 border-y border-[#153C35]/10 dark:border-white/10 py-3 text-xs tabular-nums">
          <div>
            <span className="text-[11px] text-[#202522]/60 dark:text-[#EEF1ED]/60 block">
              Gross Booked
            </span>
            <span className="font-semibold text-sm text-[#153C35] dark:text-[#F7F5EF]">
              {formatPrice(revenueAnalytics.totalBookedGross)}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-[#202522]/60 dark:text-[#EEF1ED]/60 block">
              Verified Paid
            </span>
            <span className="font-semibold text-sm text-emerald-700 dark:text-emerald-300">
              {formatPrice(revenueAnalytics.totalVerified)}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-[#202522]/60 dark:text-[#EEF1ED]/60 block">
              Pending / Balance
            </span>
            <span className="font-semibold text-sm text-[#D98254]">
              {formatPrice(revenueAnalytics.totalPending + revenueAnalytics.totalBalanceDue)}
            </span>
          </div>
        </div>

        {revenueMode === 'timeline' ? (
          revenueAnalytics.timeline.length === 0 ? (
            <div className="py-10 px-4 rounded-xl bg-[#F7F5EF]/70 dark:bg-white/5 border border-dashed border-[#153C35]/20 dark:border-white/15 text-center space-y-2">
              <IndianRupee className="w-7 h-7 mx-auto text-[#153C35]/40 dark:text-[#D8C7A7]/50" />
              <p className="text-sm font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                No booking revenue recorded yet
              </p>
              <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65 max-w-sm mx-auto">
                Complete a demo UPI QR, Bank Transfer, or Demo Card checkout on any package to plot
                daily verified and pending revenue bars here automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Interactive Hover Inspection Readout */}
              <div className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-[#F7F5EF] dark:bg-white/5 border border-[#153C35]/10 dark:border-white/10 min-h-[34px]">
                {activeBucket ? (
                  <>
                    <span className="font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                      {activeBucket.label} ({activeBucket.orderCount} order
                      {activeBucket.orderCount === 1 ? '' : 's'})
                    </span>
                    <span className="tabular-nums text-[#202522]/85 dark:text-[#EEF1ED]/85">
                      Verified: <strong>{formatPrice(activeBucket.verifiedInr)}</strong> · Pending:{' '}
                      <strong>{formatPrice(activeBucket.pendingInr)}</strong>
                    </span>
                  </>
                ) : (
                  <span className="text-[#202522]/60 dark:text-[#EEF1ED]/60">
                    Hover or focus any day bar to inspect verified vs awaiting-verification totals
                  </span>
                )}
              </div>

              {/* SVG Vertical Stacked Bar & Trend Chart */}
              <div className="w-full overflow-x-auto">
                <svg
                  viewBox="0 0 560 210"
                  className="w-full h-52 select-none"
                  role="img"
                  aria-label="Booking revenue daily trend chart"
                >
                  {/* Gridlines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                    const y = 172 - frac * 144;
                    const val = Math.round(revenueAnalytics.maxTimelineVal * frac);
                    return (
                      <g key={frac}>
                        <line
                          x1="60"
                          y1={y}
                          x2="546"
                          y2={y}
                          stroke="currentColor"
                          className="text-[#153C35]/10 dark:text-white/10"
                          strokeDasharray={frac === 0 ? undefined : '3 3'}
                        />
                        <text
                          x="54"
                          y={y + 3}
                          textAnchor="end"
                          className="fill-[#202522]/55 dark:fill-[#EEF1ED]/55 text-[8.5px] font-mono"
                        >
                          {formatPrice(val)}
                        </text>
                      </g>
                    );
                  })}

                  {/* Bars + Trend Polyline */}
                  {(() => {
                    const count = revenueAnalytics.timeline.length;
                    const slotW = (546 - 64) / Math.max(count, 1);
                    const barW = Math.min(42, Math.max(18, slotW * 0.52));

                    const linePoints = revenueAnalytics.timeline
                      .map((b, idx) => {
                        const cx = 64 + slotW * idx + slotW / 2;
                        const total = b.verifiedInr + b.pendingInr;
                        const cy = 172 - (total / revenueAnalytics.maxTimelineVal) * 144;
                        return `${cx},${cy}`;
                      })
                      .join(' ');

                    return (
                      <>
                        {revenueAnalytics.timeline.map((b, idx) => {
                          const cx = 64 + slotW * idx + slotW / 2;
                          const x = cx - barW / 2;
                          const vH = (b.verifiedInr / revenueAnalytics.maxTimelineVal) * 144;
                          const pH = (b.pendingInr / revenueAnalytics.maxTimelineVal) * 144;
                          const isHovered = hoveredBucketIdx === idx;
                          return (
                            <g
                              key={b.key}
                              tabIndex={0}
                              onMouseEnter={() => setHoveredBucketIdx(idx)}
                              onMouseLeave={() => setHoveredBucketIdx(null)}
                              onFocus={() => setHoveredBucketIdx(idx)}
                              onBlur={() => setHoveredBucketIdx(null)}
                              className="cursor-pointer outline-none"
                            >
                              {/* Hover highlight column */}
                              <rect
                                x={cx - slotW / 2 + 2}
                                y={22}
                                width={Math.max(20, slotW - 4)}
                                height={152}
                                rx={6}
                                className={
                                  isHovered
                                    ? 'fill-[#153C35]/6 dark:fill-white/8'
                                    : 'fill-transparent'
                                }
                              />
                              {/* Verified Revenue Segment */}
                              {vH > 0 && (
                                <rect
                                  x={x}
                                  y={172 - vH}
                                  width={barW}
                                  height={Math.max(2, vH)}
                                  rx={3}
                                  fill="#153C35"
                                  className="dark:fill-emerald-500"
                                />
                              )}
                              {/* Pending Verification Segment stacked above */}
                              {pH > 0 && (
                                <rect
                                  x={x}
                                  y={172 - vH - pH}
                                  width={barW}
                                  height={Math.max(2, pH)}
                                  rx={3}
                                  fill="#D98254"
                                />
                              )}
                              <text
                                x={cx}
                                y={190}
                                textAnchor="middle"
                                className="fill-[#202522]/75 dark:fill-[#EEF1ED]/75 text-[10px] font-medium"
                              >
                                {b.label}
                              </text>
                            </g>
                          );
                        })}

                        {count > 1 && (
                          <polyline
                            fill="none"
                            stroke="#D8C7A7"
                            strokeWidth="2"
                            points={linePoints}
                          />
                        )}
                      </>
                    );
                  })()}
                </svg>
              </div>
            </div>
          )
        ) : (
          /* Payment Method Breakdown View */
          <div className="space-y-4 py-2">
            {revenueAnalytics.methods.map((m) => {
              const verifiedPct = Math.round((m.verifiedInr / revenueAnalytics.maxMethodVal) * 100);
              const pendingPct = Math.round((m.pendingInr / revenueAnalytics.maxMethodVal) * 100);
              return (
                <div key={m.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                      {m.label}{' '}
                      <span className="font-normal text-[#202522]/60 dark:text-[#EEF1ED]/60">
                        ({m.count} txn{m.count === 1 ? '' : 's'})
                      </span>
                    </span>
                    <span className="font-semibold tabular-nums text-[#153C35] dark:text-[#D8C7A7]">
                      {formatPrice(m.totalInr)}
                    </span>
                  </div>
                  <div className="h-3.5 w-full rounded-md bg-[#F7F5EF] dark:bg-white/10 overflow-hidden flex">
                    {verifiedPct > 0 && (
                      <div
                        style={{ width: `${Math.max(4, verifiedPct)}%` }}
                        className="h-full bg-[#153C35] dark:bg-emerald-500 transition-all"
                        title={`Verified: ${formatPrice(m.verifiedInr)}`}
                      />
                    )}
                    {pendingPct > 0 && (
                      <div
                        style={{ width: `${Math.max(4, pendingPct)}%` }}
                        className="h-full bg-[#D98254] transition-all"
                        title={`Pending verification: ${formatPrice(m.pendingInr)}`}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Legend */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#153C35]/10 dark:border-white/10 text-[11px] text-[#202522]/70 dark:text-[#EEF1ED]/70">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#153C35] dark:bg-emerald-500 inline-block" />
              Verified Payments
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#D98254] inline-block" />
              Submitted (Awaiting Verification)
            </span>
          </div>
          <span className="tabular-nums">Updated {formatDepartureDate(new Date().toISOString().slice(0, 10))}</span>
        </div>
      </section>

      {/* RIGHT PANEL: INVENTORY DISTRIBUTION ACROSS DESTINATIONS */}
      <section className="xl:col-span-6 rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-6 flex flex-col justify-between space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider font-semibold text-[#D98254] flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" />
              Catalogue &amp; Seat Utilisation
            </p>
            <h2 className="font-serif text-xl font-semibold text-[#153C35] dark:text-[#F7F5EF] mt-0.5">
              Inventory Distribution Across Destinations
            </h2>
            <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65 mt-0.5">
              {destinations.length} active destinations · {inventoryAnalytics.totalSeatsAll.toLocaleString('en-IN')} Friday seats total
            </p>
          </div>

          <div
            className="inline-flex rounded-lg border border-[#153C35]/15 dark:border-white/15 bg-[#F7F5EF] dark:bg-[#0E1715] p-0.5 text-[11px]"
            role="group"
            aria-label="Filter inventory distribution by travel scope"
          >
            {(['All', 'Local', 'National', 'International'] as const).map((sc) => (
              <button
                key={sc}
                type="button"
                onClick={() => setScopeFilter(sc)}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                  scopeFilter === sc
                    ? 'bg-[#153C35] text-white dark:bg-[#D98254]'
                    : 'text-[#202522]/75 dark:text-[#EEF1ED]/75'
                }`}
              >
                {sc}
              </button>
            ))}
          </div>
        </div>

        {/* Geographic Scope Proportional Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#153C35] dark:text-[#D8C7A7]">
              Destination Scope Mix ({destinations.length} live)
            </span>
            <span className="tabular-nums text-[11px] text-[#202522]/65 dark:text-[#EEF1ED]/65">
              {inventoryAnalytics.totalBookedAll} / {inventoryAnalytics.totalSeatsAll.toLocaleString('en-IN')} seats booked overall
            </span>
          </div>
          <div className="h-3 w-full rounded-md overflow-hidden flex bg-[#F7F5EF] dark:bg-white/10">
            <div
              style={{
                width: `${(inventoryAnalytics.scopeCounts.Local.places / inventoryAnalytics.totalPlaces) * 100}%`,
              }}
              className="bg-[#153C35] dark:bg-emerald-500 h-full"
              title={`Local South India: ${inventoryAnalytics.scopeCounts.Local.places} places`}
            />
            <div
              style={{
                width: `${(inventoryAnalytics.scopeCounts.National.places / inventoryAnalytics.totalPlaces) * 100}%`,
              }}
              className="bg-[#D98254] h-full"
              title={`National India: ${inventoryAnalytics.scopeCounts.National.places} places`}
            />
            <div
              style={{
                width: `${(inventoryAnalytics.scopeCounts.International.places / inventoryAnalytics.totalPlaces) * 100}%`,
              }}
              className="bg-[#D8C7A7] h-full"
              title={`International: ${inventoryAnalytics.scopeCounts.International.places} places`}
            />
          </div>
          <div className="grid grid-cols-3 gap-2 text-[11px] tabular-nums">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#153C35] dark:bg-emerald-500 shrink-0" />
              <span>
                Local: <strong>{inventoryAnalytics.scopeCounts.Local.places}</strong>
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#D98254] shrink-0" />
              <span>
                National: <strong>{inventoryAnalytics.scopeCounts.National.places}</strong>
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#D8C7A7] shrink-0" />
              <span>
                International: <strong>{inventoryAnalytics.scopeCounts.International.places}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Per-Destination Seat Distribution List / Bar Chart */}
        <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
          {inventoryAnalytics.rows.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60">
              No active packages found for the {scopeFilter} scope filter.
            </div>
          ) : (
            inventoryAnalytics.rows.map((row) => {
              const bookedPct = row.totalCapacity
                ? (row.bookedSeats / row.totalCapacity) * 100
                : 0;
              const heldPct = row.totalCapacity
                ? (row.heldSeats / row.totalCapacity) * 100
                : 0;
              const availPct = Math.max(0, 100 - bookedPct - heldPct);
              const utilization = Math.round(bookedPct);

              return (
                <button
                  key={row.destinationId}
                  type="button"
                  onClick={() => onJumpToDepartures?.(row.primaryPackageId)}
                  className="w-full text-left p-2.5 rounded-xl bg-[#F7F5EF]/70 dark:bg-white/5 border border-[#153C35]/10 dark:border-white/10 hover:border-[#D98254] transition-colors space-y-1.5 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <MapPin className="w-3.5 h-3.5 text-[#D98254] shrink-0" />
                      <span className="font-semibold text-[#153C35] dark:text-[#F7F5EF] truncate">
                        {row.destinationName}
                      </span>
                      <span className="text-[11px] text-[#202522]/55 dark:text-[#EEF1ED]/55 shrink-0">
                        · {row.scope}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 tabular-nums text-[11px]">
                      <span className="text-[#153C35] dark:text-[#D8C7A7] font-semibold">
                        {row.bookedSeats}/{row.totalCapacity} booked ({utilization}%)
                      </span>
                      {row.lowSeatWindows > 0 && (
                        <span className="text-rose-600 dark:text-rose-300 font-semibold">
                          · {row.lowSeatWindows} low
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="h-2.5 w-full rounded bg-white dark:bg-[#0E1715] overflow-hidden flex border border-[#153C35]/10 dark:border-white/10">
                    {bookedPct > 0 && (
                      <div
                        style={{ width: `${bookedPct}%` }}
                        className="h-full bg-[#153C35] dark:bg-emerald-500"
                        title={`Booked: ${row.bookedSeats} seats`}
                      />
                    )}
                    {heldPct > 0 && (
                      <div
                        style={{ width: `${heldPct}%` }}
                        className="h-full bg-[#D98254]"
                        title={`Held: ${row.heldSeats} seats`}
                      />
                    )}
                    {availPct > 0 && (
                      <div
                        style={{ width: `${availPct}%` }}
                        className="h-full bg-[#D8C7A7]/45 dark:bg-white/10"
                        title={`Available: ${row.availableSeats} seats`}
                      />
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer Legend */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#153C35]/10 dark:border-white/10 text-[11px] text-[#202522]/70 dark:text-[#EEF1ED]/70">
          <div className="flex items-center gap-3.5">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#153C35] dark:bg-emerald-500 inline-block" />
              Booked
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#D98254] inline-block" />
              15m Hold
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#D8C7A7]/70 inline-block" />
              Available
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-[#D98254] font-medium">
            <BarChart3 className="w-3.5 h-3.5" />
            Click any bar to adjust seats
          </span>
        </div>
      </section>
    </div>
  );
}
