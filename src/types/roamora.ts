export type PageRoute =
  | 'home'
  | 'about'
  | 'destinations'
  | 'destination-detail'
  | 'packages'
  | 'stay'
  | 'food'
  | 'plan'
  | 'journal'
  | 'faq'
  | 'contact'
  | 'ai-studio'
  | 'explore-3d'
  | 'explore-map'
  | 'bus-bookings'
  | 'saved'
  | 'account'
  | 'cart'
  | 'checkout'
  | 'order-confirmation'
  | 'track-order'
  | 'admin';

export type DiscoveryStatus = 'Lesser-Known' | 'Offbeat' | 'Established';

export type EnquiryStatus =
  | 'New'
  | 'Under Review'
  | 'Information Required'
  | 'Responded'
  | 'Closed';

export interface ItineraryDayItem {
  id: string;
  dayNumber: number;
  location: string;
  title: string;
  activities: string[];
  travelSegment: string;
  staySuggestion: string;
  mealSuggestion: string;
  estimatedNote: string;
}

export interface SavedItinerary {
  id: string;
  createdAt: string;
  title: string;
  destinations: string[];
  startDate: string;
  days: ItineraryDayItem[];
  transportModes: string[];
  accommodationPreference: string;
  foodPreference: string;
  budgetDisplay: string;
}

export type ComfortTier = '3-star-style' | '4-star-style' | '5-star-style';

export type RegionType = 'Domestic' | 'International';

export type DishDiet = 'Vegetarian' | 'Non-Vegetarian' | 'Both Available';

export interface DishItem {
  name: string;
  description: string;
  diet: DishDiet;
}

export interface Destination {
  id: string;
  name: string;
  stateOrCountry: string;
  region: RegionType;
  theme: string;
  shortDescription: string;
  introduction: string;
  geography: string;
  bestTimeToVisit: string;
  seasonTags: string[];
  categories: string[];
  budgetTier: 'Under ₹10,000' | '₹10,000 – ₹25,000' | '₹25,000+';
  approximateBudget: string;
  suggestedDuration: string;
  durationCategory: '1–2 Days' | '3–4 Days' | '5+ Days';
  image: string;
  imageAlt: string;
  featuredOnHome?: boolean;
  attractions: string[];
  thingsToDo: string[];
  suggestedItinerary: { day: string; title: string; details: string }[];
  availableTiers: ComfortTier[];
  accommodationSummary: { tier: ComfortTier; label: string; options: string[] }[];
  localFoods: DishItem[];
  suggestedMealPlans: string[];
  travelTips: string[];
  importantNotice: string;
  specialAdvisory?: string;
  coordinates?: { lat: number; lng: number };
  travelScopeOverride?: 'Local' | 'National' | 'International';
  discoveryStatusOverride?: DiscoveryStatus;
  addedByAdmin?: boolean;
  createdAt?: string;
  sourceLabel?: string;
}

export interface UpcomingDestination {
  id: string;
  name: string;
  country: string;
  note: string;
  image: string;
  imageAlt: string;
}

export interface TravelPackage {
  id: string;
  title: string;
  destinationId: string;
  destinationName: string;
  stateOrCountry: string;
  region: RegionType;
  duration: string;
  nights: number;
  shortIntro: string;
  attractions: string[];
  comfortTier: ComfortTier;
  stayLabel: string;
  roomType: string;
  mealPlan: string;
  included: string[];
  excluded: string[];
  indicativePriceInr: number | null;
  priceDisplay: string;
  featuredOnHome?: boolean;
  image: string;
  imageAlt: string;
  addedByAdmin?: boolean;
  createdAt?: string;
  amenities?: string[];
  coachType?: string;
}

export interface BusStopPoint {
  id: string;
  city: string;
  name: string;
  landmark: string;
  pickupTime: string;
  dropTime: string;
}

export interface BusCoachInfo {
  coachCode: string;
  coachType: string;
  layout: '2+1' | '2+2';
  totalSeats: number;
}

export interface AccommodationConcept {
  id: string;
  destinationId: string;
  destinationName: string;
  region: RegionType;
  tier: ComfortTier;
  propertyType: string;
  area: string;
  roomCategory: string;
  bathroom: string;
  facilities: string[];
  mealAvailability: string;
  surroundings: string;
  typicalStay: string;
  indicativePrice: string;
  note?: string;
}

