import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  ClipboardCheck,
  Clock,
  CreditCard,
  FileText,
  Flag,
  PackageSearch,
  Printer,
  Receipt,
  Search,
  ShieldCheck,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  BOOKING_ADD_ONS,
  MEAL_PLAN_OPTIONS,
  formatDepartureDate,
} from '../data/bookingEngine';
import { formatStopLabel } from '../data/busAndStops';
import type { BookingOrder, PaymentRecord } from '../types/roamora';
import { DemoPaymentModal } from '../components/DemoPaymentModal';
import {
  CancelOrderModal,
  OrderDocumentModal,
} from '../components/OrderDocumentModal';

interface StepDef {
  id: 'placed' | 'payment' | 'confirmed' | 'completed';
  label: string;
  shortDesc: string;
  upcomingDesc: string;
  matchStatuses: string[];
  icon: typeof ClipboardCheck;
}

const STEPPER_STEPS: StepDef[] = [
  {
    id: 'placed',
    label: 'Order Placed',
    shortDesc: 'Your booking request and seat reservation have been recorded.',
    upcomingDesc: 'Booking has not been placed yet.',
    matchStatuses: ['Order Placed'],
    icon: ClipboardCheck,
  },
  {
    id: 'payment',
    label: 'Payment Received',
    shortDesc: 'Your deposit or full payment has been received and verified.',
    upcomingDesc: 'Complete payment or wait for admin verification of your UPI / bank reference.',
    matchStatuses: ['Payment Received', 'Payment submitted: awaiting verification'],
    icon: Wallet,
  },
  {
    id: 'confirmed',
    label: 'Booking Confirmed',
    shortDesc: 'Stay, meal plan, and Friday departure seats are confirmed. Voucher is ready.',
    upcomingDesc: 'Our team confirms your booking right after verifying payment.',
    matchStatuses: ['Booking Confirmed'],
    icon: ShieldCheck,
  },
  {
    id: 'completed',
    label: 'Completed',
    shortDesc: 'Your ROAMORA journey is complete. Thank you for travelling with us.',
    upcomingDesc: 'This step completes once your scheduled trip concludes.',
    matchStatuses: ['Trip Completed'],
    icon: Flag,
  },
];

function getCompletedStepIndex(order: BookingOrder): {
  currentIndex: number;
  awaitingVerification: boolean;
} {
  switch (order.status) {
    case 'Order Placed':
      return { currentIndex: 0, awaitingVerification: false };
    case 'Payment submitted: awaiting verification':
      return { currentIndex: 1, awaitingVerification: true };
    case 'Payment Received':
      return { currentIndex: 1, awaitingVerification: false };
    case 'Booking Confirmed':
      return { currentIndex: 2, awaitingVerification: false };
    case 'Trip Completed':
      return { currentIndex: 3, awaitingVerification: false };
    default:
      return { currentIndex: -1, awaitingVerification: false };
  }
}

