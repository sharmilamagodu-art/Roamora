import { useState } from 'react';
import {
  ArrowRight,
  Bus,
  Calendar,
  MapPin,
  ShieldAlert,
  ShoppingBag,
  Tag,
  Trash2,
  Users,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  BOOKING_ADD_ONS,
  MEAL_PLAN_OPTIONS,
  formatDepartureDate,
} from '../data/bookingEngine';
import { formatStopLabel } from '../data/busAndStops';
import type { PageRoute } from '../types/roamora';

interface CartPageProps {
  onNavigate: (page: PageRoute) => void;
}

export function CartPage({ onNavigate }: CartPageProps) {
  const {
    cart,
    removeFromCart,
    clearCart,
    coupons,
    appliedCouponCode,
    couponFeedback,
    applyCoupon,
    removeCoupon,
    cartSubtotal,
    cartDiscount,
    cartTotal,
    cartTaxable,
    cartGst,
    cartDeposit,
    cartBalance,
    formatPrice,
    isAdmin,
  } = useStore();

  const [codeInput, setCodeInput] = useState(appliedCouponCode);

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    applyCoupon(codeInput);
  };

  const activeCoupons = coupons.filter((c) => c.active);

  return (
    <div className="pb-24">
      <section className="bg-[#153C35] text-[#F7F5EF] py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-widest text-[#D8C7A7]">
              ROAMORA Booking Cart
            </p>
            <h1 className="text-3xl sm:text-4xl font-semibold text-white">
              Your Selected Travel Packages
            </h1>
            <p className="text-sm text-[#F7F5EF]/80">
              Review departure dates, traveller counts, hotel tiers, and apply one coupon code per cart.
            </p>
          </div>
          {cart.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="text-xs text-[#F7F5EF]/80 hover:text-white underline underline-offset-4 cursor-pointer"
            >
              Clear cart
            </button>
          )}
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-10">
        {cart.length === 0 ? (
          <div className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-2xl p-12 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#153C35]/10 dark:bg-white/10 mx-auto flex items-center justify-center">
              <ShoppingBag className="w-7 h-7 text-[#153C35] dark:text-[#D8C7A7]" />
            </div>
            <h2 className="font-serif text-2xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
              Your trip cart is empty
            </h2>
            <p className="text-sm text-[#202522]/70 dark:text-[#EEF1ED]/70 max-w-md mx-auto">
              Choose from 30 curated local, national, and international destinations with Friday
              departures and transparent 5% GST-included pricing.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('packages')}
                className="px-5 py-2.5 rounded-lg bg-[#D98254] text-white text-sm font-semibold hover:bg-[#C57044] cursor-pointer"
              >
                Explore Packages
              </button>
              <button
                type="button"
                onClick={() => onNavigate('track-order')}
                className="px-5 py-2.5 rounded-lg border border-[#153C35]/25 dark:border-white/20 text-sm font-medium text-[#153C35] dark:text-[#EEF1ED] cursor-pointer"
              >
                Track Existing Order
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Items */}
            <div className="lg:col-span-8 space-y-4">
              {cart.map((item) => {
                const mealLabel =
                  MEAL_PLAN_OPTIONS.find((m) => m.id === item.mealPlan)?.label ??
                  'Breakfast only (included)';
                const addOnNames = item.addOns
                  .map((id) => BOOKING_ADD_ONS.find((a) => a.id === id)?.name)
                  .filter(Boolean);
                return (
                  <article
                    key={item.id}
                    className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-2xl overflow-hidden flex flex-col sm:flex-row"
                  >
                    <img
                      src={item.image}
                      alt={item.destinationName}
                      className="w-full sm:w-52 h-44 sm:h-auto object-cover shrink-0"
                    />
                    <div className="flex-1 p-5 flex flex-col justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs text-[#D98254] font-medium">
                              {item.region} · {item.stateOrCountry} · {item.durationLabel}
                            </p>
                            <h2 className="font-serif text-xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                              {item.packageTitle}
                            </h2>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.id)}
                            aria-label={`Remove ${item.packageTitle}`}
                            className="p-2 rounded-lg text-[#202522]/55 dark:text-[#EEF1ED]/55 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[#202522]/80 dark:text-[#EEF1ED]/80">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-[#D98254]" />
                            {formatDepartureDate(item.departureDate)}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-[#D98254]" />
                            {item.adults} Adult{item.adults > 1 ? 's' : ''}
                            {item.children > 0 ? `, ${item.children} Child (5–11)` : ''}
                            {item.infants > 0 ? `, ${item.infants} Infant (<5, free)` : ''}
                          </span>
                        </div>

                        <div className="text-xs text-[#202522]/70 dark:text-[#EEF1ED]/70 space-y-0.5 pt-1">
                          <p>
                            <strong className="text-[#153C35] dark:text-[#D8C7A7]">Stay:</strong>{' '}
                            {item.hotelTier.replace('-style', '')} — {item.hotelOption}
                          </p>
                          <p>
                            <strong className="text-[#153C35] dark:text-[#D8C7A7]">Meals:</strong>{' '}
                            {mealLabel} · {item.foodPreference}
                            {item.allergies ? ` (${item.allergies})` : ''}
                          </p>
                          {(item.coachType || item.selectedSeats?.length) && (
                            <p className="flex items-start gap-1.5">
                              <Bus className="w-3.5 h-3.5 text-[#D98254] shrink-0 mt-0.5" />
                              <span>
                                <strong className="text-[#153C35] dark:text-[#D8C7A7]">Bus &amp; Seats:</strong>{' '}
                                {item.coachType ?? 'AC Tourist Coach'} ({item.coachCode ?? 'ROAM'}) ·{' '}
                                <strong className="tabular-nums">
                                  {item.selectedSeats?.join(', ') || 'Auto-assigned'}
                                </strong>
                              </span>
                            </p>
                          )}
                          {(item.pickupStop || item.dropStop) && (
                            <p className="flex items-start gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-[#D98254] shrink-0 mt-0.5" />
                              <span>
                                <strong className="text-[#153C35] dark:text-[#D8C7A7]">Pickup:</strong>{' '}
                                {formatStopLabel(item.pickupStop, 'pickup')} ·{' '}
                                <strong className="text-[#153C35] dark:text-[#D8C7A7]">Drop:</strong>{' '}
                                {formatStopLabel(item.dropStop, 'drop')}
                              </span>
                            </p>
                          )}
                          {item.amenities && item.amenities.length > 0 && (
                            <p>
                              <strong className="text-[#153C35] dark:text-[#D8C7A7]">Amenities:</strong>{' '}
                              {item.amenities.slice(0, 4).join(' · ')}
                            </p>
                          )}
                          {addOnNames.length > 0 && (
                            <p>
                              <strong className="text-[#153C35] dark:text-[#D8C7A7]">
                                Add-ons:
                              </strong>{' '}
                              {addOnNames.join(', ')}
                            </p>
                          )}
                          {item.breakdown.hasOddAdults && (
                            <p className="text-[11px] text-[#202522]/60 dark:text-[#EEF1ED]/60">
                              Includes single-room supplement ({formatPrice(item.breakdown.singleRoomSupplementTotal)}) for odd adult count.
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[#153C35]/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-[#202522]/65 dark:text-[#EEF1ED]/65 tabular-nums">
                          GST 5% incl. ({formatPrice(item.breakdown.gstAmount)}) · 20% deposit:{' '}
                          <strong className="text-[#D98254]">
                            {formatPrice(item.breakdown.depositAmount)}
                          </strong>
                        </span>
                        <span className="font-display text-xl font-bold text-[#153C35] dark:text-[#D8C7A7] tabular-nums">
                          {formatPrice(item.breakdown.subtotal)}
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}

              {/* Available Coupon Chips */}
              <div className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-2xl p-5 space-y-3">
                <p className="text-xs font-semibold text-[#153C35] dark:text-[#D8C7A7] flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#D98254]" />
                  Available Demo Coupon Codes (one per cart — click to apply)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                  {activeCoupons.map((c) => {
                    const isApplied = appliedCouponCode === c.code;
                    return (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => {
                          setCodeInput(c.code);
                          applyCoupon(c.code);
                        }}
                        className={`text-left p-3 rounded-xl border text-xs transition-colors cursor-pointer ${
                          isApplied
                            ? 'border-[#D98254] bg-[#D98254]/10'
                            : 'border-[#153C35]/12 dark:border-white/12 bg-[#F7F5EF] dark:bg-[#0E1715] hover:border-[#D98254]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-bold text-[#153C35] dark:text-[#D8C7A7]">
                            {c.code}
                          </span>
                          {isApplied && (
                            <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                              Applied
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#202522]/75 dark:text-[#EEF1ED]/75 mt-1">
                          {c.label}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Order Summary */}
            <aside className="lg:col-span-4 bg-white dark:bg-[#15221F] border border-[#153C35]/15 dark:border-white/12 rounded-2xl p-6 space-y-5 sticky top-24">
              <h2 className="font-serif text-xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                Price Summary
              </h2>

              <form onSubmit={handleApply} className="space-y-2">
                <label className="text-xs font-medium block">Apply Coupon Code</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                    placeholder="Enter code"
                    className="flex-1 px-3 py-2 text-xs font-mono uppercase rounded-lg border border-[#153C35]/20 dark:border-white/15 bg-[#F7F5EF] dark:bg-[#0E1715]"
                  />
                  {appliedCouponCode ? (
                    <button
                      type="button"
                      onClick={() => {
                        removeCoupon();
                        setCodeInput('');
                      }}
                      className="px-3 py-2 text-xs font-medium rounded-lg border border-red-300 dark:border-red-500/40 text-red-700 dark:text-red-300 cursor-pointer"
                    >
                      Remove
                    </button>
                  ) : (
                    <button
                      type="submit"
                      className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#153C35] text-white hover:bg-[#0F2C27] cursor-pointer"
                    >
                      Apply
                    </button>
                  )}
                </div>
                {couponFeedback && (
                  <p
                    className={`text-[11px] ${
                      couponFeedback.valid
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {couponFeedback.message}
                  </p>
                )}
              </form>

              <div className="space-y-2 text-sm border-t border-[#153C35]/10 dark:border-white/10 pt-4">
                <div className="flex justify-between">
                  <span className="text-[#202522]/75 dark:text-[#EEF1ED]/75">Subtotal</span>
                  <span className="tabular-nums font-medium">{formatPrice(cartSubtotal)}</span>
                </div>
                {cartDiscount > 0 && (
                  <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-medium">
                    <span>Discount ({appliedCouponCode})</span>
                    <span className="tabular-nums">−{formatPrice(cartDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60">
                  <span>Taxable value</span>
                  <span className="tabular-nums">{formatPrice(cartTaxable)}</span>
                </div>
                <div className="flex justify-between text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60">
                  <span>GST 5% (included)</span>
                  <span className="tabular-nums">{formatPrice(cartGst)}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-[#153C35] dark:text-[#F7F5EF] pt-3 border-t border-[#153C35]/15 dark:border-white/15">
                  <span>Total Payable</span>
                  <span className="tabular-nums">{formatPrice(cartTotal)}</span>
                </div>
              </div>

              <div className="rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] p-4 border border-[#153C35]/10 dark:border-white/10 space-y-1.5 text-xs">
                <div className="flex justify-between font-semibold text-[#D98254]">
                  <span>20% Deposit now</span>
                  <span className="tabular-nums">{formatPrice(cartDeposit)}</span>
                </div>
                <div className="flex justify-between text-[#202522]/70 dark:text-[#EEF1ED]/70">
                  <span>80% Balance later (due 7 days pre-trip)</span>
                  <span className="tabular-nums">{formatPrice(cartBalance)}</span>
                </div>
              </div>

              {isAdmin ? (
                <div className="p-3.5 rounded-xl bg-[#D98254]/12 border border-[#D98254]/45 text-xs text-[#153C35] dark:text-[#EEF1ED] flex items-start gap-2.5">
                  <ShieldAlert className="w-4 h-4 text-[#D98254] shrink-0 mt-0.5" />
                  <span>
                    <strong>Admin View-Only Mode:</strong> Checkout and booking are disabled for Admin accounts.
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate('checkout')}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#D98254] text-white text-sm font-semibold hover:bg-[#C57044] cursor-pointer"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={() => onNavigate('packages')}
                className="w-full text-center text-xs text-[#153C35] dark:text-[#D8C7A7] hover:underline cursor-pointer"
              >
                Continue browsing packages
              </button>

              <p className="text-[11px] text-center text-[#202522]/55 dark:text-[#EEF1ED]/55">
                Academic MCA Website Project, illustrative prices
              </p>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