export interface JournalArticle {
  id: string;
  title: string;
  category:
    | 'Destination Guides'
    | 'Travel Tips'
    | 'Adventure Stories'
    | 'Food and Culture'
    | 'Budget Travel'
    | 'International Travel'
    | 'Sustainable Tourism';
  readTime: string;
  dateLabel: string;
  intro: string;
  content: string[];
  tips: string[];
  relatedDestinationId: string;
  relatedPackageId: string;
  image: string;
  imageAlt: string;
}

export interface FaqGroup {
  id: string;
  title: string;
  items: { question: string; answer: string }[];
}

export interface TripEnquiryPrefill {
  region?: RegionType;
  destinationName?: string;
  packageTitle?: string;
  comfortTier?: string;
  mealPlan?: string;
  foodPreferences?: string[];
  travelStyle?: string;
}

export interface SavedEnquiry {
  id: string;
  submittedAt: string;
  fullName: string;
  email: string;
  phone: string;
  country: string;
  region: RegionType;
  destination: string;
  startingLocation: string;
  departureDate: string;
  returnDate: string;
  flexibleDates: 'Yes' | 'No';
  travellers: number;
  adults: number;
  children: number;
  preferences: string[];
  accommodation: string;
  roomType: string;
  mealPlan: string;
  foodPreferences: string[];
  budget: string;
  additionalRequirements: string;
  travellerType?: string;
  seniors?: number;
  transportModes?: string[];
  transportStyle?: string;
  currency?: string;
  customBudgetAmount?: string;
  accessibilityNotes?: string;
  allergyNotes?: string;
  soloPreferences?: {
    firstSoloTrip: string;
    groupOrIndependent: string;
    guidedExperiences: string;
    socialAccommodation: string;
    transportArrangement: string;
  };
  status?: EnquiryStatus;
  adminNotes?: string;
}

export interface SavedContactMessage {
  id: string;
  submittedAt: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}

export type PolicyType = 'privacy' | 'terms' | 'cancellation';

export type MealPlanId = 'breakfast' | 'half-board' | 'all-meals';

export type FoodPreferenceType = 'Veg' | 'Non-veg' | 'Jain' | 'Vegan';

export type AddOnId = 'journal' | 'backpack' | 'transfer' | 'insurance';

export interface BookingAddOnOption {
  id: AddOnId;
  name: string;
  priceInr: number;
  unitLabel: string;
  description: string;
}

export interface PriceBreakdown {
  basePerAdult: number;
  baseAdultsTotal: number;
  hotelUpgradePerAdultPerNight: number;
  hotelUpgradeAdultsTotal: number;
  childrenUnitRate: number;
  childrenTotal: number;
  infantsCount: number;
  singleRoomSupplementPerNight: number;
  singleRoomSupplementTotal: number;
  hasOddAdults: boolean;
  mealPerPersonPerDay: number;
  mealTotal: number;
  addOnsTotal: number;
  subtotal: number;
  taxableAmount: number;
  gstAmount: number;
  depositAmount: number;
  balanceAmount: number;
  payingTravellers: number;
  days: number;
  nights: number;
}

export interface CartItem {
  id: string;
  packageId: string;
  packageTitle: string;
  destinationId: string;
  destinationName: string;
  stateOrCountry: string;
  region: RegionType;
  image: string;
  departureDate: string; // YYYY-MM-DD (Friday)
  nights: number;
  days: number;
  durationLabel: string;
  adults: number;
  children: number; // 5-11 years (70%)
  infants: number; // under 5 (free, 0 seats)
  hotelTier: ComfortTier;
  hotelOption: string;
  mealPlan: MealPlanId;
  foodPreference: FoodPreferenceType;
  allergies: string;
  addOns: AddOnId[];
  breakdown: PriceBreakdown;
  addedAt: string;
  pickupStop?: BusStopPoint;
  dropStop?: BusStopPoint;
  selectedSeats?: string[];
  coachCode?: string;
  coachType?: string;
  amenities?: string[];
}

export interface TravellerDetail {
  id: string;
  category: 'Adult' | 'Child (5-11)' | 'Infant (<5)';
  fullName: string;
  age: string;
  seatNumber?: string;
}

export type OrderStatus =
  | 'Order Placed'
  | 'Payment submitted: awaiting verification'
  | 'Payment Received'
  | 'Booking Confirmed'
  | 'Trip Completed'
  | 'Cancelled'
  | 'Refunded';

