import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  Calendar,
  CheckCircle2,
  CreditCard,
  FileText,
  Heart,
  LogIn,
  LogOut,
  Package,
  Phone,
  Printer,
  Receipt,
  Trash2,
  User,
} from 'lucide-react';
import { getDestinationEnrichment } from '../data/hiddenGemsAndRoutes';
import { formatDepartureDate } from '../data/bookingEngine';
import { formatStopLabel } from '../data/busAndStops';
import { parseCurrencyCode } from '../lib/currency';
import { useStore } from '../context/StoreContext';
import type {
  BookingOrder,
  PageRoute,
  PaymentRecord,
  SavedEnquiry,
  SavedItinerary,
} from '../types/roamora';
import { ResilientImage } from '../components/ResilientImage';
import { DemoPaymentModal } from '../components/DemoPaymentModal';
import {
  CancelOrderModal,
  OrderDocumentModal,
} from '../components/OrderDocumentModal';

interface AccountPageProps {
  favourites: string[];
  onToggleFavourite: (id: string) => void;
  onSelectDestination: (id: string) => void;
  onNavigate: (page: PageRoute) => void;
}

const ITINERARY_KEY = 'roamora_itineraries_v1';
const ENQUIRY_KEY = 'roamora_enquiries_v1';

export function AccountPage({
  favourites,
  onToggleFavourite,
  onSelectDestination,
  onNavigate,
}: AccountPageProps) {
  const {
    user,
    isAdmin,
    userProfile,
    updateUserProfile,
    signInGoogle,
    signInEmail,
    signUpEmail,
    signOutUser,
    orders,
    payOrderBalance,
    cancelOrder,
    allDestinations,
    formatPrice,
    setCurrency: setGlobalCurrency,
  } = useStore();

  const [tab, setTab] = useState<'profile' | 'orders' | 'trips' | 'wishlist'>('orders');
  const [itineraries, setItineraries] = useState<SavedItinerary[]>([]);
  const [enquiries, setEnquiries] = useState<SavedEnquiry[]>([]);

  // Auth state
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPass, setAuthPass] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  // Profile & contact form state
  const [displayName, setDisplayName] = useState(userProfile?.displayName ?? '');
  const [contactEmail, setContactEmail] = useState(user?.email ?? userProfile?.email ?? '');
  const [phone, setPhone] = useState(userProfile?.phone ?? '');
  const [emergencyContact, setEmergencyContact] = useState(
    userProfile?.emergencyContact ?? '',
  );
  const [homeCity, setHomeCity] = useState(userProfile?.homeCity ?? 'Bengaluru');
  const [dietPreference, setDietPreference] = useState(
    userProfile?.dietPreference ?? 'Flexible (Veg & Non-Veg)',
  );
  const [currency, setCurrency] = useState(userProfile?.currency ?? 'INR (₹)');
  const [profileSaved, setProfileSaved] = useState(false);

  // Order modals
  const [docOrder, setDocOrder] = useState<BookingOrder | null>(null);
  const [docType, setDocType] = useState<'voucher' | 'invoice' | 'receipt' | null>(null);
  const [docPayment, setDocPayment] = useState<PaymentRecord | null>(null);
  const [payOrder, setPayOrder] = useState<BookingOrder | null>(null);
  const [cancelTarget, setCancelTarget] = useState<BookingOrder | null>(null);

  useEffect(() => {
    setDisplayName(userProfile?.displayName || user?.displayName || '');
    setContactEmail(user?.email || userProfile?.email || '');
    setPhone(userProfile?.phone || '');
    setEmergencyContact(userProfile?.emergencyContact || '');
    setHomeCity(userProfile?.homeCity || 'Bengaluru');
    setDietPreference(userProfile?.dietPreference || 'Flexible (Veg & Non-Veg)');
    setCurrency(userProfile?.currency || 'INR (₹)');
  }, [userProfile, user]);

  useEffect(() => {
    try {
      const rawIt = localStorage.getItem(ITINERARY_KEY);
      if (rawIt) setItineraries(JSON.parse(rawIt) as SavedItinerary[]);
      const rawEnq = localStorage.getItem(ENQUIRY_KEY);
      if (rawEnq) setEnquiries(JSON.parse(rawEnq) as SavedEnquiry[]);
    } catch {
      // ignore
    }
  }, []);

  const visibleOrders = user
    ? orders.filter(
        (o) =>
          o.ownerUid === user.uid ||
          (user.email && o.contactEmailLower === user.email.toLowerCase()),
      )
    : orders;

  const favDestinations = allDestinations.filter((d) => favourites.includes(d.id));

  const deleteItinerary = (id: string) => {
    const next = itineraries.filter((it) => it.id !== id);
    setItineraries(next);
    try {
      localStorage.setItem(ITINERARY_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setGlobalCurrency(parseCurrencyCode(currency));
    await updateUserProfile({
      displayName: displayName.trim() || 'Traveller',
      email: user?.email || contactEmail.trim(),
      phone: phone.trim(),
      emergencyContact: emergencyContact.trim(),
      homeCity: homeCity.trim() || 'Bengaluru',
      dietPreference,
      currency,
      favourites,
    });
    setProfileSaved(true);
    window.setTimeout(() => setProfileSaved(false), 2600);
  };

  const handleGoogleAuth = async () => {
    setAuthBusy(true);
    setAuthError('');
    try {
      await signInGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google sign-in was cancelled or blocked.',
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError('');
    try {
      if (authMode === 'signup') {
        await signUpEmail(authName, authEmail, authPass);
      } else {
        await signInEmail(authEmail, authPass);
      }
      setAuthPass('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <div className="bg-[#F7F5EF] dark:bg-[#0E1715] pb-24 min-h-[75vh]">
      <section className="bg-[#153C35] dark:bg-[#091210] text-[#F7F5EF] border-b border-white/10 no-print">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 sm:py-16 flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-widest text-[#D8C7A7]">
              {user
                ? `Firebase Account · ${user.email}`
                : 'Guest Session · Firebase Authentication Ready'}
            </p>
            <h1 className="text-3xl sm:text-5xl font-semibold text-white">
              {user?.displayName || userProfile?.displayName
                ? `Welcome, ${user?.displayName || userProfile?.displayName}`
                : 'My Account & Saved Trips'}
            </h1>
            <p className="text-sm text-[#F7F5EF]/80 max-w-2xl leading-relaxed">
              View your profile, update your contact information, manage saved trips and wishlists,
              download receipts/vouchers, and pay remaining balances.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className="px-4 py-2 rounded-lg bg-[#D98254] text-white text-xs font-semibold hover:bg-[#C57044] cursor-pointer"
              >
                Open Admin Console
              </button>
            )}
            {user && (
              <button
                type="button"
                onClick={() => signOutUser()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-white/25 text-xs font-medium text-[#F7F5EF] hover:bg-white/10 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-8 space-y-8 no-print">
        {!user && (
          <div className="bg-white dark:bg-[#15221F] border border-[#153C35]/15 dark:border-white/12 rounded-2xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 space-y-3">
              <p className="text-xs font-semibold text-[#D98254] uppercase tracking-wider">
                Sync Across Devices
              </p>
              <h2 className="font-serif text-2xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                Sign in with Firebase
              </h2>
              <p className="text-xs text-[#202522]/70 dark:text-[#EEF1ED]/70 leading-relaxed">
                Sign in with Google or email/password to sync your contact profile and bookings with
                Firestore, or continue using local browser storage as a guest.
              </p>
              <button
                type="button"
                disabled={authBusy}
                onClick={handleGoogleAuth}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#153C35] text-white text-xs font-semibold hover:bg-[#0F2C27] disabled:opacity-50 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                Continue with Google
              </button>
            </div>

            <form
              onSubmit={handleEmailAuth}
              className="lg:col-span-7 bg-[#F7F5EF] dark:bg-[#0E1715] rounded-xl p-5 border border-[#153C35]/10 dark:border-white/10 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm text-[#153C35] dark:text-[#D8C7A7]">
                  {authMode === 'login' ? 'Sign in with Email' : 'Create Email Account'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode(authMode === 'login' ? 'signup' : 'login');
                    setAuthError('');
                  }}
                  className="text-[#D98254] font-medium hover:underline cursor-pointer"
                >
                  {authMode === 'login' ? 'Need an account? Sign up' : 'Have an account? Sign in'}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {authMode === 'signup' && (
                  <input
                    type="text"
                    required
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="Full name"
                    className="sm:col-span-2 px-3 py-2 rounded-lg bg-white dark:bg-[#15221F] border border-[#153C35]/20 dark:border-white/15"
                  />
                )}
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="Email address"
                  className="px-3 py-2 rounded-lg bg-white dark:bg-[#15221F] border border-[#153C35]/20 dark:border-white/15"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={authPass}
                  onChange={(e) => setAuthPass(e.target.value)}
                  placeholder="Password (min 6 chars)"
                  className="px-3 py-2 rounded-lg bg-white dark:bg-[#15221F] border border-[#153C35]/20 dark:border-white/15"
                />
              </div>
              {authError && (
                <p className="text-[11px] text-red-600 dark:text-red-400">{authError}</p>
              )}
              <button
                type="submit"
                disabled={authBusy}
                className="px-4 py-2 rounded-lg bg-[#D98254] text-white font-semibold hover:bg-[#C57044] disabled:opacity-50 cursor-pointer"
              >
                {authBusy
                  ? 'Please wait…'
                  : authMode === 'login'
                    ? 'Sign In'
                    : 'Create Account'}
              </button>
            </form>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-[#153C35]/14 dark:border-white/12 pb-3">
          {[
            { id: 'orders' as const, label: `My Orders (${visibleOrders.length})`, icon: Package },
            {
              id: 'trips' as const,
              label: `Saved Trips (${itineraries.length + enquiries.length})`,
              icon: Calendar,
            },
            { id: 'wishlist' as const, label: `Wishlist (${favDestinations.length})`, icon: Heart },
            { id: 'profile' as const, label: 'Profile & Contact Info', icon: User },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg cursor-pointer transition-colors ${
                  tab === item.id
                    ? 'bg-[#153C35] dark:bg-[#D98254] text-white'
                    : 'bg-white dark:bg-[#15221F] text-[#202522]/80 dark:text-[#EEF1ED]/80 border border-[#153C35]/12 dark:border-white/12'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* MY ORDERS */}
        {tab === 'orders' &&
          (visibleOrders.length === 0 ? (
            <div className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-2xl p-10 text-center space-y-4">
              <Package className="w-8 h-8 mx-auto text-[#D98254]" aria-hidden="true" />
              <h2 className="text-xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                No package bookings yet
              </h2>
              <p className="text-sm text-[#202522]/70 dark:text-[#EEF1ED]/70 max-w-md mx-auto">
                Book any of our 30 hidden-gem packages using UPI QR, bank transfer, or demo card.
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('packages')}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#D98254] rounded-lg cursor-pointer"
                >
                  Explore Packages
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('track-order')}
                  className="px-5 py-2.5 text-sm font-medium border border-[#153C35]/25 dark:border-white/20 rounded-lg cursor-pointer"
                >
                  Track Order
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {visibleOrders.map((order) => {
                const isCancelled = order.status === 'Cancelled' || order.status === 'Refunded';
                const latestPay =
                  order.latestPayment ?? order.payments?.[order.payments.length - 1];
                return (
                  <article
                    key={order.orderNumber}
                    className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-2xl p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-mono text-sm font-bold text-[#D98254]">
                          {order.orderNumber}
                        </p>
                        <h3 className="font-serif text-lg font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                          {order.items.map((i) => i.packageTitle).join(' + ')}
                        </h3>
                        <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65 mt-0.5">
                          Departure: {formatDepartureDate(order.earliestDepartureDate)} · Pickup:{' '}
                          {order.pickupCity}
                          {latestPay?.referenceId ? ` · Ref: ${latestPay.referenceId}` : ''}
                        </p>
                        {order.items[0] && (
                          <p className="text-[11px] text-[#202522]/70 dark:text-[#EEF1ED]/70 mt-1">
                            {(order.items[0].coachCode ?? order.busCoachCode)
                              ? `Coach ${order.items[0].coachCode ?? order.busCoachCode}`
                              : ''}
                            {order.items[0].selectedSeats?.length
                              ? ` · Seats: ${order.items[0].selectedSeats.join(', ')}`
                              : ''}
                            {order.items[0].pickupStop
                              ? ` · Boarding: ${formatStopLabel(order.items[0].pickupStop, 'pickup')}`
                              : order.pickupStopLabel
                                ? ` · Boarding: ${order.pickupStopLabel}`
                                : ''}
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-md text-xs font-semibold ${
                            isCancelled
                              ? 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                              : order.status === 'Payment submitted: awaiting verification'
                                ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200'
                                : 'bg-[#153C35] text-white'
                          }`}
                        >
                          {order.status}
                        </span>
                        <p className="text-[11px] text-[#202522]/65 dark:text-[#EEF1ED]/65 mt-1">
                          {order.paymentStatus}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-3 border-t border-[#153C35]/10 dark:border-white/10">
                      <div>
                        <span className="text-[#202522]/60 dark:text-[#EEF1ED]/60 block">Total</span>
                        <strong className="tabular-nums">{formatPrice(order.totalInr)}</strong>
                      </div>
                      <div>
                        <span className="text-[#202522]/60 dark:text-[#EEF1ED]/60 block">
                          Verified Paid
                        </span>
                        <strong className="text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {formatPrice(order.amountPaidInr)}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[#202522]/60 dark:text-[#EEF1ED]/60 block">
                          Balance Due
                        </span>
                        <strong className="text-[#D98254] tabular-nums">
                          {formatPrice(order.balanceDueInr)}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[#202522]/60 dark:text-[#EEF1ED]/60 block">
                          Balance Due Date
                        </span>
                        <strong>{order.balanceDueDate}</strong>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2 border-t border-[#153C35]/10 dark:border-white/10">
                      <button
                        type="button"
                        onClick={() => {
                          setDocOrder(order);
                          setDocPayment(latestPay ?? null);
                          setDocType('receipt');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#153C35]/20 dark:border-white/20 text-xs font-medium cursor-pointer"
                      >
                        <Receipt className="w-3.5 h-3.5 text-[#D98254]" />
                        Receipt
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDocOrder(order);
                          setDocPayment(null);
                          setDocType('voucher');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#153C35] text-white text-xs font-medium cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Voucher
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDocOrder(order);
                          setDocPayment(null);
                          setDocType('invoice');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#153C35]/20 dark:border-white/20 text-xs font-medium cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#D98254]" />
                        GST Invoice
                      </button>
                      {!isAdmin && !isCancelled && order.balanceDueInr > 0 && (
                        <button
                          type="button"
                          onClick={() => setPayOrder(order)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D98254] text-white text-xs font-semibold cursor-pointer"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          Pay Balance ({formatPrice(order.balanceDueInr)})
                        </button>
                      )}
                      {!isCancelled && order.status !== 'Trip Completed' && (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(order)}
                          className="px-3 py-1.5 rounded-lg border border-red-300 dark:border-red-500/40 text-red-700 dark:text-red-300 text-xs font-medium cursor-pointer ml-auto"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          ))}

        {/* SAVED TRIPS */}
        {tab === 'trips' && (
          <div className="space-y-8">
            <div className="space-y-4">
              <h2 className="font-serif text-xl font-semibold text-[#153C35] dark:text-[#D8C7A7] flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#D98254]" />
                Saved Itineraries ({itineraries.length})
              </h2>
              {itineraries.length === 0 ? (
                <div className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-2xl p-8 text-center space-y-3">
                  <p className="text-sm text-[#202522]/70 dark:text-[#EEF1ED]/70">
                    No saved itineraries yet. Build a day-by-day itinerary in the Trip Planner.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('plan')}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#D98254] rounded-lg cursor-pointer"
                  >
                    Open Itinerary Builder
                  </button>
                </div>
              ) : (
                itineraries.map((it) => (
                  <article
                    key={it.id}
                    className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-xl p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-[#D98254] font-medium">
                          {it.id} · Saved {it.createdAt} · Start: {it.startDate}
                        </p>
                        <h3 className="text-xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                          {it.title}
                        </h3>
                        <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65 mt-1">
                          {it.accommodationPreference} · {it.foodPreference} · Budget:{' '}
                          {it.budgetDisplay}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteItinerary(it.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg border border-red-300 dark:border-red-500/40 text-red-700 dark:text-red-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                    <ol className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      {it.days.map((d) => (
                        <li
                          key={d.id}
                          className="p-3.5 rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] space-y-1"
                        >
                          <p className="font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                            Day {d.dayNumber}: {d.title}
                          </p>
                          <p className="text-[#202522]/75 dark:text-[#EEF1ED]/75">
                            {d.activities.join(' · ')}
                          </p>
                        </li>
                      ))}
                    </ol>
                  </article>
                ))
              )}
            </div>

            <div className="space-y-4">
              <h2 className="font-serif text-xl font-semibold text-[#153C35] dark:text-[#D8C7A7] flex items-center gap-2">
                <Bookmark className="w-5 h-5 text-[#D98254]" />
                Custom Trip Enquiries ({enquiries.length})
              </h2>
              {enquiries.length === 0 ? (
                <p className="text-sm text-[#202522]/65 dark:text-[#EEF1ED]/65 bg-white dark:bg-[#15221F] p-6 rounded-xl border border-[#153C35]/12 dark:border-white/12">
                  No custom trip enquiries submitted yet.
                </p>
              ) : (
                enquiries.map((enq) => (
                  <div
                    key={enq.id}
                    className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-[#D98254]">
                        {enq.id} · {enq.submittedAt} · Status: {enq.status ?? 'New'}
                      </p>
                      <h3 className="text-lg font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                        {enq.destination}
                      </h3>
                      <p className="text-xs text-[#202522]/70 dark:text-[#EEF1ED]/70">
                        {enq.travellerType ?? 'Traveller'} · {enq.travellers} pax · {enq.budget} ·{' '}
                        {enq.mealPlan}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* WISHLIST */}
        {tab === 'wishlist' &&
          (favDestinations.length === 0 ? (
            <div className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-2xl p-10 text-center space-y-4">
              <Heart className="w-8 h-8 mx-auto text-[#D98254]" aria-hidden="true" />
              <h2 className="text-xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                Your wishlist is empty
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('destinations')}
                className="px-5 py-2.5 text-sm font-medium text-white bg-[#153C35] dark:bg-[#D98254] rounded-lg cursor-pointer"
              >
                Discover Hidden Gems
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {favDestinations.map((dest) => {
                const enr = getDestinationEnrichment(dest.id);
                return (
                  <article
                    key={dest.id}
                    className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-xl overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className="aspect-[4/3] overflow-hidden bg-[#D8C7A7]/25">
                        <ResilientImage
                          src={dest.image}
                          alt={dest.imageAlt}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-5 space-y-2">
                        <p className="text-xs font-medium text-[#D98254]">
                          {enr?.discoveryStatus ?? dest.region} · {dest.stateOrCountry}
                        </p>
                        <h3 className="text-xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                          {dest.name}
                        </h3>
                        <p className="text-sm text-[#202522]/75 dark:text-[#EEF1ED]/75 line-clamp-3">
                          {enr?.whySpecial ?? dest.shortDescription}
                        </p>
                      </div>
                    </div>
                    <div className="px-5 py-3.5 border-t border-[#153C35]/10 dark:border-white/10 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleFavourite(dest.id)}
                        className="text-xs text-red-700 dark:text-red-300 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectDestination(dest.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#153C35] dark:text-[#D8C7A7] hover:text-[#D98254] cursor-pointer"
                      >
                        <span>Open Guide</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ))}

        {/* PROFILE & CONTACT INFORMATION */}
        {tab === 'profile' && (
          <form
            onSubmit={handleSaveProfile}
            className="max-w-2xl bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-2xl p-6 sm:p-8 space-y-5"
          >
            <div className="space-y-1">
              <h2 className="text-xl font-semibold text-[#153C35] dark:text-[#D8C7A7] flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#D98254]" />
                Profile &amp; Contact Information
              </h2>
              <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65">
                {user
                  ? 'Synced to your Firebase Firestore user document and used to pre-fill checkout.'
                  : 'Saved locally in this browser. Sign in above to sync with Firebase Firestore.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <label className="space-y-1 block">
                <span className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]">
                  Full Name
                </span>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15"
                />
              </label>

              <label className="space-y-1 block">
                <span className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]">
                  Email Address
                </span>
                <input
                  type="email"
                  value={contactEmail}
                  disabled={Boolean(user)}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 disabled:opacity-70"
                />
              </label>

              <label className="space-y-1 block">
                <span className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]">
                  Phone / WhatsApp Number
                </span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15"
                />
              </label>

              <label className="space-y-1 block">
                <span className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]">
                  Emergency Contact (Name &amp; Phone)
                </span>
                <input
                  type="text"
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                  placeholder="e.g. Priya · +91 98765 00000"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15"
                />
              </label>

              <label className="space-y-1 block">
                <span className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]">
                  Default Pickup / Home City
                </span>
                <input
                  type="text"
                  value={homeCity}
                  onChange={(e) => setHomeCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15"
                />
              </label>

              <label className="space-y-1 block">
                <span className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]">
                  Default Food Preference
                </span>
                <select
                  value={dietPreference}
                  onChange={(e) => setDietPreference(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15"
                >
                  <option>Pure vegetarian</option>
                  <option>Non-vegetarian</option>
                  <option>Vegan</option>
                  <option>Jain</option>
                  <option>Flexible (Veg &amp; Non-Veg)</option>
                </select>
              </label>

              <label className="space-y-1 block sm:col-span-2">
                <span className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]">
                  Preferred Currency
                </span>
                <select
                  value={currency}
                  onChange={(e) => {
                    setCurrency(e.target.value);
                    setGlobalCurrency(parseCurrencyCode(e.target.value));
                  }}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15"
                >
                  <option>INR (₹)</option>
                  <option>USD ($)</option>
                  <option>EUR (€)</option>
                  <option>GBP (£)</option>
                </select>
              </label>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="submit"
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#153C35] dark:bg-[#D98254] rounded-lg hover:opacity-95 cursor-pointer"
              >
                Save Contact &amp; Preferences
              </button>
              {profileSaved && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                  Saved!
                </span>
              )}
            </div>
          </form>
        )}
      </div>

      <OrderDocumentModal
        order={docOrder}
        docType={docType}
        payment={docPayment}
        onClose={() => {
          setDocOrder(null);
          setDocType(null);
          setDocPayment(null);
        }}
      />

      {payOrder && (
        <DemoPaymentModal
          open={Boolean(payOrder)}
          initialMethod="upi-qr"
          allowMethodSwitch
          kind="balance"
          orderNumber={payOrder.orderNumber}
          amountInr={payOrder.balanceDueInr}
          totalOrderInr={payOrder.totalInr}
          previouslyPaidInr={payOrder.amountPaidInr}
          label={`Pay Balance — ${payOrder.orderNumber}`}
          onClose={() => setPayOrder(null)}
          onComplete={async (record) => {
            const num = payOrder.orderNumber;
            setPayOrder(null);
            const res = await payOrderBalance(num, record);
            if (res.ok && res.order && res.payment) {
              setDocOrder(res.order);
              setDocPayment(res.payment);
              setDocType('receipt');
            }
          }}
        />
      )}

      <CancelOrderModal
        order={cancelTarget}
        onClose={() => setCancelTarget(null)}
        onConfirm={async (reason) => {
          if (cancelTarget) await cancelOrder(cancelTarget.orderNumber, reason);
        }}
      />
    </div>
  );
}
