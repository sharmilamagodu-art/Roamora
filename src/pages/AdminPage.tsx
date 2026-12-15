import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Compass,
  Copy,
  CreditCard,
  Database,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Inbox,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  MessageSquare,
  Package,
  Plus,
  Printer,
  Receipt,
  RotateCcw,
  Search,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Star,
  Tag,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { ADMIN_EMAIL } from '../config/adminConfig';
import { DESTINATIONS, ROAMORA_IMAGES, getTravelScope } from '../data/destinations';
import { TRAVEL_PACKAGES } from '../data/packagesAndStays';
import { getDestinationEnrichment } from '../data/hiddenGemsAndRoutes';
import {
  BOOKING_ADD_ONS,
  DEFAULT_SEATS_PER_DATE,
  FRIDAY_DEPARTURES,
  MEAL_PLAN_OPTIONS,
  calculateCancellationRefund,
  formatDepartureDate,
  formatInr,
} from '../data/bookingEngine';
import {
  formatStopLabel,
  getCoachInfoForPackage,
  getPackageAmenities,
  getStopsForPackage,
} from '../data/busAndStops';
import { FIREBASE_PROJECT_ID } from '../lib/firebase';
import { useStore } from '../context/StoreContext';
import type {
  BookingOrder,
  ComfortTier,
  CouponRecord,
  Destination,
  DiscoveryStatus,
  EnquiryStatus,
  OrderStatus,
  OutboxEmail,
  PaymentMethod,
  PaymentRecord,
  RegionType,
  SavedEnquiry,
  SiteSettings,
  TravelPackage,
} from '../types/roamora';
import { AdminAnalyticsCharts } from '../components/AdminAnalyticsCharts';
import { CancelOrderModal, OrderDocumentModal } from '../components/OrderDocumentModal';

const ENQUIRY_KEY = 'roamora_enquiries_v1';

const ENQUIRY_STATUS_OPTIONS: EnquiryStatus[] = [
  'New',
  'Under Review',
  'Information Required',
  'Responded',
  'Closed',
];

const ORDER_STATUS_OPTIONS: OrderStatus[] = [
  'Order Placed',
  'Payment submitted: awaiting verification',
  'Payment Received',
  'Booking Confirmed',
  'Trip Completed',
  'Cancelled',
  'Refunded',
];

type AdminTab =
  | 'dashboard'
  | 'orders'
  | 'departures'
  | 'coupons'
  | 'enquiries'
  | 'newsletter'
  | 'reviews'
  | 'outbox'
  | 'catalog'
  | 'storefront';

function paymentMethodLabel(method: PaymentMethod): string {
  if (method === 'upi-qr') return 'UPI (QR)';
  if (method === 'bank-transfer') return 'Bank Transfer';
  return 'Demo Card';
}

function statusBadgeClass(status: OrderStatus): string {
  switch (status) {
    case 'Payment submitted: awaiting verification':
      return 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200 border border-amber-300/60 dark:border-amber-400/30';
    case 'Payment Received':
      return 'bg-sky-100 text-sky-900 dark:bg-sky-500/20 dark:text-sky-200 border border-sky-300/60 dark:border-sky-400/30';
    case 'Booking Confirmed':
      return 'bg-emerald-100 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-200 border border-emerald-300/60 dark:border-emerald-400/30';
    case 'Trip Completed':
      return 'bg-[#153C35]/15 text-[#153C35] dark:bg-emerald-400/20 dark:text-emerald-100 border border-[#153C35]/25';
    case 'Cancelled':
      return 'bg-rose-100 text-rose-900 dark:bg-rose-500/20 dark:text-rose-200 border border-rose-300/60 dark:border-rose-400/30';
    case 'Refunded':
      return 'bg-purple-100 text-purple-900 dark:bg-purple-500/20 dark:text-purple-200 border border-purple-300/60 dark:border-purple-400/30';
    default:
      return 'bg-stone-100 text-stone-800 dark:bg-white/10 dark:text-stone-200 border border-stone-300/50 dark:border-white/15';
  }
}

function paymentRecordBadgeClass(status: PaymentRecord['status']): string {
  switch (status) {
    case 'Verified':
      return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200';
    case 'Submitted':
      return 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200';
    case 'Failed':
      return 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200';
    case 'Refunded':
      return 'bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-200';
    default:
      return 'bg-stone-100 text-stone-700 dark:bg-white/10 dark:text-stone-300';
  }
}

function outboxCategoryBadge(category: OutboxEmail['category']): string {
  switch (category) {
    case 'confirmation':
      return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200';
    case 'payment':
      return 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200';
    case 'verification':
      return 'bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-200';
    case 'cancellation':
      return 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200';
    case 'refund':
      return 'bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-200';
    case 'catalogue':
      return 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200';
    case 'enquiry':
      return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200';
    case 'newsletter':
      return 'bg-lime-100 text-lime-800 dark:bg-lime-500/20 dark:text-lime-200';
    default:
      return 'bg-stone-100 text-stone-800 dark:bg-white/15 dark:text-stone-200';
  }
}

const COVER_IMAGE_PRESETS: Array<{ label: string; src: string }> = [
  { label: 'Emerald Mountain Valleys', src: ROAMORA_IMAGES.heroMountains },
  { label: 'Misty Tea & Coffee Hills', src: ROAMORA_IMAGES.teaPlantations },
  { label: 'Golden Crescent Beach', src: ROAMORA_IMAGES.coastalBeach },
  { label: 'Tropical Rice Terraces', src: ROAMORA_IMAGES.baliTerraces },
  { label: 'Red Rock River Canyon', src: ROAMORA_IMAGES.gandikotaCanyon },
  { label: 'Alpine Pine River', src: ROAMORA_IMAGES.tirthanRiver },
  { label: 'River Island Palms', src: ROAMORA_IMAGES.majuliIsland },
  { label: 'Highland Mountain Pass', src: ROAMORA_IMAGES.haGiangPass },
  { label: 'Boutique Eco Homestay', src: ROAMORA_IMAGES.boutiqueStay },
];