export type PaymentStatus =
  | 'Payment pending'
  | 'Awaiting verification'
  | 'Deposit paid'
  | 'Paid in full'
  | 'Refunded';

export type PaymentMode = 'full' | 'deposit';

export type PaymentMethod = 'upi-qr' | 'bank-transfer' | 'demo-card';

export type PaymentRecordStatus =
  | 'Pending'
  | 'Submitted'
  | 'Verified'
  | 'Failed'
  | 'Refunded';

export interface PaymentRecord {
  id: string;
  kind: 'deposit' | 'full' | 'balance';
  method: PaymentMethod;
  methodLabel: string;
  amountInr: number;
  amountPaidAfterInr: number;
  balanceDueAfterInr: number;
  referenceId: string;
  status: PaymentRecordStatus;
  /** Stored only for demo-card payments — never store full card numbers or CVV */
  cardBrand?: string;
  cardLast4?: string;
  createdAt: string;
  updatedAt: string;
  verifiedAt?: string;
  note?: string;
}

export interface OutboxEmail {
  id: string;
  to: string;
  subject: string;
  category:
    | 'confirmation'
    | 'payment'
    | 'verification'
    | 'cancellation'
    | 'refund'
    | 'catalogue'
    | 'enquiry'
    | 'newsletter'
    | 'notice';
  orderNumber: string;
  sentAt: string;
  body: string;
}

export interface ReviewRecord {
  id: string;
  destinationId: string;
  destinationName: string;
  authorName: string;
  rating: number;
  comment: string;
  date: string;
  visible: boolean;
}

export interface OrderTimelineEntry {
  status: string;
  at: string;
  note: string;
}

export interface BookingOrder {
  id: string; // e.g. ROAM-1001
  orderNumber: string; // e.g. ROAM-1001
  ownerUid: string | null;
  createdAt: string;
  updatedAt: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMode: PaymentMode;
  paymentMethod: PaymentMethod;
  contactName: string;
  contactEmail: string;
  contactEmailLower: string;
  contactPhone: string;
  pickupCity: string;
  pickupStopLabel?: string;
  dropStopLabel?: string;
  busCoachCode?: string;
  busCoachType?: string;
  seatNumbers?: string[];
  amenities?: string[];
  currencyUsed?: 'INR' | 'USD' | 'EUR' | 'GBP';
  bookerAccountType?: 'Signed-in Google/Email' | 'Guest';
  specialRequests: string;
  travellers: TravellerDetail[];
  items: CartItem[];
  couponCode: string | null;
  discountInr: number;
  subtotalInr: number;
  totalInr: number; // GST 5% included
  taxableInr: number;
  gstInr: number;
  depositRequiredInr: number;
  amountPaidInr: number;
  balanceDueInr: number;
  balanceDueDate: string; // YYYY-MM-DD (7 days before earliest departure)
  earliestDepartureDate: string;
  paymentRef?: string;
  /** Full history of payment records (deposit, balance, refund) */
  payments?: PaymentRecord[];
  latestPayment?: PaymentRecord;
  cancellation?: {
    cancelledAt: string;
    reason: string;
    daysBeforeDeparture: number;
    refundPercent: number;
    refundAmountInr: number;
    refundStatus: 'Pending' | 'Processed' | 'None';
  };
  timeline: OrderTimelineEntry[];
}

export interface CouponRecord {
  code: string;
  label: string;
  type: 'percent' | 'flat';
  value: number;
  minOrderInr?: number;
  soloOnly?: boolean;
  hiddenGemOnly?: boolean;
  minTravellers?: number;
  expiresAt: string;
  active: boolean;
  eligibility: string;
  custom?: boolean;
}

export interface SeatHoldRecord {
  id: string;
  sessionId: string;
  packageId: string;
  departureDate: string;
  seats: number;
  expiresAt: number; // epoch ms
}

export interface DepartureOverride {
  capacity?: number;
  bookedAdjustment?: number;
  bookedSeatNumbers?: string[];
}

export interface SiteSettings {
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaLabel: string;
  announcementEnabled: boolean;
  announcementText: string;
  featuredDestinationIds: string[];
  depositPercent: number;
  defaultSeatsPerDate: number;
  contactEmail: string;
  contactPhone: string;
  contactCity: string;
  upiId: string;
  upiPayeeName: string;
  bankLabel: string;
  bankName: string;
  bankAccountName: string;
  bankAccountNumber: string;
  bankIfsc: string;
  updatedAt?: string;
}

