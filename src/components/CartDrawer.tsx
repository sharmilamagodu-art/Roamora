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
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  MEAL_PLAN_OPTIONS,
  formatDepartureDate,
} from '../data/bookingEngine';
import { formatStopLabel } from '../data/busAndStops';
import type { PageRoute } from '../types/roamora';

interface CartDrawerProps {
  onNavigate: (page: PageRoute) => void;
}

export function CartDrawer({ onNavigate }: CartDrawerProps) {
  const {
    cart,
    cartOpen,
    setCartOpen,
    removeFromCart,
    appliedCouponCode,
    couponFeedback,
    applyCoupon,
    removeCoupon,
    cartSubtotal,
    cartDiscount,
    cartTotal,
    cartGst,
    cartDeposit,
    cartBalance,
    formatPrice,
    isAdmin,
  } = useStore();

  const [codeInput, setCodeInput] = useState(appliedCouponCode);

  if (!cartOpen) return null;

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    applyCoupon(codeInput);
  };

  const goTo = (page: PageRoute) => {
    setCartOpen(false);
    onNavigate(page);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end no-print"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart drawer"
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
        onClick={() => setCartOpen(false)}
        aria-hidden="true"
      />

      <aside className="relative z-10 w-full max-w-md bg-[#F7F5EF] dark:bg-[#111D1A] text-[#202522] dark:text-[#EEF1ED] h-full flex flex-col shadow-2xl border-l border-[#153C35]/15 dark:border-white/10">
        <div className="px-5 py-4 bg-[#153C35] dark:bg-[#091210] text-[#F7F5EF] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#D8C7A7]" />
            <div>
              <h2 className="font-serif text-lg font-semibold leading-tight">Your Trip Cart</h2>
              <p className="text-xs text-[#F7F5EF]/75">
                {cart.length} {cart.length === 1 ? 'package' : 'packages'} selected
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close cart"
            className="p-2 rounded-lg text-[#F7F5EF]/80 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {cart.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#153C35]/10 dark:bg-white/10 mx-auto flex items-center justify-center">
                <ShoppingBag className="w-7 h-7 text-[#153C35] dark:text-[#D8C7A7]" />
              </div>
              <div>
                <p className="font-serif text-xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                  Your cart is empty
                </p>
                <p className="text-sm text-[#202522]/70 dark:text-[#EEF1ED]/70 mt-1 max-w-xs mx-auto">
                  Explore our 30 curated hidden-gem packages, pick a Friday departure, and add your trip here.
                </p>
              </div>
              <button
                type="button"
                onClick={() => goTo('packages')}
                className="px-5 py-2.5 rounded-lg bg-[#153C35] dark:bg-[#D98254] text-white text-sm font-medium hover:opacity-95 cursor-pointer"
              >
                Browse Packages
              </button>
            </div>
          ) : (
            cart.map((item) => {
              const mealLabel =
                MEAL_PLAN_OPTIONS.find((m) => m.id === item.mealPlan)?.shortLabel ??
                'Breakfast Only';
              return (
                <div
                  key={item.id}
                  className="bg-white dark:bg-[#172622] rounded-xl border border-[#153C35]/12 dark:border-white/10 overflow-hidden shadow-sm"
                >
                  <div className="flex gap-3 p-3.5">
                    <img
                      src={item.image}
                      alt={item.destinationName}
                      className="w-20 h-20 rounded-lg object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-serif font-semibold text-sm text-[#153C35] dark:text-[#F7F5EF] leading-snug line-clamp-2">
                          {item.packageTitle}
                        </h3>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          aria-label={`Remove ${item.packageTitle}`}
                          className="p-1 text-[#202522]/50 dark:text-[#EEF1ED]/50 hover:text-red-600 dark:hover:text-red-400 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65 mt-0.5">
                        {item.durationLabel} · {item.hotelTier.replace('-style', '')}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[#202522]/75 dark:text-[#EEF1ED]/75">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-[#D98254]" />
                          {formatDepartureDate(item.departureDate)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3 h-3 text-[#D98254]" />
                          {item.adults}A{item.children > 0 ? ` · ${item.children}C` : ''}
                          {item.infants > 0 ? ` · ${item.infants}I` : ''}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#202522]/60 dark:text-[#EEF1ED]/60 mt-1 truncate">
                        {mealLabel} · {item.foodPreference}
                      </p>
                      {(item.selectedSeats?.length || item.pickupStop) && (
                        <div className="mt-1 space-y-0.5 text-[10px] text-[#153C35] dark:text-[#D8C7A7]">
                          {item.selectedSeats && item.selectedSeats.length > 0 && (
                            <p className="inline-flex items-center gap-1 tabular-nums">
                              <Bus className="w-3 h-3 text-[#D98254] shrink-0" />
                              Seats: <strong>{item.selectedSeats.join(', ')}</strong>
                              {item.coachCode ? ` (${item.coachCode})` : ''}
                            </p>
                          )}
                          {item.pickupStop && (
                            <p className="flex items-start gap-1 truncate">
                              <MapPin className="w-3 h-3 text-[#D98254] shrink-0 mt-0.5" />
                              <span className="truncate">{formatStopLabel(item.pickupStop, 'pickup')}</span>
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="px-3.5 py-2 bg-[#F7F5EF]/70 dark:bg-[#111D1A]/60 border-t border-[#153C35]/10 dark:border-white/10 flex items-center justify-between text-xs">
                    <span className="text-[#202522]/65 dark:text-[#EEF1ED]/65 tabular-nums">
                      20% deposit: {formatPrice(item.breakdown.depositAmount)}
                    </span>
                    <span className="font-semibold text-[#153C35] dark:text-[#D8C7A7] tabular-nums">
                      {formatPrice(item.breakdown.subtotal)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-[#153C35]/15 dark:border-white/10 bg-white dark:bg-[#15221F] px-5 py-4 space-y-3.5">
            <form onSubmit={handleApply} className="space-y-1.5">
              <label className="text-xs font-medium text-[#202522]/80 dark:text-[#EEF1ED]/80 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-[#D98254]" />
                Coupon Code (one per cart)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  placeholder="e.g. DEMO10, HIDDEN15"
                  className="flex-1 px-3 py-2 text-xs rounded-lg border border-[#153C35]/20 dark:border-white/15 bg-[#F7F5EF] dark:bg-[#0E1715] uppercase tracking-wider"
                />
                {appliedCouponCode ? (
                  <button
                    type="button"
                    onClick={() => {
                      removeCoupon();
                      setCodeInput('');
                    }}
                    className="px-3 py-2 text-xs font-medium rounded-lg border border-red-300 dark:border-red-500/40 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                  >
                    Remove
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="px-3.5 py-2 text-xs font-medium rounded-lg bg-[#153C35] dark:bg-[#244E45] text-white hover:opacity-95 cursor-pointer"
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

            <div className="space-y-1.5 text-xs border-t border-[#153C35]/10 dark:border-white/10 pt-3">
              <div className="flex justify-between text-[#202522]/75 dark:text-[#EEF1ED]/75">
                <span>Subtotal (GST 5% included)</span>
                <span className="tabular-nums">{formatPrice(cartSubtotal)}</span>
              </div>
              {cartDiscount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-medium">
                  <span>Discount ({appliedCouponCode})</span>
                  <span className="tabular-nums">−{formatPrice(cartDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#202522]/60 dark:text-[#EEF1ED]/60 text-[11px]">
                <span>Includes GST (5%)</span>
                <span className="tabular-nums">{formatPrice(cartGst)}</span>
              </div>
              <div className="flex justify-between text-sm font-semibold text-[#153C35] dark:text-[#F7F5EF] pt-1 border-t border-[#153C35]/10 dark:border-white/10">
                <span>Total Payable</span>
                <span className="tabular-nums">{formatPrice(cartTotal)}</span>
              </div>
              <div className="flex justify-between text-[11px] text-[#202522]/75 dark:text-[#EEF1ED]/75">
                <span>20% Deposit option now</span>
                <span className="font-medium text-[#D98254] tabular-nums">{formatPrice(cartDeposit)}</span>
              </div>
              <div className="flex justify-between text-[11px] text-[#202522]/60 dark:text-[#EEF1ED]/60">
                <span>Balance due 7 days pre-departure</span>
                <span className="tabular-nums">{formatPrice(cartBalance)}</span>
              </div>
            </div>

            {isAdmin ? (
              <div className="p-2.5 rounded-lg bg-[#D98254]/12 border border-[#D98254]/40 text-[11px] text-[#153C35] dark:text-[#EEF1ED] flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[#D98254] shrink-0" />
                <span>Admin View-Only: checkout is disabled.</span>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => goTo('cart')}
                  className="px-3.5 py-2.5 rounded-lg border border-[#153C35]/25 dark:border-white/20 text-xs font-medium text-[#153C35] dark:text-[#EEF1ED] hover:bg-[#F7F5EF] dark:hover:bg-white/5 cursor-pointer"
                >
                  View Cart
                </button>
                <button
                  type="button"
                  onClick={() => goTo('checkout')}
                  className="px-3.5 py-2.5 rounded-lg bg-[#D98254] text-white text-xs font-semibold hover:bg-[#C57044] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Checkout</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <p className="text-[10px] text-center text-[#202522]/55 dark:text-[#EEF1ED]/55">
              Academic MCA Website Project, illustrative prices
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}