function slugifyPlaceId(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function escapeCsvCell(value: string | number | undefined | null): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerCsvDownload(filename: string, rows: Array<Array<string | number | undefined | null>>) {
  const csv = rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

interface AdminPageProps {
  onPreviewDestination?: (id: string) => void;
}

export function AdminPage({ onPreviewDestination }: AdminPageProps) {
  const {
    user,
    authReady,
    isAdmin,
    firestoreConnected,
    isDemoLocalMode,
    signInGoogle,
    signOutUser,
    orders,
    adminVerifyPayment,
    adminUpdateOrderStatus,
    adminMarkOrderPaid,
    adminProcessRefund,
    cancelOrder,
    getDepartureCapacity,
    getBookedSeats,
    getOccupiedSeatNumbers,
    getHeldSeats,
    getSeatsLeft,
    adminSetDepartureCapacity,
    formatPrice,
    coupons,
    adminSaveCoupon,
    adminToggleCoupon,
    adminDeleteCoupon,
    customDestinations,
    customPackages,
    removedBuiltinDestinations,
    removedBuiltinPackages,
    allDestinations,
    allPackages,
    adminSaveDestination,
    adminDeleteDestination,
    adminRestoreDestination,
    adminSavePackage,
    adminDeletePackage,
    adminRestorePackage,
    siteSettings,
    adminSaveSiteSettings,
    adminResetSiteSettings,
    outboxEmails,
    notifyOutboxEmail,
    newsletterEmails,
    removeNewsletterEmail,
    reviews,
    toggleReviewVisibility,
  } = useStore();

  const [activeView, setActiveView] = useState<AdminTab>('dashboard');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Orders state
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'All' | OrderStatus>('All');
  const [expandedOrderNumber, setExpandedOrderNumber] = useState<string | null>(null);
  const [docState, setDocState] = useState<{
    order: BookingOrder;
    docType: 'voucher' | 'invoice' | 'receipt';
    payment?: PaymentRecord | null;
  } | null>(null);
  const [modalAction, setModalAction] = useState<{
    order: BookingOrder;
    mode: 'cancel' | 'refund';
  } | null>(null);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Departures state
  const [selectedPkgId, setSelectedPkgId] = useState(TRAVEL_PACKAGES[0].id);

  // Coupon create / edit form
  const [editingCouponCode, setEditingCouponCode] = useState<string | null>(null);
  const [couponCode, setCouponCode] = useState('');
  const [couponLabel, setCouponLabel] = useState('');
  const [couponType, setCouponType] = useState<'percent' | 'flat'>('percent');
  const [couponValue, setCouponValue] = useState('10');
  const [couponMinOrder, setCouponMinOrder] = useState('');
  const [couponMinTravellers, setCouponMinTravellers] = useState('');
  const [couponExpiry, setCouponExpiry] = useState('2027-06-30');
  const [couponError, setCouponError] = useState('');

  // Enquiries (local)
  const [enquiries, setEnquiries] = useState<SavedEnquiry[]>([]);
  const [enquiryFilter, setEnquiryFilter] = useState<'All' | EnquiryStatus>('All');

  // Outbox expand & Custom Email Notification Composer
  const [expandedEmailId, setExpandedEmailId] = useState<string | null>(null);
  const [notifyTo, setNotifyTo] = useState('');
  const [notifySubject, setNotifySubject] = useState('');
  const [notifyBody, setNotifyBody] = useState('');
  const [notifyError, setNotifyError] = useState('');

  // Add / Edit New Destination CMS form state
  const [editingPlaceId, setEditingPlaceId] = useState<string | null>(null);
  const [placeName, setPlaceName] = useState('');
  const [placeStateCountry, setPlaceStateCountry] = useState('');
  const [placeRegion, setPlaceRegion] = useState<RegionType>('Domestic');
  const [placeScope, setPlaceScope] = useState<'Local' | 'National' | 'International'>('Local');
  const [placeDiscoveryStatus, setPlaceDiscoveryStatus] = useState<DiscoveryStatus>('Offbeat');
  const [placeTheme, setPlaceTheme] = useState('');
  const [placeShortDesc, setPlaceShortDesc] = useState('');
  const [placeIntro, setPlaceIntro] = useState('');
  const [placeGeography, setPlaceGeography] = useState('');
  const [placeBestTime, setPlaceBestTime] = useState('October to March brings crisp weather and clear scenic views.');
  const [placeDuration, setPlaceDuration] = useState('3 Days / 2 Nights');
  const [placeBudgetTier, setPlaceBudgetTier] = useState<'Under ₹10,000' | '₹10,000 – ₹25,000' | '₹25,000+'>('₹10,000 – ₹25,000');
  const [placeApproxBudget, setPlaceApproxBudget] = useState('Indicative ₹11,500 per person (3-star-style)');
  const [placeImage, setPlaceImage] = useState<string>(COVER_IMAGE_PRESETS[0].src);
  const [placeAttractions, setPlaceAttractions] = useState('');
  const [placeThingsToDo, setPlaceThingsToDo] = useState('');
  const [placeFoods, setPlaceFoods] = useState('');
  const [placeTips, setPlaceTips] = useState('');
  const [placeLat, setPlaceLat] = useState('12.9716');
  const [placeLng, setPlaceLng] = useState('77.5946');
  const [createLinkedPkg, setCreateLinkedPkg] = useState(true);
  const [linkedPkgPrice, setLinkedPkgPrice] = useState('12500');
  const [linkedPkgNights, setLinkedPkgNights] = useState('2');
  const [linkedPkgTier, setLinkedPkgTier] = useState<ComfortTier>('3-star-style');
  const [linkedPkgSeats, setLinkedPkgSeats] = useState('12');
  const [placeFormError, setPlaceFormError] = useState('');
  const [lastSavedPlaceId, setLastSavedPlaceId] = useState<string | null>(null);
  const [catalogSubTab, setCatalogSubTab] = useState<'places' | 'packages'>('places');
  const [placeFilterQuery, setPlaceFilterQuery] = useState('');

  // Package CMS state
  const [editingPkgId, setEditingPkgId] = useState<string | null>(null);
  const [pkgTitle, setPkgTitle] = useState('');
  const [pkgDestId, setPkgDestId] = useState(DESTINATIONS[0]?.id ?? 'coorg');
  const [pkgPrice, setPkgPrice] = useState('8500');
  const [pkgNights, setPkgNights] = useState('2');
  const [pkgTier, setPkgTier] = useState<ComfortTier>('3-star-style');
  const [pkgMealPlan, setPkgMealPlan] = useState('Breakfast Only');
  const [pkgShortIntro, setPkgShortIntro] = useState('');
  const [pkgFeaturedHome, setPkgFeaturedHome] = useState(false);
  const [pkgSeatsPerDate, setPkgSeatsPerDate] = useState('10');
  const [pkgFormError, setPkgFormError] = useState('');

  // Storefront Settings draft state
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>(siteSettings);

  useEffect(() => {
    setSettingsDraft(siteSettings);
  }, [siteSettings]);

  // Newsletter copy feedback
  const [copiedNewsletter, setCopiedNewsletter] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(ENQUIRY_KEY);
      if (raw) setEnquiries(JSON.parse(raw) as SavedEnquiry[]);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(t);
  }, [toast]);

  const showToast = (msg: string) => setToast(msg);

  const persistEnquiries = (next: SavedEnquiry[]) => {
    setEnquiries(next);
    try {
      localStorage.setItem(ENQUIRY_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  // Dashboard metrics
  const dashboardStats = useMemo(() => {
    let verifiedRevenue = 0;
    let submittedPendingInr = 0;
    let totalRefundedInr = 0;
    const statusCounts: Record<OrderStatus, number> = {
      'Order Placed': 0,
      'Payment submitted: awaiting verification': 0,
      'Payment Received': 0,
      'Booking Confirmed': 0,
      'Trip Completed': 0,
      Cancelled: 0,
      Refunded: 0,
    };

    const pkgCounts: Record<string, { title: string; bookings: number; seats: number; revenue: number }> = {};
    const departureBookings: Record<string, { packageId: string; title: string; date: string; seats: number; orders: number }> = {};

    for (const order of orders) {
      statusCounts[order.status] = (statusCounts[order.status] ?? 0) + 1;
      const payments = order.payments ?? [];
      if (payments.length > 0) {
        for (const p of payments) {
          if (p.status === 'Verified') verifiedRevenue += p.amountInr;
          else if (p.status === 'Submitted') submittedPendingInr += p.amountInr;
          else if (p.status === 'Refunded') totalRefundedInr += p.amountInr;
        }
      } else if (
        order.status !== 'Cancelled' &&
        order.status !== 'Refunded' &&
        order.status !== 'Payment submitted: awaiting verification'
      ) {
        verifiedRevenue += order.amountPaidInr;
      }

      if (
        order.cancellation?.refundAmountInr &&
        order.status === 'Refunded' &&
        payments.every((p) => p.status !== 'Refunded')
      ) {
        totalRefundedInr += order.cancellation.refundAmountInr;
      }

      if (order.status !== 'Cancelled' && order.status !== 'Refunded') {
        for (const item of order.items) {
          const seats = item.adults + item.children;
          if (!pkgCounts[item.packageId]) {
            pkgCounts[item.packageId] = {
              title: item.packageTitle,
              bookings: 0,
              seats: 0,
              revenue: 0,
            };
          }
          pkgCounts[item.packageId].bookings += 1;
          pkgCounts[item.packageId].seats += seats;
          pkgCounts[item.packageId].revenue += item.breakdown.subtotal;

          const dKey = `${item.packageId}__${item.departureDate}`;
          if (!departureBookings[dKey]) {
            departureBookings[dKey] = {
              packageId: item.packageId,
              title: item.packageTitle,
              date: item.departureDate,
              seats: 0,
              orders: 0,
            };
          }
          departureBookings[dKey].seats += seats;
          departureBookings[dKey].orders += 1;
        }
      }
    }

    const lowSeatAlerts: Array<{
      packageId: string;
      title: string;
      date: string;
      left: number;
      capacity: number;
      booked: number;
    }> = [];
    for (const pkg of allPackages) {
      for (const date of FRIDAY_DEPARTURES) {
        const capacity = getDepartureCapacity(pkg.id, date);
        const booked = getBookedSeats(pkg.id, date);
        const left = getSeatsLeft(pkg.id, date, false);
        if (left <= 3) {
          lowSeatAlerts.push({
            packageId: pkg.id,
            title: pkg.title,
            date,
            left,
            capacity,
            booked,
          });
        }
      }
    }
    lowSeatAlerts.sort((a, b) => a.left - b.left || a.date.localeCompare(b.date));

    const upcomingDepartures = Object.values(departureBookings)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 8);

    const topPackages = Object.values(pkgCounts)
      .sort((a, b) => b.revenue - a.revenue || b.seats - a.seats)
      .slice(0, 6);

    return {
      verifiedRevenue,
      submittedPendingInr,
      totalRefundedInr,
      awaitingCount: statusCounts['Payment submitted: awaiting verification'],
      statusCounts,
      lowSeatAlerts,
      upcomingDepartures,
      topPackages,
    };
  }, [orders, allPackages, getDepartureCapacity, getBookedSeats, getSeatsLeft]);

  // Filtered orders
  const visibleOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((order) => {
      if (orderStatusFilter !== 'All' && order.status !== orderStatusFilter) return false;
      if (!q) return true;
      const inBasic =
        order.orderNumber.toLowerCase().includes(q) ||
        order.contactName.toLowerCase().includes(q) ||
        order.contactEmail.toLowerCase().includes(q) ||
        order.contactPhone.toLowerCase().includes(q) ||
        (order.paymentRef ?? '').toLowerCase().includes(q);
      const inItems = order.items.some(
        (i) =>
          i.packageTitle.toLowerCase().includes(q) ||
          i.destinationName.toLowerCase().includes(q) ||
          i.departureDate.includes(q),
      );
      const inPayments = (order.payments ?? []).some((p) =>
        p.referenceId.toLowerCase().includes(q),
      );
      return inBasic || inItems || inPayments;
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setAuthLoading(true);
    try {
      await signInGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Google sign-in failed. Confirm this domain is listed under Firebase Auth Authorized domains.',
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleExportOrdersCsv = () => {
    const headers = [
      'Order Number',
      'Created At',
      'Status',
      'Payment Status',
      'Customer Name',
      'Email',
      'Phone',
      'Account Type',
      'Booker UID',
      'Currency Used',
      'Pickup City',
      'Packages',
      'Departure Dates',
      'Bus Coach',
      'Seat Numbers',
      'Boarding Stop & Time',
      'Return Drop-off Stop & Time',
      'Amenities',
      'Travellers Count',
      'Hotel / Meal / Diet',
      'Subtotal (INR)',
      'Coupon',
      'Discount (INR)',
      'GST 5% (INR)',
      'Total (INR)',
      'Verified Paid (INR)',
      'Balance Due (INR)',
      'Latest Payment Method',
      'Latest Payment Ref',
      'Payment Record Statuses',
      'Refund Amount (INR)',
    ];
    const rows = visibleOrders.map((o) => {
      const latest = o.latestPayment ?? o.payments?.[o.payments.length - 1];
      const itemSummary = o.items
        .map(
          (i) =>
            `${i.hotelTier} · ${i.hotelOption} | ${i.mealPlan} | ${i.foodPreference}${i.allergies ? ` (${i.allergies})` : ''}`,
        )
        .join(' ; ');
      const paymentStatuses = (o.payments ?? [])
        .map((p) => `${p.referenceId}:${p.status}:${p.amountInr}`)
        .join(' | ');
      const coachSummary = o.items
        .map((i) => `${i.coachCode ?? o.busCoachCode ?? 'TBD'} (${i.coachType ?? o.busCoachType ?? 'Coach'})`)
        .join(' ; ');
      const seatsSummary = o.items
        .map((i) => (i.selectedSeats ?? []).join(' '))
        .filter(Boolean)
        .join(' ; ');
      const pickupStops = o.items
        .map((i) => (i.pickupStop ? formatStopLabel(i.pickupStop, 'pickup') : ''))
        .filter(Boolean)
        .join(' ; ');
      const dropStops = o.items
        .map((i) => (i.dropStop ? formatStopLabel(i.dropStop, 'drop') : ''))
        .filter(Boolean)
        .join(' ; ');
      const amenitiesSummary = Array.from(
        new Set(o.items.flatMap((i) => i.amenities ?? [])),
      ).join(' | ');

      return [
        o.orderNumber,
        o.createdAt,
        o.status,
        o.paymentStatus,
        o.contactName,
        o.contactEmail,
        o.contactPhone,
        o.bookerAccountType ?? (o.ownerUid ? 'Registered Account' : 'Guest Checkout'),
        o.ownerUid ?? 'Guest',
        o.currencyUsed ?? 'INR',
        o.pickupCity,
        o.items.map((i) => i.packageTitle).join(' ; '),
        o.items.map((i) => i.departureDate).join(' ; '),
        coachSummary,
        seatsSummary,
        pickupStops,
        dropStops,
        amenitiesSummary,
        o.travellers.length,
        itemSummary,
        o.subtotalInr,
        o.couponCode ?? '',
        o.discountInr,
        o.gstInr,
        o.totalInr,
        o.amountPaidInr,
        o.balanceDueInr,
        latest ? paymentMethodLabel(latest.method) : paymentMethodLabel(o.paymentMethod),
        latest?.referenceId ?? o.paymentRef,
        paymentStatuses,
        o.cancellation?.refundAmountInr ?? 0,
      ];
    });
    triggerCsvDownload(`roamora-orders-${new Date().toISOString().slice(0, 10)}.csv`, [
      headers,
      ...rows,
    ]);
    showToast(`Exported ${visibleOrders.length} order(s) to CSV.`);
  };

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError('');
    const normalized = couponCode.trim().toUpperCase().replace(/\s+/g, '');
    if (!normalized) {
      setCouponError('Enter a coupon code (e.g. ROAM10).');
      return;
    }
    const numericValue = Number(couponValue);
    if (!Number.isFinite(numericValue) || numericValue <= 0) {
      setCouponError('Discount value must be greater than 0.');
      return;
    }
    if (couponType === 'percent' && numericValue > 80) {
      setCouponError('Percentage discount cannot exceed 80%.');
      return;
    }
    const existing = coupons.find((c) => c.code.toUpperCase() === normalized);
    const record: CouponRecord = {
      code: normalized,
      label:
        couponLabel.trim() ||
        (couponType === 'percent'
          ? `${numericValue}% off package bookings`
          : `Flat ₹${numericValue} off`),
      type: couponType,
      value: numericValue,
      minOrderInr: couponMinOrder.trim() ? Math.max(0, Number(couponMinOrder)) : undefined,
      minTravellers: couponMinTravellers.trim()
        ? Math.max(1, Number(couponMinTravellers))
        : undefined,
      active: existing ? existing.active : true,
      expiresAt: couponExpiry || '2027-06-30',
      eligibility:
        existing?.eligibility ||
        (couponMinOrder.trim()
          ? `Min order ${formatInr(Number(couponMinOrder))}`
          : couponMinTravellers.trim()
            ? `Min ${Number(couponMinTravellers)} travellers`
            : 'All ROAMORA packages'),
      custom: existing ? existing.custom : true,
    };
    await adminSaveCoupon(record);
    if (editingCouponCode && editingCouponCode !== normalized) {
      await adminDeleteCoupon(editingCouponCode);
    }
    showToast(editingCouponCode ? `Updated coupon ${normalized}.` : `Saved coupon ${normalized}.`);
    resetCouponForm();
  };

  const resetCouponForm = () => {
    setEditingCouponCode(null);
    setCouponCode('');
    setCouponLabel('');
    setCouponType('percent');
    setCouponValue('10');
    setCouponMinOrder('');
    setCouponMinTravellers('');
    setCouponExpiry('2027-06-30');
    setCouponError('');
  };

  const startEditCoupon = (c: CouponRecord) => {
    setEditingCouponCode(c.code);
    setCouponCode(c.code);
    setCouponLabel(c.label);
    setCouponType(c.type);
    setCouponValue(String(c.value));
    setCouponMinOrder(c.minOrderInr ? String(c.minOrderInr) : '');
    setCouponMinTravellers(c.minTravellers ? String(c.minTravellers) : '');
    setCouponExpiry(c.expiresAt ?? '2027-06-30');
    setCouponError('');
  };

  const handleCopyNewsletter = async () => {
    if (newsletterEmails.length === 0) return;
    try {
      await navigator.clipboard.writeText(newsletterEmails.join(', '));
      setCopiedNewsletter(true);
      window.setTimeout(() => setCopiedNewsletter(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const visibleEnquiries = useMemo(
    () =>
      enquiryFilter === 'All'
        ? enquiries
        : enquiries.filter((item) => item.status === enquiryFilter),
    [enquiries, enquiryFilter],
  );

  // Loading state while auth initializes
  if (!authReady) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center pt-28 pb-20 px-5">
        <div className="text-sm text-[#202522]/70 dark:text-[#EEF1ED]/70">
          Checking admin session…
        </div>
      </div>
    );
  }

  // Gate 1: Require Google sign-in
  if (!user) {
    return (
      <div className="min-h-[78vh] pt-28 pb-20 px-5 sm:px-8 max-w-2xl mx-auto">
        {isDemoLocalMode && (
          <div className="mb-6 flex items-center gap-3 px-4 py-3 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-300/70 dark:border-amber-400/30 text-amber-900 dark:text-amber-100 text-xs font-medium">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Demo local mode: changes saved in this browser only</span>
          </div>
        )}

        <div className="rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 shadow-sm p-8 sm:p-10 text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#153C35] text-[#F7F5EF] flex items-center justify-center">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D98254]">
              ROAMORA Operations
            </p>
            <h1 className="font-serif text-3xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
              Admin Console Sign-In
            </h1>
            <p className="text-sm text-[#202522]/75 dark:text-[#EEF1ED]/75 max-w-md mx-auto">
              Sign in with Google using the authorized administrator account to verify UPI/bank
              payments, confirm bookings, manage seat inventory, coupons, reviews, and outgoing
              emails.
            </p>
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={authLoading}
            className="inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-[#153C35] text-[#F7F5EF] text-sm font-semibold hover:bg-[#1B4C43] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>{authLoading ? 'Opening Google Sign-In…' : 'Sign in with Google'}</span>
          </button>

          {authError && (
            <p className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/30 rounded-lg px-3.5 py-2.5">
              {authError}
            </p>
          )}

          <div className="pt-4 border-t border-[#153C35]/10 dark:border-white/10 text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60 space-y-1">
            <p>
              Authorized admin email is configured in{' '}
              <code className="px-1.5 py-0.5 rounded bg-[#F7F5EF] dark:bg-white/10 text-[#153C35] dark:text-[#D8C7A7]">
                src/config/adminConfig.ts
              </code>
              .
            </p>
            <p>Academic MCA Website Project, illustrative prices · Demo store: no real payment is taken.</p>
          </div>
        </div>
      </div>
    );
  }

  // Gate 2: Signed in, but email does NOT match ADMIN_EMAIL
  if (!isAdmin) {
    return (
      <div className="min-h-[78vh] pt-28 pb-20 px-5 sm:px-8 max-w-2xl mx-auto">
        <div className="rounded-2xl bg-white dark:bg-[#13221F] border border-rose-300/60 dark:border-rose-400/30 shadow-sm p-8 sm:p-10 text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-200 flex items-center justify-center">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="font-serif text-3xl font-semibold text-rose-800 dark:text-rose-200">
              Access denied
            </h1>
            <p className="text-sm text-[#202522]/80 dark:text-[#EEF1ED]/80 max-w-md mx-auto">
              You are signed in as{' '}
              <span className="font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                {user.email}
              </span>
              , which is not authorized to open the ROAMORA Admin Console.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => signOutUser()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#153C35] text-[#F7F5EF] text-sm font-semibold hover:bg-[#1B4C43] cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign out &amp; switch account
            </button>
          </div>
          <p className="text-xs text-[#202522]/55 dark:text-[#EEF1ED]/55 pt-3 border-t border-[#153C35]/10 dark:border-white/10">
            To grant admin access to a different Google account, update{' '}
            <code className="px-1.5 py-0.5 rounded bg-[#F7F5EF] dark:bg-white/10">ADMIN_EMAIL</code>{' '}
            in <code className="px-1.5 py-0.5 rounded bg-[#F7F5EF] dark:bg-white/10">src/config/adminConfig.ts</code>{' '}
            and match it in <code className="px-1.5 py-0.5 rounded bg-[#F7F5EF] dark:bg-white/10">firestore.rules</code>.
          </p>
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: AdminTab; label: string; icon: typeof BarChart3; count?: number }> = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'orders', label: 'Orders', icon: Package, count: orders.length },
    { id: 'departures', label: 'Departures & Seats', icon: Calendar },
    { id: 'coupons', label: 'Coupons', icon: Tag, count: coupons.length },
    { id: 'enquiries', label: 'Enquiries', icon: ClipboardList, count: enquiries.length },
    { id: 'newsletter', label: 'Newsletter', icon: Mail, count: newsletterEmails.length },
    { id: 'reviews', label: 'Reviews', icon: MessageSquare, count: reviews.length },
    { id: 'outbox', label: 'Sent Emails', icon: Inbox, count: outboxEmails.length },
    { id: 'catalog', label: 'Places & Inventory', icon: Compass, count: allDestinations.length },
    { id: 'storefront', label: 'Site Customiser', icon: Sliders },
  ];

  const selectedPkg =
    allPackages.find((p) => p.id === selectedPkgId) ?? allPackages[0];

  return (
    <div className="min-h-screen pt-24 pb-20 bg-[#F7F5EF] dark:bg-[#0E1715]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-6">
        {/* Local Demo Banner when DB unreachable or signed out */}
        {isDemoLocalMode && (
          <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-300/80 dark:border-amber-400/30 text-amber-950 dark:text-amber-100 text-xs sm:text-sm font-medium">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-300" />
            <span>Demo local mode: changes saved in this browser only</span>
          </div>
        )}

        {/* Toast feedback */}
        {toast && (
          <div className="fixed bottom-5 right-5 z-40 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#153C35] text-[#F7F5EF] text-xs font-medium shadow-lg border border-white/15">
            <CheckCircle2 className="w-4 h-4 text-[#D8C7A7]" />
            <span>{toast}</span>
          </div>
        )}

        {/* Header */}
        <header className="rounded-2xl bg-[#153C35] text-[#F7F5EF] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-1.5">
            <p className="text-xs uppercase tracking-[0.2em] text-[#D8C7A7] font-semibold">
              ROAMORA Admin Console · Demo Operations
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold">
              Bookings, Payments &amp; Inventory
            </h1>
            <p className="text-xs sm:text-sm text-[#F7F5EF]/80">
              Signed in as <span className="font-semibold text-white">{user.email}</span> ·{' '}
              {firestoreConnected
                ? `Firestore synced (${FIREBASE_PROJECT_ID})`
                : 'Offline / local browser storage'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 text-xs text-[#D8C7A7]">
              <Database className="w-3.5 h-3.5" />
              {firestoreConnected ? 'Cloud DB Active' : 'Local Fallback'}
            </span>
            <button
              type="button"
              onClick={handleExportOrdersCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#D98254] text-white text-xs font-semibold hover:bg-[#C57044] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export orders to CSV
            </button>
            <button
              type="button"
              onClick={() => signOutUser()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </header>

        {/* Navigation tabs */}
        <nav
          className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin"
          aria-label="Admin sections"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveView(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer border ${
                  active
                    ? 'bg-[#153C35] text-[#F7F5EF] border-[#153C35]'
                    : 'bg-white dark:bg-[#13221F] text-[#202522]/80 dark:text-[#EEF1ED]/80 border-[#153C35]/12 dark:border-white/10 hover:border-[#153C35]/40'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-[#F7F5EF] dark:bg-white/10 text-[#153C35] dark:text-[#D8C7A7]'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* TAB 1: DASHBOARD */}
        {activeView === 'dashboard' && (
          <div className="space-y-6">
            {/* KPI Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-5 space-y-1">
                <p className="text-xs uppercase tracking-wider text-[#202522]/60 dark:text-[#EEF1ED]/60 font-semibold">
                  Verified Revenue
                </p>
                <p className="font-serif text-3xl font-bold text-[#153C35] dark:text-[#D8C7A7] tabular-nums">
                  {formatPrice(dashboardStats.verifiedRevenue)}
                </p>
                <p className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60">
                  From verified payment records only
                </p>
              </div>
              <div className="rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-5 space-y-1">
                <p className="text-xs uppercase tracking-wider text-amber-700 dark:text-amber-300 font-semibold">
                  Awaiting Verification
                </p>
                <p className="font-serif text-3xl font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                  {dashboardStats.awaitingCount}
                </p>
                <p className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60">
                  {formatPrice(dashboardStats.submittedPendingInr)} in submitted UPI / bank refs
                </p>
              </div>
              <div className="rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-5 space-y-1">
                <p className="text-xs uppercase tracking-wider text-[#202522]/60 dark:text-[#EEF1ED]/60 font-semibold">
                  Total Orders
                </p>
                <p className="font-serif text-3xl font-bold text-[#153C35] dark:text-[#F7F5EF] tabular-nums">
                  {orders.length}
                </p>
                <p className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60">
                  Refunded total: {formatPrice(dashboardStats.totalRefundedInr)}
                </p>
              </div>
              <div className="rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-5 space-y-1">
                <p className="text-xs uppercase tracking-wider text-rose-700 dark:text-rose-300 font-semibold">
                  Low-Seat Dates (≤ 3 left)
                </p>
                <p className="font-serif text-3xl font-bold text-rose-700 dark:text-rose-300 tabular-nums">
                  {dashboardStats.lowSeatAlerts.length}
                </p>
                <p className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60">
                  Across {allPackages.length} packages × {FRIDAY_DEPARTURES.length} Fridays
                </p>
              </div>
            </div>

            {/* Visual Analytics Overview Charts (Revenue Trends & Destination Inventory) */}
            <AdminAnalyticsCharts
              orders={orders}
              destinations={allDestinations}
              packages={allPackages}
              getDepartureCapacity={getDepartureCapacity}
              getBookedSeats={getBookedSeats}
              getHeldSeats={getHeldSeats}
              onJumpToDepartures={(packageId) => {
                setSelectedPkgId(packageId);
                setActiveView('departures');
              }}
            />

            {/* Orders by status */}
            <div className="rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                  Orders by Status
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveView('orders')}
                  className="text-xs font-semibold text-[#D98254] hover:underline cursor-pointer"
                >
                  Open Orders Queue →
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
                {ORDER_STATUS_OPTIONS.map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => {
                      setOrderStatusFilter(status);
                      setActiveView('orders');
                    }}
                    className="rounded-xl border border-[#153C35]/10 dark:border-white/10 bg-[#F7F5EF]/70 dark:bg-white/5 p-3.5 text-left hover:border-[#D98254] transition-colors cursor-pointer"
                  >
                    <p className="font-serif text-2xl font-bold text-[#153C35] dark:text-[#F7F5EF] tabular-nums">
                      {dashboardStats.statusCounts[status]}
                    </p>
                    <p className="text-[11px] leading-snug text-[#202522]/75 dark:text-[#EEF1ED]/75 mt-1">
                      {status}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* 3-column lower analytics */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Upcoming departures */}
              <div className="rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-6 space-y-4">
                <h2 className="font-serif text-lg font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                  Upcoming Booked Departures
                </h2>
                {dashboardStats.upcomingDepartures.length === 0 ? (
                  <p className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60">
                    No active departure bookings yet.
                  </p>
                ) : (
                  <ul className="space-y-2.5 text-xs">
                    {dashboardStats.upcomingDepartures.map((d) => {
                      const left = getSeatsLeft(d.packageId, d.date, false);
                      return (
                        <li
                          key={`${d.packageId}-${d.date}`}
                          className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#F7F5EF]/70 dark:bg-white/5 border border-[#153C35]/10 dark:border-white/10"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-[#153C35] dark:text-[#F7F5EF] truncate">
                              {d.title}
                            </p>
                            <p className="text-[#202522]/65 dark:text-[#EEF1ED]/65">
                              {formatDepartureDate(d.date)} · {d.orders} order(s)
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-semibold tabular-nums">{d.seats} booked</p>
                            <p
                              className={`text-[11px] tabular-nums ${
                                left <= 3 ? 'text-rose-600 dark:text-rose-300 font-semibold' : 'text-emerald-700 dark:text-emerald-300'
                              }`}
                            >
                              {left} left
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* Low seats alert */}
              <div className="rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-6 space-y-4">
                <h2 className="font-serif text-lg font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                  Low Seats Alert (≤ 3 left)
                </h2>
                {dashboardStats.lowSeatAlerts.length === 0 ? (
                  <p className="text-xs text-emerald-700 dark:text-emerald-300">
                    All upcoming departures currently have more than 3 seats available.
                  </p>
                ) : (
                  <ul className="space-y-2.5 text-xs max-h-72 overflow-y-auto pr-1">
                    {dashboardStats.lowSeatAlerts.slice(0, 12).map((a) => (
                      <li
                        key={`${a.packageId}-${a.date}`}
                        className="flex items-center justify-between gap-2 p-3 rounded-xl bg-rose-50/70 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-400/25"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-rose-900 dark:text-rose-100 truncate">
                            {a.title}
                          </p>
                          <p className="text-rose-800/75 dark:text-rose-200/75">
                            {formatDepartureDate(a.date)} · {a.booked}/{a.capacity} booked
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPkgId(a.packageId);
                            setActiveView('departures');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-rose-700 text-white text-[11px] font-semibold shrink-0 cursor-pointer"
                        >
                          {a.left} left
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Top packages */}
              <div className="rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-6 space-y-4">
                <h2 className="font-serif text-lg font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                  Top Packages
                </h2>
                {dashboardStats.topPackages.length === 0 ? (
                  <p className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60">
                    Bookings placed through checkout will rank top packages here.
                  </p>
                ) : (
                  <ul className="space-y-2.5 text-xs">
                    {dashboardStats.topPackages.map((p, idx) => (
                      <li
                        key={p.title}
                        className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#F7F5EF]/70 dark:bg-white/5 border border-[#153C35]/10 dark:border-white/10"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-[#153C35] dark:text-[#F7F5EF] truncate">
                            {idx + 1}. {p.title}
                          </p>
                          <p className="text-[#202522]/65 dark:text-[#EEF1ED]/65">
                            {p.bookings} booking(s) · {p.seats} traveller(s)
                          </p>
                        </div>
                        <span className="font-bold text-[#153C35] dark:text-[#D8C7A7] tabular-nums shrink-0">
                          {formatPrice(p.revenue)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ORDERS */}
        {activeView === 'orders' && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-4 sm:p-5 space-y-4">
              <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-[#202522]/45 dark:text-[#EEF1ED]/45 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search order #, name, email, payment ref, or package…"
                    className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl bg-[#F7F5EF] dark:bg-white/5 border border-[#153C35]/15 dark:border-white/15 focus:outline-none focus:border-[#D98254]"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65">
                    Showing {visibleOrders.length} of {orders.length}
                  </span>
                  <button
                    type="button"
                    onClick={handleExportOrdersCsv}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#153C35] text-[#F7F5EF] text-xs font-semibold hover:bg-[#1B4C43] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export orders to CSV
                  </button>
                </div>
              </div>

              {/* Status filters */}
              <div className="flex flex-wrap gap-1.5">
                {(['All', ...ORDER_STATUS_OPTIONS] as const).map((status) => {
                  const active = orderStatusFilter === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setOrderStatusFilter(status)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#D98254] text-white border-[#D98254]'
                          : 'bg-[#F7F5EF] dark:bg-white/5 text-[#202522]/75 dark:text-[#EEF1ED]/75 border-[#153C35]/12 dark:border-white/10 hover:border-[#D98254]/60'
                      }`}
                    >
                      {status}
                    </button>
                  );
                })}
              </div>
            </div>

            {visibleOrders.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-10 text-center text-sm text-[#202522]/65 dark:text-[#EEF1ED]/65">
                No orders match the current search or status filter.
              </div>
            ) : (
              <div className="space-y-4">
                {visibleOrders.map((order) => {
                  const expanded = expandedOrderNumber === order.orderNumber;
                  const payments = order.payments ?? [];
                  const hasSubmittedPayment = payments.some((p) => p.status === 'Submitted');
                  const earliestDate = order.items[0]?.departureDate ?? FRIDAY_DEPARTURES[0];
                  const refundPreview = calculateCancellationRefund(
                    earliestDate,
                    order.amountPaidInr,
                  );
                  const latestPayment = order.latestPayment ?? payments[payments.length - 1];

                  return (
                    <div
                      key={order.orderNumber}
                      className="rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 overflow-hidden shadow-xs"
                    >
                      {/* Summary row */}
                      <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-sm font-bold text-[#153C35] dark:text-[#D8C7A7]">
                              {order.orderNumber}
                            </span>
                            <span
                              className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold ${statusBadgeClass(order.status)}`}
                            >
                              {order.status}
                            </span>
                            <span className="text-[11px] text-[#202522]/60 dark:text-[#EEF1ED]/60">
                              {new Date(order.createdAt).toLocaleString('en-IN', {
                                dateStyle: 'medium',
                                timeStyle: 'short',
                              })}
                            </span>
                          </div>
                          <p className="text-sm font-semibold text-[#202522] dark:text-[#F7F5EF]">
                            {order.contactName}{' '}
                            <span className="font-normal text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65">
                              · {order.contactEmail} · {order.contactPhone}
                            </span>
                          </p>
                          <p className="text-xs text-[#202522]/75 dark:text-[#EEF1ED]/75">
                            {order.items
                              .map(
                                (i) =>
                                  `${i.packageTitle} (${formatDepartureDate(i.departureDate)}, ${i.adults}A${i.children ? ` ${i.children}C` : ''}${i.selectedSeats?.length ? ` · Seats ${i.selectedSeats.join(',')}` : ''})`,
                              )
                              .join(' · ')}
                          </p>
                          {latestPayment && (
                            <p className="text-[11px] text-[#202522]/65 dark:text-[#EEF1ED]/65 flex flex-wrap items-center gap-1.5">
                              <CreditCard className="w-3.5 h-3.5 text-[#D98254]" />
                              <span>{paymentMethodLabel(latestPayment.method)}</span>
                              {latestPayment.cardBrand && latestPayment.cardLast4 && (
                                <span>
                                  ({latestPayment.cardBrand} •••• {latestPayment.cardLast4})
                                </span>
                              )}
                              <span>· Ref:</span>
                              <code className="px-1.5 py-0.5 rounded bg-[#F7F5EF] dark:bg-white/10 font-mono text-[10px]">
                                {latestPayment.referenceId}
                              </code>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${paymentRecordBadgeClass(latestPayment.status)}`}
                              >
                                {latestPayment.status}
                              </span>
                            </p>
                          )}
                        </div>

                        <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-2 shrink-0">
                          <div className="text-left lg:text-right text-xs space-y-0.5 tabular-nums">
                            <p className="text-sm font-bold text-[#153C35] dark:text-[#F7F5EF]">
                              Total {formatPrice(order.totalInr)}
                            </p>
                            <p className="text-emerald-700 dark:text-emerald-300 font-medium">
                              Verified paid: {formatPrice(order.amountPaidInr)}
                            </p>
                            <p className="text-[#D98254] font-medium">
                              Balance due: {formatPrice(order.balanceDueInr)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedOrderNumber(expanded ? null : order.orderNumber)
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#153C35]/20 dark:border-white/20 text-xs font-semibold text-[#153C35] dark:text-[#D8C7A7] hover:bg-[#F7F5EF] dark:hover:bg-white/10 cursor-pointer"
                          >
                            {expanded ? (
                              <>
                                Hide details <ChevronUp className="w-3.5 h-3.5" />
                              </>
                            ) : (
                              <>
                                View details <ChevronDown className="w-3.5 h-3.5" />
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Action bar */}
                      <div className="px-5 py-3 bg-[#F7F5EF]/80 dark:bg-white/5 border-t border-[#153C35]/10 dark:border-white/10 flex flex-wrap items-center gap-2">
                        {(hasSubmittedPayment ||
                          order.status === 'Payment submitted: awaiting verification') && (
                          <button
                            type="button"
                            disabled={actionBusy === order.orderNumber}
                            onClick={async () => {
                              setActionBusy(order.orderNumber);
                              await adminVerifyPayment(order.orderNumber);
                              setActionBusy(null);
                              showToast(`Marked payment verified for ${order.orderNumber}.`);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            Mark payment verified
                          </button>
                        )}

                        {order.balanceDueInr > 0 &&
                          order.status !== 'Cancelled' &&
                          order.status !== 'Refunded' && (
                            <button
                              type="button"
                              disabled={actionBusy === order.orderNumber}
                              onClick={async () => {
                                setActionBusy(order.orderNumber);
                                await adminMarkOrderPaid(order.orderNumber, true);
                                setActionBusy(null);
                                showToast(
                                  `Recorded full payment for ${order.orderNumber} (${formatPrice(order.totalInr)}).`,
                                );
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                              Mark balance paid ({formatPrice(order.balanceDueInr)})
                            </button>
                          )}

                        {order.status !== 'Booking Confirmed' &&
                          order.status !== 'Trip Completed' &&
                          order.status !== 'Cancelled' &&
                          order.status !== 'Refunded' && (
                            <button
                              type="button"
                              disabled={actionBusy === order.orderNumber}
                              onClick={async () => {
                                setActionBusy(order.orderNumber);
                                await adminUpdateOrderStatus(
                                  order.orderNumber,
                                  'Booking Confirmed',
                                  'Confirmed by admin console',
                                );
                                setActionBusy(null);
                                showToast(`Booking ${order.orderNumber} confirmed.`);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Confirm booking
                            </button>
                          )}

                        {order.status !== 'Trip Completed' &&
                          order.status !== 'Cancelled' &&
                          order.status !== 'Refunded' && (
                            <button
                              type="button"
                              disabled={actionBusy === order.orderNumber}
                              onClick={async () => {
                                setActionBusy(order.orderNumber);
                                await adminUpdateOrderStatus(
                                  order.orderNumber,
                                  'Trip Completed',
                                  'Marked completed by admin console',
                                );
                                setActionBusy(null);
                                showToast(`Marked ${order.orderNumber} trip completed.`);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#153C35] hover:bg-[#1B4C43] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                            >
                              <Compass className="w-3.5 h-3.5" />
                              Mark trip completed
                            </button>
                          )}

                        {order.status !== 'Cancelled' &&
                          order.status !== 'Refunded' &&
                          order.status !== 'Trip Completed' && (
                            <button
                              type="button"
                              onClick={() => setModalAction({ order, mode: 'cancel' })}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-300 dark:border-rose-400/40 text-rose-700 dark:text-rose-200 hover:bg-rose-50 dark:hover:bg-rose-500/15 text-xs font-semibold cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Cancel
                            </button>
                          )}

                        {order.status !== 'Refunded' && order.amountPaidInr > 0 && (
                          <button
                            type="button"
                            onClick={() => setModalAction({ order, mode: 'refund' })}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-purple-300 dark:border-purple-400/40 text-purple-800 dark:text-purple-200 hover:bg-purple-50 dark:hover:bg-purple-500/15 text-xs font-semibold cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Refund ({formatPrice(refundPreview.refundAmountInr)} · {refundPreview.refundPercent}%)
                          </button>
                        )}

                        <div className="flex-1" />

                        <button
                          type="button"
                          onClick={() =>
                            setDocState({ order, docType: 'receipt', payment: latestPayment })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#13221F] border border-[#153C35]/15 dark:border-white/15 text-[11px] font-medium hover:border-[#D98254] cursor-pointer"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          Receipt
                        </button>
                        <button
                          type="button"
                          onClick={() => setDocState({ order, docType: 'voucher' })}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#13221F] border border-[#153C35]/15 dark:border-white/15 text-[11px] font-medium hover:border-[#D98254] cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Voucher
                        </button>
                        <button
                          type="button"
                          onClick={() => setDocState({ order, docType: 'invoice' })}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#13221F] border border-[#153C35]/15 dark:border-white/15 text-[11px] font-medium hover:border-[#D98254] cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          GST Invoice
                        </button>
                      </div>

                      {/* Expanded detailed view */}
                      {expanded && (
                        <div className="p-5 border-t border-[#153C35]/10 dark:border-white/10 space-y-5 bg-white dark:bg-[#101D1A] text-xs">
                          {/* Complete Booker Details Strip */}
                          <div className="p-4 rounded-xl bg-[#F7F5EF]/80 dark:bg-white/5 border border-[#153C35]/12 dark:border-white/10 space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h3 className="font-semibold text-[#153C35] dark:text-[#D8C7A7] uppercase tracking-wider text-[11px]">
                                Complete Booker Profile &amp; Contact Record
                              </h3>
                              <span className="font-mono text-[11px] text-[#D98254] font-semibold">
                                {order.bookerAccountType ?? (order.ownerUid ? 'Registered Account' : 'Guest Checkout')}
                                {order.currencyUsed ? ` · Currency: ${order.currencyUsed}` : ''}
                              </span>
                            </div>
                            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                              <div>
                                <dt className="text-[10px] opacity-60 uppercase">Full Name</dt>
                                <dd className="font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                                  {order.contactName}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[10px] opacity-60 uppercase">Email Address</dt>
                                <dd className="font-mono">{order.contactEmail}</dd>
                              </div>
                              <div>
                                <dt className="text-[10px] opacity-60 uppercase">Phone / WhatsApp</dt>
                                <dd className="font-mono">{order.contactPhone}</dd>
                              </div>
                              <div>
                                <dt className="text-[10px] opacity-60 uppercase">Account UID / Hub</dt>
                                <dd className="font-mono text-[11px] truncate">
                                  {order.ownerUid || 'Guest'} · {order.pickupCity || 'Hub TBD'}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[10px] opacity-60 uppercase">Payment Status</dt>
                                <dd className="font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                                  {order.paymentStatus} ({order.paymentMode === 'full' ? '100% Full' : '20% Deposit'})
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[10px] opacity-60 uppercase">Payment Method &amp; Ref</dt>
                                <dd className="font-mono text-[11px]">
                                  {paymentMethodLabel(latestPayment?.method ?? order.paymentMethod)}
                                  {latestPayment?.cardBrand && latestPayment?.cardLast4
                                    ? ` (${latestPayment.cardBrand} •••• ${latestPayment.cardLast4})`
                                    : ''}{' '}
                                  · {latestPayment?.referenceId ?? order.paymentRef}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[10px] opacity-60 uppercase">Verified Paid</dt>
                                <dd className="font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                                  {formatPrice(order.amountPaidInr)}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[10px] opacity-60 uppercase">Balance Remaining</dt>
                                <dd className="font-semibold tabular-nums text-[#D98254]">
                                  {formatPrice(order.balanceDueInr)}
                                </dd>
                              </div>
                            </dl>
                            {order.specialRequests && (
                              <p className="text-[11px] text-[#202522]/80 dark:text-[#EEF1ED]/80 pt-1 border-t border-[#153C35]/10 dark:border-white/10">
                                <span className="font-semibold">Special Requests:</span>{' '}
                                {order.specialRequests}
                              </p>
                            )}
                          </div>

                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                            {/* Packages, hotel, meals, bus, stops & amenities */}
                            <div className="space-y-2.5">
                              <h3 className="font-semibold text-[#153C35] dark:text-[#D8C7A7] uppercase tracking-wider text-[11px]">
                                Packages, Coach Seats, Stops &amp; Amenities
                              </h3>
                              {order.items.map((item) => {
                                const mealLabel =
                                  MEAL_PLAN_OPTIONS.find((m) => m.id === item.mealPlan)?.label ??
                                  item.mealPlan;
                                const addOnLabels = item.addOns
                                  .map((id) => BOOKING_ADD_ONS.find((a) => a.id === id)?.name ?? id)
                                  .join(', ');
                                const pickupText = item.pickupStop
                                  ? formatStopLabel(item.pickupStop, 'pickup')
                                  : order.pickupStopLabel ?? '';
                                const dropText = item.dropStop
                                  ? formatStopLabel(item.dropStop, 'drop')
                                  : order.dropStopLabel ?? '';
                                return (
                                  <div
                                    key={item.id}
                                    className="p-3.5 rounded-xl bg-[#F7F5EF]/70 dark:bg-white/5 border border-[#153C35]/10 dark:border-white/10 space-y-1.5"
                                  >
                                    <p className="font-semibold text-sm text-[#153C35] dark:text-[#F7F5EF]">
                                      {item.packageTitle} ({item.durationLabel})
                                    </p>
                                    <p>
                                      <span className="font-medium">Departure:</span>{' '}
                                      {formatDepartureDate(item.departureDate)} ·{' '}
                                      {item.adults} Adult(s), {item.children} Child(ren),{' '}
                                      {item.infants} Infant(s)
                                    </p>
                                    <p>
                                      <span className="font-medium">Bus Coach:</span>{' '}
                                      <span className="font-mono">
                                        {item.coachCode ?? order.busCoachCode ?? 'Standard Coach'}
                                      </span>
                                      {(item.coachType ?? order.busCoachType)
                                        ? ` (${item.coachType ?? order.busCoachType})`
                                        : ''}
                                      {item.selectedSeats && item.selectedSeats.length > 0 && (
                                        <span className="font-mono font-bold text-[#D98254]">
                                          {' '}
                                          · Seats: {item.selectedSeats.join(', ')}
                                        </span>
                                      )}
                                    </p>
                                    {pickupText && (
                                      <p>
                                        <span className="font-medium">Boarding Stop:</span>{' '}
                                        {pickupText}
                                      </p>
                                    )}
                                    {dropText && (
                                      <p>
                                        <span className="font-medium">Return Drop-off Stop:</span>{' '}
                                        {dropText}
                                      </p>
                                    )}
                                    <p>
                                      <span className="font-medium">Hotel:</span> {item.hotelTier}{' '}
                                      · {item.hotelOption}
                                    </p>
                                    <p>
                                      <span className="font-medium">Meal Plan:</span> {mealLabel}
                                    </p>
                                    <p>
                                      <span className="font-medium">Food Preference:</span>{' '}
                                      {item.foodPreference}
                                      {item.allergies ? ` · Allergies: ${item.allergies}` : ''}
                                    </p>
                                    {item.amenities && item.amenities.length > 0 && (
                                      <p className="text-[11px] text-[#202522]/75 dark:text-[#EEF1ED]/75">
                                        <span className="font-medium">Amenities:</span>{' '}
                                        {item.amenities.join(' · ')}
                                      </p>
                                    )}
                                    {addOnLabels && (
                                      <p>
                                        <span className="font-medium">Add-ons:</span> {addOnLabels}
                                      </p>
                                    )}
                                  </div>
                                );
                              })}
                            </div>

                            {/* Travellers */}
                            <div className="space-y-2.5">
                              <h3 className="font-semibold text-[#153C35] dark:text-[#D8C7A7] uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                                <Users className="w-3.5 h-3.5" />
                                Traveller Manifest ({order.travellers.length})
                              </h3>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {order.travellers.map((t, idx) => (
                                  <div
                                    key={t.id}
                                    className="px-3 py-2 rounded-lg bg-[#F7F5EF]/70 dark:bg-white/5 border border-[#153C35]/10 dark:border-white/10 flex items-center justify-between gap-2"
                                  >
                                    <span>
                                      {idx + 1}. <span className="font-medium">{t.fullName}</span>{' '}
                                      <span className="text-[#202522]/60 dark:text-[#EEF1ED]/60">
                                        ({t.category})
                                      </span>
                                    </span>
                                    <span className="tabular-nums font-mono text-[11px] text-[#153C35] dark:text-[#D8C7A7]">
                                      {t.seatNumber ? `Seat ${t.seatNumber} · ` : ''}Age {t.age}
                                    </span>
                                  </div>
                                ))}
                              </div>

                              <div className="p-3 rounded-xl bg-[#F7F5EF]/70 dark:bg-white/5 border border-[#153C35]/10 dark:border-white/10 space-y-1">
                                <p className="font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                                  Cancellation Refund Policy Preview
                                </p>
                                <p className="text-[#202522]/75 dark:text-[#EEF1ED]/75">
                                  {refundPreview.tierLabel} → Eligible refund on verified paid
                                  amount ({formatPrice(order.amountPaidInr)}):{' '}
                                  <span className="font-bold">
                                    {formatPrice(refundPreview.refundAmountInr)} ({refundPreview.refundPercent}%)
                                  </span>
                                </p>
                                {order.cancellation?.reason && (
                                  <p className="text-rose-700 dark:text-rose-300">
                                    Cancelled reason: {order.cancellation.reason}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Payment Records */}
                          <div className="space-y-2.5">
                            <h3 className="font-semibold text-[#153C35] dark:text-[#D8C7A7] uppercase tracking-wider text-[11px]">
                              Payment Records ({payments.length})
                            </h3>
                            {payments.length === 0 ? (
                              <p className="text-[#202522]/60 dark:text-[#EEF1ED]/60">
                                Legacy order record · Ref {order.paymentRef}
                              </p>
                            ) : (
                              <div className="overflow-x-auto rounded-xl border border-[#153C35]/12 dark:border-white/10">
                                <table className="w-full text-left text-xs">
                                  <thead className="bg-[#F7F5EF] dark:bg-white/5 text-[#153C35] dark:text-[#D8C7A7]">
                                    <tr>
                                      <th className="px-3 py-2 font-semibold">Payment ID / Time</th>
                                      <th className="px-3 py-2 font-semibold">Method</th>
                                      <th className="px-3 py-2 font-semibold">Reference ID</th>
                                      <th className="px-3 py-2 font-semibold">Amount</th>
                                      <th className="px-3 py-2 font-semibold">Balance After</th>
                                      <th className="px-3 py-2 font-semibold">Status</th>
                                      <th className="px-3 py-2 font-semibold text-right">Action</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#153C35]/10 dark:divide-white/10">
                                    {payments.map((p) => (
                                      <tr key={p.id}>
                                        <td className="px-3 py-2">
                                          <p className="font-mono text-[11px]">{p.id}</p>
                                          <p className="text-[10px] text-[#202522]/60 dark:text-[#EEF1ED]/60">
                                            {new Date(p.createdAt).toLocaleString('en-IN')}
                                          </p>
                                        </td>
                                        <td className="px-3 py-2">
                                          {paymentMethodLabel(p.method)}
                                          {p.cardBrand && p.cardLast4 && (
                                            <span className="block text-[10px] text-[#202522]/60 dark:text-[#EEF1ED]/60">
                                              {p.cardBrand} •••• {p.cardLast4}
                                            </span>
                                          )}
                                        </td>
                                        <td className="px-3 py-2 font-mono">{p.referenceId}</td>
                                        <td className="px-3 py-2 font-semibold tabular-nums">
                                          {formatPrice(p.amountInr)}
                                        </td>
                                        <td className="px-3 py-2 tabular-nums">
                                          {formatPrice(p.balanceDueAfterInr)}
                                        </td>
                                        <td className="px-3 py-2">
                                          <span
                                            className={`px-2 py-0.5 rounded text-[10px] font-semibold ${paymentRecordBadgeClass(p.status)}`}
                                          >
                                            {p.status}
                                          </span>
                                          {p.verifiedAt && (
                                            <span className="block text-[10px] text-[#202522]/55 dark:text-[#EEF1ED]/55 mt-0.5">
                                              Verified {new Date(p.verifiedAt).toLocaleDateString('en-IN')}
                                            </span>
                                          )}
                                        </td>
                                        <td className="px-3 py-2 text-right space-x-1.5 whitespace-nowrap">
                                          {p.status === 'Submitted' && (
                                            <button
                                              type="button"
                                              onClick={async () => {
                                                await adminVerifyPayment(order.orderNumber, p.id);
                                                showToast(`Verified payment ${p.referenceId}.`);
                                              }}
                                              className="px-2 py-1 rounded bg-amber-600 text-white text-[10px] font-semibold hover:bg-amber-700 cursor-pointer"
                                            >
                                              Verify
                                            </button>
                                          )}
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setDocState({
                                                order,
                                                docType: 'receipt',
                                                payment: p,
                                              })
                                            }
                                            className="px-2 py-1 rounded border border-[#153C35]/20 dark:border-white/20 text-[10px] font-semibold hover:border-[#D98254] cursor-pointer"
                                          >
                                            Receipt
                                          </button>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: DEPARTURES & SEATS */}
        {activeView === 'departures' && (() => {
          const coach = getCoachInfoForPackage(
            selectedPkg,
            getDepartureCapacity(selectedPkg.id, FRIDAY_DEPARTURES[0]),
          );
          const pkgAmenities = getPackageAmenities(selectedPkg);
          const { pickupStops, dropStops } = getStopsForPackage(selectedPkg);

          return (
            <div className="rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                    Friday Bus Coach Departures &amp; Seat Manifest
                  </h2>
                  <p className="text-xs text-[#202522]/70 dark:text-[#EEF1ED]/70 mt-1">
                    Manage coach capacity, inspect occupied bus seat numbers, and verify pickup/drop stops (18 Dec 2026 – 26 Mar 2027).
                  </p>
                </div>
                <div className="w-full sm:w-80">
                  <label className="block text-xs font-semibold text-[#153C35] dark:text-[#D8C7A7] mb-1">
                    Select Package
                  </label>
                  <select
                    value={selectedPkgId}
                    onChange={(e) => setSelectedPkgId(e.target.value)}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                  >
                    {allPackages.map((pkg) => (
                      <option key={pkg.id} value={pkg.id} className="text-[#202522]">
                        {pkg.title} ({pkg.destinationName}){pkg.addedByAdmin ? ' · Admin Added' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Bus Coach, Stops & Amenities Summary Strip */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-xl bg-[#F7F5EF] dark:bg-white/5 border border-[#153C35]/10 dark:border-white/10 text-xs">
                <div className="space-y-1">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D98254]">
                    Assigned Coach &amp; Layout
                  </p>
                  <p className="font-mono font-bold text-[#153C35] dark:text-[#D8C7A7]">
                    {coach.coachCode} ({coach.layout})
                  </p>
                  <p className="text-[#202522]/75 dark:text-[#EEF1ED]/75">{coach.coachType}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D98254]">
                    Boarding &amp; Drop-off Stops ({pickupStops.length})
                  </p>
                  <p className="text-[#202522]/80 dark:text-[#EEF1ED]/80 leading-relaxed">
                    First Pickup: {formatStopLabel(pickupStops[0], 'pickup')}
                  </p>
                  <p className="text-[#202522]/70 dark:text-[#EEF1ED]/70 leading-relaxed">
                    Primary Return: {formatStopLabel(dropStops[0], 'drop')}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D98254]">
                    Onboard Amenities ({pkgAmenities.length})
                  </p>
                  <p className="text-[#202522]/75 dark:text-[#EEF1ED]/75 leading-relaxed">
                    {pkgAmenities.slice(0, 5).join(' · ')}
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#153C35]/12 dark:border-white/10">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#F7F5EF] dark:bg-white/5 text-[#153C35] dark:text-[#D8C7A7]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Departure Date</th>
                      <th className="px-4 py-3 font-semibold">Capacity</th>
                      <th className="px-4 py-3 font-semibold">Booked</th>
                      <th className="px-4 py-3 font-semibold">Held (Cart)</th>
                      <th className="px-4 py-3 font-semibold">Seats Left</th>
                      <th className="px-4 py-3 font-semibold">Occupied Bus Seats &amp; Orders</th>
                      <th className="px-4 py-3 font-semibold text-right">Adjust Capacity</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#153C35]/10 dark:divide-white/10">
                    {FRIDAY_DEPARTURES.map((date) => {
                      const cap = getDepartureCapacity(selectedPkg.id, date);
                      const booked = getBookedSeats(selectedPkg.id, date);
                      const held = getHeldSeats(selectedPkg.id, date, false);
                      const left = getSeatsLeft(selectedPkg.id, date, false);
                      const occupiedNums = getOccupiedSeatNumbers(selectedPkg.id, date);
                      const matchingOrders = orders.filter(
                        (o) =>
                          o.status !== 'Cancelled' &&
                          o.status !== 'Refunded' &&
                          o.items.some(
                            (it) =>
                              it.packageId === selectedPkg.id && it.departureDate === date,
                          ),
                      );
                      return (
                        <tr key={date}>
                          <td className="px-4 py-3 font-medium whitespace-nowrap">
                            {formatDepartureDate(date)}
                            <span className="block text-[11px] text-[#202522]/55 dark:text-[#EEF1ED]/55 font-mono">
                              {date}
                            </span>
                          </td>
                          <td className="px-4 py-3 tabular-nums font-semibold">{cap}</td>
                          <td className="px-4 py-3 tabular-nums">{booked}</td>
                          <td className="px-4 py-3 tabular-nums">{held}</td>
                          <td className="px-4 py-3 tabular-nums whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded text-xs font-semibold ${
                                left === 0
                                  ? 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200'
                                  : left <= 3
                                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200'
                                    : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                              }`}
                            >
                              {left} left
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            {occupiedNums.length > 0 ? (
                              <div className="space-y-1">
                                <p className="font-mono text-[11px] font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                                  {occupiedNums.join(', ')}
                                </p>
                                {matchingOrders.length > 0 && (
                                  <p className="text-[10px] text-[#202522]/65 dark:text-[#EEF1ED]/65">
                                    Orders:{' '}
                                    {matchingOrders
                                      .map(
                                        (mo) =>
                                          `${mo.orderNumber} (${mo.contactName} · ${mo.paymentStatus})`,
                                      )
                                      .join(' · ')}
                                  </p>
                                )}
                              </div>
                            ) : (
                              <span className="text-[11px] text-[#202522]/50 dark:text-[#EEF1ED]/50">
                                {booked > 0 ? `${booked} seat(s) booked` : 'All seats open'}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={async () => {
                                  const next = Math.max(booked, cap - 1);
                                  await adminSetDepartureCapacity(selectedPkg.id, date, next);
                                }}
                                className="w-7 h-7 rounded-lg border border-[#153C35]/20 dark:border-white/20 hover:bg-[#F7F5EF] dark:hover:bg-white/10 font-bold cursor-pointer"
                                aria-label="Decrease capacity"
                              >
                                −
                              </button>
                              <input
                                type="number"
                                min={booked}
                                max={60}
                                value={cap}
                                onChange={async (e) => {
                                  const val = Math.max(booked, Math.min(60, Number(e.target.value) || 0));
                                  await adminSetDepartureCapacity(selectedPkg.id, date, val);
                                }}
                                className="w-14 text-center py-1 rounded-lg bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15 tabular-nums text-xs"
                              />
                              <button
                                type="button"
                                onClick={async () => {
                                  await adminSetDepartureCapacity(selectedPkg.id, date, Math.min(60, cap + 1));
                                }}
                                className="w-7 h-7 rounded-lg border border-[#153C35]/20 dark:border-white/20 hover:bg-[#F7F5EF] dark:hover:bg-white/10 font-bold cursor-pointer"
                                aria-label="Increase capacity"
                              >
                                +
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })()}

        {/* TAB 4: COUPONS */}
        {activeView === 'coupons' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleSaveCoupon}
              className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-6 space-y-4 h-fit"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                  {editingCouponCode ? `Edit ${editingCouponCode}` : 'Create Coupon'}
                </h2>
                {editingCouponCode && (
                  <button
                    type="button"
                    onClick={resetCouponForm}
                    className="text-xs text-[#D98254] hover:underline cursor-pointer"
                  >
                    Cancel edit
                  </button>
                )}
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1">Code</label>
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="e.g. WINTER15"
                    className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15 font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Label / Description</label>
                  <input
                    type="text"
                    value={couponLabel}
                    onChange={(e) => setCouponLabel(e.target.value)}
                    placeholder="15% off winter departures"
                    className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Type</label>
                    <select
                      value={couponType}
                      onChange={(e) => setCouponType(e.target.value as 'percent' | 'flat')}
                      className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                    >
                      <option value="percent" className="text-[#202522]">Percent (%)</option>
                      <option value="flat" className="text-[#202522]">Flat (₹)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Value</label>
                    <input
                      type="number"
                      min={1}
                      value={couponValue}
                      onChange={(e) => setCouponValue(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15 tabular-nums"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Min Order (₹)</label>
                    <input
                      type="number"
                      min={0}
                      value={couponMinOrder}
                      onChange={(e) => setCouponMinOrder(e.target.value)}
                      placeholder="Optional"
                      className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15 tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Min Travellers</label>
                    <input
                      type="number"
                      min={1}
                      value={couponMinTravellers}
                      onChange={(e) => setCouponMinTravellers(e.target.value)}
                      placeholder="Optional"
                      className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15 tabular-nums"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Expiry Date</label>
                  <input
                    type="date"
                    value={couponExpiry}
                    onChange={(e) => setCouponExpiry(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                  />
                </div>
              </div>

              {couponError && (
                <p className="text-xs text-rose-600 dark:text-rose-300">{couponError}</p>
              )}

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#153C35] text-[#F7F5EF] text-xs font-semibold hover:bg-[#1B4C43] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {editingCouponCode ? 'Update Coupon' : 'Save Coupon'}
              </button>
            </form>

            <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-6 space-y-4">
              <h2 className="font-serif text-xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                Active &amp; Disabled Coupons ({coupons.length})
              </h2>
              <div className="space-y-3">
                {coupons.map((c) => (
                  <div
                    key={c.code}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-[#F7F5EF]/70 dark:bg-white/5 border border-[#153C35]/10 dark:border-white/10"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-[#153C35] dark:text-[#D8C7A7]">
                          {c.code}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#153C35]/10 dark:bg-white/10 text-[11px] font-semibold">
                          {c.type === 'percent' ? `${c.value}% OFF` : `${formatPrice(c.value)} OFF`}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                            c.active
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                              : 'bg-stone-200 text-stone-700 dark:bg-white/15 dark:text-stone-300'
                          }`}
                        >
                          {c.active ? 'Enabled' : 'Disabled'}
                        </span>
                      </div>
                      <p className="text-xs text-[#202522]/80 dark:text-[#EEF1ED]/80">{c.label}</p>
                      <p className="text-[11px] text-[#202522]/55 dark:text-[#EEF1ED]/55">
                        {c.minOrderInr ? `Min order ${formatPrice(c.minOrderInr)} · ` : ''}
                        {c.minTravellers ? `Min ${c.minTravellers} travellers · ` : ''}
                        {c.expiresAt ? `Expires ${c.expiresAt}` : 'No expiry'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditCoupon(c)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#153C35]/20 dark:border-white/20 text-xs font-medium hover:border-[#D98254] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminToggleCoupon(c.code);
                          showToast(`${c.active ? 'Disabled' : 'Enabled'} coupon ${c.code}.`);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#153C35] text-white text-xs font-medium hover:bg-[#1B4C43] cursor-pointer"
                      >
                        {c.active ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminDeleteCoupon(c.code);
                          if (editingCouponCode === c.code) resetCouponForm();
                          showToast(`Deleted coupon ${c.code}.`);
                        }}
                        className="p-1.5 rounded-lg text-rose-600 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/15 cursor-pointer"
                        aria-label={`Delete ${c.code}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: ENQUIRIES */}
        {activeView === 'enquiries' && (
          <div className="rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-serif text-xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                Custom Trip Enquiries ({enquiries.length})
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {(['All', ...ENQUIRY_STATUS_OPTIONS] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setEnquiryFilter(s)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                      enquiryFilter === s
                        ? 'bg-[#D98254] text-white border-[#D98254]'
                        : 'bg-[#F7F5EF] dark:bg-white/5 border-[#153C35]/12 dark:border-white/10'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {visibleEnquiries.length === 0 ? (
              <p className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60 py-6 text-center">
                No custom trip enquiries recorded in this browser yet.
              </p>
            ) : (
              <div className="space-y-3">
                {visibleEnquiries.map((eq) => (
                  <div
                    key={eq.id}
                    className="p-4 rounded-xl bg-[#F7F5EF]/70 dark:bg-white/5 border border-[#153C35]/10 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <p className="font-semibold text-sm text-[#153C35] dark:text-[#F7F5EF]">
                        {eq.destination} · {eq.fullName}
                      </p>
                      <p className="text-[#202522]/70 dark:text-[#EEF1ED]/70">
                        Ref: <span className="font-mono">{eq.id}</span> · {eq.email} ·{' '}
                        {eq.phone}
                      </p>
                      <p className="text-[#202522]/65 dark:text-[#EEF1ED]/65">
                        {eq.departureDate} → {eq.returnDate} · {eq.travellers} traveller(s) ·{' '}
                        {eq.accommodation} · {eq.mealPlan}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={eq.status ?? 'New'}
                        onChange={(e) => {
                          const next = enquiries.map((item) =>
                            item.id === eq.id
                              ? { ...item, status: e.target.value as EnquiryStatus }
                              : item,
                          );
                          persistEnquiries(next);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#13221F] border border-[#153C35]/20 dark:border-white/20 text-xs"
                      >
                        {ENQUIRY_STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt} className="text-[#202522]">
                            {opt}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          persistEnquiries(enquiries.filter((i) => i.id !== eq.id))
                        }
                        className="p-1.5 rounded-lg text-rose-600 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/15 cursor-pointer"
                        aria-label="Delete enquiry"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 6: NEWSLETTER */}
        {activeView === 'newsletter' && (
          <div className="rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                  Newsletter Subscribers ({newsletterEmails.length})
                </h2>
                <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65 mt-0.5">
                  Emails captured from the footer newsletter form.
                </p>
              </div>
              {newsletterEmails.length > 0 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyNewsletter}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#153C35]/20 dark:border-white/20 text-xs font-semibold cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {copiedNewsletter ? 'Copied!' : 'Copy all'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      triggerCsvDownload('roamora-newsletter.csv', [
                        ['Email'],
                        ...newsletterEmails.map((em) => [em]),
                      ])
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#153C35] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export CSV
                  </button>
                </div>
              )}
            </div>

            {newsletterEmails.length === 0 ? (
              <p className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60 py-6 text-center">
                No newsletter subscribers yet. Add one using the form in the website footer.
              </p>
            ) : (
              <ul className="divide-y divide-[#153C35]/10 dark:divide-white/10 rounded-xl border border-[#153C35]/12 dark:border-white/10">
                {newsletterEmails.map((em) => (
                  <li key={em} className="flex items-center justify-between px-4 py-3 text-sm">
                    <span className="font-mono text-xs sm:text-sm">{em}</span>
                    <button
                      type="button"
                      onClick={() => {
                        removeNewsletterEmail(em);
                        showToast(`Removed ${em} from newsletter list.`);
                      }}
                      className="text-xs text-rose-600 dark:text-rose-300 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* TAB 7: REVIEWS */}
        {activeView === 'reviews' && (
          <div className="rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-6 space-y-4">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                Traveller Reviews Moderation ({reviews.length})
              </h2>
              <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65 mt-0.5">
                Toggle whether each review is visible or hidden.
              </p>
            </div>
            <div className="space-y-3">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-start justify-between gap-4 ${
                    rev.visible
                      ? 'bg-[#F7F5EF]/70 dark:bg-white/5 border-[#153C35]/12 dark:border-white/10'
                      : 'bg-stone-100/70 dark:bg-white/[0.02] border-dashed border-stone-300 dark:border-white/15 opacity-75'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-[#153C35] dark:text-[#F7F5EF]">
                        {rev.authorName}
                      </span>
                      <span className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60">
                        · {rev.destinationName} · {rev.date}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-300 text-xs font-semibold">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        {rev.rating}/5
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          rev.visible
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                            : 'bg-stone-200 text-stone-700 dark:bg-white/15 dark:text-stone-300'
                        }`}
                      >
                        {rev.visible ? 'Visible' : 'Hidden'}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#202522]/80 dark:text-[#EEF1ED]/80 leading-relaxed">
                      “{rev.comment}”
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      toggleReviewVisibility(rev.id);
                      showToast(
                        rev.visible
                          ? `Hid review by ${rev.authorName}.`
                          : `Published review by ${rev.authorName}.`,
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#153C35]/20 dark:border-white/20 text-xs font-semibold hover:border-[#D98254] shrink-0 cursor-pointer"
                  >
                    {rev.visible ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" /> Hide
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" /> Show
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 8: SENT EMAILS OUTBOX */}
        {activeView === 'outbox' && (
          <div className="space-y-6">
            {/* Compose & Dispatch Email Notification */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setNotifyError('');
                const toVal = notifyTo.trim();
                if (!toVal) {
                  setNotifyError('Enter a recipient email or click "Use all subscribers".');
                  return;
                }
                if (notifySubject.trim().length < 3 || notifyBody.trim().length < 6) {
                  setNotifyError('Enter both a subject line and a message body.');
                  return;
                }
                notifyOutboxEmail({
                  to: toVal,
                  orderNumber: 'ADMIN-NOTICE',
                  category: 'notice',
                  subject: notifySubject.trim(),
                  body: notifyBody.trim(),
                });
                showToast(`Notification logged to Sent Emails for ${toVal}.`);
                setNotifySubject('');
                setNotifyBody('');
              }}
              className="rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-serif text-xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                    Compose Email Notification
                  </h2>
                  <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65 mt-0.5">
                    Dispatch announcements (new destinations, departure alerts, or custom replies) to
                    the Outbox and open in your mail client if needed.
                  </p>
                </div>
                {newsletterEmails.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setNotifyTo(newsletterEmails.join(', '))}
                    className="px-3 py-1.5 rounded-lg border border-[#153C35]/20 dark:border-white/20 text-xs font-medium hover:border-[#D98254] cursor-pointer"
                  >
                    Use all {newsletterEmails.length} subscriber(s)
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1">Recipient Email(s)</label>
                  <input
                    type="text"
                    value={notifyTo}
                    onChange={(e) => setNotifyTo(e.target.value)}
                    placeholder="customer@example.com or subscriber list"
                    className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Subject</label>
                  <input
                    type="text"
                    value={notifySubject}
                    onChange={(e) => setNotifySubject(e.target.value)}
                    placeholder="[ROAMORA] New Hidden Gem Published / Trip Update"
                    className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                  />
                </div>
              </div>
              <div className="text-xs">
                <label className="block font-semibold mb-1">Message Body</label>
                <textarea
                  rows={3}
                  value={notifyBody}
                  onChange={(e) => setNotifyBody(e.target.value)}
                  placeholder="Write the email notification message..."
                  className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                />
              </div>
              {notifyError && (
                <p className="text-xs text-rose-600 dark:text-rose-300">{notifyError}</p>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#153C35] text-white text-xs font-semibold hover:bg-[#1B4C43] cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  Log Email Notification
                </button>
                {notifyTo.trim() && notifySubject.trim() && (
                  <a
                    href={`mailto:${encodeURIComponent(notifyTo.trim())}?subject=${encodeURIComponent(
                      notifySubject.trim(),
                    )}&body=${encodeURIComponent(notifyBody.trim())}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#153C35]/20 dark:border-white/20 text-xs font-semibold hover:border-[#D98254]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open in Email App
                  </a>
                )}
              </div>
            </form>

            <div className="rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-6 space-y-4">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                  Sent Emails Outbox ({outboxEmails.length})
                </h2>
                <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65 mt-0.5">
                  Automated &amp; admin-dispatched log of confirmation, payment, verification,
                  cancellation, refund, new place publication, enquiry, and newsletter messages.
                </p>
              </div>

              {outboxEmails.length === 0 ? (
                <p className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60 py-6 text-center">
                  No outgoing emails logged yet. Place an order, publish a new place, submit an
                  enquiry, or subscribe to the newsletter to generate messages here.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {outboxEmails.map((em) => {
                    const open = expandedEmailId === em.id;
                    return (
                      <div
                        key={em.id}
                        className="rounded-xl border border-[#153C35]/12 dark:border-white/10 bg-[#F7F5EF]/60 dark:bg-white/5 overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => setExpandedEmailId(open ? null : em.id)}
                          className="w-full px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-left cursor-pointer hover:bg-[#F7F5EF] dark:hover:bg-white/10"
                        >
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${outboxCategoryBadge(em.category)}`}
                              >
                                {em.category}
                              </span>
                              <span className="font-mono text-[11px] text-[#153C35] dark:text-[#D8C7A7]">
                                {em.orderNumber}
                              </span>
                              <span className="text-xs font-semibold truncate">{em.subject}</span>
                            </div>
                            <p className="text-[11px] text-[#202522]/65 dark:text-[#EEF1ED]/65">
                              To: {em.to}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-[#202522]/55 dark:text-[#EEF1ED]/55 shrink-0">
                            <span>{new Date(em.sentAt).toLocaleString('en-IN')}</span>
                            {open ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </div>
                        </button>
                        {open && (
                          <div className="px-4 py-3.5 border-t border-[#153C35]/10 dark:border-white/10 bg-white dark:bg-[#101D1A] space-y-3">
                            <pre className="text-xs whitespace-pre-wrap font-sans leading-relaxed text-[#202522]/85 dark:text-[#EEF1ED]/85">
                              {em.body}
                            </pre>
                            <div className="pt-2 border-t border-[#153C35]/10 dark:border-white/10 flex justify-end">
                              <a
                                href={`mailto:${encodeURIComponent(em.to)}?subject=${encodeURIComponent(
                                  em.subject,
                                )}&body=${encodeURIComponent(em.body)}`}
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D98254] hover:underline"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                Send via Email Client
                              </a>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 9: PLACES, INVENTORY & SOURCE AUDIT */}
        {activeView === 'catalog' && (() => {
          const totalDepartureSlots = allPackages.length * FRIDAY_DEPARTURES.length;
          let totalCapacitySeats = 0;
          let totalBookedSeats = 0;
          for (const pkg of allPackages) {
            for (const date of FRIDAY_DEPARTURES) {
              totalCapacitySeats += getDepartureCapacity(pkg.id, date);
              totalBookedSeats += getBookedSeats(pkg.id, date);
            }
          }
          const localDestCount = allDestinations.filter(
            (d) => getTravelScope(d.id, d.region, d.travelScopeOverride) === 'Local',
          ).length;
          const nationalDestCount = allDestinations.filter(
            (d) => getTravelScope(d.id, d.region, d.travelScopeOverride) === 'National',
          ).length;
          const intlDestCount = allDestinations.filter(
            (d) => getTravelScope(d.id, d.region, d.travelScopeOverride) === 'International',
          ).length;

          const resetPlaceForm = () => {
            setEditingPlaceId(null);
            setPlaceName('');
            setPlaceStateCountry('');
            setPlaceRegion('Domestic');
            setPlaceScope('Local');
            setPlaceDiscoveryStatus('Offbeat');
            setPlaceTheme('');
            setPlaceShortDesc('');
            setPlaceIntro('');
            setPlaceGeography('');
            setPlaceBestTime('October to March brings crisp weather and clear scenic views.');
            setPlaceDuration('3 Days / 2 Nights');
            setPlaceBudgetTier('₹10,000 – ₹25,000');
            setPlaceApproxBudget('Indicative ₹11,500 per person (3-star-style)');
            setPlaceImage(COVER_IMAGE_PRESETS[0].src);
            setPlaceAttractions('');
            setPlaceThingsToDo('');
            setPlaceFoods('');
            setPlaceTips('');
            setPlaceLat('12.9716');
            setPlaceLng('77.5946');
            setCreateLinkedPkg(true);
            setLinkedPkgPrice('12500');
            setLinkedPkgNights('2');
            setLinkedPkgTier('3-star-style');
            setLinkedPkgSeats('12');
            setPlaceFormError('');
          };

          const handleEditPlace = (dest: Destination) => {
            setEditingPlaceId(dest.id);
            setPlaceName(dest.name);
            setPlaceStateCountry(dest.stateOrCountry);
            setPlaceRegion(dest.region);
            setPlaceScope(getTravelScope(dest.id, dest.region, dest.travelScopeOverride));
            setPlaceDiscoveryStatus(dest.discoveryStatusOverride ?? 'Offbeat');
            setPlaceTheme(dest.theme);
            setPlaceShortDesc(dest.shortDescription);
            setPlaceIntro(dest.introduction);
            setPlaceGeography(dest.geography);
            setPlaceBestTime(dest.bestTimeToVisit);
            setPlaceDuration(dest.suggestedDuration);
            setPlaceBudgetTier(dest.budgetTier);
            setPlaceApproxBudget(dest.approximateBudget);
            setPlaceImage(dest.image);
            setPlaceAttractions(dest.attractions.join(', '));
            setPlaceThingsToDo(dest.thingsToDo.join(', '));
            setPlaceFoods(dest.localFoods.map((f) => `${f.name} (${f.diet})`).join(', '));
            setPlaceTips(dest.travelTips.join(', '));
            setPlaceLat(String(dest.coordinates?.lat ?? 12.9716));
            setPlaceLng(String(dest.coordinates?.lng ?? 77.5946));
            const existingPkg = allPackages.find((p) => p.destinationId === dest.id);
            if (existingPkg) {
              setCreateLinkedPkg(true);
              setLinkedPkgPrice(String(existingPkg.indicativePriceInr ?? 12500));
              setLinkedPkgNights(String(existingPkg.nights));
              setLinkedPkgTier(existingPkg.comfortTier);
            } else {
              setCreateLinkedPkg(false);
            }
            setPlaceFormError('');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          };

          const handleSavePlace = async (e: React.FormEvent) => {
            e.preventDefault();
            setPlaceFormError('');
            if (placeName.trim().length < 2) {
              setPlaceFormError('Enter a destination name (at least 2 characters).');
              return;
            }
            if (placeStateCountry.trim().length < 2) {
              setPlaceFormError('Enter the state or country (e.g. Karnataka, India).');
              return;
            }
            if (placeShortDesc.trim().length < 10) {
              setPlaceFormError('Enter a short description (at least 10 characters).');
              return;
            }

            const id =
              editingPlaceId ||
              slugifyPlaceId(placeName) ||
              `place-${Date.now().toString(36)}`;
            const existingBuiltinConflict = !editingPlaceId && DESTINATIONS.some((d) => d.id === id);
            const finalId = existingBuiltinConflict ? `${id}-${Date.now().toString(36).slice(-4)}` : id;

            const splitCsv = (raw: string, fallback: string[]) => {
              const items = raw
                .split(/[\n,]+/)
                .map((s) => s.trim())
                .filter(Boolean);
              return items.length > 0 ? items : fallback;
            };

            const attractions = splitCsv(placeAttractions, [
              `${placeName.trim()} Scenic Viewpoint`,
              'Local Heritage & Nature Trail',
              'Sunset Overlook',
            ]);
            const thingsToDo = splitCsv(placeThingsToDo, [
              'Guided local exploration',
              'Nature photography & walks',
              'Regional culinary tasting',
            ]);
            const rawFoodItems = splitCsv(placeFoods, [
              `${placeName.trim()} Special Thali (Vegetarian)`,
            ]);
            const localFoods = rawFoodItems.map((entry) => {
              const lower = entry.toLowerCase();
              const diet: 'Vegetarian' | 'Non-Vegetarian' | 'Both Available' =
                lower.includes('non-veg') || lower.includes('fish') || lower.includes('chicken') || lower.includes('pork') || lower.includes('mutton')
                  ? 'Non-Vegetarian'
                  : lower.includes('veg')
                    ? 'Vegetarian'
                    : 'Both Available';
              const cleanName = entry.replace(/\s*\((veg|vegetarian|non-veg|non-vegetarian)\)\s*/gi, '').trim();
              return {
                name: cleanName || entry,
                description: `Traditional regional speciality prepared fresh for travellers visiting ${placeName.trim()}.`,
                diet,
              };
            });
            const travelTips = splitCsv(placeTips, [
              'Carry comfortable walking shoes and a light weather layer.',
              'Start sightseeing early in the morning for quiet trails.',
            ]);

            const parsedLat = Number(placeLat);
            const parsedLng = Number(placeLng);
            const coordinates =
              Number.isFinite(parsedLat) && Number.isFinite(parsedLng)
                ? { lat: parsedLat, lng: parsedLng }
                : undefined;

            const nightsNum = Math.max(1, Math.min(12, Math.floor(Number(linkedPkgNights) || 2)));
            const priceNum = Math.max(2500, Math.floor(Number(linkedPkgPrice) || 12500));
            const seatsNum = Math.max(1, Math.min(60, Math.floor(Number(linkedPkgSeats) || DEFAULT_SEATS_PER_DATE)));

            const newDest: Destination = {
              id: finalId,
              name: placeName.trim(),
              stateOrCountry: placeStateCountry.trim(),
              region: placeRegion,
              theme: placeTheme.trim() || `${placeDiscoveryStatus} ${placeScope.toLowerCase()} escape`,
              shortDescription: placeShortDesc.trim(),
              introduction:
                placeIntro.trim() ||
                `${placeName.trim()} in ${placeStateCountry.trim()} is an ${placeDiscoveryStatus.toLowerCase()} destination curated via ROAMORA Admin Console. ${placeShortDesc.trim()}`,
              geography:
                placeGeography.trim() ||
                `Located in ${placeStateCountry.trim()} with scenic landscapes suited for ${placeDuration}.`,
              bestTimeToVisit: placeBestTime.trim() || 'October to March',
              seasonTags: ['Winter', 'Post-Monsoon', 'Spring'],
              categories: ['Nature Retreats', 'Offbeat Exploration', 'Weekend Trips'],
              budgetTier: placeBudgetTier,
              approximateBudget:
                placeApproxBudget.trim() ||
                `Indicative ${formatInr(priceNum)} per person (${linkedPkgTier})`,
              suggestedDuration: placeDuration.trim() || `${nightsNum + 1} Days / ${nightsNum} Nights`,
              durationCategory:
                nightsNum <= 1 ? '1–2 Days' : nightsNum <= 3 ? '3–4 Days' : '5+ Days',
              image: placeImage.trim() || COVER_IMAGE_PRESETS[0].src,
              imageAlt: `${placeName.trim()} scenic view`,
              attractions,
              thingsToDo,
              suggestedItinerary: [
                {
                  day: 'Day 1',
                  title: `Arrival & explore ${placeName.trim()}`,
                  details: `Arrive in ${placeName.trim()}, check into your ${linkedPkgTier} accommodation, and visit ${attractions[0]}.`,
                },
                {
                  day: `Day ${nightsNum + 1}`,
                  title: `Morning highlights & departure`,
                  details: `Enjoy regional breakfast (${localFoods[0]?.name ?? 'local speciality'}) and depart with scenic stops along the route.`,
                },
              ],
              availableTiers: ['3-star-style', '4-star-style'],
              accommodationSummary: [
                {
                  tier: '3-star-style',
                  label: '3-Star Comfort Stays',
                  options: [`${placeName.trim()} Courtyard Homestay`, `${placeName.trim()} Heritage Cottages`],
                },
                {
                  tier: '4-star-style',
                  label: '4-Star Boutique Stays',
                  options: [`${placeName.trim()} Hilltop Retreat`],
                },
              ],
              localFoods,
              suggestedMealPlans: ['Breakfast Included', 'Half Board', 'Full Board'],
              travelTips,
              importantNotice:
                'Added via ROAMORA Admin Console CMS — indicative demonstration details stored in Firestore & browser storage.',
              coordinates,
              travelScopeOverride: placeScope,
              discoveryStatusOverride: placeDiscoveryStatus,
              addedByAdmin: true,
              sourceLabel: 'Admin Console CMS',
            };

            const existingLinkedPkg = allPackages.find((p) => p.destinationId === finalId);
            const linkedPkg: TravelPackage | undefined = createLinkedPkg
              ? {
                  id: existingLinkedPkg?.id ?? `pkg-${finalId}`,
                  title: existingLinkedPkg?.title ?? `${placeName.trim()} ${nightsNum + 1}D Escape`,
                  destinationId: finalId,
                  destinationName: placeName.trim(),
                  stateOrCountry: placeStateCountry.trim(),
                  region: placeRegion,
                  duration: `${nightsNum + 1} Days / ${nightsNum} Nights`,
                  nights: nightsNum,
                  shortIntro: placeShortDesc.trim(),
                  attractions: attractions.slice(0, 4),
                  comfortTier: linkedPkgTier,
                  stayLabel: existingLinkedPkg?.stayLabel ?? `${linkedPkgTier} comfort property`,
                  roomType: existingLinkedPkg?.roomType ?? 'Standard / Deluxe Room',
                  mealPlan: existingLinkedPkg?.mealPlan ?? 'Breakfast Included',
                  included: existingLinkedPkg?.included ?? [
                    `${nightsNum} nights stay in ${placeName.trim()}`,
                    'Daily regional breakfast',
                    'Local sightseeing recommendations',
                  ],
                  excluded: existingLinkedPkg?.excluded ?? [
                    'Personal expenses',
                    'Airfare / train tickets to hub',
                  ],
                  indicativePriceInr: priceNum,
                  priceDisplay: `From ${formatInr(priceNum)} / person`,
                  image: placeImage.trim() || COVER_IMAGE_PRESETS[0].src,
                  imageAlt: `${placeName.trim()} travel package cover`,
                  featuredOnHome: existingLinkedPkg?.featuredOnHome,
                  addedByAdmin: true,
                }
              : undefined;

            await adminSaveDestination(
              newDest,
              linkedPkg ? { pkg: linkedPkg, defaultSeats: seatsNum } : undefined,
            );
            setLastSavedPlaceId(finalId);
            showToast(
              editingPlaceId
                ? `Updated "${placeName.trim()}" and logged email notification.`
                : `Published "${placeName.trim()}" live to catalogue & sent outbox notification!`,
            );
            resetPlaceForm();
          };

          return (
            <div className="space-y-6">
              {/* Inventory Audit & Source Breakdown */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-5 space-y-1">
                  <p className="text-xs uppercase tracking-wider text-[#202522]/60 dark:text-[#EEF1ED]/60 font-semibold">
                    Total Places Live
                  </p>
                  <p className="font-serif text-3xl font-bold text-[#153C35] dark:text-[#D8C7A7] tabular-nums">
                    {allDestinations.length}
                  </p>
                  <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65">
                    {DESTINATIONS.length - removedBuiltinDestinations.length} curated +{' '}
                    {customDestinations.filter((c) => !DESTINATIONS.some((b) => b.id === c.id)).length}{' '}
                    Admin-added · {localDestCount} Local / {nationalDestCount} National /{' '}
                    {intlDestCount} Intl
                  </p>
                </div>

                <div className="rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-5 space-y-1">
                  <p className="text-xs uppercase tracking-wider text-[#202522]/60 dark:text-[#EEF1ED]/60 font-semibold">
                    Bookable Packages
                  </p>
                  <p className="font-serif text-3xl font-bold text-[#153C35] dark:text-[#F7F5EF] tabular-nums">
                    {allPackages.length}
                  </p>
                  <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65">
                    {TRAVEL_PACKAGES.length - removedBuiltinPackages.length} curated +{' '}
                    {customPackages.filter((c) => !TRAVEL_PACKAGES.some((b) => b.id === c.id)).length}{' '}
                    Admin-added · {removedBuiltinDestinations.length + removedBuiltinPackages.length} hidden
                  </p>
                </div>

                <div className="rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-5 space-y-1">
                  <p className="text-xs uppercase tracking-wider text-[#202522]/60 dark:text-[#EEF1ED]/60 font-semibold">
                    Departure Seat Inventory
                  </p>
                  <p className="font-serif text-3xl font-bold text-[#153C35] dark:text-[#D8C7A7] tabular-nums">
                    {totalCapacitySeats.toLocaleString('en-IN')}
                  </p>
                  <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65 tabular-nums">
                    Across {totalDepartureSlots} Friday windows · {totalBookedSeats} booked ·{' '}
                    {(totalCapacitySeats - totalBookedSeats).toLocaleString('en-IN')} left
                  </p>
                </div>

                <div className="rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-5 space-y-1">
                  <p className="text-xs uppercase tracking-wider text-[#202522]/60 dark:text-[#EEF1ED]/60 font-semibold">
                    Data &amp; Media Sources
                  </p>
                  <p className="font-serif text-lg font-bold text-[#153C35] dark:text-[#F7F5EF]">
                    Modular Catalogue + Firestore
                  </p>
                  <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65 leading-relaxed">
                    Typed TypeScript modules (<code className="font-mono">src/data/*</code>) +
                    Firestore (<code className="font-mono">/destinations</code>,{' '}
                    <code className="font-mono">/packages</code>,{' '}
                    <code className="font-mono">/siteConfig</code>) + Open-Meteo Live Weather.
                  </p>
                </div>
              </div>

              {/* Sub-switcher: Places vs Travel Packages */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setCatalogSubTab('places')}
                    className={`px-4 py-2 rounded-lg font-semibold transition-colors cursor-pointer ${
                      catalogSubTab === 'places'
                        ? 'bg-[#153C35] text-white dark:bg-[#D98254]'
                        : 'text-[#202522]/75 dark:text-[#EEF1ED]/75'
                    }`}
                  >
                    Destinations ({allDestinations.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setCatalogSubTab('packages')}
                    className={`px-4 py-2 rounded-lg font-semibold transition-colors cursor-pointer ${
                      catalogSubTab === 'packages'
                        ? 'bg-[#153C35] text-white dark:bg-[#D98254]'
                        : 'text-[#202522]/75 dark:text-[#EEF1ED]/75'
                    }`}
                  >
                    Travel Packages ({allPackages.length})
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveView('storefront')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D98254] hover:underline cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5" />
                  Edit Hero, Banner, Deposit % &amp; UPI Details in Site Customiser →
                </button>
              </div>

              {catalogSubTab === 'places' ? (
                <>
                  {/* Add / Edit Place CMS Form + Live Directory Table */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <form
                      onSubmit={handleSavePlace}
                      className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-6 space-y-4 h-fit"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h2 className="font-serif text-xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                            {editingPlaceId ? 'Edit Place' : 'Add New Place'}
                          </h2>
                          <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65">
                            Add new places or edit any existing place live without writing code.
                          </p>
                        </div>
                        {editingPlaceId && (
                          <button
                            type="button"
                            onClick={resetPlaceForm}
                            className="text-xs text-[#D98254] hover:underline cursor-pointer"
                          >
                            Cancel edit
                          </button>
                        )}
                      </div>

                      {lastSavedPlaceId && onPreviewDestination && (
                        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-300/60 dark:border-emerald-400/30 text-xs text-emerald-900 dark:text-emerald-100">
                          <span>Published live on site!</span>
                          <button
                            type="button"
                            onClick={() => onPreviewDestination(lastSavedPlaceId)}
                            className="inline-flex items-center gap-1 font-semibold underline cursor-pointer"
                          >
                            <span>View Live Place Page</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      <div className="space-y-3 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block font-semibold mb-1">Place Name *</label>
                            <input
                              type="text"
                              value={placeName}
                              onChange={(e) => setPlaceName(e.target.value)}
                              placeholder="e.g. Yana Caves"
                              className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold mb-1">State / Country *</label>
                            <input
                              type="text"
                              value={placeStateCountry}
                              onChange={(e) => setPlaceStateCountry(e.target.value)}
                              placeholder="e.g. Karnataka, India"
                              className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="block font-semibold mb-1">Region</label>
                            <select
                              value={placeRegion}
                              onChange={(e) => {
                                const nextRegion = e.target.value as RegionType;
                                setPlaceRegion(nextRegion);
                                if (nextRegion === 'International') setPlaceScope('International');
                              }}
                              className="w-full px-2.5 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                            >
                              <option value="Domestic" className="text-[#202522]">Domestic</option>
                              <option value="International" className="text-[#202522]">International</option>
                            </select>
                          </div>
                          <div>
                            <label className="block font-semibold mb-1">Travel Scope</label>
                            <select
                              value={placeScope}
                              onChange={(e) =>
                                setPlaceScope(e.target.value as 'Local' | 'National' | 'International')
                              }
                              className="w-full px-2.5 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                            >
                              <option value="Local" className="text-[#202522]">Local</option>
                              <option value="National" className="text-[#202522]">National</option>
                              <option value="International" className="text-[#202522]">International</option>
                            </select>
                          </div>
                          <div>
                            <label className="block font-semibold mb-1">Gem Status</label>
                            <select
                              value={placeDiscoveryStatus}
                              onChange={(e) => setPlaceDiscoveryStatus(e.target.value as DiscoveryStatus)}
                              className="w-full px-2.5 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                            >
                              <option value="Offbeat" className="text-[#202522]">Offbeat</option>
                              <option value="Lesser-Known" className="text-[#202522]">Lesser-Known</option>
                              <option value="Established" className="text-[#202522]">Established</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block font-semibold mb-1">Theme / Tagline</label>
                          <input
                            type="text"
                            value={placeTheme}
                            onChange={(e) => setPlaceTheme(e.target.value)}
                            placeholder="e.g. Rainforest karst monoliths and limestone trails"
                            className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                          />
                        </div>

                        <div>
                          <label className="block font-semibold mb-1">Short Description *</label>
                          <textarea
                            rows={2}
                            value={placeShortDesc}
                            onChange={(e) => setPlaceShortDesc(e.target.value)}
                            placeholder="Concise summary displayed on destination cards and search results..."
                            className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                          />
                        </div>

                        <div>
                          <label className="block font-semibold mb-1">Full Overview &amp; Description</label>
                          <textarea
                            rows={3}
                            value={placeIntro}
                            onChange={(e) => setPlaceIntro(e.target.value)}
                            placeholder="Detailed editorial overview shown on the destination detail page..."
                            className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block font-semibold mb-1">Geography &amp; Terrain</label>
                            <input
                              type="text"
                              value={placeGeography}
                              onChange={(e) => setPlaceGeography(e.target.value)}
                              placeholder="e.g. Western Ghats rainforest valley"
                              className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold mb-1">Best Time to Visit</label>
                            <input
                              type="text"
                              value={placeBestTime}
                              onChange={(e) => setPlaceBestTime(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block font-semibold mb-1">Suggested Duration</label>
                            <input
                              type="text"
                              value={placeDuration}
                              onChange={(e) => setPlaceDuration(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold mb-1">Budget Tier</label>
                            <select
                              value={placeBudgetTier}
                              onChange={(e) =>
                                setPlaceBudgetTier(
                                  e.target.value as
                                    | 'Under ₹10,000'
                                    | '₹10,000 – ₹25,000'
                                    | '₹25,000+',
                                )
                              }
                              className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                            >
                              <option value="Under ₹10,000" className="text-[#202522]">Under ₹10,000</option>
                              <option value="₹10,000 – ₹25,000" className="text-[#202522]">₹10,000 – ₹25,000</option>
                              <option value="₹25,000+" className="text-[#202522]">₹25,000+</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block font-semibold mb-1">Cover Photo Preset or URL</label>
                          <select
                            value={
                              COVER_IMAGE_PRESETS.some((p) => p.src === placeImage)
                                ? placeImage
                                : '__custom'
                            }
                            onChange={(e) => {
                              if (e.target.value !== '__custom') setPlaceImage(e.target.value);
                            }}
                            className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15 mb-2"
                          >
                            {COVER_IMAGE_PRESETS.map((preset) => (
                              <option key={preset.src} value={preset.src} className="text-[#202522]">
                                {preset.label}
                              </option>
                            ))}
                            <option value="__custom" className="text-[#202522]">Custom Image URL</option>
                          </select>
                          <input
                            type="text"
                            value={placeImage}
                            onChange={(e) => setPlaceImage(e.target.value)}
                            placeholder="https://... or /src/assets/images/..."
                            className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15 font-mono text-[11px]"
                          />
                        </div>

                        <div>
                          <label className="block font-semibold mb-1">
                            Attractions (comma-separated)
                          </label>
                          <input
                            type="text"
                            value={placeAttractions}
                            onChange={(e) => setPlaceAttractions(e.target.value)}
                            placeholder="e.g. Bhairaveshwara Shikhara, Vibhooti Falls, Forest Canopy Walk"
                            className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block font-semibold mb-1">Things to Do</label>
                            <input
                              type="text"
                              value={placeThingsToDo}
                              onChange={(e) => setPlaceThingsToDo(e.target.value)}
                              placeholder="e.g. Cave trekking, Birdwatching"
                              className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold mb-1">Local Foods</label>
                            <input
                              type="text"
                              value={placeFoods}
                              onChange={(e) => setPlaceFoods(e.target.value)}
                              placeholder="e.g. Neer Dosa (Veg), Malnad Curry (Non-Veg)"
                              className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block font-semibold mb-1">
                              Latitude (for Weather)
                            </label>
                            <input
                              type="number"
                              step="0.0001"
                              value={placeLat}
                              onChange={(e) => setPlaceLat(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15 tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold mb-1">
                              Longitude (for Weather)
                            </label>
                            <input
                              type="number"
                              step="0.0001"
                              value={placeLng}
                              onChange={(e) => setPlaceLng(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15 tabular-nums"
                            />
                          </div>
                        </div>

                        <div className="pt-2 border-t border-[#153C35]/10 dark:border-white/10 space-y-2.5">
                          <label className="flex items-center gap-2 font-semibold cursor-pointer">
                            <input
                              type="checkbox"
                              checked={createLinkedPkg}
                              onChange={(e) => setCreateLinkedPkg(e.target.checked)}
                              className="rounded border-[#153C35]/30 accent-[#153C35]"
                            />
                            <span>Also publish a Bookable Travel Package + Departure Seats</span>
                          </label>

                          {createLinkedPkg && (
                            <div className="grid grid-cols-2 gap-2.5 pl-6">
                              <div>
                                <label className="block font-semibold mb-1">Price (₹ / person)</label>
                                <input
                                  type="number"
                                  min={2500}
                                  value={linkedPkgPrice}
                                  onChange={(e) => setLinkedPkgPrice(e.target.value)}
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15 tabular-nums"
                                />
                              </div>
                              <div>
                                <label className="block font-semibold mb-1">Nights</label>
                                <input
                                  type="number"
                                  min={1}
                                  max={12}
                                  value={linkedPkgNights}
                                  onChange={(e) => setLinkedPkgNights(e.target.value)}
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15 tabular-nums"
                                />
                              </div>
                              <div>
                                <label className="block font-semibold mb-1">Comfort Tier</label>
                                <select
                                  value={linkedPkgTier}
                                  onChange={(e) => setLinkedPkgTier(e.target.value as ComfortTier)}
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                                >
                                  <option value="3-star-style" className="text-[#202522]">3-star-style</option>
                                  <option value="4-star-style" className="text-[#202522]">4-star-style</option>
                                  <option value="5-star-style" className="text-[#202522]">5-star-style</option>
                                </select>
                              </div>
                              <div>
                                <label className="block font-semibold mb-1">Seats / Friday</label>
                                <input
                                  type="number"
                                  min={1}
                                  max={60}
                                  value={linkedPkgSeats}
                                  onChange={(e) => setLinkedPkgSeats(e.target.value)}
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15 tabular-nums"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {placeFormError && (
                        <p className="text-xs text-rose-600 dark:text-rose-300">{placeFormError}</p>
                      )}

                      <button
                        type="submit"
                        className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#153C35] text-[#F7F5EF] text-xs font-semibold hover:bg-[#1B4C43] cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        {editingPlaceId ? 'Update Place Live' : 'Publish New Place & Notify'}
                      </button>
                    </form>

                    {/* Live Places & Inventory Directory Table */}
                    <div className="lg:col-span-7 space-y-5">
                      <div className="rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-6 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <h2 className="font-serif text-xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                              Live Places Directory ({allDestinations.length} Active)
                            </h2>
                            <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65 mt-0.5">
                              Edit or remove any existing place (curated or Admin-added). Removed
                              built-in places can be restored below anytime.
                            </p>
                          </div>
                          <div className="relative w-full sm:w-56">
                            <Search className="w-3.5 h-3.5 text-[#202522]/45 dark:text-[#EEF1ED]/45 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              value={placeFilterQuery}
                              onChange={(e) => setPlaceFilterQuery(e.target.value)}
                              placeholder="Filter places…"
                              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-[#F7F5EF] dark:bg-white/5 border border-[#153C35]/15 dark:border-white/15"
                            />
                          </div>
                        </div>

                        <div className="overflow-x-auto rounded-xl border border-[#153C35]/12 dark:border-white/10">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-[#F7F5EF] dark:bg-white/5 text-[#153C35] dark:text-[#D8C7A7]">
                              <tr>
                                <th className="px-3 py-2.5 font-semibold">Destination</th>
                                <th className="px-3 py-2.5 font-semibold">Scope / Region</th>
                                <th className="px-3 py-2.5 font-semibold">Source</th>
                                <th className="px-3 py-2.5 font-semibold">Weather Coords</th>
                                <th className="px-3 py-2.5 font-semibold text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#153C35]/10 dark:divide-white/10">
                              {allDestinations
                                .filter((d) => {
                                  const q = placeFilterQuery.trim().toLowerCase();
                                  if (!q) return true;
                                  return (
                                    d.name.toLowerCase().includes(q) ||
                                    d.stateOrCountry.toLowerCase().includes(q)
                                  );
                                })
                                .map((d) => {
                                  const enrich = getDestinationEnrichment(d.id);
                                  const scope = getTravelScope(d.id, d.region, d.travelScopeOverride);
                                  const latVal = enrich?.lat ?? d.coordinates?.lat;
                                  const lngVal = enrich?.lng ?? d.coordinates?.lng;
                                  return (
                                    <tr key={d.id}>
                                      <td className="px-3 py-2.5">
                                        <p className="font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                                          {d.name}, {d.stateOrCountry}
                                        </p>
                                        <p className="text-[11px] text-[#202522]/60 dark:text-[#EEF1ED]/60">
                                          {d.suggestedDuration} · {d.attractions.length} spots ·{' '}
                                          {d.localFoods.length} dishes
                                        </p>
                                      </td>
                                      <td className="px-3 py-2.5">
                                        {scope} ({d.region})
                                      </td>
                                      <td className="px-3 py-2.5">
                                        {d.addedByAdmin ? (
                                          <span className="font-semibold text-[#D98254]">
                                            Admin CMS
                                          </span>
                                        ) : (
                                          <span className="text-[#202522]/70 dark:text-[#EEF1ED]/70">
                                            Curated Data
                                          </span>
                                        )}
                                      </td>
                                      <td className="px-3 py-2.5 font-mono text-[11px] tabular-nums">
                                        {typeof latVal === 'number' && typeof lngVal === 'number' ? (
                                          <span className="inline-flex items-center gap-1">
                                            <MapPin className="w-3 h-3 text-[#D98254]" />
                                            {latVal.toFixed(2)}, {lngVal.toFixed(2)}
                                          </span>
                                        ) : (
                                          'Regional'
                                        )}
                                      </td>
                                      <td className="px-3 py-2.5 text-right whitespace-nowrap space-x-1">
                                        {onPreviewDestination && (
                                          <button
                                            type="button"
                                            onClick={() => onPreviewDestination(d.id)}
                                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#153C35]/20 dark:border-white/20 text-[11px] font-medium hover:border-[#D98254] cursor-pointer"
                                          >
                                            View
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          onClick={() => handleEditPlace(d)}
                                          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#153C35]/20 dark:border-white/20 text-[11px] font-medium hover:border-[#D98254] cursor-pointer"
                                        >
                                          Edit
                                        </button>
                                        <button
                                          type="button"
                                          onClick={async () => {
                                            await adminDeleteDestination(d.id);
                                            if (editingPlaceId === d.id) resetPlaceForm();
                                            showToast(`Removed "${d.name}" from live storefront.`);
                                          }}
                                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-400/25 hover:bg-rose-50 dark:hover:bg-rose-500/15 text-[11px] font-medium cursor-pointer"
                                          aria-label={`Remove ${d.name}`}
                                        >
                                          <Trash2 className="w-3 h-3" />
                                          Remove
                                        </button>
                                      </td>
                                    </tr>
                                  );
                                })}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Removed Built-In Places Restore Panel */}
                      {removedBuiltinDestinations.length > 0 && (
                        <div className="rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-300/70 dark:border-amber-500/30 p-5 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <h3 className="font-serif text-base font-semibold text-amber-950 dark:text-amber-100">
                                Removed Built-In Places ({removedBuiltinDestinations.length})
                              </h3>
                              <p className="text-xs text-amber-900/75 dark:text-amber-200/75">
                                Hidden from public search, map, and packages. Restore any place with
                                one click.
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {removedBuiltinDestinations.map((d) => (
                              <div
                                key={d.id}
                                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-[#13221F] border border-amber-300/60 dark:border-white/15 text-xs"
                              >
                                <span className="font-medium text-[#153C35] dark:text-[#F7F5EF]">
                                  {d.name}
                                </span>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await adminRestoreDestination(d.id);
                                    showToast(`Restored "${d.name}" to live directory.`);
                                  }}
                                  className="inline-flex items-center gap-1 text-[#D98254] font-semibold hover:underline cursor-pointer"
                                >
                                  <RotateCcw className="w-3 h-3" />
                                  Restore
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                /* TRAVEL PACKAGES MANAGER (CREATE / EDIT / REMOVE / RESTORE) */
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setPkgFormError('');
                      const dest = allDestinations.find((d) => d.id === pkgDestId);
                      if (!dest) {
                        setPkgFormError('Select a destination for this package.');
                        return;
                      }
                      if (pkgTitle.trim().length < 3) {
                        setPkgFormError('Enter a package title (min 3 characters).');
                        return;
                      }
                      const nightsNum = Math.max(1, Math.min(15, Math.floor(Number(pkgNights) || 2)));
                      const priceNum = Math.max(1500, Math.floor(Number(pkgPrice) || 8500));
                      const seatsNum = Math.max(1, Math.min(60, Math.floor(Number(pkgSeatsPerDate) || 10)));
                      const id =
                        editingPkgId ||
                        `pkg-${slugifyPlaceId(pkgTitle)}-${Date.now().toString(36).slice(-4)}`;
                      const existingPkg = allPackages.find((p) => p.id === editingPkgId);

                      const nextPkg: TravelPackage = {
                        id,
                        title: pkgTitle.trim(),
                        destinationId: dest.id,
                        destinationName: dest.name,
                        stateOrCountry: dest.stateOrCountry,
                        region: dest.region,
                        duration: `${nightsNum + 1} Days / ${nightsNum} Nights`,
                        nights: nightsNum,
                        shortIntro: pkgShortIntro.trim() || dest.shortDescription,
                        attractions: existingPkg?.attractions ?? dest.attractions.slice(0, 4),
                        comfortTier: pkgTier,
                        stayLabel: `${pkgTier} local retreat`,
                        roomType: existingPkg?.roomType ?? 'Private double room',
                        mealPlan: pkgMealPlan.trim() || 'Breakfast Only',
                        included: existingPkg?.included ?? [
                          `${nightsNum} nights accommodation in ${dest.name}`,
                          'Daily regional breakfast',
                          'Guided route notes & local desk support',
                        ],
                        excluded: existingPkg?.excluded ?? [
                          'Personal expenses',
                          'Flights / train to hub',
                        ],
                        indicativePriceInr: priceNum,
                        priceDisplay: formatInr(priceNum),
                        featuredOnHome: pkgFeaturedHome,
                        image: existingPkg?.image ?? dest.image,
                        imageAlt: `${pkgTitle.trim()} cover image`,
                        addedByAdmin: true,
                      };
                      await adminSavePackage(nextPkg, seatsNum);
                      showToast(editingPkgId ? `Updated package "${nextPkg.title}".` : `Published package "${nextPkg.title}".`);
                      setEditingPkgId(null);
                      setPkgTitle('');
                      setPkgShortIntro('');
                      setPkgFeaturedHome(false);
                    }}
                    className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-6 space-y-4 h-fit"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="font-serif text-xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                          {editingPkgId ? 'Edit Travel Package' : 'Create / Override Package'}
                        </h2>
                        <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65">
                          Adjust package pricing, duration, homepage feature flag, or add new packages.
                        </p>
                      </div>
                      {editingPkgId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPkgId(null);
                            setPkgTitle('');
                            setPkgShortIntro('');
                          }}
                          className="text-xs text-[#D98254] hover:underline cursor-pointer"
                        >
                          Cancel edit
                        </button>
                      )}
                    </div>

                    <div className="space-y-3 text-xs">
                      <div>
                        <label className="block font-semibold mb-1">Destination *</label>
                        <select
                          value={pkgDestId}
                          onChange={(e) => setPkgDestId(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                        >
                          {allDestinations.map((d) => (
                            <option key={d.id} value={d.id} className="text-[#202522]">
                              {d.name} ({d.stateOrCountry})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Package Title *</label>
                        <input
                          type="text"
                          value={pkgTitle}
                          onChange={(e) => setPkgTitle(e.target.value)}
                          placeholder="e.g. Coorg Coffee & Waterfall Weekend"
                          className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block font-semibold mb-1">Base Price (₹)</label>
                          <input
                            type="number"
                            min={1500}
                            value={pkgPrice}
                            onChange={(e) => setPkgPrice(e.target.value)}
                            className="w-full px-2.5 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15 tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Nights</label>
                          <input
                            type="number"
                            min={1}
                            max={15}
                            value={pkgNights}
                            onChange={(e) => setPkgNights(e.target.value)}
                            className="w-full px-2.5 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15 tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Seats / Date</label>
                          <input
                            type="number"
                            min={1}
                            max={60}
                            value={pkgSeatsPerDate}
                            onChange={(e) => setPkgSeatsPerDate(e.target.value)}
                            className="w-full px-2.5 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15 tabular-nums"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block font-semibold mb-1">Comfort Tier</label>
                          <select
                            value={pkgTier}
                            onChange={(e) => setPkgTier(e.target.value as ComfortTier)}
                            className="w-full px-2.5 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                          >
                            <option value="3-star-style" className="text-[#202522]">3-star-style</option>
                            <option value="4-star-style" className="text-[#202522]">4-star-style</option>
                            <option value="5-star-style" className="text-[#202522]">5-star-style</option>
                          </select>
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Default Meal Plan</label>
                          <input
                            type="text"
                            value={pkgMealPlan}
                            onChange={(e) => setPkgMealPlan(e.target.value)}
                            className="w-full px-2.5 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Short Intro</label>
                        <textarea
                          rows={2}
                          value={pkgShortIntro}
                          onChange={(e) => setPkgShortIntro(e.target.value)}
                          placeholder="Package overview displayed on cards..."
                          className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                        />
                      </div>
                      <label className="flex items-center gap-2 font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={pkgFeaturedHome}
                          onChange={(e) => setPkgFeaturedHome(e.target.checked)}
                          className="rounded accent-[#153C35]"
                        />
                        <span>Feature this package on the Home Page</span>
                      </label>
                    </div>

                    {pkgFormError && (
                      <p className="text-xs text-rose-600 dark:text-rose-300">{pkgFormError}</p>
                    )}

                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#153C35] text-[#F7F5EF] text-xs font-semibold hover:bg-[#1B4C43] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      {editingPkgId ? 'Update Package Live' : 'Publish Travel Package'}
                    </button>
                  </form>

                  <div className="lg:col-span-7 space-y-5">
                    <div className="rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-6 space-y-4">
                      <div>
                        <h2 className="font-serif text-xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                          Active Travel Packages ({allPackages.length})
                        </h2>
                        <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65 mt-0.5">
                          Edit pricing, toggle homepage feature status, or remove any package.
                        </p>
                      </div>

                      <div className="overflow-x-auto rounded-xl border border-[#153C35]/12 dark:border-white/10">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-[#F7F5EF] dark:bg-white/5 text-[#153C35] dark:text-[#D8C7A7]">
                            <tr>
                              <th className="px-3 py-2.5 font-semibold">Package</th>
                              <th className="px-3 py-2.5 font-semibold">Duration / Tier</th>
                              <th className="px-3 py-2.5 font-semibold text-right">Price</th>
                              <th className="px-3 py-2.5 font-semibold text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#153C35]/10 dark:divide-white/10">
                            {allPackages.map((p) => (
                              <tr key={p.id}>
                                <td className="px-3 py-2.5">
                                  <p className="font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                                    {p.title}{' '}
                                    {p.featuredOnHome && (
                                      <span className="text-[10px] font-semibold text-[#D98254]">
                                        · Home
                                      </span>
                                    )}
                                  </p>
                                  <p className="text-[11px] text-[#202522]/60 dark:text-[#EEF1ED]/60">
                                    {p.destinationName} ({p.region})
                                  </p>
                                </td>
                                <td className="px-3 py-2.5">
                                  {p.duration} · {p.comfortTier}
                                </td>
                                <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                                  {p.indicativePriceInr ? formatPrice(p.indicativePriceInr) : p.priceDisplay}
                                </td>
                                <td className="px-3 py-2.5 text-right whitespace-nowrap space-x-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingPkgId(p.id);
                                      setPkgTitle(p.title);
                                      setPkgDestId(p.destinationId);
                                      setPkgPrice(String(p.indicativePriceInr ?? 8500));
                                      setPkgNights(String(p.nights));
                                      setPkgTier(p.comfortTier);
                                      setPkgMealPlan(p.mealPlan);
                                      setPkgShortIntro(p.shortIntro);
                                      setPkgFeaturedHome(Boolean(p.featuredOnHome));
                                      window.scrollTo({ top: 0, behavior: 'smooth' });
                                    }}
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#153C35]/20 dark:border-white/20 text-[11px] font-medium hover:border-[#D98254] cursor-pointer"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await adminDeletePackage(p.id);
                                      if (editingPkgId === p.id) setEditingPkgId(null);
                                      showToast(`Removed package "${p.title}".`);
                                    }}
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-400/25 hover:bg-rose-50 dark:hover:bg-rose-500/15 text-[11px] font-medium cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    Remove
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {removedBuiltinPackages.length > 0 && (
                      <div className="rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-300/70 dark:border-amber-500/30 p-5 space-y-3">
                        <h3 className="font-serif text-base font-semibold text-amber-950 dark:text-amber-100">
                          Removed Built-In Packages ({removedBuiltinPackages.length})
                        </h3>
                        <div className="flex flex-wrap gap-2">
                          {removedBuiltinPackages.map((p) => (
                            <div
                              key={p.id}
                              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-[#13221F] border border-amber-300/60 dark:border-white/15 text-xs"
                            >
                              <span className="font-medium text-[#153C35] dark:text-[#F7F5EF]">
                                {p.title}
                              </span>
                              <button
                                type="button"
                                onClick={async () => {
                                  await adminRestorePackage(p.id);
                                  showToast(`Restored package "${p.title}".`);
                                }}
                                className="inline-flex items-center gap-1 text-[#D98254] font-semibold hover:underline cursor-pointer"
                              >
                                <RotateCcw className="w-3 h-3" />
                                Restore
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* TAB 10: FLEXIBLE STOREFRONT & OPERATIONS CUSTOMISER */}
        {activeView === 'storefront' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await adminSaveSiteSettings(settingsDraft);
              showToast('Storefront customisations saved live across website!');
            }}
            className="space-y-6"
          >
            <div className="rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                  No-Code Storefront &amp; Operations Customiser
                </h2>
                <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65 mt-0.5">
                  Adjust homepage headlines, seasonal offer banners, featured places, booking deposit
                  %, default seats, contact details, and demo payment IDs without editing any code.
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={async () => {
                    await adminResetSiteSettings();
                    showToast('Reset storefront settings to default template values.');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#153C35]/20 dark:border-white/20 text-xs font-semibold hover:border-[#D98254] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Defaults
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#153C35] dark:bg-[#D98254] text-white text-xs font-semibold hover:opacity-95 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Save &amp; Publish Live
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
              {/* Homepage Hero & Announcement Banner */}
              <div className="rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-6 space-y-4">
                <h3 className="font-serif text-lg font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                  Homepage Hero &amp; Announcement Bar
                </h3>

                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#F7F5EF] dark:bg-white/5 border border-[#153C35]/10 dark:border-white/10 cursor-pointer font-semibold">
                  <input
                    type="checkbox"
                    checked={settingsDraft.announcementEnabled}
                    onChange={(e) =>
                      setSettingsDraft((prev) => ({
                        ...prev,
                        announcementEnabled: e.target.checked,
                      }))
                    }
                    className="accent-[#D98254]"
                  />
                  <span>Show Top Announcement Strip on Homepage</span>
                </label>

                <div>
                  <label className="block font-semibold mb-1">Announcement Text</label>
                  <input
                    type="text"
                    value={settingsDraft.announcementText}
                    onChange={(e) =>
                      setSettingsDraft((prev) => ({ ...prev, announcementText: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Hero Eyebrow Tagline</label>
                    <input
                      type="text"
                      value={settingsDraft.heroEyebrow}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({ ...prev, heroEyebrow: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Primary CTA Button Text</label>
                    <input
                      type="text"
                      value={settingsDraft.heroCtaLabel}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({ ...prev, heroCtaLabel: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Main Hero Headline</label>
                  <input
                    type="text"
                    value={settingsDraft.heroTitle}
                    onChange={(e) =>
                      setSettingsDraft((prev) => ({ ...prev, heroTitle: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15 font-semibold"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Hero Subtitle</label>
                  <textarea
                    rows={3}
                    value={settingsDraft.heroSubtitle}
                    onChange={(e) =>
                      setSettingsDraft((prev) => ({ ...prev, heroSubtitle: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                  />
                </div>
              </div>

              {/* Booking Policy, Contact Desk & Demo Payment Rules */}
              <div className="rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-6 space-y-4">
                <h3 className="font-serif text-lg font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                  Booking Terms, Contact Desk &amp; Demo Payment IDs
                </h3>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">
                      Checkout Deposit Percentage (%)
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={80}
                      value={settingsDraft.depositPercent}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({
                          ...prev,
                          depositPercent: Math.max(10, Math.min(80, Number(e.target.value) || 20)),
                        }))
                      }
                      className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15 tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Default Seats / Friday Departure
                    </label>
                    <input
                      type="number"
                      min={2}
                      max={60}
                      value={settingsDraft.defaultSeatsPerDate}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({
                          ...prev,
                          defaultSeatsPerDate: Math.max(
                            2,
                            Math.min(60, Number(e.target.value) || 10),
                          ),
                        }))
                      }
                      className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15 tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Desk Email</label>
                    <input
                      type="email"
                      value={settingsDraft.contactEmail}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({ ...prev, contactEmail: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Desk Phone</label>
                    <input
                      type="text"
                      value={settingsDraft.contactPhone}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({ ...prev, contactPhone: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Office Location</label>
                    <input
                      type="text"
                      value={settingsDraft.contactCity}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({ ...prev, contactCity: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#153C35]/10 dark:border-white/10">
                  <div>
                    <label className="block font-semibold mb-1">Demo UPI Handle</label>
                    <input
                      type="text"
                      value={settingsDraft.upiId}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({ ...prev, upiId: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Demo UPI Payee Name</label>
                    <input
                      type="text"
                      value={settingsDraft.upiPayeeName}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({ ...prev, upiPayeeName: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Demo Bank Name</label>
                    <input
                      type="text"
                      value={settingsDraft.bankName}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({ ...prev, bankName: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Demo Bank IFSC</label>
                    <input
                      type="text"
                      value={settingsDraft.bankIfsc}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({ ...prev, bankIfsc: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-xl bg-[#F7F5EF] dark:bg-white/10 border border-[#153C35]/15 dark:border-white/15 font-mono"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Featured Homepage Destinations Picker */}
            <div className="rounded-2xl bg-white dark:bg-[#13221F] border border-[#153C35]/12 dark:border-white/10 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-serif text-lg font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                    Homepage Featured Destinations ({settingsDraft.featuredDestinationIds.length} selected)
                  </h3>
                  <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65">
                    Select which destinations showcase in the Homepage Featured grid (recommended: 4
                    or 8 places).
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 text-xs">
                {allDestinations.map((d) => {
                  const selected = settingsDraft.featuredDestinationIds.includes(d.id);
                  return (
                    <label
                      key={d.id}
                      className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#153C35]/8 dark:bg-[#D98254]/15 border-[#153C35] dark:border-[#D98254] font-semibold'
                          : 'bg-[#F7F5EF]/60 dark:bg-white/5 border-[#153C35]/10 dark:border-white/10'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={(e) => {
                          setSettingsDraft((prev) => {
                            const exists = prev.featuredDestinationIds.includes(d.id);
                            if (e.target.checked && !exists) {
                              return {
                                ...prev,
                                featuredDestinationIds: [...prev.featuredDestinationIds, d.id],
                              };
                            }
                            if (!e.target.checked && exists) {
                              return {
                                ...prev,
                                featuredDestinationIds: prev.featuredDestinationIds.filter(
                                  (id) => id !== d.id,
                                ),
                              };
                            }
                            return prev;
                          });
                        }}
                        className="accent-[#153C35]"
                      />
                      <span className="truncate">{d.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </form>
        )}

        <p className="text-[11px] text-center text-[#202522]/55 dark:text-[#EEF1ED]/55 pt-2">
          Configured Admin Email: <span className="font-mono">{ADMIN_EMAIL}</span> · Change in{' '}
          <span className="font-mono">src/config/adminConfig.ts</span> · Academic MCA Website
          Project, illustrative prices. Demo store: no real payment is taken.
        </p>
      </div>

      {/* Printable Receipt / Voucher / GST Invoice Modal */}
      <OrderDocumentModal
        order={docState?.order ?? null}
        docType={docState?.docType ?? null}
        payment={docState?.payment ?? null}
        onClose={() => setDocState(null)}
      />

      {/* Cancel / Refund Policy Confirmation Modal */}
      <CancelOrderModal
        order={modalAction?.order ?? null}
        mode={modalAction?.mode ?? 'cancel'}
        onClose={() => setModalAction(null)}
        onConfirm={async (reason) => {
          if (!modalAction) return;
          if (modalAction.mode === 'refund') {
            await adminProcessRefund(modalAction.order.orderNumber);
            showToast(`Processed refund for ${modalAction.order.orderNumber}.`);
          } else {
            await cancelOrder(modalAction.order.orderNumber, reason || 'Cancelled by admin');
            showToast(`Cancelled order ${modalAction.order.orderNumber}.`);
          }
          setModalAction(null);
        }}
      />
    </div>
  );
}
