import { useEffect, useState } from 'react';
import {
  Bus,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  MapPin,
  Printer,
  Receipt,
  XCircle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatDepartureDate } from '../data/bookingEngine';
import { formatStopLabel } from '../data/busAndStops';
import type { OrderStatus, PageRoute, PaymentRecord } from '../types/roamora';
import { DemoPaymentModal } from '../components/DemoPaymentModal';
import {
  CancelOrderModal,
  OrderDocumentModal,
} from '../components/OrderDocumentModal';

interface OrderConfirmationPageProps {
  onNavigate: (page: PageRoute) => void;
}

const FLOW_STEPS: { label: string; statuses: OrderStatus[] }[] = [
  { label: 'Order Placed', statuses: ['Order Placed'] },
  {
    label: 'Awaiting Verification',
    statuses: ['Payment submitted: awaiting verification'],
  },
  { label: 'Payment Received', statuses: ['Payment Received'] },
  { label: 'Booking Confirmed', statuses: ['Booking Confirmed'] },
  { label: 'Trip Completed', statuses: ['Trip Completed'] },
];

export function OrderConfirmationPage({ onNavigate }: OrderConfirmationPageProps) {
  const {
    lastOrder,
    orders,
    lastPaymentReceipt,
    setLastPaymentReceipt,
    payOrderBalance,
    cancelOrder,
    formatPrice,
    isAdmin,
  } = useStore();
  const order = lastOrder ?? orders[0] ?? null;

  const [docType, setDocType] = useState<'voucher' | 'invoice' | 'receipt' | null>(null);
  const [docPayment, setDocPayment] = useState<PaymentRecord | null>(null);
  const [payOpen, setPayOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);

  // Auto-open printable receipt right after completing checkout payment
  useEffect(() => {
    if (lastPaymentReceipt && order && lastPaymentReceipt.order.orderNumber === order.orderNumber) {
      setDocPayment(lastPaymentReceipt.payment);
      setDocType('receipt');
      setLastPaymentReceipt(null);
    }
  }, [lastPaymentReceipt, order, setLastPaymentReceipt]);

  if (!order) {
    return (
      <div className="max-w-3xl mx-auto px-5 py-24 text-center space-y-4">
        <h1 className="font-serif text-3xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
          No recent booking found
        </h1>
        <p className="text-sm text-[#202522]/70 dark:text-[#EEF1ED]/70">
          Use Track Order to look up an existing ROAMORA booking by order number and email.
        </p>
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('track-order')}
            className="px-5 py-2.5 rounded-lg bg-[#153C35] text-white text-sm font-medium cursor-pointer"
          >
            Track Order
          </button>
          <button
            type="button"
            onClick={() => onNavigate('packages')}
            className="px-5 py-2.5 rounded-lg bg-[#D98254] text-white text-sm font-semibold cursor-pointer"
          >
            Browse Packages
          </button>
        </div>
      </div>
    );
  }

  const isCancelled = order.status === 'Cancelled' || order.status === 'Refunded';
  const isAwaiting = order.status === 'Payment submitted: awaiting verification';
  const activeStepIdx = FLOW_STEPS.findIndex((s) => s.statuses.includes(order.status));
  const payments = order.payments ?? [];

  return (
    <div className="pb-24">
      <section className="bg-[#153C35] text-[#F7F5EF] py-12 sm:py-16 no-print">
        <div className="max-w-4xl mx-auto px-5 sm:px-8 text-center space-y-3">
          <div className="w-14 h-14 rounded-full bg-white/12 mx-auto flex items-center justify-center">
            {isCancelled ? (
              <XCircle className="w-8 h-8 text-red-300" />
            ) : isAwaiting || order.paymentStatus === 'Payment pending' ? (
              <Clock className="w-8 h-8 text-[#D8C7A7]" />
            ) : (
              <CheckCircle2 className="w-8 h-8 text-emerald-300" />
            )}
          </div>
          <p className="text-xs uppercase tracking-widest text-[#D8C7A7]">
            Order {order.orderNumber} · {order.paymentStatus}
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold text-white">
            {isCancelled
              ? `Booking ${order.status}`
              : isAwaiting
                ? 'Payment submitted: awaiting verification'
                : 'Your ROAMORA Journey is Confirmed!'}
          </h1>
          <p className="text-sm text-[#F7F5EF]/80 max-w-xl mx-auto">
            Save your order number{' '}
            <strong className="font-mono text-white">{order.orderNumber}</strong> and email{' '}
            <strong>{order.contactEmail}</strong> to track status, print your receipt/voucher, or
            pay your balance anytime.
          </p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-5 sm:px-8 pt-8 space-y-6 no-print">
        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setDocPayment(order.latestPayment ?? payments[payments.length - 1] ?? null);
              setDocType('receipt');
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#D98254] text-white text-xs sm:text-sm font-semibold hover:bg-[#C57044] cursor-pointer"
          >
            <Receipt className="w-4 h-4" />
            Print Payment Receipt
          </button>
          <button
            type="button"
            onClick={() => {
              setDocPayment(null);
              setDocType('voucher');
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#153C35] text-white text-xs sm:text-sm font-medium hover:bg-[#0F2C27] cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print Booking Voucher
          </button>
          <button
            type="button"
            onClick={() => {
              setDocPayment(null);
              setDocType('invoice');
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#153C35]/25 dark:border-white/20 text-xs sm:text-sm font-medium text-[#153C35] dark:text-[#EEF1ED] hover:bg-white dark:hover:bg-white/10 cursor-pointer"
          >
            <FileText className="w-4 h-4 text-[#D98254]" />
            Print GST Tax Invoice
          </button>
          {!isCancelled && !isAdmin && order.balanceDueInr > 0 && (
            <button
              type="button"
              onClick={() => setPayOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#D98254] text-[#D98254] text-xs sm:text-sm font-semibold hover:bg-[#D98254]/10 cursor-pointer"
            >
              <CreditCard className="w-4 h-4" />
              Pay Balance ({formatPrice(order.balanceDueInr)})
            </button>
          )}
          {!isCancelled && order.status !== 'Trip Completed' && (
            <button
              type="button"
              onClick={() => setCancelOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-red-300 dark:border-red-500/40 text-red-700 dark:text-red-300 text-xs sm:text-sm font-medium hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer ml-auto"
            >
              Cancel Booking
            </button>
          )}
        </div>

        {/* Status Timeline */}
        <div className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-2xl p-6 space-y-4">
          <h2 className="font-serif text-lg font-semibold text-[#153C35] dark:text-[#D8C7A7]">
            Order Status Timeline
          </h2>
          {!isCancelled ? (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {FLOW_STEPS.map((step, i) => {
                const done = i <= activeStepIdx;
                return (
                  <div
                    key={step.label}
                    className={`p-3 rounded-xl border text-xs ${
                      done
                        ? 'bg-[#153C35]/8 dark:bg-[#1E3B34]/50 border-[#153C35]/30 dark:border-[#D8C7A7]/40 text-[#153C35] dark:text-[#F7F5EF] font-semibold'
                        : 'bg-[#F7F5EF] dark:bg-[#0E1715] border-[#153C35]/10 dark:border-white/10 text-[#202522]/55 dark:text-[#EEF1ED]/55'
                    }`}
                  >
                    <span className="text-[10px] uppercase tracking-wider text-[#D98254] block">
                      Step {i + 1}
                    </span>
                    {step.label}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-500/40 text-xs text-red-800 dark:text-red-200 space-y-1">
              <p className="font-semibold">Status: {order.status}</p>
              {order.cancellation && (
                <p>
                  Refund ({order.cancellation.refundPercent}%):{' '}
                  <strong>{formatPrice(order.cancellation.refundAmountInr)}</strong> —{' '}
                  {order.cancellation.refundStatus}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Payment Records */}
        {payments.length > 0 && (
          <div className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-2xl p-6 space-y-3 text-xs">
            <h2 className="font-serif text-lg font-semibold text-[#153C35] dark:text-[#D8C7A7]">
              Payment Records
            </h2>
            <div className="space-y-2">
              {payments.map((p) => (
                <div
                  key={p.id}
                  className="p-3.5 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <p className="font-semibold text-[#153C35] dark:text-[#F7F5EF] capitalize">
                      {p.kind} · {p.methodLabel}
                      {p.cardLast4 ? ` (${p.cardBrand} •••• ${p.cardLast4})` : ''}
                    </p>
                    <p className="text-[#202522]/70 dark:text-[#EEF1ED]/70">
                      Ref: <span className="font-mono font-semibold">{p.referenceId}</span> ·{' '}
                      {new Date(p.createdAt).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="px-2 py-0.5 rounded bg-white dark:bg-[#15221F] border border-[#153C35]/15 dark:border-white/15 font-semibold">
                      {p.status}
                    </span>
                    <span className="font-bold tabular-nums">{formatPrice(p.amountInr)}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setDocPayment(p);
                        setDocType('receipt');
                      }}
                      className="text-[#D98254] font-semibold hover:underline cursor-pointer"
                    >
                      Receipt
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Booked Packages Summary */}
        <div className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-2xl p-6 space-y-4 text-sm">
          <h2 className="font-serif text-lg font-semibold text-[#153C35] dark:text-[#D8C7A7]">
            Booked Packages, Coach &amp; Balance
          </h2>
          {order.items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/10 dark:border-white/10 text-xs"
            >
              <div className="space-y-1">
                <p className="font-semibold text-sm text-[#153C35] dark:text-[#F7F5EF]">
                  {item.packageTitle}
                </p>
                <p className="text-[#202522]/70 dark:text-[#EEF1ED]/70">
                  {formatDepartureDate(item.departureDate)} · {item.durationLabel} ·{' '}
                  {item.hotelTier.replace('-style', '')} ({item.hotelOption})
                </p>
                {(item.selectedSeats?.length || item.pickupStop) && (
                  <p className="text-[11px] text-[#153C35] dark:text-[#D8C7A7] flex flex-wrap items-center gap-x-3 gap-y-1">
                    {item.selectedSeats && item.selectedSeats.length > 0 && (
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Bus className="w-3.5 h-3.5 text-[#D98254]" />
                        {item.coachType ?? 'Coach'} ({item.coachCode}) · Seats:{' '}
                        <strong>{item.selectedSeats.join(', ')}</strong>
                      </span>
                    )}
                    {item.pickupStop && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#D98254]" />
                        Boarding: {formatStopLabel(item.pickupStop, 'pickup')}
                      </span>
                    )}
                  </p>
                )}
              </div>
              <span className="font-display text-lg font-bold text-[#153C35] dark:text-[#D8C7A7] tabular-nums shrink-0">
                {formatPrice(item.breakdown.subtotal)}
              </span>
            </div>
          ))}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs">
            <div className="p-3 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715]">
              <p className="opacity-65">Total (GST 5% incl.)</p>
              <p className="font-bold text-base tabular-nums">{formatPrice(order.totalInr)}</p>
            </div>
            <div className="p-3 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715]">
              <p className="opacity-65">Verified Paid</p>
              <p className="font-bold text-base text-emerald-700 dark:text-emerald-400 tabular-nums">
                {formatPrice(order.amountPaidInr)}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715]">
              <p className="opacity-65">Balance Due</p>
              <p className="font-bold text-base text-[#D98254] tabular-nums">
                {formatPrice(order.balanceDueInr)}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715]">
              <p className="opacity-65">Balance Due Date</p>
              <p className="font-semibold text-sm mt-0.5">{order.balanceDueDate}</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap justify-between items-center gap-3 text-xs">
          <button
            type="button"
            onClick={() => onNavigate('account')}
            className="text-[#153C35] dark:text-[#D8C7A7] font-medium hover:underline cursor-pointer"
          >
            View all bookings in Account →
          </button>
          <span className="opacity-60">
            Academic MCA Website Project, illustrative prices · Demo store: no real payment is taken
          </span>
        </div>
      </div>

      <OrderDocumentModal
        order={order}
        docType={docType}
        payment={docPayment}
        onClose={() => {
          setDocType(null);
          setDocPayment(null);
        }}
      />
      <DemoPaymentModal
        open={payOpen}
        initialMethod="upi-qr"
        allowMethodSwitch
        kind="balance"
        orderNumber={order.orderNumber}
        amountInr={order.balanceDueInr}
        totalOrderInr={order.totalInr}
        previouslyPaidInr={order.amountPaidInr}
        label={`Pay Balance — ${order.orderNumber}`}
        onClose={() => setPayOpen(false)}
        onComplete={async (record) => {
          setPayOpen(false);
          const res = await payOrderBalance(order.orderNumber, record);
          if (res.ok && res.payment) {
            setDocPayment(res.payment);
            setDocType('receipt');
          }
        }}
      />
      <CancelOrderModal
        order={cancelOpen ? order : null}
        onClose={() => setCancelOpen(false)}
        onConfirm={async (reason) => {
          await cancelOrder(order.orderNumber, reason);
        }}
      />
    </div>
  );
}
