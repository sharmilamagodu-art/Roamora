import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Bus,
  Clock,
  CreditCard,
  MapPin,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  formatDepartureDate,
  getBalanceDueDate,
} from '../data/bookingEngine';
import { formatStopLabel } from '../data/busAndStops';
import type {
  PageRoute,
  PaymentMethod,
  PaymentMode,
  PaymentRecord,
  TravellerDetail,
} from '../types/roamora';
import { DemoPaymentModal } from '../components/DemoPaymentModal';

interface CheckoutPageProps {
  onNavigate: (page: PageRoute) => void;
}

function buildInitialTravellers(
  adults: number,
  children: number,
  infants: number,
): TravellerDetail[] {
  const list: TravellerDetail[] = [];
  for (let i = 0; i < adults; i++) {
    list.push({
      id: `adult-${i + 1}`,
      category: 'Adult',
      fullName: '',
      age: i === 0 ? '28' : '26',
    });
  }
  for (let i = 0; i < children; i++) {
    list.push({
      id: `child-${i + 1}`,
      category: 'Child (5-11)',
      fullName: '',
      age: '8',
    });
  }
  for (let i = 0; i < infants; i++) {
    list.push({
      id: `infant-${i + 1}`,
      category: 'Infant (<5)',
      fullName: '',
      age: '2',
    });
  }
  return list;
}