function OrderStatusStepper({
  order,
  formatPrice,
}: {
  order: BookingOrder;
  formatPrice: (inr: number) => string;
}) {
  const isCancelled = order.status === 'Cancelled' || order.status === 'Refunded';
  const { currentIndex, awaitingVerification } = getCompletedStepIndex(order);
  const [selectedStepIdx, setSelectedStepIdx] = useState<number>(
    currentIndex >= 0 ? currentIndex : 0,
  );

  useEffect(() => {
    setSelectedStepIdx(currentIndex >= 0 ? currentIndex : 0);
  }, [order.orderNumber, order.status, currentIndex]);

  if (isCancelled) {
    return (
      <div className="space-y-3">
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-500/40 text-xs sm:text-sm text-rose-900 dark:text-rose-100 flex items-start gap-3">
          <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-300 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">Order {order.status}</p>
            {order.cancellation && (
              <p className="text-xs opacity-90">
                Reason: {order.cancellation.reason || 'Requested cancellation'} · Policy Refund (
                {order.cancellation.refundPercent}%):{' '}
                <strong>{formatPrice(order.cancellation.refundAmountInr)}</strong> (
                {order.cancellation.refundStatus}).
              </p>
            )}
          </div>
        </div>
        {order.timeline.length > 0 && (
          <div className="rounded-xl border border-[#153C35]/12 dark:border-white/10 bg-[#F7F5EF]/70 dark:bg-[#0E1715] p-4 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#153C35] dark:text-[#D8C7A7]">
              Status History
            </p>
            <ol className="space-y-1.5 text-xs">
              {order.timeline.map((entry, idx) => (
                <li
                  key={`${entry.at}-${idx}`}
                  className="flex flex-wrap items-baseline justify-between gap-2 border-b last:border-b-0 border-[#153C35]/8 dark:border-white/8 pb-1.5 last:pb-0"
                >
                  <span>
                    <strong className="text-[#153C35] dark:text-[#F7F5EF]">{entry.status}</strong>
                    {entry.note ? ` — ${entry.note}` : ''}
                  </span>
                  <span className="text-[11px] opacity-65 tabular-nums">
                    {new Date(entry.at).toLocaleString('en-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    );
  }

  const progressPercent =
    currentIndex <= 0
      ? 0
      : awaitingVerification
        ? ((currentIndex - 0.5) / (STEPPER_STEPS.length - 1)) * 100
        : (currentIndex / (STEPPER_STEPS.length - 1)) * 100;

  const activeDef = STEPPER_STEPS[selectedStepIdx] ?? STEPPER_STEPS[0];
  const matchedTimeline = [...order.timeline]
    .reverse()
    .find((entry) => activeDef.matchStatuses.includes(entry.status));

  const isSelectedAwaiting = selectedStepIdx === 1 && awaitingVerification;
  const isSelectedDone =
    selectedStepIdx < currentIndex || (selectedStepIdx === currentIndex && !isSelectedAwaiting);

  const selectedBadge = isSelectedAwaiting
    ? {
        label: 'Awaiting Verification',
        cls: 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200',
      }
    : selectedStepIdx === currentIndex
      ? {
          label: selectedStepIdx === 3 ? 'Completed' : 'Current Stage',
          cls: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-200',
        }
      : isSelectedDone
        ? {
            label: 'Completed',
            cls: 'bg-[#153C35]/12 text-[#153C35] dark:bg-emerald-400/20 dark:text-emerald-100',
          }
        : {
            label: 'Upcoming',
            cls: 'bg-stone-200/80 text-stone-700 dark:bg-white/10 dark:text-stone-300',
          };

  return (
    <div className="space-y-4" aria-label="Order status timeline">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#153C35] dark:text-[#D8C7A7]">
          Status Timeline
        </p>
        <p className="text-[11px] text-[#202522]/60 dark:text-[#EEF1ED]/60">
          Click any step to inspect details
        </p>
      </div>

      {/* Interactive horizontal stepper */}
      <div className="relative pt-1">
        {/* Background & fill connector line on sm+ */}
        <div
          className="hidden sm:block absolute top-6 left-[12.5%] right-[12.5%] h-1 rounded-full bg-[#153C35]/12 dark:bg-white/12 overflow-hidden"
          aria-hidden="true"
        >
          <div
            className="h-full bg-[#153C35] dark:bg-[#D8C7A7] transition-all duration-500"
            style={{ width: `${Math.max(0, Math.min(100, progressPercent))}%` }}
          />
        </div>

        <ol className="grid grid-cols-1 sm:grid-cols-4 gap-3 relative z-10">
          {STEPPER_STEPS.map((step, idx) => {
            const Icon = step.icon;
            const isAwaitingThis = idx === 1 && awaitingVerification;
            const isCompleted =
              idx < currentIndex || (idx === currentIndex && !isAwaitingThis && idx === 3);
            const isCurrent = idx === currentIndex && !isCompleted;
            const isSelected = idx === selectedStepIdx;

            const circleClass = isAwaitingThis
              ? 'bg-amber-500 text-white border-amber-500 ring-4 ring-amber-500/20'
              : isCompleted
                ? 'bg-[#153C35] dark:bg-[#D8C7A7] text-white dark:text-[#0E1715] border-[#153C35] dark:border-[#D8C7A7]'
                : isCurrent
                  ? 'bg-[#D98254] text-white border-[#D98254] ring-4 ring-[#D98254]/20'
                  : 'bg-[#F7F5EF] dark:bg-[#0E1715] text-[#202522]/45 dark:text-[#EEF1ED]/45 border-[#153C35]/20 dark:border-white/20';

            return (
              <li key={step.id}>
                <button
                  type="button"
                  onClick={() => setSelectedStepIdx(idx)}
                  aria-current={isCurrent || isAwaitingThis ? 'step' : undefined}
                  aria-pressed={isSelected}
                  className={`w-full flex sm:flex-col items-center sm:text-center gap-3 sm:gap-2 p-3 sm:p-2 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#F7F5EF] dark:bg-[#0E1715] border-[#D98254] shadow-xs'
                      : 'bg-transparent border-transparent hover:bg-[#F7F5EF]/70 dark:hover:bg-white/5'
                  }`}
                >
                  <span
                    className={`w-10 h-10 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${circleClass}`}
                  >
                    {isAwaitingThis ? (
                      <Clock className="w-4 h-4" />
                    ) : isCompleted ? (
                      <Check className="w-4 h-4 stroke-[2.5]" />
                    ) : (
                      <Icon className="w-4 h-4" />
                    )}
                  </span>
                  <div className="text-left sm:text-center min-w-0">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#D98254]">
                      Step {idx + 1}
                    </span>
                    <span
                      className={`block text-xs font-semibold leading-snug ${
                        idx <= currentIndex
                          ? 'text-[#153C35] dark:text-[#F7F5EF]'
                          : 'text-[#202522]/55 dark:text-[#EEF1ED]/55'
                      }`}
                    >
                      {step.label}
                    </span>
                    {isAwaitingThis && (
                      <span className="inline-block mt-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300">
                        Awaiting verification
                      </span>
                    )}
                  </div>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Selected step interactive detail panel */}
      <div className="rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/12 dark:border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-sm text-[#153C35] dark:text-[#F7F5EF]">
              {activeDef.label}
            </span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${selectedBadge.cls}`}>
              {selectedBadge.label}
            </span>
          </div>
          <p className="text-[#202522]/80 dark:text-[#EEF1ED]/80 leading-relaxed">
            {isSelectedAwaiting
              ? `Your payment reference (${order.latestPayment?.referenceId ?? order.paymentRef ?? 'submitted'}) has been received and is awaiting verification by the ROAMORA admin team.`
              : matchedTimeline?.note
                ? matchedTimeline.note
                : isSelectedDone
                  ? activeDef.shortDesc
                  : activeDef.upcomingDesc}
          </p>
        </div>
        <div className="text-[11px] text-[#202522]/60 dark:text-[#EEF1ED]/60 sm:text-right shrink-0 tabular-nums">
          {matchedTimeline ? (
            <>
              <span className="block uppercase tracking-wider text-[10px] font-semibold">
                Updated
              </span>
              <span>
                {new Date(matchedTimeline.at).toLocaleString('en-IN', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </span>
            </>
          ) : selectedStepIdx === 0 ? (
            <>
              <span className="block uppercase tracking-wider text-[10px] font-semibold">
                Booked On
              </span>
              <span>
                {new Date(order.createdAt).toLocaleString('en-IN', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </span>
            </>
          ) : (
            <span>Pending milestone</span>
          )}
        </div>
      </div>
    </div>
  );
}

export function TrackOrderPage() {
  const { lookupOrder, orders, payOrderBalance, cancelOrder, formatPrice, isAdmin } = useStore();
  const [orderNumber, setOrderNumber] = useState(orders[0]?.orderNumber ?? '');
  const [email, setEmail] = useState(orders[0]?.contactEmail ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [found, setFound] = useState<BookingOrder | null>(null);
  const [docType, setDocType] = useState<'voucher' | 'invoice' | 'receipt' | null>(null);
  const [docPayment, setDocPayment] = useState<PaymentRecord | null>(null);
  const [payOpen, setPayOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await lookupOrder(orderNumber, email);
      if (res.ok && res.order) setFound(res.order);
      else {
        setFound(null);
        setError(res.error || 'Booking not found.');
      }
    } finally {
      setLoading(false);
    }
  };

  const isCancelled = found && (found.status === 'Cancelled' || found.status === 'Refunded');

  return (
    <div className="pb-24">
      <section className="bg-[#153C35] text-[#F7F5EF] py-12 sm:py-16 no-print">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 space-y-2">
          <p className="text-xs uppercase tracking-widest text-[#D8C7A7] flex items-center gap-1.5">
            <PackageSearch className="w-4 h-4" />
            ROAMORA Order Tracking
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold text-white">Track Your Booking</h1>
          <p className="text-sm text-[#F7F5EF]/80 max-w-xl">
            Enter your ROAMORA order number (e.g. ROAM-1001) and booking email to check live status,
            inspect your booking summary table, view payment records, print receipts/vouchers/GST
            invoices, pay balance, or cancel.
          </p>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-5 sm:px-8 pt-8 space-y-6 no-print">
        <form
          onSubmit={handleSearch}
          className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-2xl p-6 space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <label className="md:col-span-4 space-y-1 block">
              <span className="text-xs font-medium">Order Number *</span>
              <input
                type="text"
                required
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
                placeholder="ROAM-1001"
                className="w-full px-3.5 py-2.5 text-sm font-mono uppercase rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/20 dark:border-white/15"
              />
            </label>
            <label className="md:col-span-5 space-y-1 block">
              <span className="text-xs font-medium">Booking Email *</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/20 dark:border-white/15"
              />
            </label>
            <div className="md:col-span-3">
              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#D98254] text-white text-sm font-semibold hover:bg-[#C57044] disabled:opacity-50 cursor-pointer"
              >
                <Search className="w-4 h-4" />
                {loading ? 'Searching…' : 'Track Order'}
              </button>
            </div>
          </div>

          {orders.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#153C35]/10 dark:border-white/10 text-xs">
              <span className="text-[#202522]/60 dark:text-[#EEF1ED]/60">Recent orders:</span>
              {orders.slice(0, 4).map((o) => (
                <button
                  key={o.orderNumber}
                  type="button"
                  onClick={() => {
                    setOrderNumber(o.orderNumber);
                    setEmail(o.contactEmail);
                    setFound(o);
                    setError('');
                  }}
                  className="px-2.5 py-1 rounded-md font-mono text-[11px] bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/15 dark:border-white/15 hover:border-[#D98254] cursor-pointer"
                >
                  {o.orderNumber}
                </button>
              ))}
            </div>
          )}
        </form>

        {error && (
          <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-500/40 text-sm text-red-800 dark:text-red-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {found && (
          <div className="bg-white dark:bg-[#15221F] border border-[#153C35]/15 dark:border-white/12 rounded-2xl p-6 space-y-7">
            {/* Header */}
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#153C35]/10 dark:border-white/10 pb-4">
              <div>
                <p className="font-mono text-xl font-bold text-[#153C35] dark:text-[#D8C7A7]">
                  {found.orderNumber}
                </p>
                <p className="text-xs text-[#202522]/70 dark:text-[#EEF1ED]/70 mt-0.5">
                  {found.contactName} · Pickup: {found.pickupCity || 'TBD'} · Departure:{' '}
                  {formatDepartureDate(found.earliestDepartureDate)}
                </p>
              </div>
              <div className="text-right">
                <span className="inline-block px-3 py-1 rounded-md text-xs font-semibold bg-[#153C35] text-white">
                  {found.status}
                </span>
                <p className="text-[11px] opacity-65 mt-1">{found.paymentStatus}</p>
              </div>
            </div>

            {/* Interactive Stepper */}
            <OrderStatusStepper order={found} formatPrice={formatPrice} />

            {/* Financial KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/8 dark:border-white/8">
                <span className="opacity-65 block">Total (incl. 5% GST)</span>
                <strong className="text-base tabular-nums text-[#153C35] dark:text-[#F7F5EF]">
                  {formatPrice(found.totalInr)}
                </strong>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/8 dark:border-white/8">
                <span className="opacity-65 block">Verified Paid</span>
                <strong className="text-base text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {formatPrice(found.amountPaidInr)}
                </strong>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/8 dark:border-white/8">
                <span className="opacity-65 block">Balance Due</span>
                <strong className="text-base text-[#D98254] tabular-nums">
                  {formatPrice(found.balanceDueInr)}
                </strong>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/8 dark:border-white/8">
                <span className="opacity-65 block">Balance Due By</span>
                <strong className="text-base tabular-nums">{found.balanceDueDate}</strong>
              </div>
            </div>

            {/* Booking Summary Table */}
            <div className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#153C35] dark:text-[#D8C7A7]">
                Booking Details Summary
              </h2>

              {/* Order Overview Key-Value Table */}
              <div className="overflow-x-auto rounded-xl border border-[#153C35]/12 dark:border-white/10">
                <table className="w-full text-left text-xs border-collapse">
                  <tbody className="divide-y divide-[#153C35]/10 dark:divide-white/10">
                    <tr>
                      <th className="px-4 py-2.5 bg-[#F7F5EF] dark:bg-[#0E1715] font-semibold text-[#153C35] dark:text-[#D8C7A7] w-40">
                        Order Number
                      </th>
                      <td className="px-4 py-2.5 font-mono font-semibold">{found.orderNumber}</td>
                      <th className="px-4 py-2.5 bg-[#F7F5EF] dark:bg-[#0E1715] font-semibold text-[#153C35] dark:text-[#D8C7A7] w-40">
                        Booked On
                      </th>
                      <td className="px-4 py-2.5 tabular-nums">
                        {new Date(found.createdAt).toLocaleString('en-IN', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </td>
                    </tr>
                    <tr>
                      <th className="px-4 py-2.5 bg-[#F7F5EF] dark:bg-[#0E1715] font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                        Lead Traveller
                      </th>
                      <td className="px-4 py-2.5 font-medium">{found.contactName}</td>
                      <th className="px-4 py-2.5 bg-[#F7F5EF] dark:bg-[#0E1715] font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                        Contact
                      </th>
                      <td className="px-4 py-2.5">
                        {found.contactEmail} · {found.contactPhone}
                      </td>
                    </tr>
                    <tr>
                      <th className="px-4 py-2.5 bg-[#F7F5EF] dark:bg-[#0E1715] font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                        Pickup City
                      </th>
                      <td className="px-4 py-2.5">{found.pickupCity || 'Not specified'}</td>
                      <th className="px-4 py-2.5 bg-[#F7F5EF] dark:bg-[#0E1715] font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                        Payment Plan
                      </th>
                      <td className="px-4 py-2.5 capitalize">
                        {found.paymentMode === 'deposit' ? '20% Deposit + Balance' : 'Full Payment'}{' '}
                        · {found.paymentStatus}
                      </td>
                    </tr>
                    {found.specialRequests && (
                      <tr>
                        <th className="px-4 py-2.5 bg-[#F7F5EF] dark:bg-[#0E1715] font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                          Special Requests
                        </th>
                        <td colSpan={3} className="px-4 py-2.5">
                          {found.specialRequests}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Itemized Packages Table */}
              <div className="overflow-x-auto rounded-xl border border-[#153C35]/12 dark:border-white/10">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#153C35] text-[#F7F5EF]">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Package &amp; Destination</th>
                      <th className="px-4 py-2.5 font-semibold">Departure &amp; Duration</th>
                      <th className="px-4 py-2.5 font-semibold">Travellers</th>
                      <th className="px-4 py-2.5 font-semibold">Stay &amp; Meals</th>
                      <th className="px-4 py-2.5 font-semibold">Diet &amp; Add-ons</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#153C35]/10 dark:divide-white/10">
                    {found.items.map((item) => {
                      const mealLabel =
                        MEAL_PLAN_OPTIONS.find((m) => m.id === item.mealPlan)?.label ??
                        item.mealPlan;
                      const addOnNames = item.addOns
                        .map((id) => BOOKING_ADD_ONS.find((a) => a.id === id)?.name ?? id)
                        .join(', ');
                      const pickupText = item.pickupStop
                        ? formatStopLabel(item.pickupStop, 'pickup')
                        : '';
                      const dropText = item.dropStop
                        ? formatStopLabel(item.dropStop, 'drop')
                        : '';
                      return (
                        <tr key={item.id} className="align-top">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                              {item.packageTitle}
                            </p>
                            <p className="text-[11px] opacity-70">
                              {item.destinationName}, {item.stateOrCountry}
                            </p>
                            {item.coachCode && (
                              <p className="text-[11px] font-mono text-[#153C35] dark:text-[#D8C7A7] mt-1">
                                Coach {item.coachCode}
                                {item.coachType ? ` · ${item.coachType}` : ''}
                              </p>
                            )}
                            {pickupText && (
                              <p className="text-[11px] opacity-75 mt-0.5">Pickup: {pickupText}</p>
                            )}
                            {dropText && (
                              <p className="text-[11px] opacity-75">Drop: {dropText}</p>
                            )}
                            {item.amenities && item.amenities.length > 0 && (
                              <p className="text-[10px] opacity-65 mt-0.5">
                                Amenities: {item.amenities.slice(0, 4).join(' · ')}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <p className="font-medium">{formatDepartureDate(item.departureDate)}</p>
                            <p className="text-[11px] opacity-70">{item.durationLabel}</p>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <p>
                              {item.adults} Adult{item.adults !== 1 ? 's' : ''}
                              {item.children > 0
                                ? `, ${item.children} Child${item.children !== 1 ? 'ren' : ''}`
                                : ''}
                              {item.infants > 0
                                ? `, ${item.infants} Infant${item.infants !== 1 ? 's' : ''}`
                                : ''}
                            </p>
                            {item.selectedSeats && item.selectedSeats.length > 0 && (
                              <p className="text-[11px] font-mono font-semibold text-[#D98254] mt-0.5 tabular-nums">
                                Seats: {item.selectedSeats.join(', ')}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium">
                              {item.hotelTier} · {item.hotelOption}
                            </p>
                            <p className="text-[11px] opacity-70">{mealLabel}</p>
                          </td>
                          <td className="px-4 py-3">
                            <p>{item.foodPreference}</p>
                            {item.allergies && (
                              <p className="text-[11px] opacity-70">Allergies: {item.allergies}</p>
                            )}
                            {addOnNames && (
                              <p className="text-[11px] opacity-70">Add-ons: {addOnNames}</p>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold tabular-nums whitespace-nowrap">
                            {formatPrice(item.breakdown.subtotal)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-[#F7F5EF] dark:bg-[#0E1715] border-t border-[#153C35]/15 dark:border-white/15">
                    <tr>
                      <td colSpan={5} className="px-4 py-2 text-right opacity-75">
                        Package Subtotal
                      </td>
                      <td className="px-4 py-2 text-right font-medium tabular-nums">
                        {formatPrice(found.subtotalInr)}
                      </td>
                    </tr>
                    {found.discountInr > 0 && (
                      <tr className="text-emerald-700 dark:text-emerald-400">
                        <td colSpan={5} className="px-4 py-1.5 text-right font-medium">
                          Coupon Discount {found.couponCode ? `(${found.couponCode})` : ''}
                        </td>
                        <td className="px-4 py-1.5 text-right font-semibold tabular-nums">
                          −{formatPrice(found.discountInr)}
                        </td>
                      </tr>
                    )}
                    <tr>
                      <td colSpan={5} className="px-4 py-1.5 text-right opacity-70 text-[11px]">
                        Included GST (5% — Taxable {formatPrice(found.taxableInr)})
                      </td>
                      <td className="px-4 py-1.5 text-right opacity-75 tabular-nums text-[11px]">
                        {formatPrice(found.gstInr)}
                      </td>
                    </tr>
                    <tr className="border-t border-[#153C35]/15 dark:border-white/15 font-bold text-sm text-[#153C35] dark:text-[#F7F5EF]">
                      <td colSpan={5} className="px-4 py-2.5 text-right">
                        Grand Total
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums">
                        {formatPrice(found.totalInr)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Traveller Manifest */}
              {found.travellers.length > 0 && (
                <div className="space-y-2 pt-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#153C35] dark:text-[#D8C7A7] flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    Travellers ({found.travellers.length})
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                    {found.travellers.map((t, idx) => (
                      <div
                        key={t.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/10 dark:border-white/10"
                      >
                        <span>
                          {idx + 1}. <strong>{t.fullName}</strong>{' '}
                          <span className="opacity-65">({t.category})</span>
                        </span>
                        <span className="opacity-75 tabular-nums font-mono text-[11px]">
                          {t.seatNumber ? `Seat ${t.seatNumber} · ` : ''}Age {t.age}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Payment Records Table */}
            {found.payments && found.payments.length > 0 && (
              <div className="space-y-2 text-xs">
                <p className="font-semibold uppercase tracking-wider text-[#153C35] dark:text-[#D8C7A7]">
                  Payment Records
                </p>
                <div className="overflow-x-auto rounded-xl border border-[#153C35]/12 dark:border-white/10">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#F7F5EF] dark:bg-[#0E1715] text-[#153C35] dark:text-[#D8C7A7]">
                      <tr>
                        <th className="px-3.5 py-2 font-semibold">Date</th>
                        <th className="px-3.5 py-2 font-semibold">Type &amp; Method</th>
                        <th className="px-3.5 py-2 font-semibold">Reference ID</th>
                        <th className="px-3.5 py-2 font-semibold">Status</th>
                        <th className="px-3.5 py-2 font-semibold text-right">Amount</th>
                        <th className="px-3.5 py-2 font-semibold text-right">Receipt</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#153C35]/10 dark:divide-white/10">
                      {found.payments.map((p) => (
                        <tr key={p.id}>
                          <td className="px-3.5 py-2.5 tabular-nums whitespace-nowrap">
                            {new Date(p.createdAt).toLocaleDateString('en-IN', {
                              dateStyle: 'medium',
                            })}
                          </td>
                          <td className="px-3.5 py-2.5">
                            <strong className="capitalize">{p.kind}</strong> · {p.methodLabel}
                            {p.cardLast4 ? ` (${p.cardBrand} •••• ${p.cardLast4})` : ''}
                          </td>
                          <td className="px-3.5 py-2.5 font-mono">{p.referenceId}</td>
                          <td className="px-3.5 py-2.5 font-semibold">{p.status}</td>
                          <td className="px-3.5 py-2.5 text-right font-bold tabular-nums">
                            {formatPrice(p.amountInr)}
                          </td>
                          <td className="px-3.5 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setDocPayment(p);
                                setDocType('receipt');
                              }}
                              className="px-2 py-1 rounded border border-[#153C35]/20 dark:border-white/20 text-[11px] font-medium hover:border-[#D98254] cursor-pointer"
                            >
                              Print
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-wrap gap-2.5 pt-3 border-t border-[#153C35]/10 dark:border-white/10">
              <button
                type="button"
                onClick={() => {
                  setDocPayment(
                    found.latestPayment ?? found.payments?.[found.payments.length - 1] ?? null,
                  );
                  setDocType('receipt');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#153C35]/25 dark:border-white/20 text-xs font-medium cursor-pointer"
              >
                <Receipt className="w-3.5 h-3.5 text-[#D98254]" />
                Latest Receipt
              </button>
              <button
                type="button"
                onClick={() => {
                  setDocPayment(null);
                  setDocType('voucher');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#153C35] text-white text-xs font-medium cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Voucher
              </button>
              <button
                type="button"
                onClick={() => {
                  setDocPayment(null);
                  setDocType('invoice');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#153C35]/25 dark:border-white/20 text-xs font-medium cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-[#D98254]" />
                GST Invoice
              </button>
              {!isAdmin && !isCancelled && found.balanceDueInr > 0 && (
                <button
                  type="button"
                  onClick={() => setPayOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#D98254] text-white text-xs font-semibold cursor-pointer"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  Pay Balance ({formatPrice(found.balanceDueInr)})
                </button>
              )}
              {!isCancelled && found.status !== 'Trip Completed' && (
                <button
                  type="button"
                  onClick={() => setCancelOpen(true)}
                  className="px-3.5 py-2 rounded-lg border border-red-300 dark:border-red-500/40 text-red-700 dark:text-red-300 text-xs font-medium cursor-pointer ml-auto"
                >
                  Cancel Booking
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <OrderDocumentModal
        order={found}
        docType={docType}
        payment={docPayment}
        onClose={() => {
          setDocType(null);
          setDocPayment(null);
        }}
      />
      {found && (
        <>
          <DemoPaymentModal
            open={payOpen}
            initialMethod="upi-qr"
            allowMethodSwitch
            kind="balance"
            orderNumber={found.orderNumber}
            amountInr={found.balanceDueInr}
            totalOrderInr={found.totalInr}
            previouslyPaidInr={found.amountPaidInr}
            label={`Pay Balance — ${found.orderNumber}`}
            onClose={() => setPayOpen(false)}
            onComplete={async (record) => {
              setPayOpen(false);
              const res = await payOrderBalance(found.orderNumber, record);
              if (res.ok && res.order) {
                setFound(res.order);
                if (res.payment) {
                  setDocPayment(res.payment);
                  setDocType('receipt');
                }
              }
            }}
          />
          <CancelOrderModal
            order={cancelOpen ? found : null}
            onClose={() => setCancelOpen(false)}
            onConfirm={async (reason) => {
              const res = await cancelOrder(found.orderNumber, reason);
              if (res.ok && res.order) setFound(res.order);
            }}
          />
        </>
      )}
    </div>
  );
}
