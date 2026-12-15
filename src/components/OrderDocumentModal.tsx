import { useState } from 'react';
import { AlertTriangle, Printer, X } from 'lucide-react';
import type { BookingOrder, PaymentRecord } from '../types/roamora';
import {
  BOOKING_ADD_ONS,
  MEAL_PLAN_OPTIONS,
  calculateCancellationRefund,
  formatDepartureDate,
} from '../data/bookingEngine';
import { formatStopLabel } from '../data/busAndStops';
import { useStore } from '../context/StoreContext';

interface OrderDocumentModalProps {
  order: BookingOrder | null;
  docType: 'voucher' | 'invoice' | 'receipt' | null;
  payment?: PaymentRecord | null;
  onClose: () => void;
}

export function OrderDocumentModal({
  order,
  docType,
  payment,
  onClose,
}: OrderDocumentModalProps) {
  const { formatPrice } = useStore();
  if (!order || !docType) return null;

  const isInvoice = docType === 'invoice';
  const isReceipt = docType === 'receipt';
  const cgst = Math.floor(order.gstInr / 2);
  const sgst = order.gstInr - cgst;
  const activePayment: PaymentRecord | undefined =
    payment ?? order.latestPayment ?? order.payments?.[order.payments.length - 1];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px] print-modal-root"
      role="dialog"
      aria-modal="true"
      aria-label={
        isReceipt ? 'Payment Receipt' : isInvoice ? 'Tax Invoice' : 'Booking Voucher'
      }
    >
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl bg-white text-[#202522] shadow-2xl overflow-hidden print-modal-card">
        <div className="px-6 py-3.5 bg-[#153C35] text-[#F7F5EF] flex items-center justify-between no-print">
          <h3 className="font-serif text-lg font-semibold">
            {isReceipt
              ? 'Printable Payment Receipt'
              : isInvoice
                ? 'Tax Invoice (GST 5% Included)'
                : 'ROAMORA Booking Voucher'}
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#D98254] text-white text-xs font-semibold hover:bg-[#C57044] cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close document"
              className="p-1.5 rounded-lg text-[#F7F5EF]/80 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6 printable-document text-sm">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b-2 border-[#153C35] pb-5">
            <div>
              <p className="font-serif text-2xl font-bold tracking-wide text-[#153C35]">
                ROAMORA
              </p>
              <p className="text-xs text-[#202522]/70">
                Hidden Gems Discovery &amp; Smart Travel Planning Platform
              </p>
              <p className="text-xs text-[#202522]/70 mt-1">
                hello@roamora.com · +91 98765 43210 · Bengaluru, India
              </p>
              {isInvoice && (
                <p className="text-[11px] text-[#202522]/60 mt-0.5">
                  Demo GSTIN: 29DEMO0000A1Z5 · SAC 998552 (Tour Operator Services — 5% GST)
                </p>
              )}
            </div>
            <div className="sm:text-right">
              <p className="text-xs uppercase tracking-widest text-[#D98254] font-semibold">
                {isReceipt ? 'PAYMENT RECEIPT' : isInvoice ? 'TAX INVOICE' : 'BOOKING VOUCHER'}
              </p>
              <p className="font-mono text-lg font-bold text-[#153C35] mt-0.5">
                {order.orderNumber}
              </p>
              {isReceipt && activePayment && (
                <p className="text-[11px] font-mono text-[#202522]/70">
                  Receipt ID: {activePayment.id}
                </p>
              )}
              <p className="text-xs text-[#202522]/70">
                Issued:{' '}
                {new Date(
                  isReceipt && activePayment ? activePayment.updatedAt : order.createdAt,
                ).toLocaleString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
              <p className="text-xs font-medium mt-1">
                Status: <span className="text-[#153C35]">{order.status}</span>
              </p>
            </div>
          </div>

          {/* Dedicated Receipt Block */}
          {isReceipt ? (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#F7F5EF] rounded-xl p-4 border border-[#153C35]/12 text-xs">
                <div className="space-y-1">
                  <p className="font-semibold uppercase tracking-wider text-[#153C35]">
                    Received From
                  </p>
                  <p className="font-medium text-sm">{order.contactName}</p>
                  <p>{order.contactEmail}</p>
                  <p>{order.contactPhone}</p>
                  <p className="text-[#202522]/65">Pickup City: {order.pickupCity}</p>
                </div>
                <div className="space-y-1">
                  <p className="font-semibold uppercase tracking-wider text-[#153C35]">
                    Payment Transaction
                  </p>
                  <p>
                    <span className="opacity-70">Method:</span>{' '}
                    <strong>{activePayment?.methodLabel ?? order.paymentMethod}</strong>
                  </p>
                  {activePayment?.cardLast4 && (
                    <p>
                      <span className="opacity-70">Card:</span>{' '}
                      <strong className="font-mono">
                        {activePayment.cardBrand ?? 'Card'} •••• {activePayment.cardLast4}
                      </strong>
                    </p>
                  )}
                  <p>
                    <span className="opacity-70">Reference ID:</span>{' '}
                    <strong className="font-mono">
                      {activePayment?.referenceId ?? order.paymentRef ?? 'N/A'}
                    </strong>
                  </p>
                  <p>
                    <span className="opacity-70">Record Status:</span>{' '}
                    <strong>{activePayment?.status ?? order.paymentStatus}</strong>
                  </p>
                </div>
              </div>

              <div className="border border-[#153C35]/15 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#153C35]/8 text-[#153C35]">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">Payment Entry</th>
                      <th className="py-2.5 px-3 font-semibold">Reference ID</th>
                      <th className="py-2.5 px-3 font-semibold">Status</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#153C35]/10">
                    {(order.payments && order.payments.length > 0
                      ? order.payments
                      : activePayment
                        ? [activePayment]
                        : []
                    ).map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 px-3">
                          <p className="font-semibold capitalize text-[#153C35]">
                            {p.kind} payment · {p.methodLabel}
                          </p>
                          <p className="text-[11px] text-[#202522]/65">
                            {new Date(p.createdAt).toLocaleString('en-IN')}
                            {p.cardLast4 ? ` · ${p.cardBrand} •••• ${p.cardLast4}` : ''}
                          </p>
                        </td>
                        <td className="py-3 px-3 font-mono">{p.referenceId}</td>
                        <td className="py-3 px-3 font-medium">{p.status}</td>
                        <td className="py-3 px-3 text-right font-semibold tabular-nums">
                          {formatPrice(p.amountInr)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {order.items.some(
                (it) => it.coachCode || (it.selectedSeats && it.selectedSeats.length > 0) || it.pickupStop,
              ) && (
                <div className="bg-[#F7F5EF] rounded-xl p-4 border border-[#153C35]/12 text-xs space-y-1.5">
                  <p className="font-semibold uppercase tracking-wider text-[#153C35]">
                    Coach, Seats &amp; Boarding Points
                  </p>
                  {order.items.map((it) => (
                    <div key={it.id} className="space-y-0.5 border-t first:border-t-0 border-[#153C35]/10 pt-1 first:pt-0">
                      <p className="font-semibold text-[#153C35]">{it.packageTitle}</p>
                      {it.coachCode && (
                        <p className="font-mono text-[11px]">
                          Coach {it.coachCode}
                          {it.coachType ? ` (${it.coachType})` : ''}
                          {it.selectedSeats && it.selectedSeats.length > 0
                            ? ` · Seats: ${it.selectedSeats.join(', ')}`
                            : ''}
                        </p>
                      )}
                      {it.pickupStop && (
                        <p className="text-[11px] text-[#202522]/75">
                          Pickup: {formatStopLabel(it.pickupStop, 'pickup')}
                        </p>
                      )}
                      {it.dropStop && (
                        <p className="text-[11px] text-[#202522]/75">
                          Drop-off: {formatStopLabel(it.dropStop, 'drop')}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-end">
                <div className="w-full sm:w-80 space-y-1.5 text-xs bg-[#F7F5EF] rounded-xl p-4 border border-[#153C35]/12">
                  <div className="flex justify-between">
                    <span>Order Total (GST 5% incl.)</span>
                    <span className="font-semibold tabular-nums">{formatPrice(order.totalInr)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-800 font-semibold">
                    <span>Total Verified Paid</span>
                    <span className="tabular-nums">{formatPrice(order.amountPaidInr)}</span>
                  </div>
                  <div className="flex justify-between text-[#D98254] font-bold pt-1 border-t border-[#153C35]/12">
                    <span>
                      Balance Due {order.balanceDueInr > 0 ? `(by ${order.balanceDueDate})` : ''}
                    </span>
                    <span className="tabular-nums">{formatPrice(order.balanceDueInr)}</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Lead Contact & Pickup */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#F7F5EF] rounded-xl p-4 border border-[#153C35]/12 text-xs">
                <div className="space-y-1">
                  <p className="font-semibold uppercase tracking-wider text-[#153C35]">
                    {isInvoice ? 'Billed To' : 'Lead Traveller'}
                  </p>
                  <p className="font-medium text-sm">{order.contactName}</p>
                  <p>{order.contactEmail}</p>
                  <p>{order.contactPhone}</p>
                </div>
                <div className="space-y-1">
                  <p className="font-semibold uppercase tracking-wider text-[#153C35]">
                    Trip Coordination
                  </p>
                  <p>
                    <span className="text-[#202522]/65">Pickup / Boarding City:</span>{' '}
                    <span className="font-medium">{order.pickupCity}</span>
                  </p>
                  <p>
                    <span className="text-[#202522]/65">Earliest Departure:</span>{' '}
                    <span className="font-medium">
                      {formatDepartureDate(order.earliestDepartureDate)}
                    </span>
                  </p>
                  <p>
                    <span className="text-[#202522]/65">Latest Payment Ref:</span>{' '}
                    <span className="font-mono">
                      {activePayment?.referenceId ?? order.paymentRef ?? 'PENDING'}
                    </span>
                  </p>
                </div>
              </div>

              {/* Packages Table */}
              <div>
                <h4 className="font-serif text-base font-semibold text-[#153C35] mb-2">
                  Booked Packages
                </h4>
                <div className="border border-[#153C35]/15 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#153C35]/8 text-[#153C35]">
                      <tr>
                        <th className="py-2.5 px-3 font-semibold">Package &amp; Stay</th>
                        <th className="py-2.5 px-3 font-semibold">Departure</th>
                        <th className="py-2.5 px-3 font-semibold">Travellers</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#153C35]/10">
                      {order.items.map((item) => {
                        const mealLabel =
                          MEAL_PLAN_OPTIONS.find((m) => m.id === item.mealPlan)?.shortLabel ??
                          'Breakfast Only';
                        const addOnNames = item.addOns
                          .map((id) => BOOKING_ADD_ONS.find((a) => a.id === id)?.name)
                          .filter(Boolean);
                        const pickupLabel = item.pickupStop
                          ? formatStopLabel(item.pickupStop, 'pickup')
                          : '';
                        const dropLabel = item.dropStop
                          ? formatStopLabel(item.dropStop, 'drop')
                          : '';
                        return (
                          <tr key={item.id}>
                            <td className="py-3 px-3 align-top">
                              <p className="font-semibold text-[#153C35]">{item.packageTitle}</p>
                              <p className="text-[#202522]/70">
                                {item.durationLabel} · {item.hotelTier.replace('-style', '')} (
                                {item.hotelOption})
                              </p>
                              <p className="text-[#202522]/65">
                                Meals: {mealLabel} · Diet: {item.foodPreference}
                                {item.allergies ? ` (Note: ${item.allergies})` : ''}
                              </p>
                              {item.coachCode && (
                                <p className="text-[#153C35] font-mono text-[11px] mt-0.5">
                                  Coach {item.coachCode}
                                  {item.coachType ? ` · ${item.coachType}` : ''}
                                </p>
                              )}
                              {pickupLabel && (
                                <p className="text-[#202522]/70 text-[11px]">
                                  Boarding: {pickupLabel}
                                </p>
                              )}
                              {dropLabel && (
                                <p className="text-[#202522]/70 text-[11px]">
                                  Drop-off: {dropLabel}
                                </p>
                              )}
                              {item.amenities && item.amenities.length > 0 && (
                                <p className="text-[#202522]/60 text-[10px] mt-0.5">
                                  Amenities: {item.amenities.slice(0, 4).join(' · ')}
                                </p>
                              )}
                              {addOnNames.length > 0 && (
                                <p className="text-[#202522]/65">
                                  Add-ons: {addOnNames.join(', ')}
                                </p>
                              )}
                            </td>
                            <td className="py-3 px-3 align-top whitespace-nowrap">
                              {formatDepartureDate(item.departureDate)}
                            </td>
                            <td className="py-3 px-3 align-top whitespace-nowrap">
                              <p>
                                {item.adults} Adult{item.adults > 1 ? 's' : ''}
                                {item.children > 0 ? `, ${item.children} Child` : ''}
                                {item.infants > 0 ? `, ${item.infants} Infant` : ''}
                              </p>
                              {item.selectedSeats && item.selectedSeats.length > 0 && (
                                <p className="font-mono text-[11px] font-semibold text-[#D98254] mt-0.5">
                                  Seats: {item.selectedSeats.join(', ')}
                                </p>
                              )}
                            </td>
                            <td className="py-3 px-3 align-top text-right font-semibold whitespace-nowrap tabular-nums">
                              {formatPrice(item.breakdown.subtotal)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Traveller Manifest (Voucher) */}
              {!isInvoice && (
                <div>
                  <h4 className="font-serif text-base font-semibold text-[#153C35] mb-2">
                    Traveller Manifest
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {order.travellers.map((t, idx) => (
                      <div
                        key={t.id}
                        className="flex items-center justify-between px-3 py-2 rounded-lg border border-[#153C35]/12 bg-[#F7F5EF]/60"
                      >
                        <span>
                          {idx + 1}. <span className="font-medium">{t.fullName}</span> ({t.category}
                          )
                        </span>
                        <span className="text-[#202522]/75 font-mono text-[11px]">
                          {t.seatNumber ? `Seat ${t.seatNumber} · ` : ''}Age {t.age}
                        </span>
                      </div>
                    ))}
                  </div>
                  {order.specialRequests && (
                    <p className="text-xs text-[#202522]/75 mt-3">
                      <span className="font-semibold text-[#153C35]">Special Requests:</span>{' '}
                      {order.specialRequests}
                    </p>
                  )}
                </div>
              )}

              {/* Totals & GST Breakdown */}
              <div className="flex justify-end">
                <div className="w-full sm:w-80 space-y-1.5 text-xs bg-[#F7F5EF] rounded-xl p-4 border border-[#153C35]/12 tabular-nums">
                  <div className="flex justify-between">
                    <span>Package Subtotal</span>
                    <span>{formatPrice(order.subtotalInr)}</span>
                  </div>
                  {order.discountInr > 0 && (
                    <div className="flex justify-between text-emerald-700 font-medium">
                      <span>Coupon ({order.couponCode})</span>
                      <span>−{formatPrice(order.discountInr)}</span>
                    </div>
                  )}
                  {isInvoice && (
                    <>
                      <div className="flex justify-between text-[#202522]/70 pt-1 border-t border-[#153C35]/10">
                        <span>Taxable Value (excl. GST)</span>
                        <span>{formatPrice(order.taxableInr)}</span>
                      </div>
                      <div className="flex justify-between text-[#202522]/70">
                        <span>CGST @ 2.5%</span>
                        <span>{formatPrice(cgst)}</span>
                      </div>
                      <div className="flex justify-between text-[#202522]/70">
                        <span>SGST @ 2.5%</span>
                        <span>{formatPrice(sgst)}</span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between font-bold text-sm text-[#153C35] pt-1.5 border-t border-[#153C35]/20">
                    <span>Total (GST 5% incl.)</span>
                    <span>{formatPrice(order.totalInr)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-800 font-medium">
                    <span>Verified Amount Paid</span>
                    <span>{formatPrice(order.amountPaidInr)}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-[#D98254]">
                    <span>
                      Balance Due {order.balanceDueInr > 0 ? `(by ${order.balanceDueDate})` : ''}
                    </span>
                    <span>{formatPrice(order.balanceDueInr)}</span>
                  </div>
                </div>
              </div>
            </>
          )}

          <div className="border-t border-[#153C35]/15 pt-4 text-[11px] text-[#202522]/65 space-y-1">
            <p className="font-semibold text-[#153C35]">Cancellation &amp; Refund Policy:</p>
            <p>
              More than 7 days before departure: free cancellation (100% refund of verified paid
              amount). 3–7 days before departure: 50% refund. Less than 3 days before departure:
              non-refundable.
            </p>
            <p className="pt-1 italic">
              Academic MCA Website Project, illustrative prices. Demo store: no real payment is
              taken.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

interface CancelOrderModalProps {
  order: BookingOrder | null;
  mode?: 'cancel' | 'refund';
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
}

export function CancelOrderModal({
  order,
  mode = 'cancel',
  onClose,
  onConfirm,
}: CancelOrderModalProps) {
  const { formatPrice } = useStore();
  const [reason, setReason] = useState(
    mode === 'refund' ? 'Refund approved per cancellation policy' : 'Change of travel dates',
  );
  const [submitting, setSubmitting] = useState(false);

  if (!order) return null;

  const refund = calculateCancellationRefund(order.earliestDepartureDate, order.amountPaidInr);
  const totalSeats = order.items.reduce((s, i) => s + i.adults + i.children, 0);

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      await onConfirm(reason);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px] no-print"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'refund' ? 'Confirm refund' : 'Cancel booking confirmation'}
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#15221F] text-[#202522] dark:text-[#EEF1ED] shadow-2xl border border-[#153C35]/15 dark:border-white/15 overflow-hidden">
        <div className="px-5 py-4 bg-red-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" />
            <h3 className="font-serif text-lg font-semibold">
              {mode === 'refund'
                ? `Process Refund — ${order.orderNumber}`
                : `Cancel ${order.orderNumber}?`}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-sm">
          <div className="rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] p-4 border border-[#153C35]/12 dark:border-white/10 space-y-2 text-xs">
            <p className="font-semibold text-[#153C35] dark:text-[#D8C7A7]">
              Refund Policy Calculation
            </p>
            <div className="flex justify-between">
              <span>Earliest departure</span>
              <span className="font-medium">
                {formatDepartureDate(order.earliestDepartureDate)} ({refund.daysBeforeDeparture}{' '}
                days left)
              </span>
            </div>
            <div className="flex justify-between">
              <span>Verified amount paid</span>
              <span className="font-medium tabular-nums">{formatPrice(order.amountPaidInr)}</span>
            </div>
            <div className="flex justify-between">
              <span>Policy refund percentage</span>
              <span className="font-medium">{refund.refundPercent}%</span>
            </div>
            <div className="flex justify-between text-sm font-bold text-emerald-700 dark:text-emerald-400 pt-2 border-t border-[#153C35]/10 dark:border-white/10">
              <span>Refund Amount</span>
              <span className="tabular-nums">{formatPrice(refund.refundAmountInr)}</span>
            </div>
            <p className="text-[11px] text-[#202522]/65 dark:text-[#EEF1ED]/65 pt-1">
              {refund.tierLabel}.{' '}
              {order.status !== 'Cancelled' &&
                `Releases ${totalSeats} booked bus ${totalSeats === 1 ? 'seat' : 'seats'} back to coach inventory.`}
            </p>
          </div>

          {mode === 'cancel' && (
            <div>
              <label className="block text-xs font-medium mb-1">Reason for cancellation</label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#153C35]/20 dark:border-white/15 bg-[#F7F5EF] dark:bg-[#0E1715]"
              />
            </div>
          )}

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-lg border border-[#153C35]/20 dark:border-white/15 text-xs font-medium cursor-pointer"
            >
              Go Back
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleConfirm}
              className="flex-1 px-4 py-2.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer disabled:opacity-60"
            >
              {submitting
                ? 'Processing…'
                : mode === 'refund'
                  ? `Confirm Refund (${formatPrice(refund.refundAmountInr)})`
                  : 'Confirm Cancellation'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
