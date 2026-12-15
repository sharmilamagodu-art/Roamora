import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  DEMO_BANK_CONFIG,
  DEMO_UPI_CONFIG,
  isAuthorizedAdminEmail,
} from '../config/adminConfig';
import {
  auth,
  db,
  loginWithEmail,
  loginWithGoogle,
  logoutFirebase,
  registerWithEmail,
  testFirestoreConnection,
} from '../lib/firebase';
import { DESTINATIONS } from '../data/destinations';
import { TRAVEL_PACKAGES } from '../data/packagesAndStays';
import {
  DEFAULT_COUPONS,
  DEFAULT_SEATS_PER_DATE,
  FRIDAY_DEPARTURES,
  HOLD_DURATION_MS,
  calculateCancellationRefund,
  evaluateCartCoupon,
  formatInr,
  getBalanceDueDate,
  getDepartureKey,
} from '../data/bookingEngine';
import {
  formatStopLabel,
  generateBusSeatLabels,
  getCoachInfoForPackage,
  getPackageAmenities,
  getStopsForPackage,
} from '../data/busAndStops';
import {
  CURRENCIES,
  convertInrText,
  formatCurrencyFromInr,
  parseCurrencyCode,
  type CurrencyCode,
} from '../lib/currency';
import type {
  BookingOrder,
  CartItem,
  CouponRecord,
  Destination,
  OrderStatus,
  OutboxEmail,
  PaymentMethod,
  PaymentMode,
  PaymentRecord,
  PaymentStatus,
  ReviewRecord,
  SeatHoldRecord,
  SiteSettings,
  TravelPackage,
  TravellerDetail,
} from '../types/roamora';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  heroEyebrow: 'Find Your Escape. Discover Your World.',
  heroTitle: 'THE WORLD IS WAITING.',
  heroSubtitle:
    'Discover hidden destinations, experience local cultures, explore unforgettable landscapes and plan journeys beyond the ordinary.',
  heroCtaLabel: 'Discover Hidden Gems',
  announcementEnabled: false,
  announcementText:
    'Winter 2026 Departures Open — Use DEMO10 for 10% Demo Savings on All Packages.',
  featuredDestinationIds: [
    'coorg',
    'gokarna',
    'munnar',
    'manali',
    'goa',
    'bali-sidemen',
    'fulidhoo-maldives',
    'ha-giang',
  ],
  depositPercent: 20,
  defaultSeatsPerDate: DEFAULT_SEATS_PER_DATE,
  contactEmail: 'hello@roamora.com',
  contactPhone: '+91 98765 43210',
  contactCity: 'Bangalore, Karnataka, India',
  upiId: DEMO_UPI_CONFIG.upiId,
  upiPayeeName: DEMO_UPI_CONFIG.payeeName,
  bankLabel: DEMO_BANK_CONFIG.label,
  bankName: DEMO_BANK_CONFIG.bankName,
  bankAccountName: DEMO_BANK_CONFIG.accountName,
  bankAccountNumber: DEMO_BANK_CONFIG.accountNumber,
  bankIfsc: DEMO_BANK_CONFIG.ifscCode,
};

export interface UserProfileData {
  uid: string;
  email: string;
  displayName: string;
  phone: string;
  emergencyContact: string;
  homeCity: string;
  dietPreference: string;
  currency: string;
  role: 'user' | 'admin';
  favourites: string[];
  updatedAt: string;
}

export interface DepartureRecord {
  packageId: string;
  departureDate: string;
  capacity: number;
  bookedSeats: number;
  bookedSeatNumbers?: string[];
}

export interface PlaceOrderInput {
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  pickupCity: string;
  specialRequests: string;
  travellers: TravellerDetail[];
  paymentMode: PaymentMode;
  paymentMethod: PaymentMethod;
  paymentRecord: PaymentRecord;
  overrideItems?: CartItem[];
  couponCodeOverride?: string | null;
}

const DEFAULT_REVIEWS: ReviewRecord[] = [
  {
    id: 'rev-1',
    destinationId: 'coorg',
    destinationName: 'Coorg, Karnataka',
    authorName: 'Ananya Rao',
    rating: 5,
    comment:
      'Quiet coffee-estate homestay away from the weekend crowd. Akki rotti breakfast and mist trails were unforgettable.',
    date: '2026-10-14',
    visible: true,
  },
  {
    id: 'rev-2',
    destinationId: 'gokarna',
    destinationName: 'Gokarna, Karnataka',
    authorName: 'Rohan Kulkarni',
    rating: 5,
    comment:
      'Loved having clear 3-star stay photos and Veg/Non-Veg local food picks before booking our beach trail.',
    date: '2026-10-28',
    visible: true,
  },
  {
    id: 'rev-3',
    destinationId: 'tirthan-valley',
    destinationName: 'Tirthan Valley, Himachal Pradesh',
    authorName: 'Meera Nair',
    rating: 4,
    comment:
      'Peaceful riverside stay with very transparent pricing and GST breakdown. Road transfer took slightly longer in rain.',
    date: '2026-11-09',
    visible: true,
  },
  {
    id: 'rev-4',
    destinationId: 'fulidhoo-maldives',
    destinationName: 'Fulidhoo, Maldives',
    authorName: 'Karthik Menon',
    rating: 5,
    comment:
      'Authentic local island experience instead of overpriced resorts. The 20% deposit option made planning easy.',
    date: '2026-11-21',
    visible: false,
  },
];

interface StoreContextValue {
  // Auth & storage
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  firestoreConnected: boolean;
  isDemoLocalMode: boolean;
  storageStatusLabel: string;
  userProfile: UserProfileData | null;
  updateUserProfile: (patch: Partial<UserProfileData>) => Promise<void>;
  signInGoogle: () => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<void>;
  signUpEmail: (name: string, email: string, password: string) => Promise<void>;
  signOutUser: () => Promise<void>;

  // Currency
  currency: CurrencyCode;
  setCurrency: (code: CurrencyCode) => void;
  formatPrice: (amountInr: number) => string;
  formatPriceText: (text: string) => string;

  // Cart & Preferred Payment
  cart: CartItem[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  cartCount: number;
  addToCart: (item: CartItem, openDrawer?: boolean) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;
  preferredPaymentMode: PaymentMode;
  setPreferredPaymentMode: (mode: PaymentMode) => void;
  preferredPaymentMethod: PaymentMethod;
  setPreferredPaymentMethod: (method: PaymentMethod) => void;

  // Coupons & totals
  coupons: CouponRecord[];
  appliedCouponCode: string;
  couponFeedback: { valid: boolean; message: string } | null;
  applyCoupon: (code: string) => { valid: boolean; message: string };
  removeCoupon: () => void;
  cartSubtotal: number;
  cartDiscount: number;
  cartTotal: number;
  cartTaxable: number;
  cartGst: number;
  cartDeposit: number;
  cartBalance: number;

  // Seats & holds
  sessionId: string;
  departures: Record<string, DepartureRecord>;
  seatHolds: SeatHoldRecord[];
  activeHoldExpiresAt: number | null;
  getDepartureCapacity: (packageId: string, departureDate: string) => number;
  getBookedSeats: (packageId: string, departureDate: string) => number;
  getOccupiedSeatNumbers: (packageId: string, departureDate: string) => string[];
  getHeldSeats: (
    packageId: string,
    departureDate: string,
    excludeOwnSession?: boolean,
  ) => number;
  getSeatsLeft: (
    packageId: string,
    departureDate: string,
    excludeOwnSession?: boolean,
  ) => number;
  startCheckoutHolds: (items: CartItem[]) => Promise<{ ok: boolean; error?: string }>;
  releaseCheckoutHolds: () => Promise<void>;

  // Orders & receipts
  orders: BookingOrder[];
  lastOrder: BookingOrder | null;
  lastPaymentReceipt: { order: BookingOrder; payment: PaymentRecord } | null;
  setLastOrder: (order: BookingOrder | null) => void;
  setLastPaymentReceipt: (
    data: { order: BookingOrder; payment: PaymentRecord } | null,
  ) => void;
  placeOrder: (
    input: PlaceOrderInput,
  ) => Promise<{ ok: boolean; order?: BookingOrder; payment?: PaymentRecord; error?: string }>;
  payOrderBalance: (
    orderNumber: string,
    paymentRecord: PaymentRecord,
  ) => Promise<{ ok: boolean; order?: BookingOrder; payment?: PaymentRecord; error?: string }>;
  cancelOrder: (
    orderNumber: string,
    reason: string,
  ) => Promise<{ ok: boolean; order?: BookingOrder; error?: string }>;
  lookupOrder: (
    orderNumber: string,
    email: string,
  ) => Promise<{ ok: boolean; order?: BookingOrder; error?: string }>;

  // Admin actions
  adminVerifyPayment: (orderNumber: string, paymentId?: string) => Promise<void>;
  adminUpdateOrderStatus: (orderNumber: string, status: OrderStatus, note?: string) => Promise<void>;
  adminMarkOrderPaid: (orderNumber: string, full?: boolean) => Promise<void>;
  adminProcessRefund: (orderNumber: string) => Promise<void>;
  adminSetDepartureCapacity: (
    packageId: string,
    departureDate: string,
    capacity: number,
  ) => Promise<void>;
  adminSaveCoupon: (coupon: CouponRecord) => Promise<void>;
  adminToggleCoupon: (code: string) => Promise<void>;
  adminDeleteCoupon: (code: string) => Promise<void>;

  // Dynamic Catalogue & Inventory (Built-in + Admin CMS additions + Hide/Restore + Storefront CMS)
  customDestinations: Destination[];
  customPackages: TravelPackage[];
  hiddenDestinationIds: string[];
  hiddenPackageIds: string[];
  removedBuiltinDestinations: Destination[];
  removedBuiltinPackages: TravelPackage[];
  allDestinations: Destination[];
  allPackages: TravelPackage[];
  adminSaveDestination: (
    destination: Destination,
    linkedPackage?: { pkg: TravelPackage; defaultSeats?: number },
  ) => Promise<void>;
  adminDeleteDestination: (destinationId: string) => Promise<void>;
  adminRestoreDestination: (destinationId: string) => Promise<void>;
  adminSavePackage: (pkg: TravelPackage, defaultSeats?: number) => Promise<void>;
  adminDeletePackage: (packageId: string) => Promise<void>;
  adminRestorePackage: (packageId: string) => Promise<void>;
  siteSettings: SiteSettings;
  adminSaveSiteSettings: (patch: Partial<SiteSettings>) => Promise<void>;
  adminResetSiteSettings: () => Promise<void>;

  // Outbox, Newsletter, Reviews
  outboxEmails: OutboxEmail[];
  notifyOutboxEmail: (entry: Omit<OutboxEmail, 'id' | 'sentAt'>) => void;
  newsletterEmails: string[];
  addNewsletterEmail: (email: string) => void;
  removeNewsletterEmail: (email: string) => void;
  reviews: ReviewRecord[];
  toggleReviewVisibility: (id: string) => void;
  addReview: (review: Omit<ReviewRecord, 'id' | 'date'>) => void;
}

const KEYS = {
  cart: 'roamora_cart_v1',
  coupon: 'roamora_applied_coupon_v1',
  orders: 'roamora_orders_v1',
  counter: 'roamora_order_counter_v1',
  departures: 'roamora_departures_v1',
  holds: 'roamora_seat_holds_v1',
  coupons: 'roamora_coupons_v1',
  session: 'roamora_session_id_v1',
  profile: 'roamora_guest_profile_v1',
  outbox: 'roamora_outbox_emails_v1',
  newsletter: 'roamora_newsletter',
  reviews: 'roamora_reviews_v1',
  customDestinations: 'roamora_custom_destinations_v1',
  customPackages: 'roamora_custom_packages_v1',
  hiddenDestinations: 'roamora_hidden_destinations_v1',
  hiddenPackages: 'roamora_hidden_packages_v1',
  siteSettings: 'roamora_site_settings_v1',
  currency: 'roamora_currency_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // ignore storage restriction
  }
  return fallback;
}

function writeStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage restriction
  }
}

function getOrCreateSessionId(): string {
  try {
    const existing = localStorage.getItem(KEYS.session);
    if (existing) return existing;
    const created = `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(KEYS.session, created);
    return created;
  } catch {
    return `sess_${Date.now().toString(36)}`;
  }
}

function makeOutboxEntry(params: Omit<OutboxEmail, 'id' | 'sentAt'>): OutboxEmail {
  return {
    id: `MAIL-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
    sentAt: new Date().toISOString(),
    ...params,
  };
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [sessionId] = useState<string>(getOrCreateSessionId);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [firestoreConnected, setFirestoreConnected] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfileData | null>(() =>
    readStorage<UserProfileData | null>(KEYS.profile, null),
  );
  const [currency, setCurrencyState] = useState<CurrencyCode>(() =>
    parseCurrencyCode(readStorage<string>(KEYS.currency, 'INR')),
  );

  const [cart, setCart] = useState<CartItem[]>(() => readStorage<CartItem[]>(KEYS.cart, []));
  const [cartOpen, setCartOpen] = useState(false);
  const [preferredPaymentMode, setPreferredPaymentMode] = useState<PaymentMode>('deposit');
  const [preferredPaymentMethod, setPreferredPaymentMethod] = useState<PaymentMethod>('upi-qr');
  const [appliedCouponCode, setAppliedCouponCode] = useState<string>(() =>
    readStorage<string>(KEYS.coupon, ''),
  );
  const [couponFeedback, setCouponFeedback] = useState<{
    valid: boolean;
    message: string;
  } | null>(null);

  const [coupons, setCoupons] = useState<CouponRecord[]>(() => {
    const stored = readStorage<CouponRecord[]>(KEYS.coupons, []);
    return stored.length > 0 ? stored : DEFAULT_COUPONS;
  });

  const [departures, setDepartures] = useState<Record<string, DepartureRecord>>(() =>
    readStorage<Record<string, DepartureRecord>>(KEYS.departures, {}),
  );

  const [seatHolds, setSeatHolds] = useState<SeatHoldRecord[]>(() =>
    readStorage<SeatHoldRecord[]>(KEYS.holds, []).filter((h) => h.expiresAt > Date.now()),
  );

  const [orders, setOrders] = useState<BookingOrder[]>(() =>
    readStorage<BookingOrder[]>(KEYS.orders, []),
  );
  const [lastOrder, setLastOrder] = useState<BookingOrder | null>(null);
  const [lastPaymentReceipt, setLastPaymentReceipt] = useState<{
    order: BookingOrder;
    payment: PaymentRecord;
  } | null>(null);

  const [outboxEmails, setOutboxEmails] = useState<OutboxEmail[]>(() =>
    readStorage<OutboxEmail[]>(KEYS.outbox, []),
  );
  const [newsletterEmails, setNewsletterEmails] = useState<string[]>(() =>
    readStorage<string[]>(KEYS.newsletter, []),
  );
  const [reviews, setReviews] = useState<ReviewRecord[]>(() => {
    const stored = readStorage<ReviewRecord[]>(KEYS.reviews, []);
    return stored.length > 0 ? stored : DEFAULT_REVIEWS;
  });
  const [customDestinations, setCustomDestinations] = useState<Destination[]>(() =>
    readStorage<Destination[]>(KEYS.customDestinations, []),
  );
  const [customPackages, setCustomPackages] = useState<TravelPackage[]>(() =>
    readStorage<TravelPackage[]>(KEYS.customPackages, []),
  );
  const [hiddenDestinationIds, setHiddenDestinationIds] = useState<string[]>(() =>
    readStorage<string[]>(KEYS.hiddenDestinations, []),
  );
  const [hiddenPackageIds, setHiddenPackageIds] = useState<string[]>(() =>
    readStorage<string[]>(KEYS.hiddenPackages, []),
  );
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(() => ({
    ...DEFAULT_SITE_SETTINGS,
    ...readStorage<Partial<SiteSettings>>(KEYS.siteSettings, {}),
  }));

  const [nowTick, setNowTick] = useState<number>(() => Date.now());

  const hiddenDestSet = useMemo(() => new Set(hiddenDestinationIds), [hiddenDestinationIds]);
  const hiddenPkgSet = useMemo(() => new Set(hiddenPackageIds), [hiddenPackageIds]);

  const allDestinations = useMemo(() => {
    const customIds = new Set(customDestinations.map((d) => d.id));
    return [
      ...customDestinations.filter((d) => !hiddenDestSet.has(d.id)),
      ...DESTINATIONS.filter((d) => !customIds.has(d.id) && !hiddenDestSet.has(d.id)),
    ];
  }, [customDestinations, hiddenDestSet]);

  const allPackages = useMemo(() => {
    const customIds = new Set(customPackages.map((p) => p.id));
    return [
      ...customPackages.filter(
        (p) => !hiddenPkgSet.has(p.id) && !hiddenDestSet.has(p.destinationId),
      ),
      ...TRAVEL_PACKAGES.filter(
        (p) =>
          !customIds.has(p.id) &&
          !hiddenPkgSet.has(p.id) &&
          !hiddenDestSet.has(p.destinationId),
      ),
    ];
  }, [customPackages, hiddenPkgSet, hiddenDestSet]);

  const removedBuiltinDestinations = useMemo(
    () => DESTINATIONS.filter((d) => hiddenDestSet.has(d.id)),
    [hiddenDestSet],
  );

  const removedBuiltinPackages = useMemo(
    () => TRAVEL_PACKAGES.filter((p) => hiddenPkgSet.has(p.id)),
    [hiddenPkgSet],
  );

  // Strictly check against single ADMIN_EMAIL config
  const isAdmin = useMemo(() => isAuthorizedAdminEmail(user?.email), [user]);
  const isDemoLocalMode = !firestoreConnected || !user;

  const pushOutbox = useCallback((entry: Omit<OutboxEmail, 'id' | 'sentAt'>) => {
    setOutboxEmails((prev) => [makeOutboxEntry(entry), ...prev]);
  }, []);

  // Periodically expire stale seat holds
  useEffect(() => {
    const id = window.setInterval(() => {
      const now = Date.now();
      setNowTick(now);
      setSeatHolds((prev) => {
        const active = prev.filter((h) => h.expiresAt > now);
        if (active.length !== prev.length) writeStorage(KEYS.holds, active);
        return active;
      });
    }, 10000);
    return () => window.clearInterval(id);
  }, []);

  // Persist local copies
  useEffect(() => writeStorage(KEYS.cart, cart), [cart]);
  useEffect(() => writeStorage(KEYS.coupon, appliedCouponCode), [appliedCouponCode]);
  useEffect(() => writeStorage(KEYS.coupons, coupons), [coupons]);
  useEffect(() => writeStorage(KEYS.departures, departures), [departures]);
  useEffect(() => writeStorage(KEYS.orders, orders), [orders]);
  useEffect(() => writeStorage(KEYS.outbox, outboxEmails), [outboxEmails]);
  useEffect(() => writeStorage(KEYS.newsletter, newsletterEmails), [newsletterEmails]);
  useEffect(() => writeStorage(KEYS.reviews, reviews), [reviews]);
  useEffect(() => writeStorage(KEYS.customDestinations, customDestinations), [customDestinations]);
  useEffect(() => writeStorage(KEYS.customPackages, customPackages), [customPackages]);
  useEffect(() => writeStorage(KEYS.hiddenDestinations, hiddenDestinationIds), [hiddenDestinationIds]);
  useEffect(() => writeStorage(KEYS.hiddenPackages, hiddenPackageIds), [hiddenPackageIds]);
  useEffect(() => writeStorage(KEYS.siteSettings, siteSettings), [siteSettings]);

  // Test Firestore reachability once on mount
  useEffect(() => {
    let active = true;
    testFirestoreConnection().then((ok) => {
      if (active) setFirestoreConnected(ok);
    });
    return () => {
      active = false;
    };
  }, []);

  // Auth listener & user profile sync
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) return;

      const defaultProfile: UserProfileData = {
        uid: firebaseUser.uid,
        email: firebaseUser.email ?? '',
        displayName:
          firebaseUser.displayName ?? firebaseUser.email?.split('@')[0] ?? 'Traveller',
        phone: '',
        emergencyContact: '',
        homeCity: 'Bengaluru',
        dietPreference: 'Flexible (Veg & Non-Veg)',
        currency: 'INR (₹)',
        role: isAuthorizedAdminEmail(firebaseUser.email) ? 'admin' : 'user',
        favourites: [],
        updatedAt: new Date().toISOString(),
      };

      try {
        const ref = doc(db, 'users', firebaseUser.uid);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          const data = { ...defaultProfile, ...(snap.data() as Partial<UserProfileData>) };
          setUserProfile(data);
          writeStorage(KEYS.profile, data);
        } else {
          await setDoc(ref, defaultProfile);
          setUserProfile(defaultProfile);
          writeStorage(KEYS.profile, defaultProfile);
        }
      } catch {
        setUserProfile((prev) => prev ?? defaultProfile);
      }
    });
    return () => unsub();
  }, []);

  // Subscribe to departures, seatHolds, coupons from Firestore
  useEffect(() => {
    const unsubDepartures = onSnapshot(
      collection(db, 'departures'),
      (snap) => {
        setFirestoreConnected(true);
        if (snap.empty) return;
        setDepartures((prev) => {
          const merged = { ...prev };
          snap.forEach((d) => {
            merged[d.id] = d.data() as DepartureRecord;
          });
          return merged;
        });
      },
      () => {},
    );

    const unsubHolds = onSnapshot(
      collection(db, 'seatHolds'),
      (snap) => {
        const now = Date.now();
        const remote: SeatHoldRecord[] = [];
        snap.forEach((d) => {
          const data = d.data() as SeatHoldRecord;
          if (data.expiresAt > now) remote.push({ ...data, id: d.id });
        });
        setSeatHolds(remote);
        writeStorage(KEYS.holds, remote);
      },
      () => {},
    );

    const unsubCoupons = onSnapshot(
      collection(db, 'coupons'),
      (snap) => {
        if (snap.empty) return;
        const map = new Map<string, CouponRecord>();
        DEFAULT_COUPONS.forEach((c) => map.set(c.code, c));
        snap.forEach((d) => {
          const data = d.data() as CouponRecord;
          map.set(data.code.toUpperCase(), data);
        });
        setCoupons(Array.from(map.values()));
      },
      () => {},
    );

    const unsubCustomDest = onSnapshot(
      collection(db, 'destinations'),
      (snap) => {
        if (snap.empty) return;
        const remote: Destination[] = [];
        snap.forEach((d) => remote.push(d.data() as Destination));
        setCustomDestinations((prev) => {
          const byId = new Map<string, Destination>();
          prev.forEach((item) => byId.set(item.id, item));
          remote.forEach((item) => byId.set(item.id, item));
          return Array.from(byId.values());
        });
      },
      () => {},
    );

    const unsubCustomPkg = onSnapshot(
      collection(db, 'packages'),
      (snap) => {
        if (snap.empty) return;
        const remote: TravelPackage[] = [];
        snap.forEach((d) => remote.push(d.data() as TravelPackage));
        setCustomPackages((prev) => {
          const byId = new Map<string, TravelPackage>();
          prev.forEach((item) => byId.set(item.id, item));
          remote.forEach((item) => byId.set(item.id, item));
          return Array.from(byId.values());
        });
      },
      () => {},
    );

    const unsubSiteConfig = onSnapshot(
      doc(db, 'siteConfig', 'storefront'),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data() as {
          settings?: Partial<SiteSettings>;
          hiddenDestinationIds?: string[];
          hiddenPackageIds?: string[];
        };
        if (data.settings) {
          setSiteSettings((prev) => ({ ...prev, ...data.settings }));
        }
        if (Array.isArray(data.hiddenDestinationIds)) {
          setHiddenDestinationIds(data.hiddenDestinationIds);
        }
        if (Array.isArray(data.hiddenPackageIds)) {
          setHiddenPackageIds(data.hiddenPackageIds);
        }
      },
      () => {},
    );

    return () => {
      unsubDepartures();
      unsubHolds();
      unsubCoupons();
      unsubCustomDest();
      unsubCustomPkg();
      unsubSiteConfig();
    };
  }, []);

  // Subscribe to user's orders (or all orders if authorized admin)
  useEffect(() => {
    if (!user) return;
    const q = isAdmin
      ? collection(db, 'orders')
      : query(collection(db, 'orders'), where('ownerUid', '==', user.uid));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const remoteOrders: BookingOrder[] = [];
        snap.forEach((d) => {
          remoteOrders.push(d.data() as BookingOrder);
        });
        if (remoteOrders.length === 0) return;
        setOrders((prev) => {
          const byId = new Map<string, BookingOrder>();
          prev.forEach((o) => byId.set(o.orderNumber, o));
          remoteOrders.forEach((o) => byId.set(o.orderNumber, o));
          return Array.from(byId.values()).sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
          );
        });
      },
      () => {},
    );
    return () => unsub();
  }, [user, isAdmin]);

  // Auth helpers
  const signInGoogle = useCallback(async () => {
    await loginWithGoogle();
  }, []);

  const signInEmail = useCallback(async (email: string, password: string) => {
    await loginWithEmail(email, password);
  }, []);

  const signUpEmail = useCallback(async (name: string, email: string, password: string) => {
    await registerWithEmail(name, email, password);
  }, []);

  const signOutUser = useCallback(async () => {
    await logoutFirebase();
  }, []);

  const setCurrency = useCallback(
    (code: CurrencyCode) => {
      setCurrencyState(code);
      writeStorage(KEYS.currency, code);
      if (userProfile) {
        const label = CURRENCIES[code].label;
        const nextProfile = { ...userProfile, currency: label, updatedAt: new Date().toISOString() };
        setUserProfile(nextProfile);
        writeStorage(KEYS.profile, nextProfile);
        if (user) {
          setDoc(doc(db, 'users', user.uid), { currency: label, updatedAt: nextProfile.updatedAt }, { merge: true }).catch(
            () => {},
          );
        }
      }
    },
    [userProfile, user],
  );

  const formatPrice = useCallback(
    (amountInr: number) => formatCurrencyFromInr(amountInr, currency),
    [currency],
  );

  const formatPriceText = useCallback(
    (text: string) => convertInrText(text, currency),
    [currency],
  );

  const updateUserProfile = useCallback(
    async (patch: Partial<UserProfileData>) => {
      const nextCurrencyStr = patch.currency ?? userProfile?.currency ?? CURRENCIES[currency].label;
      const parsedCur = parseCurrencyCode(nextCurrencyStr);
      if (patch.currency) {
        setCurrencyState(parsedCur);
        writeStorage(KEYS.currency, parsedCur);
      }
      const next: UserProfileData = {
        uid: user?.uid ?? 'guest',
        email: user?.email ?? patch.email ?? userProfile?.email ?? '',
        displayName:
          patch.displayName ?? userProfile?.displayName ?? user?.displayName ?? 'Traveller',
        phone: patch.phone ?? userProfile?.phone ?? '',
        emergencyContact: patch.emergencyContact ?? userProfile?.emergencyContact ?? '',
        homeCity: patch.homeCity ?? userProfile?.homeCity ?? 'Bengaluru',
        dietPreference:
          patch.dietPreference ?? userProfile?.dietPreference ?? 'Flexible (Veg & Non-Veg)',
        currency: nextCurrencyStr,
        role:
          userProfile?.role ??
          (isAuthorizedAdminEmail(user?.email) ? 'admin' : 'user'),
        favourites: patch.favourites ?? userProfile?.favourites ?? [],
        updatedAt: new Date().toISOString(),
      };
      setUserProfile(next);
      writeStorage(KEYS.profile, next);
      if (user) {
        try {
          await setDoc(doc(db, 'users', user.uid), next, { merge: true });
        } catch {
          // keep local copy
        }
      }
    },
    [user, userProfile, currency],
  );

  // Cart helpers (Admins are view-only and cannot add items to cart)
  const addToCart = useCallback(
    (item: CartItem, openDrawer = true) => {
      if (isAdmin) return;
      setCart((prev) => [...prev, item]);
      if (openDrawer) setCartOpen(true);
    },
    [isAdmin],
  );

  const removeFromCart = useCallback((itemId: string) => {
    setCart((prev) => prev.filter((item) => item.id !== itemId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCouponCode('');
    setCouponFeedback(null);
  }, []);

  const cartCount = cart.length;

  // Coupon & cart totals
  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.breakdown.subtotal, 0),
    [cart],
  );

  const couponEval = useMemo(() => {
    if (!appliedCouponCode || cart.length === 0) return null;
    return evaluateCartCoupon(appliedCouponCode, cart, coupons);
  }, [appliedCouponCode, cart, coupons]);

  const cartDiscount = couponEval?.valid ? couponEval.discountInr : 0;
  const cartTotal = Math.max(0, cartSubtotal - cartDiscount);
  const cartTaxable = Math.round(cartTotal / 1.05);
  const cartGst = cartTotal - cartTaxable;
  const depositRatio = Math.max(10, Math.min(80, siteSettings.depositPercent || 20)) / 100;
  const cartDeposit = Math.round(cartTotal * depositRatio);
  const cartBalance = cartTotal - cartDeposit;

  const applyCoupon = useCallback(
    (rawCode: string) => {
      const res = evaluateCartCoupon(rawCode, cart, coupons);
      if (res.valid && res.coupon) {
        setAppliedCouponCode(res.coupon.code);
      } else {
        setAppliedCouponCode('');
      }
      const feedback = { valid: res.valid, message: res.message };
      setCouponFeedback(feedback);
      return feedback;
    },
    [cart, coupons],
  );

  const removeCoupon = useCallback(() => {
    setAppliedCouponCode('');
    setCouponFeedback(null);
  }, []);

  // Seat calculations
  const getDepartureCapacity = useCallback(
    (packageId: string, departureDate: string) => {
      const key = getDepartureKey(packageId, departureDate);
      return departures[key]?.capacity ?? (siteSettings.defaultSeatsPerDate || DEFAULT_SEATS_PER_DATE);
    },
    [departures, siteSettings.defaultSeatsPerDate],
  );

  const getBookedSeats = useCallback(
    (packageId: string, departureDate: string) => {
      const key = getDepartureKey(packageId, departureDate);
      if (departures[key]) return departures[key].bookedSeats;
      return orders.reduce((sum, o) => {
        if (o.status === 'Cancelled' || o.status === 'Refunded') return sum;
        const matched = o.items
          .filter((i) => i.packageId === packageId && i.departureDate === departureDate)
          .reduce((s, i) => s + i.adults + i.children, 0);
        return sum + matched;
      }, 0);
    },
    [departures, orders],
  );

  const getOccupiedSeatNumbers = useCallback(
    (packageId: string, departureDate: string): string[] => {
      const key = getDepartureKey(packageId, departureDate);
      const cap = getDepartureCapacity(packageId, departureDate);
      const bookedCount = getBookedSeats(packageId, departureDate);
      const allLabels = generateBusSeatLabels(cap);

      const collected = new Set<string>(departures[key]?.bookedSeatNumbers ?? []);
      for (const o of orders) {
        if (o.status === 'Cancelled' || o.status === 'Refunded') continue;
        for (const item of o.items) {
          if (item.packageId === packageId && item.departureDate === departureDate) {
            (item.selectedSeats ?? []).forEach((s) => collected.add(s));
          }
        }
      }

      const result = allLabels.filter((lbl) => collected.has(lbl));
      if (result.length < bookedCount) {
        for (const lbl of allLabels) {
          if (result.length >= bookedCount) break;
          if (!collected.has(lbl)) {
            collected.add(lbl);
            result.push(lbl);
          }
        }
      }
      return result;
    },
    [departures, orders, getDepartureCapacity, getBookedSeats],
  );

  const getHeldSeats = useCallback(
    (packageId: string, departureDate: string, excludeOwnSession = true) => {
      return seatHolds.reduce((sum, h) => {
        if (h.expiresAt <= nowTick) return sum;
        if (h.packageId !== packageId || h.departureDate !== departureDate) return sum;
        if (excludeOwnSession && h.sessionId === sessionId) return sum;
        return sum + h.seats;
      }, 0);
    },
    [seatHolds, nowTick, sessionId],
  );

  const getSeatsLeft = useCallback(
    (packageId: string, departureDate: string, excludeOwnSession = true) => {
      const cap = getDepartureCapacity(packageId, departureDate);
      const booked = getBookedSeats(packageId, departureDate);
      const held = getHeldSeats(packageId, departureDate, excludeOwnSession);
      return Math.max(0, cap - booked - held);
    },
    [getDepartureCapacity, getBookedSeats, getHeldSeats],
  );

  const activeHoldExpiresAt = useMemo(() => {
    const mine = seatHolds.filter((h) => h.sessionId === sessionId && h.expiresAt > nowTick);
    if (mine.length === 0) return null;
    return Math.min(...mine.map((h) => h.expiresAt));
  }, [seatHolds, sessionId, nowTick]);

  const releaseCheckoutHolds = useCallback(async () => {
    const mine = seatHolds.filter((h) => h.sessionId === sessionId);
    setSeatHolds((prev) => {
      const remaining = prev.filter((h) => h.sessionId !== sessionId);
      writeStorage(KEYS.holds, remaining);
      return remaining;
    });
    for (const hold of mine) {
      try {
        await deleteDoc(doc(db, 'seatHolds', hold.id));
      } catch {
        // ignore
      }
    }
  }, [seatHolds, sessionId]);

  const startCheckoutHolds = useCallback(
    async (items: CartItem[]): Promise<{ ok: boolean; error?: string }> => {
      if (isAdmin) {
        return {
          ok: false,
          error: 'Admin accounts are view-only and cannot reserve or purchase packages.',
        };
      }
      const grouped = new Map<
        string,
        { packageId: string; departureDate: string; seats: number; title: string }
      >();
      for (const item of items) {
        const paying = item.adults + item.children;
        const key = getDepartureKey(item.packageId, item.departureDate);
        const existing = grouped.get(key);
        if (existing) existing.seats += paying;
        else {
          grouped.set(key, {
            packageId: item.packageId,
            departureDate: item.departureDate,
            seats: paying,
            title: item.packageTitle,
          });
        }
      }

      for (const req of grouped.values()) {
        const available = getSeatsLeft(req.packageId, req.departureDate, true);
        if (req.seats > available) {
          return {
            ok: false,
            error: `Only ${available} seat${available === 1 ? '' : 's'} left for ${req.title} on ${req.departureDate}.`,
          };
        }
      }

      const expiresAt = Date.now() + HOLD_DURATION_MS;
      const newHolds: SeatHoldRecord[] = [];
      for (const [depKey, req] of grouped.entries()) {
        const holdId = `${sessionId}__${depKey}`.replace(/[^a-zA-Z0-9_-]/g, '_');
        newHolds.push({
          id: holdId,
          sessionId,
          packageId: req.packageId,
          departureDate: req.departureDate,
          seats: req.seats,
          expiresAt,
        });
      }

      setSeatHolds((prev) => {
        const others = prev.filter((h) => h.sessionId !== sessionId && h.expiresAt > Date.now());
        const next = [...others, ...newHolds];
        writeStorage(KEYS.holds, next);
        return next;
      });

      for (const hold of newHolds) {
        try {
          await setDoc(doc(db, 'seatHolds', hold.id), {
            sessionId: hold.sessionId,
            packageId: hold.packageId,
            departureDate: hold.departureDate,
            seats: hold.seats,
            expiresAt: hold.expiresAt,
          });
        } catch {
          // keep local hold
        }
      }
      return { ok: true };
    },
    [getSeatsLeft, sessionId, isAdmin],
  );

  // Place Order using PaymentRecord produced by confirmPayment()
  const placeOrder = useCallback(
    async (
      input: PlaceOrderInput,
    ): Promise<{ ok: boolean; order?: BookingOrder; payment?: PaymentRecord; error?: string }> => {
      if (isAdmin) {
        return {
          ok: false,
          error: 'Admin accounts are view-only and cannot book or purchase packages.',
        };
      }
      const isDirectBooking = Boolean(input.overrideItems && input.overrideItems.length > 0);
      const sourceItems = isDirectBooking ? input.overrideItems! : cart;
      if (sourceItems.length === 0) return { ok: false, error: 'Your cart is empty.' };

      const seatRequests = new Map<
        string,
        { packageId: string; departureDate: string; seats: number; title: string; requestedSeats: string[] }
      >();

      // Ensure each cart item has assigned bus seats, coach info, stops & amenities
      const enrichedCart: CartItem[] = sourceItems.map((item) => {
        const paying = item.adults + item.children;
        const pkgObj =
          allPackages.find((p) => p.id === item.packageId) ?? {
            id: item.packageId,
            title: item.packageTitle,
            destinationId: item.destinationId,
            destinationName: item.destinationName,
            stateOrCountry: item.stateOrCountry,
            region: item.region,
            duration: item.durationLabel,
            nights: item.nights,
            shortIntro: '',
            attractions: [],
            comfortTier: item.hotelTier,
            stayLabel: item.hotelOption,
            roomType: item.hotelOption,
            mealPlan: item.mealPlan,
            included: [],
            excluded: [],
            indicativePriceInr: item.breakdown.basePerAdult,
            priceDisplay: formatInr(item.breakdown.basePerAdult),
            image: item.image,
            imageAlt: item.packageTitle,
          };

        const cap = getDepartureCapacity(item.packageId, item.departureDate);
        const occupied = new Set(getOccupiedSeatNumbers(item.packageId, item.departureDate));
        const allSeatLabels = generateBusSeatLabels(cap);

        let chosenSeats = (item.selectedSeats ?? []).filter((s) => allSeatLabels.includes(s) && !occupied.has(s));
        if (chosenSeats.length < paying) {
          const picked = new Set(chosenSeats);
          for (const lbl of allSeatLabels) {
            if (picked.size >= paying) break;
            if (!occupied.has(lbl) && !picked.has(lbl)) {
              picked.add(lbl);
            }
          }
          chosenSeats = Array.from(picked);
        } else if (chosenSeats.length > paying) {
          chosenSeats = chosenSeats.slice(0, paying);
        }

        const stops = getStopsForPackage(pkgObj);
        const coach = getCoachInfoForPackage(pkgObj, cap);
        const amenities = item.amenities && item.amenities.length > 0 ? item.amenities : getPackageAmenities(pkgObj);
        return {
          ...item,
          selectedSeats: chosenSeats,
          pickupStop: item.pickupStop ?? stops.pickupStops[0],
          dropStop: item.dropStop ?? stops.dropStops[0],
          coachCode: item.coachCode ?? coach.coachCode,
          coachType: item.coachType ?? coach.coachType,
          amenities,
        };
      });

      for (const item of enrichedCart) {
        const paying = item.adults + item.children;
        const key = getDepartureKey(item.packageId, item.departureDate);
        const cur = seatRequests.get(key);
        if (cur) {
          cur.seats += paying;
          cur.requestedSeats = Array.from(new Set([...cur.requestedSeats, ...(item.selectedSeats ?? [])]));
        } else {
          seatRequests.set(key, {
            packageId: item.packageId,
            departureDate: item.departureDate,
            seats: paying,
            title: item.packageTitle,
            requestedSeats: item.selectedSeats ?? [],
          });
        }
      }

      for (const req of seatRequests.values()) {
        const left = getSeatsLeft(req.packageId, req.departureDate, true);
        if (req.seats > left) {
          return {
            ok: false,
            error: `Cannot complete booking: only ${left} seat${left === 1 ? '' : 's'} remaining for ${req.title} on ${req.departureDate}.`,
          };
        }
      }

      const nowIso = new Date().toISOString();
      const sortedDates = [...enrichedCart.map((i) => i.departureDate)].sort();
      const earliestDepartureDate = sortedDates[0];
      const balanceDueDate = getBalanceDueDate(earliestDepartureDate);

      const directEval = isDirectBooking && input.couponCodeOverride
        ? evaluateCartCoupon(input.couponCodeOverride, enrichedCart, coupons)
        : null;
      const effSubtotal = isDirectBooking
        ? enrichedCart.reduce((sum, i) => sum + i.breakdown.subtotal, 0)
        : cartSubtotal;
      const effDiscount = isDirectBooking ? (directEval?.discountInr ?? 0) : cartDiscount;
      const effTotal = isDirectBooking ? Math.max(0, effSubtotal - effDiscount) : cartTotal;
      const effTaxable = isDirectBooking ? Math.round(effTotal / 1.05) : cartTaxable;
      const effGst = isDirectBooking ? effTotal - effTaxable : cartGst;
      const effDeposit = isDirectBooking
        ? Math.round((effTotal * (siteSettings.depositPercent || 20)) / 100)
        : cartDeposit;
      const effCouponCode = isDirectBooking
        ? directEval?.valid && directEval.coupon
          ? directEval.coupon.code
          : null
        : couponEval?.valid && couponEval.coupon
          ? couponEval.coupon.code
          : null;

      const rec = input.paymentRecord;
      const isVerified = rec.status === 'Verified';
      const isSubmitted = rec.status === 'Submitted';

      let status: OrderStatus = 'Order Placed';
      let paymentStatus: PaymentStatus = 'Payment pending';
      let amountPaidInr = 0;

      if (isVerified) {
        amountPaidInr = Math.min(effTotal, rec.amountInr);
        paymentStatus = amountPaidInr >= effTotal ? 'Paid in full' : 'Deposit paid';
        status = 'Booking Confirmed';
      } else if (isSubmitted) {
        amountPaidInr = 0;
        paymentStatus = 'Awaiting verification';
        status = 'Payment submitted: awaiting verification';
      }
      const balanceDueInr = Math.max(0, effTotal - amountPaidInr);

      const cleanPayment: PaymentRecord = {
        ...rec,
        amountPaidAfterInr: amountPaidInr,
        balanceDueAfterInr: balanceDueInr,
        updatedAt: nowIso,
      };

      // Assign seat numbers cleanly to paying travellers
      const flatSeats = enrichedCart.flatMap((i) => i.selectedSeats ?? []);
      let seatIdx = 0;
      const travellersWithSeats: TravellerDetail[] = input.travellers.map((t) => {
        if (t.category === 'Infant (<5)') return t;
        const assigned = t.seatNumber || flatSeats[seatIdx] || undefined;
        seatIdx += 1;
        return { ...t, seatNumber: assigned };
      });

      const primaryItem = enrichedCart[0];
      const pickupStopLabel = formatStopLabel(primaryItem?.pickupStop, 'pickup');
      const dropStopLabel = formatStopLabel(primaryItem?.dropStop, 'drop');
      const combinedAmenities = Array.from(
        new Set(enrichedCart.flatMap((i) => i.amenities ?? [])),
      );

      const buildOrder = (orderNumber: string): BookingOrder => ({
        id: orderNumber,
        orderNumber,
        ownerUid: user?.uid ?? null,
        createdAt: nowIso,
        updatedAt: nowIso,
        status,
        paymentStatus,
        paymentMode: input.paymentMode,
        paymentMethod: input.paymentMethod,
        contactName: input.contactName.trim(),
        contactEmail: input.contactEmail.trim(),
        contactEmailLower: input.contactEmail.trim().toLowerCase(),
        contactPhone: input.contactPhone.trim(),
        pickupCity: input.pickupCity.trim(),
        pickupStopLabel,
        dropStopLabel,
        busCoachCode: primaryItem?.coachCode,
        busCoachType: primaryItem?.coachType,
        seatNumbers: flatSeats,
        amenities: combinedAmenities,
        currencyUsed: currency,
        bookerAccountType: user ? 'Signed-in Google/Email' : 'Guest',
        specialRequests: input.specialRequests.trim(),
        travellers: travellersWithSeats,
        items: enrichedCart,
        couponCode: effCouponCode,
        discountInr: effDiscount,
        subtotalInr: effSubtotal,
        totalInr: effTotal,
        taxableInr: effTaxable,
        gstInr: effGst,
        depositRequiredInr: effDeposit,
        amountPaidInr,
        balanceDueInr,
        balanceDueDate,
        earliestDepartureDate,
        paymentRef: cleanPayment.referenceId,
        payments: [cleanPayment],
        latestPayment: cleanPayment,
        timeline: isVerified
          ? [
              { status: 'Order Placed', at: nowIso, note: 'Booking created & bus seats assigned.' },
              {
                status: 'Payment Received',
                at: nowIso,
                note: `${cleanPayment.methodLabel} verified (${formatInr(cleanPayment.amountInr)} · Ref ${cleanPayment.referenceId}${cleanPayment.cardLast4 ? ` · ${cleanPayment.cardBrand} •••• ${cleanPayment.cardLast4}` : ''}).`,
              },
              {
                status: 'Booking Confirmed',
                at: nowIso,
                note:
                  balanceDueInr > 0
                    ? `Seats (${flatSeats.join(', ') || 'Assigned'}) confirmed with ${siteSettings.depositPercent}% deposit. Balance ${formatInr(balanceDueInr)} due by ${balanceDueDate}.`
                    : `Seats (${flatSeats.join(', ') || 'Assigned'}) confirmed and paid in full.`,
              },
            ]
          : [
              {
                status: 'Order Placed',
                at: nowIso,
                note: `Bus seats (${flatSeats.join(', ') || 'Assigned'}) reserved on departure manifest.`,
              },
              {
                status: 'Payment submitted: awaiting verification',
                at: nowIso,
                note: `${cleanPayment.methodLabel} submitted for ${formatInr(cleanPayment.amountInr)} (Ref: ${cleanPayment.referenceId}). Awaiting admin verification.`,
              },
            ],
      });

      const logConfirmationEmail = (order: BookingOrder) => {
        const pkgSummary = order.items.map((i) => i.packageTitle).join(', ');
        pushOutbox({
          to: order.contactEmail,
          orderNumber: order.orderNumber,
          category: isVerified ? 'confirmation' : 'payment',
          subject: isVerified
            ? `[ROAMORA] Booking Confirmed — ${order.orderNumber}`
            : `[ROAMORA] Payment Reference Submitted — ${order.orderNumber}`,
          body: isVerified
            ? `Hi ${order.contactName},\n\nYour booking ${order.orderNumber} for ${pkgSummary} (departure ${order.earliestDepartureDate}) is confirmed.\n\nBus Coach: ${order.busCoachType ?? 'AC Coach'} (${order.busCoachCode ?? 'ROAM'})\nSeats: ${order.seatNumbers?.join(', ') || 'Assigned'}\nBoarding: ${order.pickupStopLabel}\nReturn Drop: ${order.dropStopLabel}\n\nPayment verified: ${formatInr(order.amountPaidInr)} via ${cleanPayment.methodLabel} (Ref: ${cleanPayment.referenceId}).\nOrder total (GST 5% incl.): ${formatInr(order.totalInr)}.\nBalance due: ${formatInr(order.balanceDueInr)}${order.balanceDueInr > 0 ? ` by ${order.balanceDueDate}` : ''}.\n\nAcademic MCA Website Project — Demo store: no real payment is taken.`
            : `Hi ${order.contactName},\n\nWe received your ${cleanPayment.methodLabel} reference (${cleanPayment.referenceId}) for ${formatInr(cleanPayment.amountInr)} on order ${order.orderNumber} (${pkgSummary}).\n\nSeats reserved: ${order.seatNumbers?.join(', ') || 'Assigned'} · Boarding: ${order.pickupStopLabel}\nStatus: Payment submitted: awaiting verification. Our team will verify your reference shortly.\n\nAcademic MCA Website Project — Demo store: no real payment is taken.`,
        });
      };

      try {
        const createdOrder = await runTransaction(db, async (tx) => {
          const counterRef = doc(db, 'meta', 'orderCounter');
          const counterSnap = await tx.get(counterRef);
          const nextNum = counterSnap.exists()
            ? Number((counterSnap.data() as { nextNumber?: number }).nextNumber ?? 1001)
            : 1001;

          const depSnapshots: {
            ref: ReturnType<typeof doc>;
            packageId: string;
            departureDate: string;
            capacity: number;
            bookedSeats: number;
            bookedSeatNumbers: string[];
            addSeats: number;
            requestedSeats: string[];
          }[] = [];

          for (const [key, req] of seatRequests.entries()) {
            const depRef = doc(db, 'departures', key);
            const depSnap = await tx.get(depRef);
            const existing = depSnap.exists()
              ? (depSnap.data() as DepartureRecord)
              : {
                  packageId: req.packageId,
                  departureDate: req.departureDate,
                  capacity: siteSettings.defaultSeatsPerDate || DEFAULT_SEATS_PER_DATE,
                  bookedSeats: 0,
                  bookedSeatNumbers: [],
                };
            if (existing.bookedSeats + req.seats > existing.capacity) {
              throw new Error(
                `OVERSELL:${req.title} on ${req.departureDate} only has ${Math.max(0, existing.capacity - existing.bookedSeats)} seats left.`,
              );
            }
            depSnapshots.push({
              ref: depRef,
              packageId: req.packageId,
              departureDate: req.departureDate,
              capacity: existing.capacity,
              bookedSeats: existing.bookedSeats,
              bookedSeatNumbers: existing.bookedSeatNumbers ?? [],
              addSeats: req.seats,
              requestedSeats: req.requestedSeats,
            });
          }

          const orderNumber = `ROAM-${nextNum}`;
          const order = buildOrder(orderNumber);

          tx.set(counterRef, { nextNumber: nextNum + 1 });
          for (const d of depSnapshots) {
            const mergedSeatNumbers = Array.from(
              new Set([...d.bookedSeatNumbers, ...d.requestedSeats]),
            );
            tx.set(d.ref, {
              packageId: d.packageId,
              departureDate: d.departureDate,
              capacity: d.capacity,
              bookedSeats: d.bookedSeats + d.addSeats,
              bookedSeatNumbers: mergedSeatNumbers,
            });
          }
          tx.set(doc(db, 'orders', orderNumber), JSON.parse(JSON.stringify(order)));
          return order;
        });

        setFirestoreConnected(true);
        setDepartures((prev) => {
          const next = { ...prev };
          for (const [key, req] of seatRequests.entries()) {
            const existing = next[key] ?? {
              packageId: req.packageId,
              departureDate: req.departureDate,
              capacity: siteSettings.defaultSeatsPerDate || DEFAULT_SEATS_PER_DATE,
              bookedSeats: 0,
              bookedSeatNumbers: [],
            };
            next[key] = {
              ...existing,
              bookedSeats: existing.bookedSeats + req.seats,
              bookedSeatNumbers: Array.from(
                new Set([...(existing.bookedSeatNumbers ?? []), ...req.requestedSeats]),
              ),
            };
          }
          return next;
        });
        setOrders((prev) => [
          createdOrder,
          ...prev.filter((o) => o.orderNumber !== createdOrder.orderNumber),
        ]);
        setLastOrder(createdOrder);
        setLastPaymentReceipt({ order: createdOrder, payment: cleanPayment });
        logConfirmationEmail(createdOrder);
        if (!isDirectBooking) {
          await releaseCheckoutHolds();
          clearCart();
        }
        return { ok: true, order: createdOrder, payment: cleanPayment };
      } catch (err) {
        if (err instanceof Error && err.message.startsWith('OVERSELL:')) {
          return { ok: false, error: err.message.replace('OVERSELL:', '') };
        }
        const localCounter = readStorage<number>(KEYS.counter, 1001);
        const maxExisting = orders.reduce((m, o) => {
          const n = parseInt(o.orderNumber.replace('ROAM-', ''), 10);
          return Number.isFinite(n) && n >= m ? n + 1 : m;
        }, localCounter);
        const orderNumber = `ROAM-${maxExisting}`;
        writeStorage(KEYS.counter, maxExisting + 1);

        const order = buildOrder(orderNumber);
        setDepartures((prev) => {
          const next = { ...prev };
          for (const [key, req] of seatRequests.entries()) {
            const existing = next[key] ?? {
              packageId: req.packageId,
              departureDate: req.departureDate,
              capacity: siteSettings.defaultSeatsPerDate || DEFAULT_SEATS_PER_DATE,
              bookedSeats: 0,
              bookedSeatNumbers: [],
            };
            next[key] = {
              ...existing,
              bookedSeats: Math.min(existing.capacity, existing.bookedSeats + req.seats),
              bookedSeatNumbers: Array.from(
                new Set([...(existing.bookedSeatNumbers ?? []), ...req.requestedSeats]),
              ),
            };
          }
          return next;
        });
        setOrders((prev) => [order, ...prev]);
        setLastOrder(order);
        setLastPaymentReceipt({ order, payment: cleanPayment });
        logConfirmationEmail(order);
        if (!isDirectBooking) {
          await releaseCheckoutHolds();
          clearCart();
        }
        return { ok: true, order, payment: cleanPayment };
      }
    },
    [
      isAdmin,
      allPackages,
      cart,
      cartDeposit,
      cartDiscount,
      cartGst,
      cartSubtotal,
      cartTaxable,
      cartTotal,
      clearCart,
      couponEval,
      coupons,
      currency,
      getDepartureCapacity,
      getOccupiedSeatNumbers,
      getSeatsLeft,
      orders,
      pushOutbox,
      releaseCheckoutHolds,
      siteSettings.defaultSeatsPerDate,
      siteSettings.depositPercent,
      user,
    ],
  );

  // Pay remaining balance using any of the 3 methods via confirmPayment() record
  const payOrderBalance = useCallback(
    async (
      orderNumber: string,
      paymentRecord: PaymentRecord,
    ): Promise<{ ok: boolean; order?: BookingOrder; payment?: PaymentRecord; error?: string }> => {
      if (isAdmin) {
        return {
          ok: false,
          error: 'Admin accounts are view-only and cannot perform customer balance payments.',
        };
      }
      const normalized = orderNumber.trim().toUpperCase();
      let target = orders.find((o) => o.orderNumber === normalized);
      if (!target) {
        try {
          const snap = await getDoc(doc(db, 'orders', normalized));
          if (snap.exists()) target = snap.data() as BookingOrder;
        } catch {
          // ignore
        }
      }
      if (!target) return { ok: false, error: 'Order not found.' };
      if (target.status === 'Cancelled' || target.status === 'Refunded') {
        return { ok: false, error: 'Cancelled orders cannot be paid.' };
      }
      if (target.balanceDueInr <= 0) {
        return { ok: true, order: target };
      }

      const nowIso = new Date().toISOString();
      const isVerified = paymentRecord.status === 'Verified';
      const newPaid = isVerified
        ? Math.min(target.totalInr, target.amountPaidInr + paymentRecord.amountInr)
        : target.amountPaidInr;
      const newBalance = Math.max(0, target.totalInr - newPaid);

      const finalPayment: PaymentRecord = {
        ...paymentRecord,
        kind: 'balance',
        amountPaidAfterInr: newPaid,
        balanceDueAfterInr: newBalance,
        updatedAt: nowIso,
      };

      const prevPayments = target.payments ?? [];
      const updated: BookingOrder = isVerified
        ? {
            ...target,
            updatedAt: nowIso,
            status: 'Booking Confirmed',
            paymentStatus: newBalance === 0 ? 'Paid in full' : 'Deposit paid',
            amountPaidInr: newPaid,
            balanceDueInr: newBalance,
            paymentRef: finalPayment.referenceId,
            payments: [...prevPayments, finalPayment],
            latestPayment: finalPayment,
            timeline: [
              ...target.timeline,
              {
                status: 'Payment Received',
                at: nowIso,
                note: `Balance payment verified via ${finalPayment.methodLabel} (${formatInr(finalPayment.amountInr)} · Ref ${finalPayment.referenceId}).`,
              },
            ],
          }
        : {
            ...target,
            updatedAt: nowIso,
            status: 'Payment submitted: awaiting verification',
            paymentStatus: 'Awaiting verification',
            paymentRef: finalPayment.referenceId,
            payments: [...prevPayments, finalPayment],
            latestPayment: finalPayment,
            timeline: [
              ...target.timeline,
              {
                status: 'Payment submitted: awaiting verification',
                at: nowIso,
                note: `Balance transfer submitted via ${finalPayment.methodLabel} (${formatInr(finalPayment.amountInr)} · Ref ${finalPayment.referenceId}). Awaiting verification.`,
              },
            ],
          };

      setOrders((prev) => {
        const exists = prev.some((o) => o.orderNumber === normalized);
        return exists
          ? prev.map((o) => (o.orderNumber === normalized ? updated : o))
          : [updated, ...prev];
      });
      if (lastOrder?.orderNumber === normalized) setLastOrder(updated);
      setLastPaymentReceipt({ order: updated, payment: finalPayment });

      pushOutbox({
        to: updated.contactEmail,
        orderNumber: updated.orderNumber,
        category: 'payment',
        subject: isVerified
          ? `[ROAMORA] Balance Payment Receipt — ${updated.orderNumber}`
          : `[ROAMORA] Balance Payment Submitted — ${updated.orderNumber}`,
        body: isVerified
          ? `Hi ${updated.contactName},\n\nThank you! We received your balance payment of ${formatInr(finalPayment.amountInr)} via ${finalPayment.methodLabel} (Ref: ${finalPayment.referenceId}).\nTotal paid: ${formatInr(updated.amountPaidInr)}. Remaining balance: ${formatInr(updated.balanceDueInr)}.\n\nDemo store: no real payment is taken.`
          : `Hi ${updated.contactName},\n\nYour balance payment reference (${finalPayment.referenceId}) for ${formatInr(finalPayment.amountInr)} via ${finalPayment.methodLabel} has been submitted and is awaiting verification.`,
      });

      try {
        await setDoc(doc(db, 'orders', normalized), JSON.parse(JSON.stringify(updated)));
      } catch {
        // local state updated
      }

      return { ok: true, order: updated, payment: finalPayment };
    },
    [isAdmin, orders, lastOrder, pushOutbox],
  );

  // Cancel order & release booked seats back to inventory
  const cancelOrder = useCallback(
    async (
      orderNumber: string,
      reason: string,
    ): Promise<{ ok: boolean; order?: BookingOrder; error?: string }> => {
      const normalized = orderNumber.trim().toUpperCase();
      let target = orders.find((o) => o.orderNumber === normalized);
      if (!target) {
        try {
          const snap = await getDoc(doc(db, 'orders', normalized));
          if (snap.exists()) target = snap.data() as BookingOrder;
        } catch {
          // ignore
        }
      }
      if (!target) return { ok: false, error: 'Order not found.' };
      if (target.status === 'Cancelled' || target.status === 'Refunded') {
        return { ok: false, error: 'This order is already cancelled.' };
      }

      const refundInfo = calculateCancellationRefund(
        target.earliestDepartureDate,
        target.amountPaidInr,
      );
      const nowIso = new Date().toISOString();
      const updated: BookingOrder = {
        ...target,
        updatedAt: nowIso,
        status: 'Cancelled',
        balanceDueInr: 0,
        cancellation: {
          cancelledAt: nowIso,
          reason: reason.trim() || 'Cancelled by traveller',
          daysBeforeDeparture: refundInfo.daysBeforeDeparture,
          refundPercent: refundInfo.refundPercent,
          refundAmountInr: refundInfo.refundAmountInr,
          refundStatus: refundInfo.refundAmountInr > 0 ? 'Pending' : 'None',
        },
        timeline: [
          ...target.timeline,
          {
            status: 'Cancelled',
            at: nowIso,
            note: `Order cancelled (${refundInfo.refundPercent}% refund of verified paid amount: ${formatInr(refundInfo.refundAmountInr)}). Booked seats released.`,
          },
        ],
      };

      setDepartures((prev) => {
        const next = { ...prev };
        for (const item of target!.items) {
          const key = getDepartureKey(item.packageId, item.departureDate);
          const paying = item.adults + item.children;
          const releaseSet = new Set(item.selectedSeats ?? []);
          const cur = next[key];
          if (cur) {
            next[key] = {
              ...cur,
              bookedSeats: Math.max(0, cur.bookedSeats - paying),
              bookedSeatNumbers: (cur.bookedSeatNumbers ?? []).filter((s) => !releaseSet.has(s)),
            };
          }
        }
        return next;
      });

      setOrders((prev) => {
        const exists = prev.some((o) => o.orderNumber === normalized);
        return exists
          ? prev.map((o) => (o.orderNumber === normalized ? updated : o))
          : [updated, ...prev];
      });
      if (lastOrder?.orderNumber === normalized) setLastOrder(updated);

      pushOutbox({
        to: updated.contactEmail,
        orderNumber: updated.orderNumber,
        category: 'cancellation',
        subject: `[ROAMORA] Booking Cancelled — ${updated.orderNumber}`,
        body: `Hi ${updated.contactName},\n\nYour booking ${updated.orderNumber} has been cancelled (${reason.trim() || 'Cancelled'}).\nRefund policy (${refundInfo.daysBeforeDeparture} days before departure): ${refundInfo.refundPercent}% of verified paid amount (${formatInr(target.amountPaidInr)}) = ${formatInr(refundInfo.refundAmountInr)}.\nBooked seats have been released.`,
      });

      try {
        await runTransaction(db, async (tx) => {
          const seatReleases = new Map<string, { count: number; seats: Set<string> }>();
          for (const item of target!.items) {
            const key = getDepartureKey(item.packageId, item.departureDate);
            const existing = seatReleases.get(key) ?? { count: 0, seats: new Set<string>() };
            existing.count += item.adults + item.children;
            (item.selectedSeats ?? []).forEach((s) => existing.seats.add(s));
            seatReleases.set(key, existing);
          }

          const reads: { ref: ReturnType<typeof doc>; data: DepartureRecord; release: { count: number; seats: Set<string> } }[] =
            [];
          for (const [key, release] of seatReleases.entries()) {
            const depRef = doc(db, 'departures', key);
            const depSnap = await tx.get(depRef);
            if (depSnap.exists()) {
              reads.push({ ref: depRef, data: depSnap.data() as DepartureRecord, release });
            }
          }
          for (const r of reads) {
            tx.set(r.ref, {
              ...r.data,
              bookedSeats: Math.max(0, r.data.bookedSeats - r.release.count),
              bookedSeatNumbers: (r.data.bookedSeatNumbers ?? []).filter(
                (s) => !r.release.seats.has(s),
              ),
            });
          }
          tx.set(doc(db, 'orders', normalized), JSON.parse(JSON.stringify(updated)));
        });
      } catch {
        // local state updated
      }

      return { ok: true, order: updated };
    },
    [orders, lastOrder, pushOutbox],
  );

  // Track Order lookup by order number + email
  const lookupOrder = useCallback(
    async (
      orderNumber: string,
      email: string,
    ): Promise<{ ok: boolean; order?: BookingOrder; error?: string }> => {
      const normalized = orderNumber.trim().toUpperCase();
      const emailLower = email.trim().toLowerCase();
      if (!normalized || !emailLower) {
        return { ok: false, error: 'Please enter both your order number and email address.' };
      }

      try {
        const snap = await getDoc(doc(db, 'orders', normalized));
        if (snap.exists()) {
          const data = snap.data() as BookingOrder;
          if (data.contactEmailLower === emailLower) return { ok: true, order: data };
          return { ok: false, error: 'The email address does not match this order number.' };
        }
      } catch {
        // fallback to local cache
      }

      const local = orders.find((o) => o.orderNumber === normalized);
      if (local) {
        if (local.contactEmailLower === emailLower) return { ok: true, order: local };
        return { ok: false, error: 'The email address does not match this order number.' };
      }
      return {
        ok: false,
        error: `No booking found for ${normalized}. Check the order number and try again.`,
      };
    },
    [orders],
  );

  // Admin: Verify a submitted UPI/Bank payment record
  const adminVerifyPayment = useCallback(
    async (orderNumber: string, paymentId?: string) => {
      const nowIso = new Date().toISOString();
      let updatedOrder: BookingOrder | null = null;
      let verifiedAmount = 0;
      let verifiedRef = '';

      setOrders((prev) =>
        prev.map((o) => {
          if (o.orderNumber !== orderNumber) return o;
          const existingPayments = o.payments ?? [];
          let added = 0;
          const nextPayments = existingPayments.map((p) => {
            const matches = paymentId ? p.id === paymentId : p.status === 'Submitted';
            if (matches && p.status !== 'Verified') {
              added += p.amountInr;
              verifiedRef = p.referenceId;
              return {
                ...p,
                status: 'Verified' as const,
                verifiedAt: nowIso,
                updatedAt: nowIso,
                note: `${p.note ?? ''} Verified by admin.`.trim(),
              };
            }
            return p;
          });

          // If legacy order had no payment records, credit deposit or full balance
          if (added === 0 && o.balanceDueInr > 0) {
            const credit =
              o.amountPaidInr === 0 && o.paymentMode === 'deposit'
                ? o.depositRequiredInr
                : o.balanceDueInr;
            added = credit;
            verifiedRef = o.paymentRef || `ADMIN-VER-${Date.now().toString(36).toUpperCase()}`;
            nextPayments.push({
              id: `PAY-ADM-${Date.now().toString(36).toUpperCase()}`,
              kind: o.amountPaidInr === 0 && o.paymentMode === 'deposit' ? 'deposit' : 'balance',
              method: o.paymentMethod,
              methodLabel:
                o.paymentMethod === 'upi-qr'
                  ? 'Pay by UPI (QR)'
                  : o.paymentMethod === 'bank-transfer'
                    ? 'Pay by bank transfer'
                    : 'Demo card payment',
              amountInr: credit,
              amountPaidAfterInr: Math.min(o.totalInr, o.amountPaidInr + credit),
              balanceDueAfterInr: Math.max(0, o.totalInr - (o.amountPaidInr + credit)),
              referenceId: verifiedRef,
              status: 'Verified',
              createdAt: nowIso,
              updatedAt: nowIso,
              verifiedAt: nowIso,
              note: 'Verified by admin.',
            });
          }

          verifiedAmount = added;
          const newPaid = Math.min(o.totalInr, o.amountPaidInr + added);
          const newBalance = Math.max(0, o.totalInr - newPaid);
          const finalPayments = nextPayments.map((p, idx) =>
            idx === nextPayments.length - 1
              ? { ...p, amountPaidAfterInr: newPaid, balanceDueAfterInr: newBalance }
              : p,
          );

          const next: BookingOrder = {
            ...o,
            updatedAt: nowIso,
            status: 'Payment Received',
            paymentStatus: newBalance === 0 ? 'Paid in full' : 'Deposit paid',
            amountPaidInr: newPaid,
            balanceDueInr: newBalance,
            payments: finalPayments,
            latestPayment: finalPayments[finalPayments.length - 1],
            timeline: [
              ...o.timeline,
              {
                status: 'Payment Received',
                at: nowIso,
                note: `Admin verified payment of ${formatInr(added)} (Ref: ${verifiedRef}).`,
              },
            ],
          };
          updatedOrder = next;
          return next;
        }),
      );

      if (updatedOrder) {
        const u = updatedOrder as BookingOrder;
        if (lastOrder?.orderNumber === orderNumber) setLastOrder(u);
        pushOutbox({
          to: u.contactEmail,
          orderNumber: u.orderNumber,
          category: 'verification',
          subject: `[ROAMORA] Payment Verified — ${u.orderNumber}`,
          body: `Hi ${u.contactName},\n\nYour payment of ${formatInr(verifiedAmount)} (Ref: ${verifiedRef}) for order ${u.orderNumber} has been verified.\nTotal paid: ${formatInr(u.amountPaidInr)}. Remaining balance: ${formatInr(u.balanceDueInr)}.`,
        });
        try {
          await setDoc(doc(db, 'orders', orderNumber), JSON.parse(JSON.stringify(u)));
        } catch {
          // local demo update retained
        }
      }
    },
    [lastOrder, pushOutbox],
  );

  // Admin: update status
  const adminUpdateOrderStatus = useCallback(
    async (orderNumber: string, status: OrderStatus, note?: string) => {
      const nowIso = new Date().toISOString();
      let updatedOrder: BookingOrder | null = null;
      setOrders((prev) =>
        prev.map((o) => {
          if (o.orderNumber !== orderNumber) return o;
          const next: BookingOrder = {
            ...o,
            status,
            updatedAt: nowIso,
            timeline: [
              ...o.timeline,
              { status, at: nowIso, note: note || `Status updated to ${status} by admin.` },
            ],
          };
          updatedOrder = next;
          return next;
        }),
      );
      if (updatedOrder) {
        const u = updatedOrder as BookingOrder;
        if (lastOrder?.orderNumber === orderNumber) setLastOrder(u);
        if (status === 'Booking Confirmed') {
          pushOutbox({
            to: u.contactEmail,
            orderNumber: u.orderNumber,
            category: 'confirmation',
            subject: `[ROAMORA] Booking Confirmed — ${u.orderNumber}`,
            body: `Hi ${u.contactName},\n\nYour ROAMORA booking ${u.orderNumber} is officially confirmed for departure on ${u.earliestDepartureDate}. You can print your voucher and GST invoice from Track Order or Account.`,
          });
        }
        try {
          await setDoc(doc(db, 'orders', orderNumber), JSON.parse(JSON.stringify(u)));
        } catch {
          // local retained
        }
      }
    },
    [lastOrder, pushOutbox],
  );

  const adminMarkOrderPaid = useCallback(
    async (orderNumber: string, full = true) => {
      const nowIso = new Date().toISOString();
      let updatedOrder: BookingOrder | null = null;
      setOrders((prev) =>
        prev.map((o) => {
          if (o.orderNumber !== orderNumber) return o;
          const paid = full ? o.totalInr : o.depositRequiredInr;
          const diff = Math.max(0, paid - o.amountPaidInr);
          const balance = Math.max(0, o.totalInr - paid);
          const rec: PaymentRecord = {
            id: `PAY-ADM-${Date.now().toString(36).toUpperCase()}`,
            kind: full ? (o.amountPaidInr > 0 ? 'balance' : 'full') : 'deposit',
            method: o.paymentMethod,
            methodLabel:
              o.paymentMethod === 'upi-qr'
                ? 'Pay by UPI (QR)'
                : o.paymentMethod === 'bank-transfer'
                  ? 'Pay by bank transfer'
                  : 'Demo card payment',
            amountInr: diff || paid,
            amountPaidAfterInr: paid,
            balanceDueAfterInr: balance,
            referenceId: o.paymentRef || `ADMIN-${Date.now().toString(36).toUpperCase()}`,
            status: 'Verified',
            createdAt: nowIso,
            updatedAt: nowIso,
            verifiedAt: nowIso,
            note: full ? 'Marked paid in full by admin.' : '20% deposit verified by admin.',
          };
          const next: BookingOrder = {
            ...o,
            status:
              o.status === 'Order Placed' ||
              o.status === 'Payment submitted: awaiting verification'
                ? 'Payment Received'
                : o.status,
            paymentStatus: full ? 'Paid in full' : 'Deposit paid',
            amountPaidInr: paid,
            balanceDueInr: balance,
            payments: [...(o.payments ?? []), rec],
            latestPayment: rec,
            updatedAt: nowIso,
            timeline: [
              ...o.timeline,
              {
                status: 'Payment Received',
                at: nowIso,
                note: full
                  ? `Admin marked paid in full (${formatInr(paid)}).`
                  : `Admin marked 20% deposit paid (${formatInr(paid)}).`,
              },
            ],
          };
          updatedOrder = next;
          return next;
        }),
      );
      if (updatedOrder) {
        const u = updatedOrder as BookingOrder;
        if (lastOrder?.orderNumber === orderNumber) setLastOrder(u);
        try {
          await setDoc(doc(db, 'orders', orderNumber), JSON.parse(JSON.stringify(u)));
        } catch {
          // local retained
        }
      }
    },
    [lastOrder],
  );

  const adminProcessRefund = useCallback(
    async (orderNumber: string) => {
      const nowIso = new Date().toISOString();
      let updatedOrder: BookingOrder | null = null;
      let shouldReleaseSeats = false;
      let targetItems: CartItem[] = [];

      setOrders((prev) =>
        prev.map((o) => {
          if (o.orderNumber !== orderNumber) return o;
          shouldReleaseSeats = o.status !== 'Cancelled' && o.status !== 'Refunded';
          targetItems = o.items;
          const policy = calculateCancellationRefund(o.earliestDepartureDate, o.amountPaidInr);
          const refundAmt = o.cancellation?.refundAmountInr ?? policy.refundAmountInr;
          const refundPct = o.cancellation?.refundPercent ?? policy.refundPercent;
          const nextPayments = (o.payments ?? []).map((p) =>
            p.status === 'Verified' ? { ...p, status: 'Refunded' as const, updatedAt: nowIso } : p,
          );
          const next: BookingOrder = {
            ...o,
            status: 'Refunded',
            paymentStatus: 'Refunded',
            balanceDueInr: 0,
            updatedAt: nowIso,
            payments: nextPayments,
            latestPayment: nextPayments[nextPayments.length - 1] ?? o.latestPayment,
            cancellation: o.cancellation
              ? { ...o.cancellation, refundStatus: 'Processed' }
              : {
                  cancelledAt: nowIso,
                  reason: 'Refund processed by admin',
                  daysBeforeDeparture: policy.daysBeforeDeparture,
                  refundPercent: refundPct,
                  refundAmountInr: refundAmt,
                  refundStatus: 'Processed',
                },
            timeline: [
              ...o.timeline,
              {
                status: 'Refunded',
                at: nowIso,
                note: `Refund of ${formatInr(refundAmt)} (${refundPct}% per policy) processed by admin.`,
              },
            ],
          };
          updatedOrder = next;
          return next;
        }),
      );

      if (shouldReleaseSeats && targetItems.length > 0) {
        setDepartures((prev) => {
          const next = { ...prev };
          for (const item of targetItems) {
            const key = getDepartureKey(item.packageId, item.departureDate);
            const cur = next[key];
            const releaseSet = new Set(item.selectedSeats ?? []);
            if (cur) {
              next[key] = {
                ...cur,
                bookedSeats: Math.max(0, cur.bookedSeats - (item.adults + item.children)),
                bookedSeatNumbers: (cur.bookedSeatNumbers ?? []).filter((s) => !releaseSet.has(s)),
              };
            }
          }
          return next;
        });
      }

      if (updatedOrder) {
        const u = updatedOrder as BookingOrder;
        if (lastOrder?.orderNumber === orderNumber) setLastOrder(u);
        pushOutbox({
          to: u.contactEmail,
          orderNumber: u.orderNumber,
          category: 'refund',
          subject: `[ROAMORA] Refund Processed — ${u.orderNumber}`,
          body: `Hi ${u.contactName},\n\nYour refund of ${formatInr(u.cancellation?.refundAmountInr ?? 0)} (${u.cancellation?.refundPercent ?? 0}% per cancellation policy) for order ${u.orderNumber} has been marked as processed.\n\nDemo store: no real money transfer occurs.`,
        });
        try {
          await runTransaction(db, async (tx) => {
            if (shouldReleaseSeats && targetItems.length > 0) {
              const seatReleases = new Map<string, { count: number; seats: Set<string> }>();
              for (const item of targetItems) {
                const key = getDepartureKey(item.packageId, item.departureDate);
                const existing = seatReleases.get(key) ?? { count: 0, seats: new Set<string>() };
                existing.count += item.adults + item.children;
                (item.selectedSeats ?? []).forEach((s) => existing.seats.add(s));
                seatReleases.set(key, existing);
              }
              const reads: {
                ref: ReturnType<typeof doc>;
                data: DepartureRecord;
                release: { count: number; seats: Set<string> };
              }[] = [];
              for (const [key, release] of seatReleases.entries()) {
                const depRef = doc(db, 'departures', key);
                const depSnap = await tx.get(depRef);
                if (depSnap.exists()) {
                  reads.push({ ref: depRef, data: depSnap.data() as DepartureRecord, release });
                }
              }
              for (const r of reads) {
                tx.set(r.ref, {
                  ...r.data,
                  bookedSeats: Math.max(0, r.data.bookedSeats - r.release.count),
                  bookedSeatNumbers: (r.data.bookedSeatNumbers ?? []).filter(
                    (s) => !r.release.seats.has(s),
                  ),
                });
              }
            }
            tx.set(doc(db, 'orders', orderNumber), JSON.parse(JSON.stringify(u)));
          });
        } catch {
          // local retained
        }
      }
    },
    [lastOrder, pushOutbox],
  );

  const adminSetDepartureCapacity = useCallback(
    async (packageId: string, departureDate: string, capacity: number) => {
      const safeCap = Math.max(0, Math.min(100, Math.floor(capacity)));
      const key = getDepartureKey(packageId, departureDate);
      const currentBooked = departures[key]?.bookedSeats ?? 0;
      const currentSeatNums = departures[key]?.bookedSeatNumbers ?? [];
      const nextCap = Math.max(safeCap, currentBooked);
      const record: DepartureRecord = {
        packageId,
        departureDate,
        capacity: nextCap,
        bookedSeats: currentBooked,
        bookedSeatNumbers: currentSeatNums,
      };
      setDepartures((prev) => ({ ...prev, [key]: record }));
      if (nextCap - currentBooked <= 3) {
        pushOutbox({
          to: ADMIN_EMAIL,
          orderNumber: packageId.toUpperCase(),
          category: 'notice',
          subject: `[ROAMORA] Low-Seat Inventory Alert — ${packageId} (${departureDate})`,
          body: `Inventory Notice:\n\nPackage "${packageId}" for departure ${departureDate} now has ${Math.max(0, nextCap - currentBooked)} seat(s) left (Capacity: ${nextCap}, Booked: ${currentBooked}).`,
        });
      }
      try {
        await setDoc(doc(db, 'departures', key), record);
      } catch {
        // local retained
      }
    },
    [departures, pushOutbox],
  );

  // Admin: Add or Update a Destination (and optional linked Travel Package + seat inventory)
  const adminSaveDestination = useCallback(
    async (
      destination: Destination,
      linkedPackage?: { pkg: TravelPackage; defaultSeats?: number },
    ) => {
      const cleanDest: Destination = {
        ...destination,
        addedByAdmin: true,
        createdAt: destination.createdAt ?? new Date().toISOString(),
        sourceLabel: destination.sourceLabel ?? 'Admin Console CMS',
      };
      const isEdit = customDestinations.some((d) => d.id === cleanDest.id);
      setCustomDestinations((prev) =>
        isEdit
          ? prev.map((d) => (d.id === cleanDest.id ? cleanDest : d))
          : [cleanDest, ...prev],
      );

      if (linkedPackage) {
        const cleanPkg: TravelPackage = {
          ...linkedPackage.pkg,
          addedByAdmin: true,
          createdAt: linkedPackage.pkg.createdAt ?? new Date().toISOString(),
        };
        const pkgExists = customPackages.some((p) => p.id === cleanPkg.id);
        setCustomPackages((prev) =>
          pkgExists ? prev.map((p) => (p.id === cleanPkg.id ? cleanPkg : p)) : [cleanPkg, ...prev],
        );

        const cap = Math.max(
          1,
          Math.min(
            60,
            Math.floor(
              linkedPackage.defaultSeats ??
                (siteSettings.defaultSeatsPerDate || DEFAULT_SEATS_PER_DATE),
            ),
          ),
        );
        const newDepEntries: Record<string, DepartureRecord> = {};
        for (const friday of FRIDAY_DEPARTURES) {
          const depKey = getDepartureKey(cleanPkg.id, friday);
          newDepEntries[depKey] = {
            packageId: cleanPkg.id,
            departureDate: friday,
            capacity: cap,
            bookedSeats: 0,
          };
        }
        setDepartures((prev) => ({ ...prev, ...newDepEntries }));

        try {
          await setDoc(
            doc(db, 'packages', cleanPkg.id),
            JSON.parse(JSON.stringify(cleanPkg)) as TravelPackage,
          );
          for (const [depKey, rec] of Object.entries(newDepEntries)) {
            await setDoc(doc(db, 'departures', depKey), rec);
          }
        } catch {
          // local fallback retained
        }
      }

      pushOutbox({
        to: ADMIN_EMAIL,
        orderNumber: cleanDest.id.toUpperCase(),
        category: 'catalogue',
        subject: `[ROAMORA] ${isEdit ? 'Destination Updated' : 'New Place Published'} — ${cleanDest.name}`,
        body: `Hello Admin,\n\nDestination "${cleanDest.name}" (${cleanDest.stateOrCountry} · ${cleanDest.region}) has been ${isEdit ? 'updated' : 'added to the live ROAMORA catalogue'}.\n\nTheme: ${cleanDest.theme}\nDuration: ${cleanDest.suggestedDuration} · Budget Tier: ${cleanDest.budgetTier}\nAttractions listed: ${cleanDest.attractions.length} · Regional foods: ${cleanDest.localFoods.length}\n${
          linkedPackage
            ? `\nLinked Bookable Package: ${linkedPackage.pkg.title} (${linkedPackage.pkg.priceDisplay})\nFriday Departure Seats Initialised: ${linkedPackage.defaultSeats ?? (siteSettings.defaultSeatsPerDate || DEFAULT_SEATS_PER_DATE)} seats/date × ${FRIDAY_DEPARTURES.length} Fridays = ${(linkedPackage.defaultSeats ?? (siteSettings.defaultSeatsPerDate || DEFAULT_SEATS_PER_DATE)) * FRIDAY_DEPARTURES.length} seats.`
            : ''
        }\n\nStored in Firestore (/destinations/${cleanDest.id}) with local browser cache fallback.`,
      });

      try {
        await setDoc(
          doc(db, 'destinations', cleanDest.id),
          JSON.parse(JSON.stringify(cleanDest)) as Destination,
        );
      } catch {
        // local retained
      }
    },
    [customDestinations, customPackages, siteSettings.defaultSeatsPerDate, pushOutbox],
  );

  const syncSiteConfigDoc = useCallback(
    async (
      nextSettings: SiteSettings,
      nextHiddenDestIds: string[],
      nextHiddenPkgIds: string[],
    ) => {
      try {
        await setDoc(doc(db, 'siteConfig', 'storefront'), {
          settings: JSON.parse(JSON.stringify(nextSettings)),
          hiddenDestinationIds: nextHiddenDestIds,
          hiddenPackageIds: nextHiddenPkgIds,
          updatedAt: new Date().toISOString(),
        });
      } catch {
        // local retained
      }
    },
    [],
  );

  const adminDeleteDestination = useCallback(
    async (destinationId: string) => {
      const isBuiltin = DESTINATIONS.some((d) => d.id === destinationId);
      setCustomDestinations((prev) => prev.filter((d) => d.id !== destinationId));
      setCustomPackages((prev) => prev.filter((p) => p.destinationId !== destinationId));

      if (isBuiltin) {
        const nextHiddenDest = Array.from(new Set([...hiddenDestinationIds, destinationId]));
        const linkedBuiltinPkgIds = TRAVEL_PACKAGES.filter(
          (p) => p.destinationId === destinationId,
        ).map((p) => p.id);
        const nextHiddenPkg = Array.from(
          new Set([...hiddenPackageIds, ...linkedBuiltinPkgIds]),
        );
        setHiddenDestinationIds(nextHiddenDest);
        setHiddenPackageIds(nextHiddenPkg);
        await syncSiteConfigDoc(siteSettings, nextHiddenDest, nextHiddenPkg);
      }

      pushOutbox({
        to: ADMIN_EMAIL,
        orderNumber: destinationId.toUpperCase(),
        category: 'catalogue',
        subject: `[ROAMORA] Place Removed From Live Directory — ${destinationId}`,
        body: `Destination "${destinationId}" has been ${isBuiltin ? 'hidden from the public storefront (restorable anytime from Admin Console)' : 'deleted from custom inventory'}.`,
      });

      try {
        await deleteDoc(doc(db, 'destinations', destinationId));
      } catch {
        // local retained
      }
    },
    [hiddenDestinationIds, hiddenPackageIds, siteSettings, syncSiteConfigDoc, pushOutbox],
  );

  const adminRestoreDestination = useCallback(
    async (destinationId: string) => {
      const nextHiddenDest = hiddenDestinationIds.filter((id) => id !== destinationId);
      const linkedBuiltinPkgIds = new Set(
        TRAVEL_PACKAGES.filter((p) => p.destinationId === destinationId).map((p) => p.id),
      );
      const nextHiddenPkg = hiddenPackageIds.filter((id) => !linkedBuiltinPkgIds.has(id));
      setHiddenDestinationIds(nextHiddenDest);
      setHiddenPackageIds(nextHiddenPkg);
      await syncSiteConfigDoc(siteSettings, nextHiddenDest, nextHiddenPkg);
      pushOutbox({
        to: ADMIN_EMAIL,
        orderNumber: destinationId.toUpperCase(),
        category: 'catalogue',
        subject: `[ROAMORA] Built-In Place Restored — ${destinationId}`,
        body: `Destination "${destinationId}" and its linked packages are visible on the storefront again.`,
      });
    },
    [hiddenDestinationIds, hiddenPackageIds, siteSettings, syncSiteConfigDoc, pushOutbox],
  );

  const adminSavePackage = useCallback(
    async (pkg: TravelPackage, defaultSeats = siteSettings.defaultSeatsPerDate || DEFAULT_SEATS_PER_DATE) => {
      const cleanPkg: TravelPackage = {
        ...pkg,
        addedByAdmin: true,
        createdAt: pkg.createdAt ?? new Date().toISOString(),
      };
      const exists = customPackages.some((p) => p.id === cleanPkg.id);
      setCustomPackages((prev) =>
        exists ? prev.map((p) => (p.id === cleanPkg.id ? cleanPkg : p)) : [cleanPkg, ...prev],
      );
      if (hiddenPackageIds.includes(cleanPkg.id)) {
        const nextHiddenPkg = hiddenPackageIds.filter((id) => id !== cleanPkg.id);
        setHiddenPackageIds(nextHiddenPkg);
        await syncSiteConfigDoc(siteSettings, hiddenDestinationIds, nextHiddenPkg);
      }

      const cap = Math.max(1, Math.min(60, Math.floor(defaultSeats)));
      const newDepEntries: Record<string, DepartureRecord> = {};
      for (const friday of FRIDAY_DEPARTURES) {
        const depKey = getDepartureKey(cleanPkg.id, friday);
        newDepEntries[depKey] = departures[depKey] ?? {
          packageId: cleanPkg.id,
          departureDate: friday,
          capacity: cap,
          bookedSeats: 0,
        };
      }
      setDepartures((prev) => ({ ...newDepEntries, ...prev }));

      pushOutbox({
        to: ADMIN_EMAIL,
        orderNumber: cleanPkg.id.toUpperCase(),
        category: 'catalogue',
        subject: `[ROAMORA] Package Inventory ${exists ? 'Updated' : 'Added'} — ${cleanPkg.title}`,
        body: `Package "${cleanPkg.title}" for ${cleanPkg.destinationName} (${cleanPkg.priceDisplay}) is live with ${cap} seats per Friday departure across ${FRIDAY_DEPARTURES.length} dates (${cap * FRIDAY_DEPARTURES.length} total seats).`,
      });

      try {
        await setDoc(doc(db, 'packages', cleanPkg.id), JSON.parse(JSON.stringify(cleanPkg)));
      } catch {
        // local retained
      }
    },
    [
      customPackages,
      departures,
      hiddenDestinationIds,
      hiddenPackageIds,
      siteSettings,
      syncSiteConfigDoc,
      pushOutbox,
    ],
  );

  const adminDeletePackage = useCallback(
    async (packageId: string) => {
      const isBuiltin = TRAVEL_PACKAGES.some((p) => p.id === packageId);
      setCustomPackages((prev) => prev.filter((p) => p.id !== packageId));
      if (isBuiltin) {
        const nextHiddenPkg = Array.from(new Set([...hiddenPackageIds, packageId]));
        setHiddenPackageIds(nextHiddenPkg);
        await syncSiteConfigDoc(siteSettings, hiddenDestinationIds, nextHiddenPkg);
      }
      try {
        await deleteDoc(doc(db, 'packages', packageId));
      } catch {
        // local retained
      }
    },
    [hiddenDestinationIds, hiddenPackageIds, siteSettings, syncSiteConfigDoc],
  );

  const adminRestorePackage = useCallback(
    async (packageId: string) => {
      const nextHiddenPkg = hiddenPackageIds.filter((id) => id !== packageId);
      setHiddenPackageIds(nextHiddenPkg);
      await syncSiteConfigDoc(siteSettings, hiddenDestinationIds, nextHiddenPkg);
    },
    [hiddenDestinationIds, hiddenPackageIds, siteSettings, syncSiteConfigDoc],
  );

  const adminSaveSiteSettings = useCallback(
    async (patch: Partial<SiteSettings>) => {
      const next: SiteSettings = {
        ...siteSettings,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      setSiteSettings(next);
      await syncSiteConfigDoc(next, hiddenDestinationIds, hiddenPackageIds);
      pushOutbox({
        to: ADMIN_EMAIL,
        orderNumber: 'SITE-CMS',
        category: 'catalogue',
        subject: '[ROAMORA] Storefront & Business Settings Updated',
        body: `Updated live website configuration from Admin Console.\n\nHero Title: ${next.heroTitle}\nAnnouncement Banner: ${next.announcementEnabled ? `ON — "${next.announcementText}"` : 'OFF'}\nDeposit %: ${next.depositPercent}% · Default Seats/Friday: ${next.defaultSeatsPerDate}\nDemo UPI ID: ${next.upiId} · Desk Email: ${next.contactEmail}`,
      });
    },
    [siteSettings, hiddenDestinationIds, hiddenPackageIds, syncSiteConfigDoc, pushOutbox],
  );

  const adminResetSiteSettings = useCallback(async () => {
    const next: SiteSettings = { ...DEFAULT_SITE_SETTINGS, updatedAt: new Date().toISOString() };
    setSiteSettings(next);
    await syncSiteConfigDoc(next, hiddenDestinationIds, hiddenPackageIds);
  }, [hiddenDestinationIds, hiddenPackageIds, syncSiteConfigDoc]);

  const adminSaveCoupon = useCallback(async (coupon: CouponRecord) => {
    const clean: CouponRecord = { ...coupon, code: coupon.code.trim().toUpperCase() };
    setCoupons((prev) => {
      const exists = prev.some((c) => c.code === clean.code);
      return exists ? prev.map((c) => (c.code === clean.code ? clean : c)) : [...prev, clean];
    });
    try {
      await setDoc(doc(db, 'coupons', clean.code), clean);
    } catch {
      // local retained
    }
  }, []);

  const adminToggleCoupon = useCallback(
    async (code: string) => {
      const target = coupons.find((c) => c.code === code);
      if (!target) return;
      const updated = { ...target, active: !target.active };
      setCoupons((prev) => prev.map((c) => (c.code === code ? updated : c)));
      try {
        await setDoc(doc(db, 'coupons', code), updated);
      } catch {
        // local retained
      }
    },
    [coupons],
  );

  const adminDeleteCoupon = useCallback(async (code: string) => {
    setCoupons((prev) => prev.filter((c) => c.code !== code));
    try {
      await deleteDoc(doc(db, 'coupons', code));
    } catch {
      // local retained
    }
  }, []);

  // Newsletter & Reviews helpers
  const addNewsletterEmail = useCallback(
    (raw: string) => {
      const clean = raw.trim().toLowerCase();
      if (!clean) return;
      setNewsletterEmails((prev) => {
        if (prev.includes(clean)) return prev;
        return [clean, ...prev];
      });
      pushOutbox({
        to: clean,
        orderNumber: 'NEWSLETTER',
        category: 'newsletter',
        subject: '[ROAMORA] Welcome to ROAMORA Travel Dispatches',
        body: `Hi there,\n\nThank you for subscribing to the ROAMORA newsletter with ${clean}. You will receive seasonal hidden-gem updates, curated packages, and demonstration announcements.\n\nWarm regards,\nROAMORA Team`,
      });
    },
    [pushOutbox],
  );

  const removeNewsletterEmail = useCallback((email: string) => {
    setNewsletterEmails((prev) => prev.filter((e) => e !== email));
  }, []);

  const toggleReviewVisibility = useCallback((id: string) => {
    setReviews((prev) => prev.map((r) => (r.id === id ? { ...r, visible: !r.visible } : r)));
  }, []);

  const addReview = useCallback((review: Omit<ReviewRecord, 'id' | 'date'>) => {
    const entry: ReviewRecord = {
      ...review,
      id: `rev-${Date.now().toString(36)}`,
      date: new Date().toISOString().slice(0, 10),
    };
    setReviews((prev) => [entry, ...prev]);
  }, []);

  useEffect(() => {
    getDocs(collection(db, 'departures'))
      .then(() => setFirestoreConnected(true))
      .catch(() => {});
  }, []);

  const storageStatusLabel = firestoreConnected
    ? 'Firebase Firestore connected (with local browser cache fallback)'
    : 'Demo local mode: changes saved in this browser only';

  const value: StoreContextValue = {
    user,
    authReady,
    isAdmin,
    firestoreConnected,
    isDemoLocalMode,
    storageStatusLabel,
    userProfile,
    updateUserProfile,
    signInGoogle,
    signInEmail,
    signUpEmail,
    signOutUser,
    currency,
    setCurrency,
    formatPrice,
    formatPriceText,
    cart,
    cartOpen,
    setCartOpen,
    cartCount,
    addToCart,
    removeFromCart,
    clearCart,
    preferredPaymentMode,
    setPreferredPaymentMode,
    preferredPaymentMethod,
    setPreferredPaymentMethod,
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
    sessionId,
    departures,
    seatHolds,
    activeHoldExpiresAt,
    getDepartureCapacity,
    getBookedSeats,
    getOccupiedSeatNumbers,
    getHeldSeats,
    getSeatsLeft,
    startCheckoutHolds,
    releaseCheckoutHolds,
    orders,
    lastOrder,
    lastPaymentReceipt,
    setLastOrder,
    setLastPaymentReceipt,
    placeOrder,
    payOrderBalance,
    cancelOrder,
    lookupOrder,
    adminVerifyPayment,
    adminUpdateOrderStatus,
    adminMarkOrderPaid,
    adminProcessRefund,
    adminSetDepartureCapacity,
    adminSaveCoupon,
    adminToggleCoupon,
    adminDeleteCoupon,
    customDestinations,
    customPackages,
    hiddenDestinationIds,
    hiddenPackageIds,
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
    notifyOutboxEmail: pushOutbox,
    newsletterEmails,
    addNewsletterEmail,
    removeNewsletterEmail,
    reviews,
    toggleReviewVisibility,
    addReview,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>');
  return ctx;
}