export function CheckoutPage({ onNavigate }: CheckoutPageProps) {
  const {
    user,
    userProfile,
    cart,
    appliedCouponCode,
    cartSubtotal,
    cartDiscount,
    cartTotal,
    cartGst,
    cartDeposit,
    cartBalance,
    activeHoldExpiresAt,
    startCheckoutHolds,
    releaseCheckoutHolds,
    placeOrder,
    allPackages,
    siteSettings,
    isAdmin,
    formatPrice,
    preferredPaymentMode,
    preferredPaymentMethod,
  } = useStore();

  const maxCounts = useMemo(() => {
    if (cart.length === 0) return { adults: 1, children: 0, infants: 0 };
    if (cart.length === 1) {
      return {
        adults: cart[0].adults,
        children: cart[0].children,
        infants: cart[0].infants,
      };
    }
    return {
      adults: Math.max(...cart.map((c) => c.adults)),
      children: Math.max(...cart.map((c) => c.children)),
      infants: Math.max(...cart.map((c) => c.infants)),
    };
  }, [cart]);

  const [contactName, setContactName] = useState(
    userProfile?.displayName || user?.displayName || '',
  );
  const [contactEmail, setContactEmail] = useState(
    user?.email || userProfile?.email || '',
  );
  const [contactPhone, setContactPhone] = useState(userProfile?.phone || '');
  const [pickupCity, setPickupCity] = useState(userProfile?.homeCity || 'Bengaluru');
  const [specialRequests, setSpecialRequests] = useState('');
  const [travellers, setTravellers] = useState<TravellerDetail[]>(() =>
    buildInitialTravellers(maxCounts.adults, maxCounts.children, maxCounts.infants),
  );
  const [paymentMode, setPaymentMode] = useState<PaymentMode>(preferredPaymentMode);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(preferredPaymentMethod);

  const [holdError, setHoldError] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);

  useEffect(() => {
    setTravellers((prev) => {
      const target = buildInitialTravellers(
        maxCounts.adults,
        maxCounts.children,
        maxCounts.infants,
      );
      return target.map((slot, idx) =>
        prev[idx] && prev[idx].category === slot.category
          ? { ...slot, fullName: prev[idx].fullName, age: prev[idx].age }
          : slot,
      );
    });
  }, [maxCounts.adults, maxCounts.children, maxCounts.infants]);

  useEffect(() => {
    if (cart.length === 0) return;
    let active = true;
    startCheckoutHolds(cart).then((res) => {
      if (active && !res.ok && res.error) setHoldError(res.error);
      else if (active) setHoldError('');
    });
    return () => {
      active = false;
    };
  }, [cart.length]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!activeHoldExpiresAt) {
      setSecondsLeft(0);
      return;
    }
    const update = () => {
      setSecondsLeft(Math.max(0, Math.floor((activeHoldExpiresAt - Date.now()) / 1000)));
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [activeHoldExpiresAt]);

  const earliestDate = useMemo(() => {
    if (cart.length === 0) return '';
    return [...cart.map((c) => c.departureDate)].sort()[0];
  }, [cart]);

  const amountDueNow = paymentMode === 'full' ? cartTotal : cartDeposit;

  const updateTraveller = (id: string, field: 'fullName' | 'age', value: string) => {
    setTravellers((prev) =>
      prev.map((t) => (t.id === id ? { ...t, [field]: value } : t)),
    );
  };

  const validateForm = (): string | null => {
    if (holdError) return holdError;
    if (contactName.trim().length < 2) return 'Please enter the primary contact name.';
    if (!contactEmail.includes('@') || contactEmail.trim().length < 5) {
      return 'Please enter a valid contact email address (used for vouchers & tracking).';
    }
    if (contactPhone.trim().length < 7) return 'Please enter a contact phone number.';
    if (pickupCity.trim().length < 2) return 'Please enter your pickup / boarding city.';
    for (let i = 0; i < travellers.length; i++) {
      const t = travellers[i];
      if (t.fullName.trim().length < 2) {
        return `Please enter the full name for Traveller ${i + 1} (${t.category}).`;
      }
      const ageNum = Number(t.age);
      if (!Number.isFinite(ageNum) || ageNum < 0 || ageNum > 110) {
        return `Please enter a valid age for ${t.fullName || `Traveller ${i + 1}`}.`;
      }
    }
    return null;
  };

  const handleContinueToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateForm();
    if (err) {
      setFormError(err);
      return;
    }
    setFormError('');
    setPayModalOpen(true);
  };

  const handlePaymentComplete = async (record: PaymentRecord) => {
    setPayModalOpen(false);
    setSubmitting(true);
    try {
      const res = await placeOrder({
        contactName,
        contactEmail,
        contactPhone,
        pickupCity,
        specialRequests,
        travellers,
        paymentMode,
        paymentMethod: record.method,
        paymentRecord: record,
      });
      if (!res.ok) {
        setFormError(res.error || 'Could not finalise booking.');
        return;
      }
      onNavigate('order-confirmation');
    } finally {
      setSubmitting(false);
    }
  };

  if (isAdmin) {
    return (
      <div className="max-w-3xl mx-auto px-5 py-24 text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-[#D98254]/15 mx-auto flex items-center justify-center">
          <ShieldAlert className="w-7 h-7 text-[#D98254]" aria-hidden="true" />
        </div>
        <h1 className="font-serif text-3xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
          Admin View-Only Mode — Checkout Disabled
        </h1>
        <p className="text-sm text-[#202522]/75 dark:text-[#EEF1ED]/75 max-w-lg mx-auto leading-relaxed">
          Signed-in Admin accounts are restricted to monitoring bookings, coach manifests, and
          catalog management. Purchasing or booking travel packages is disabled for Admins.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="px-5 py-2.5 rounded-lg bg-[#D98254] text-white text-sm font-semibold cursor-pointer"
          >
            Open Admin Console
          </button>
          <button
            type="button"
            onClick={() => onNavigate('destinations')}
            className="px-5 py-2.5 rounded-lg border border-[#153C35]/25 dark:border-white/20 text-sm font-medium text-[#153C35] dark:text-[#EEF1ED] cursor-pointer"
          >
            View Destinations
          </button>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-5 py-24 text-center space-y-4">
        <h1 className="font-serif text-3xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
          Nothing to check out yet
        </h1>
        <p className="text-sm text-[#202522]/70 dark:text-[#EEF1ED]/70">
          Add a travel package to your cart first to hold seats and proceed to checkout.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('packages')}
          className="px-5 py-2.5 rounded-lg bg-[#D98254] text-white text-sm font-semibold cursor-pointer"
        >
          Browse {allPackages.length} Packages
        </button>
      </div>
    );
  }

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  return (
    <div className="pb-24">
      <section className="bg-[#153C35] text-[#F7F5EF] py-10 sm:py-14">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-[#D8C7A7]">
              Demo Checkout · No Real Payment Taken
            </p>
            <h1 className="text-3xl sm:text-4xl font-semibold text-white mt-1">
              Traveller Details &amp; Payment
            </h1>
            <p className="text-xs sm:text-sm text-[#F7F5EF]/80 mt-1">
              No delivery address required — printable receipts, vouchers &amp; GST invoices are
              issued immediately.
            </p>
          </div>
          {secondsLeft > 0 && (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 border border-white/20 text-xs">
              <Clock className="w-4 h-4 text-[#D8C7A7]" />
              <span>
                Seats held for{' '}
                <strong className="font-mono tabular-nums text-white">
                  {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
                </strong>
              </span>
            </div>
          )}
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-8">
        {holdError && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-500/40 text-sm text-red-800 dark:text-red-200 flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{holdError}</span>
          </div>
        )}

        <form
          onSubmit={handleContinueToPayment}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
        >
          <div className="lg:col-span-8 space-y-6">
            {/* 1. Contact & Pickup (NO delivery address) */}
            <section className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-2xl p-6 space-y-4">
              <h2 className="font-serif text-xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                1. Contact Details &amp; Pickup City
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <label className="space-y-1 block">
                  <span className="text-xs font-medium">Primary Contact Name *</span>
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
                  <span className="text-xs font-medium">
                    Email Address (for voucher &amp; tracking) *
                  </span>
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
                <label className="space-y-1 block">
                  <span className="text-xs font-medium">Pickup / Boarding City *</span>
                  <input
                    type="text"
                    required
                    value={pickupCity}
                    onChange={(e) => setPickupCity(e.target.value)}
                    placeholder="e.g. Bengaluru, Mumbai, Delhi"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/20 dark:border-white/15"
                  />
                </label>
              </div>
              <label className="space-y-1 block text-sm">
                <span className="text-xs font-medium">Special Requests (optional)</span>
                <textarea
                  rows={2}
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  placeholder="Room preference, early check-in, dietary allergies, accessibility notes…"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/20 dark:border-white/15"
                />
              </label>
            </section>

            {/* 2. Travellers */}
            <section className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-serif text-xl font-semibold text-[#153C35] dark:text-[#D8C7A7] flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#D98254]" />
                  2. Traveller Names &amp; Ages
                </h2>
                <span className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60">
                  {travellers.length} {travellers.length === 1 ? 'traveller' : 'travellers'}
                </span>
              </div>
              <div className="space-y-3">
                {travellers.map((t, idx) => (
                  <div
                    key={t.id}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center p-3 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/10 dark:border-white/10"
                  >
                    <div className="sm:col-span-3 text-xs">
                      <p className="font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                        Traveller {idx + 1}
                      </p>
                      <p className="text-[11px] text-[#202522]/65 dark:text-[#EEF1ED]/65">
                        {t.category}
                      </p>
                    </div>
                    <div className="sm:col-span-6">
                      <input
                        type="text"
                        required
                        value={t.fullName}
                        onChange={(e) => updateTraveller(t.id, 'fullName', e.target.value)}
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
                        value={t.age}
                        onChange={(e) => updateTraveller(t.id, 'age', e.target.value)}
                        placeholder="Age"
                        className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#15221F] border border-[#153C35]/20 dark:border-white/15"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* 3. Payment Schedule & 3 Methods */}
            <section className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                  3. Payment Schedule &amp; Method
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
                    {formatPrice(cartDeposit)}
                  </p>
                  <p className="text-[11px] text-[#202522]/65 dark:text-[#EEF1ED]/65 mt-1">
                    Pay remaining {formatPrice(cartBalance)} by{' '}
                    {earliestDate ? getBalanceDueDate(earliestDate) : '7 days before trip'}.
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
                    {formatPrice(cartTotal)}
                  </p>
                  <p className="text-[11px] text-[#202522]/65 dark:text-[#EEF1ED]/65 mt-1">
                    Zero balance remaining. Includes 5% GST.
                  </p>
                </button>
              </div>

              <div className="space-y-3 pt-1">
                {[
                  {
                    id: 'upi-qr' as const,
                    title: 'Pay by UPI (QR)',
                    Icon: QrCode,
                    desc: `Shows a sample UPI QR code, placeholder UPI ID ${siteSettings.upiId}, exact amount with Copy button, and 12-digit UPI reference ID submission. Status becomes "Payment submitted: awaiting verification".`,
                  },
                  {
                    id: 'bank-transfer' as const,
                    title: 'Pay by bank transfer',
                    Icon: Building2,
                    desc: 'Displays placeholder DEMO bank details with exact amount Copy button and UTR/reference ID submission. Status becomes "Payment submitted: awaiting verification".',
                  },
                  {
                    id: 'demo-card' as const,
                    title: 'Demo card payment',
                    Icon: CreditCard,
                    desc: 'Browser-validated card form (Luhn check, expiry, CVV) with test cards (4111 1111 1111 1111 succeeds, 4000 0000 0000 0002 declined) and simulated OTP (123456). Keeps only card brand & last 4 digits.',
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
                      name="paymentMethod"
                      checked={paymentMethod === id}
                      onChange={() => setPaymentMethod(id)}
                      className="mt-1 accent-[#153C35]"
                    />
                    <div className="space-y-1 text-xs">
                      <p className="font-semibold text-sm text-[#153C35] dark:text-[#F7F5EF] flex items-center gap-1.5">
                        <Icon className="w-4 h-4 text-[#D98254]" />
                        {title}
                      </p>
                      <p className="text-[#202522]/75 dark:text-[#EEF1ED]/75 leading-relaxed">
                        {desc}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            </section>
          </div>

          {/* Right Summary */}
          <aside className="lg:col-span-4 bg-white dark:bg-[#15221F] border border-[#153C35]/15 dark:border-white/12 rounded-2xl p-6 space-y-4 sticky top-24">
            <h2 className="font-serif text-xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
              Booking Summary
            </h2>

            <div className="space-y-3 divide-y divide-[#153C35]/10 dark:divide-white/10 text-xs">
              {cart.map((item) => (
                <div key={item.id} className="pt-3 first:pt-0 space-y-1">
                  <p className="font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                    {item.packageTitle}
                  </p>
                  <p className="text-[#202522]/70 dark:text-[#EEF1ED]/70">
                    {formatDepartureDate(item.departureDate)} · {item.durationLabel}
                  </p>
                  <div className="flex justify-between">
                    <span>
                      {item.adults}A{item.children > 0 ? ` · ${item.children}C` : ''}
                      {item.infants > 0 ? ` · ${item.infants}I` : ''} ·{' '}
                      {item.hotelTier.replace('-style', '')}
                    </span>
                    <span className="font-semibold tabular-nums">
                      {formatPrice(item.breakdown.subtotal)}
                    </span>
                  </div>
                  {(item.selectedSeats?.length || item.pickupStop) && (
                    <div className="pt-1 space-y-0.5 text-[11px] text-[#202522]/75 dark:text-[#EEF1ED]/75">
                      {item.selectedSeats && item.selectedSeats.length > 0 && (
                        <p className="inline-flex items-center gap-1 tabular-nums">
                          <Bus className="w-3 h-3 text-[#D98254]" />
                          Coach {item.coachCode} · Seats: <strong>{item.selectedSeats.join(', ')}</strong>
                        </p>
                      )}
                      {item.pickupStop && (
                        <p className="flex items-start gap-1">
                          <MapPin className="w-3 h-3 text-[#D98254] shrink-0 mt-0.5" />
                          <span>
                            Boarding: {formatStopLabel(item.pickupStop, 'pickup')}
                          </span>
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="space-y-1.5 text-xs border-t border-[#153C35]/12 dark:border-white/12 pt-3">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatPrice(cartSubtotal)}</span>
              </div>
              {cartDiscount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-medium">
                  <span>Coupon ({appliedCouponCode})</span>
                  <span className="tabular-nums">−{formatPrice(cartDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#202522]/60 dark:text-[#EEF1ED]/60">
                <span>Includes GST (5%)</span>
                <span className="tabular-nums">{formatPrice(cartGst)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-[#153C35] dark:text-[#F7F5EF] pt-2 border-t border-[#153C35]/12 dark:border-white/12">
                <span>Order Total</span>
                <span className="tabular-nums">{formatPrice(cartTotal)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-[#D98254] pt-1">
                <span>
                  {paymentMode === 'full'
                    ? 'Due Now (100%)'
                    : `Due Now (${siteSettings.depositPercent}% Deposit)`}
                </span>
                <span className="tabular-nums">{formatPrice(amountDueNow)}</span>
              </div>
            </div>

            {formError && (
              <p className="text-xs text-red-600 dark:text-red-400 font-medium bg-red-50 dark:bg-red-950/30 p-3 rounded-lg border border-red-200 dark:border-red-500/30">
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || Boolean(holdError)}
              className="w-full py-3 px-4 rounded-lg bg-[#D98254] text-white text-sm font-semibold hover:bg-[#C57044] disabled:opacity-50 cursor-pointer"
            >
              {submitting
                ? 'Saving booking…'
                : paymentMethod === 'upi-qr'
                  ? `Pay by UPI QR (${formatPrice(amountDueNow)})`
                  : paymentMethod === 'bank-transfer'
                    ? `Pay by Bank Transfer (${formatPrice(amountDueNow)})`
                    : `Pay by Demo Card (${formatPrice(amountDueNow)})`}
            </button>

            <button
              type="button"
              onClick={async () => {
                await releaseCheckoutHolds();
                onNavigate('cart');
              }}
              className="w-full text-center text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65 hover:underline cursor-pointer"
            >
              ← Back to Cart &amp; Release Hold
            </button>

            <div className="flex items-start gap-2 text-[11px] text-[#202522]/65 dark:text-[#EEF1ED]/65 pt-2 border-t border-[#153C35]/10 dark:border-white/10">
              <ShieldCheck className="w-4 h-4 text-[#153C35] dark:text-[#D8C7A7] shrink-0 mt-0.5" />
              <span>
                Free cancellation (&gt;7 days before departure), 50% refund (3–7 days),
                non-refundable (&lt;3 days). Academic MCA Website Project, illustrative prices.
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
        amountInr={amountDueNow}
        totalOrderInr={cartTotal}
        previouslyPaidInr={0}
        label={
          paymentMode === 'full'
            ? 'Full Payment (100%)'
            : `Booking Deposit (${siteSettings.depositPercent}%)`
        }
        onClose={() => setPayModalOpen(false)}
        onComplete={handlePaymentComplete}
      />
    </div>
  );
}
