import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Backpack,
  BookmarkCheck,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Loader2,
  MapPin,
  Plus,
  Printer,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { DESTINATIONS } from '../data/destinations';
import { getDestinationEnrichment } from '../data/hiddenGemsAndRoutes';
import { useStore } from '../context/StoreContext';
import { ResilientImage } from '../components/ResilientImage';
import { SortableItineraryBuilder } from '../components/SortableItineraryBuilder';
import {
  Destination,
  ItineraryDayItem,
  RegionType,
  SavedEnquiry,
  SavedItinerary,
  TripEnquiryPrefill,
} from '../types/roamora';

interface TripPlannerPageProps {
  prefill?: TripEnquiryPrefill | null;
}

const TRAVELLER_TYPES = [
  'Solo traveller',
  'Couple',
  'Family',
  'Friends',
  'Group traveller',
  'Corporate traveller',
  'Adventure traveller',
  'Solo motorcycle rider',
  'Motorcycle group rider',
  'Self-drive road trip',
] as const;

const TRANSPORT_MODES = [
  'Flight',
  'Train',
  'Bus',
  'Private car',
  'Self-drive car',
  'Motorcycle',
  'Rental vehicle',
  'Ferry',
  'Boat',
  'Local transport',
  'Walking',
  'Combination of modes',
] as const;

const TRANSPORT_STYLES = [
  'Budget-friendly travel',
  'Comfortable travel',
  'Premium travel',
  'Adventure-based transportation',
  'Public transportation',
  'Private transportation',
  'Shared transportation',
] as const;

const INTEREST_OPTIONS = [
  'Nature',
  'Mountains',
  'Beaches',
  'Waterfalls',
  'Trekking',
  'Wildlife',
  'Photography',
  'Adventure sports',
  'Local culture',
  'Food exploration',
  'Heritage',
  'Relaxation',
  'Shopping',
  'Spiritual experiences',
] as const;

const ACCOMMODATION_OPTIONS = [
  'Budget stay',
  'Standard comfort',
  'Premium stay',
  'Luxury stay',
  'Homestay',
  'Eco-lodge',
  'Resort',
  'Hotel',
  'Cottage',
  'Hostel',
  'Camping',
] as const;

const ROOM_OPTIONS = [
  'Shared room / dorm',
  'Private double room',
  'Family room',
  'Premium room',
  'Villa or cottage where available',
] as const;

const MEAL_OPTIONS = [
  'Breakfast only',
  'Breakfast and dinner',
  'Breakfast, lunch and dinner',
  'Meals not required',
  'Flexible meal preference',
] as const;

const DIET_OPTIONS = [
  'Pure vegetarian',
  'Non-vegetarian',
  'Vegan',
  'Jain',
  'No onion and no garlic',
  'Seafood preference',
  'No specific preference',
  'Other dietary requirements',
] as const;

const BUDGET_OPTIONS = [
  'Budget',
  'Moderate',
  'Premium',
  'Luxury',
  'Custom budget',
] as const;

const CURRENCIES = ['INR (₹)', 'USD ($)', 'EUR (€)', 'GBP (£)', 'SGD (S$)'] as const;

const ENQUIRY_STORAGE_KEY = 'roamora_enquiries_v1';
const ITINERARY_STORAGE_KEY = 'roamora_itineraries_v1';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FormErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  destination?: string;
  dates?: string;
}

interface AiBrief {
  source: 'gemini' | 'catalogue';
  notice?: string;
  highlights: string[];
  packingTips: string[];
  readinessNotes: string[];
}

function generateSuggestedDays(
  selectedNames: string[],
  dayCount: number,
  stayPref: string,
  mealPref: string,
  destinationsList: Destination[] = DESTINATIONS,
): ItineraryDayItem[] {
  const targets = selectedNames.length > 0 ? selectedNames : ['Coorg'];
  const items: ItineraryDayItem[] = [];
  for (let i = 0; i < dayCount; i++) {
    const destName =
      targets[Math.min(targets.length - 1, Math.floor((i * targets.length) / dayCount))];
    const destObj = destinationsList.find((d) => d.name === destName);
    const enr = destObj ? getDestinationEnrichment(destObj.id) : undefined;
    const sampleDay = destObj?.suggestedItinerary[i % (destObj?.suggestedItinerary.length || 1)];

    const isFirst = i === 0;
    const isLast = i === dayCount - 1 && dayCount > 1;
    const firstSeg = enr?.routeSegments[0];

    items.push({
      id: `day-${Date.now()}-${i}`,
      dayNumber: i + 1,
      location: destName,
      title: isFirst
        ? `Arrival & transfer to ${destName}`
        : isLast
          ? `Morning walk & return journey from ${destName}`
          : sampleDay?.title ?? `Explore ${destName} highlights`,
      activities: isFirst
        ? [
            `Arrive via ${enr?.startingHub ?? 'nearest gateway'} and check in`,
            destObj?.attractions[0]
              ? `Gentle evening visit: ${destObj.attractions[0]}`
              : 'Local neighbourhood orientation walk',
          ]
        : isLast
          ? [
              'Relaxed local breakfast & souvenir stop',
              'Transfer back to onward station or airport',
            ]
          : [
              destObj?.attractions[i % destObj.attractions.length] ?? 'Scenic viewpoint',
              destObj?.thingsToDo[i % destObj.thingsToDo.length] ?? 'Guided local walk',
            ],
      travelSegment: isFirst
        ? firstSeg
          ? `${firstSeg.from} → ${firstSeg.to} (${firstSeg.approxDuration})`
          : 'Suggested gateway transfer (confirm live schedule)'
        : isLast
          ? 'Return transfer to departure hub'
          : 'Local road / walking / boat transfers as needed',
      staySuggestion: isLast
        ? 'No overnight stay (departure day)'
        : `${stayPref} concept in ${destName}`,
      mealSuggestion: destObj?.localFoods[i % destObj.localFoods.length]
        ? `${mealPref} · Try ${destObj.localFoods[i % destObj.localFoods.length].name}`
        : mealPref,
      estimatedNote: destObj
        ? `Indicative guide: ${destObj.approximateBudget}`
        : 'Confirm costs upon enquiry',
    });
  }
  return items;
}

export function TripPlannerPage({ prefill }: TripPlannerPageProps) {
  const { allDestinations, notifyOutboxEmail } = useStore();
  // Section 1: Traveller Profile, Solo & Rider Preferences
  const [travellerType, setTravellerType] = useState<string>('Couple');
  const [firstSoloTrip, setFirstSoloTrip] = useState('No, experienced solo traveller');
  const [soloGroupPref, setSoloGroupPref] = useState('Independent with flexible plans');
  const [soloGuided, setSoloGuided] = useState('Selective local guides for key hikes/tours');
  const [soloSocialStay, setSoloSocialStay] = useState('Yes, solo-friendly boutique stays / hostels');
  const [soloTransportPref, setSoloTransportPref] = useState('Mix of private & shared transfers');

  const [riderVehicle, setRiderVehicle] = useState('Own vehicle');
  const [riderPace, setRiderPace] = useState('Scenic & relaxed (150–220 km/day)');
  const [riderExperience, setRiderExperience] = useState('Intermediate highway & ghat experience');
  const [riderTerrain, setRiderTerrain] = useState('Paved scenic highways & hill roads');

  // Section 2: Destinations, Dates & Party
  const [region, setRegion] = useState<RegionType>(prefill?.region ?? 'Domestic');
  const [destination, setDestination] = useState(prefill?.destinationName ?? 'Coorg');
  const [extraDestinations, setExtraDestinations] = useState<string[]>([]);
  const [startingLocation, setStartingLocation] = useState('');
  const [departureDate, setDepartureDate] = useState('');
  const [returnDate, setReturnDate] = useState('');
  const [flexibleDates, setFlexibleDates] = useState<'Yes' | 'No'>('Yes');
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [seniors, setSeniors] = useState(0);

  // Section 3: Transportation & Interests
  const [transportModes, setTransportModes] = useState<string[]>(['Train', 'Private car']);
  const [transportStyle, setTransportStyle] = useState<string>('Comfortable travel');
  const [preferences, setPreferences] = useState<string[]>(
    prefill?.travelStyle ? [prefill.travelStyle] : ['Nature', 'Local culture'],
  );

  // Section 4: Accommodation, Food & Budget
  const [accommodation, setAccommodation] = useState<string>(
    prefill?.comfortTier ?? 'Standard comfort',
  );
  const [roomType, setRoomType] = useState<string>('Private double room');
  const [mealPlan, setMealPlan] = useState<string>(prefill?.mealPlan ?? 'Breakfast only');
  const [foodPreferences, setFoodPreferences] = useState<string[]>(
    prefill?.foodPreferences?.length ? prefill.foodPreferences : ['Pure vegetarian'],
  );
  const [allergyNotes, setAllergyNotes] = useState('');
  const [budget, setBudget] = useState<string>('Moderate');
  const [currency, setCurrency] = useState<string>('INR (₹)');
  const [customBudgetAmount, setCustomBudgetAmount] = useState('');

  // Section 5: Interactive Drag-and-Drop Day-Wise Custom Itinerary Builder + AI
  const [itineraryDaysCount, setItineraryDaysCount] = useState(4);
  const [itineraryDays, setItineraryDays] = useState<ItineraryDayItem[]>(() =>
    generateSuggestedDays(
      [prefill?.destinationName ?? 'Coorg'],
      4,
      'Standard comfort',
      'Breakfast only',
    ),
  );
  const [activeTargetDay, setActiveTargetDay] = useState(0);
  const [itinerarySavedToast, setItinerarySavedToast] = useState(false);
  const [copiedSummaryToast, setCopiedSummaryToast] = useState(false);

  // AI itinerary generator state
  const [aiLoading, setAiLoading] = useState(false);
  const [aiBrief, setAiBrief] = useState<AiBrief | null>(null);
  const [aiError, setAiError] = useState('');

  // Section 6: Contact, Accessibility & Submission
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('India');
  const [accessibilityNotes, setAccessibilityNotes] = useState('');
  const [additionalRequirements, setAdditionalRequirements] = useState(
    prefill?.packageTitle ? `Interested in sample package: ${prefill.packageTitle}. ` : '',
  );

  const [errors, setErrors] = useState<FormErrors>({});
  const [submittedEnquiry, setSubmittedEnquiry] = useState<SavedEnquiry | null>(null);
  const [savedList, setSavedList] = useState<SavedEnquiry[]>([]);

  const isSoloType =
    travellerType === 'Solo traveller' || travellerType === 'Solo motorcycle rider';
  const isRiderType =
    travellerType === 'Solo motorcycle rider' ||
    travellerType === 'Motorcycle group rider' ||
    travellerType === 'Self-drive road trip';

  useEffect(() => {
    try {
      const raw = localStorage.getItem(ENQUIRY_STORAGE_KEY);
      if (raw) setSavedList(JSON.parse(raw) as SavedEnquiry[]);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!prefill) return;
    if (prefill.region) setRegion(prefill.region);
    if (prefill.destinationName) {
      setDestination(prefill.destinationName);
      setItineraryDays(
        generateSuggestedDays(
          [prefill.destinationName],
          itineraryDaysCount,
          prefill.comfortTier ?? accommodation,
          prefill.mealPlan ?? mealPlan,
          allDestinations,
        ),
      );
    }
    if (prefill.comfortTier) setAccommodation(prefill.comfortTier);
    if (prefill.mealPlan) setMealPlan(prefill.mealPlan);
    if (prefill.foodPreferences?.length) setFoodPreferences(prefill.foodPreferences);
    if (prefill.packageTitle) {
      setAdditionalRequirements(`Interested in sample package: ${prefill.packageTitle}. `);
    }
    setSubmittedEnquiry(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefill]);

  const toggleMulti = (value: string, current: string[], setter: (next: string[]) => void) => {
    setter(current.includes(value) ? current.filter((v) => v !== value) : [...current, value]);
  };

  // Live Itinerary & Enquiry Progress Calculation (6 clear checkpoints)
  const progressSteps = useMemo(() => {
    const step1 = Boolean(travellerType);
    const step2 = Boolean(destination.trim() && (startingLocation.trim() || departureDate));
    const step3 = transportModes.length > 0 && preferences.length > 0;
    const step4 = Boolean(accommodation && mealPlan && foodPreferences.length > 0 && budget);
    const step5 = itineraryDays.length > 0 && itineraryDays.some((d) => d.activities.length > 0);
    const step6 =
      fullName.trim().length >= 2 &&
      EMAIL_PATTERN.test(email.trim()) &&
      phone.replace(/\D/g, '').length >= 7;

    return [
      { id: 'step-profile', short: 'Profile', label: 'Traveller Type', done: step1 },
      { id: 'step-destination', short: 'Route & Dates', label: 'Destination & Dates', done: step2 },
      { id: 'step-transport', short: 'Transport', label: 'Transport & Interests', done: step3 },
      { id: 'step-stay-food', short: 'Stay & Food', label: 'Comfort, Food & Budget', done: step4 },
      { id: 'step-itinerary', short: 'Itinerary', label: 'Day-Wise Itinerary', done: step5 },
      { id: 'step-contact', short: 'Contact', label: 'Contact & Submit', done: step6 },
    ];
  }, [
    travellerType,
    destination,
    startingLocation,
    departureDate,
    transportModes.length,
    preferences.length,
    accommodation,
    mealPlan,
    foodPreferences.length,
    budget,
    itineraryDays,
    fullName,
    email,
    phone,
  ]);

  const completedCount = progressSteps.filter((s) => s.done).length;
  const progressPercent = Math.round((completedCount / progressSteps.length) * 100);

  const destinationChoices = allDestinations.filter((d) => d.region === region);
  const allSelectedDestinations = useMemo(
    () => [destination, ...extraDestinations.filter((d) => d !== destination)],
    [destination, extraDestinations],
  );

  const primaryDestObj = useMemo(
    () => allDestinations.find((d) => d.name === destination) ?? allDestinations[0],
    [allDestinations, destination],
  );
  const primaryEnrichment = useMemo(
    () => (primaryDestObj ? getDestinationEnrichment(primaryDestObj.id) : undefined),
    [primaryDestObj],
  );

  const totalTravellers = adults + children + seniors;
  const totalActivities = useMemo(
    () => itineraryDays.reduce((sum, d) => sum + d.activities.length, 0),
    [itineraryDays],
  );

  const quickAddSuggestions = useMemo(() => {
    const set = new Set<string>();
    for (const name of allSelectedDestinations) {
      const obj = allDestinations.find((d) => d.name === name);
      if (!obj) continue;
      obj.attractions.slice(0, 3).forEach((a) => set.add(a));
      obj.thingsToDo.slice(0, 2).forEach((t) => set.add(t));
    }
    return Array.from(set).slice(0, 8);
  }, [allDestinations, allSelectedDestinations]);

  const handleRebuildItinerary = () => {
    setItineraryDays(
      generateSuggestedDays(
        allSelectedDestinations,
        itineraryDaysCount,
        accommodation,
        mealPlan,
        allDestinations,
      ),
    );
    setActiveTargetDay(0);
    setItinerarySavedToast(false);
  };

  const handleAiGenerateItinerary = async () => {
    if (aiLoading) return;
    setAiLoading(true);
    setAiError('');
    try {
      const res = await fetch('/api/ai/itinerary-suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          destinations: allSelectedDestinations,
          dayCount: itineraryDaysCount,
          travellerType,
          transportModes,
          interests: preferences,
          accommodation,
          mealPlan,
          foodPreferences,
          budget,
          startingLocation,
        }),
      });
      const data = (await res.json()) as {
        source?: 'gemini' | 'catalogue';
        notice?: string;
        days?: ItineraryDayItem[];
        highlights?: string[];
        packingTips?: string[];
        readinessNotes?: string[];
        error?: string;
      };
      if (!res.ok || !Array.isArray(data.days) || data.days.length === 0) {
        throw new Error(data.error || 'Could not generate a suggested itinerary right now.');
      }
      setItineraryDays(data.days.map((d, i) => ({ ...d, dayNumber: i + 1 })));
      setAiBrief({
        source: data.source ?? 'catalogue',
        notice: data.notice,
        highlights: data.highlights ?? [],
        packingTips: data.packingTips ?? [],
        readinessNotes: data.readinessNotes ?? [],
      });
      setActiveTargetDay(0);
      setItinerarySavedToast(false);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unexpected error generating itinerary.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleMoveDay = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= itineraryDays.length) return;
    const copy = [...itineraryDays];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    setItineraryDays(copy.map((d, i) => ({ ...d, dayNumber: i + 1 })));
  };

  const handleRemoveDay = (index: number) => {
    if (itineraryDays.length <= 1) return;
    const copy = itineraryDays.filter((_, i) => i !== index);
    setItineraryDays(copy.map((d, i) => ({ ...d, dayNumber: i + 1 })));
    if (activeTargetDay >= copy.length) setActiveTargetDay(copy.length - 1);
  };

  const handleAddDay = () => {
    const nextNum = itineraryDays.length + 1;
    setItineraryDays([
      ...itineraryDays,
      {
        id: `day-${Date.now()}`,
        dayNumber: nextNum,
        location: destination,
        title: `Day ${nextNum} in ${destination}`,
        activities: ['Flexible hidden-gem exploration or rest day'],
        travelSegment: 'Local transfer / walking',
        staySuggestion: `${accommodation} concept in ${destination}`,
        mealSuggestion: mealPlan,
        estimatedNote: 'Custom day — confirm costs upon enquiry',
      },
    ]);
  };

  const handleUpdateDay = (index: number, patch: Partial<ItineraryDayItem>) => {
    setItineraryDays((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };

  const handleAddActivity = (dayIdx: number, text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setItineraryDays((prev) =>
      prev.map((d, i) => (i === dayIdx ? { ...d, activities: [...d.activities, clean] } : d)),
    );
  };

  const handleRemoveActivity = (dayIdx: number, actIdx: number) => {
    setItineraryDays((prev) =>
      prev.map((d, i) =>
        i === dayIdx ? { ...d, activities: d.activities.filter((_, ai) => ai !== actIdx) } : d,
      ),
    );
  };

  const handleUpdateActivity = (dayIdx: number, actIdx: number, text: string) => {
    setItineraryDays((prev) =>
      prev.map((d, i) =>
        i === dayIdx
          ? { ...d, activities: d.activities.map((a, ai) => (ai === actIdx ? text : a)) }
          : d,
      ),
    );
  };

  const buildPlainTextSummary = () => {
    const lines = [
      `ROAMORA Custom Trip Summary (Draft — Requires Confirmation)`,
      `========================================================`,
      `Destinations: ${allSelectedDestinations.join(' → ')}`,
      `Starting Point: ${startingLocation || 'Not specified'}`,
      `Dates: ${departureDate || 'Flexible'} to ${returnDate || 'Flexible'} (${itineraryDays.length} Days / ${Math.max(0, itineraryDays.length - 1)} Nights)`,
      `Traveller Profile: ${travellerType} (${totalTravellers} total — ${adults} adults, ${children} children, ${seniors} seniors)`,
      `Transport: ${transportModes.join(', ') || 'Flexible'} (${transportStyle})`,
      `Stay & Meals: ${accommodation} (${roomType}) · ${mealPlan}`,
      `Diet: ${foodPreferences.join(', ') || 'Flexible'}${allergyNotes ? ` | Notes: ${allergyNotes}` : ''}`,
      `Budget: ${customBudgetAmount ? `${budget} (${currency} ${customBudgetAmount})` : `${budget} (${currency})`}`,
      ``,
      `Day-Wise Itinerary:`,
      ...itineraryDays.flatMap((d) => [
        `Day ${d.dayNumber}: ${d.title} [${d.location}]`,
        ...d.activities.map((a) => `  • ${a}`),
        `  Transit: ${d.travelSegment} | Stay: ${d.staySuggestion}`,
      ]),
    ];
    return lines.join('\n');
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(buildPlainTextSummary());
      setCopiedSummaryToast(true);
      window.setTimeout(() => setCopiedSummaryToast(false), 2600);
    } catch {
      // ignore clipboard errors in restricted frames
    }
  };

  const handleSaveItinerary = () => {
    const record: SavedItinerary = {
      id: `IT-${Date.now().toString().slice(-6)}`,
      createdAt: new Date().toLocaleDateString(),
      title: `${allSelectedDestinations.join(' + ')} (${itineraryDays.length} Days)`,
      destinations: allSelectedDestinations,
      startDate: departureDate || 'Flexible',
      days: itineraryDays,
      transportModes,
      accommodationPreference: accommodation,
      foodPreference: `${mealPlan} (${foodPreferences.join(', ')})`,
      budgetDisplay: customBudgetAmount
        ? `${currency} ${customBudgetAmount} (${budget})`
        : `${budget} (${currency})`,
    };
    try {
      const existing = JSON.parse(
        localStorage.getItem(ITINERARY_STORAGE_KEY) ?? '[]',
      ) as SavedItinerary[];
      localStorage.setItem(ITINERARY_STORAGE_KEY, JSON.stringify([record, ...existing]));
    } catch {
      // ignore
    }
    setItinerarySavedToast(true);
    window.setTimeout(() => setItinerarySavedToast(false), 3500);
  };

  const scrollToStep = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: FormErrors = {};

    if (fullName.trim().length < 2) nextErrors.fullName = 'Please enter your full name.';
    if (!EMAIL_PATTERN.test(email.trim())) nextErrors.email = 'Please enter a valid email address.';
    if (phone.replace(/\D/g, '').length < 7) {
      nextErrors.phone = 'Please enter a valid mobile number (at least 7 digits).';
    }
    if (!destination.trim()) nextErrors.destination = 'Please select a preferred destination.';
    if (departureDate && returnDate && returnDate < departureDate) {
      nextErrors.dates = 'Return date must be on or after the departure date.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      scrollToStep(nextErrors.dates ? 'step-destination' : 'step-contact');
      return;
    }

    setErrors({});
    const riderNote = isRiderType
      ? ` [Rider profile: ${riderVehicle}, ${riderPace}, ${riderExperience}, ${riderTerrain}]`
      : '';

    const newRecord: SavedEnquiry = {
      id: `RM-${Date.now().toString().slice(-6)}`,
      submittedAt: new Date().toLocaleString(),
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      country: country.trim() || 'India',
      region,
      destination: allSelectedDestinations.join(', '),
      startingLocation: startingLocation.trim() || 'Not specified',
      departureDate: departureDate || 'Flexible',
      returnDate: returnDate || 'Flexible',
      flexibleDates,
      travellers: totalTravellers,
      adults,
      children,
      seniors,
      travellerType,
      transportModes,
      transportStyle,
      preferences,
      accommodation,
      roomType,
      mealPlan,
      foodPreferences,
      allergyNotes: allergyNotes.trim() || undefined,
      budget: customBudgetAmount
        ? `${budget} — ${currency} ${customBudgetAmount}`
        : `${budget} (${currency})`,
      currency,
      customBudgetAmount: customBudgetAmount.trim() || undefined,
      accessibilityNotes: accessibilityNotes.trim() || undefined,
      soloPreferences: isSoloType
        ? {
            firstSoloTrip,
            groupOrIndependent: soloGroupPref,
            guidedExperiences: soloGuided,
            socialAccommodation: soloSocialStay,
            transportArrangement: soloTransportPref,
          }
        : undefined,
      additionalRequirements: `${additionalRequirements.trim()}${riderNote}`.trim(),
      status: 'New',
      adminNotes: '',
    };

    const updated = [newRecord, ...savedList];
    setSavedList(updated);
    try {
      localStorage.setItem(ENQUIRY_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
    notifyOutboxEmail({
      to: newRecord.email,
      orderNumber: newRecord.id,
      subject: `Custom Trip Enquiry Received — ${newRecord.destination} (${newRecord.id})`,
      body: `Dear ${newRecord.fullName},\n\nWe have logged your custom trip enquiry (${newRecord.id}) for ${newRecord.destination} (${newRecord.travellerType}, ${newRecord.travellers} traveller(s), ${newRecord.budget}). Our coordinator will review and respond.\n\n— ROAMORA Travel Desk`,
      category: 'enquiry',
    });
    setSubmittedEnquiry(newRecord);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="bg-[#F7F5EF] dark:bg-[#0E1715] pb-24">
      <section className="bg-[#153C35] dark:bg-[#091210] text-[#F7F5EF] py-14 sm:py-20 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-4">
          <p className="text-sm text-[#D8C7A7]">Personalised Trip &amp; Itinerary Builder</p>
          <h1 className="text-3xl sm:text-5xl font-semibold text-white leading-tight">
            Build Your Custom ROAMORA Journey.
          </h1>
          <p className="text-sm sm:text-base text-[#F7F5EF]/82 max-w-2xl leading-relaxed">
            Configure your traveller or rider profile, drag and drop daily activities across days,
            generate AI-assisted itinerary drafts, and review your live trip summary.
          </p>
        </div>
      </section>

      {/* Sticky Itinerary Completion Progress Bar */}
      <div className="sticky top-16 z-30 bg-[#F7F5EF]/95 dark:bg-[#0E1715]/95 backdrop-blur-md border-b border-[#153C35]/14 dark:border-white/12">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-3 space-y-2.5">
          <div className="flex items-center justify-between gap-4 text-xs">
            <span className="font-semibold text-[#153C35] dark:text-[#D8C7A7]">
              Itinerary Completion Progress · {completedCount} of {progressSteps.length} steps ready
            </span>
            <span className="font-display text-sm font-semibold text-[#D98254] tabular-nums">
              {progressPercent}%
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Itinerary completion progress"
            className="w-full h-2 rounded-full bg-[#153C35]/12 dark:bg-white/12 overflow-hidden"
          >
            <div
              className="h-full rounded-full bg-[#D98254] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {progressSteps.map((step, idx) => (
              <button
                key={step.id}
                type="button"
                onClick={() => scrollToStep(step.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  step.done
                    ? 'bg-[#153C35] text-white dark:bg-[#1E3B34] dark:text-[#D8C7A7]'
                    : 'bg-white dark:bg-[#15221F] text-[#202522]/70 dark:text-[#EEF1ED]/70 border border-[#153C35]/12 dark:border-white/12 hover:border-[#D98254]'
                }`}
              >
                {step.done ? (
                  <Check className="w-3 h-3 text-[#D98254]" aria-hidden="true" />
                ) : (
                  <span className="tabular-nums opacity-70">{idx + 1}.</span>
                )}
                <span>{step.short}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-10 space-y-8">
        {submittedEnquiry && (
          <div
            role="status"
            aria-live="polite"
            className="bg-white dark:bg-[#15221F] border-2 border-[#153C35] dark:border-[#D8C7A7] rounded-2xl p-6 sm:p-8 space-y-4"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2
                className="w-6 h-6 text-[#D98254] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#D98254]">
                  Demonstration Reference: {submittedEnquiry.id}
                </p>
                <h2 className="text-2xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                  Custom Trip Enquiry Saved Locally
                </h2>
                <p className="text-sm text-[#202522]/80 dark:text-[#EEF1ED]/80">
                  Thank you, {submittedEnquiry.fullName}. Your enquiry for{' '}
                  <strong>{submittedEnquiry.destination}</strong> ({submittedEnquiry.travellerType},{' '}
                  {submittedEnquiry.travellers} traveller
                  {submittedEnquiry.travellers > 1 ? 's' : ''}) has been saved in this
                  browser&apos;s demonstration workspace and can be managed in the Admin Console.
                  Submitting an enquiry does not confirm a live reservation.
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Multi-Step Form */}
          <form onSubmit={handleSubmit} noValidate className="lg:col-span-8 space-y-8">
            {/* STEP 1: Traveller Profile */}
            <section
              id="step-profile"
              className="scroll-mt-40 bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-2xl p-6 sm:p-8 space-y-5"
            >
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#D98254]">Step 1 of 6</p>
                <h2 className="text-2xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                  Who is travelling?
                </h2>
              </div>

              <div className="flex flex-wrap gap-2">
                {TRAVELLER_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      setTravellerType(type);
                      if (type === 'Solo traveller' || type === 'Solo motorcycle rider') {
                        setAdults(1);
                        setChildren(0);
                        setSeniors(0);
                      }
                      if (
                        (type === 'Solo motorcycle rider' || type === 'Motorcycle group rider') &&
                        !transportModes.includes('Motorcycle')
                      ) {
                        setTransportModes((prev) => [...prev, 'Motorcycle']);
                      }
                      if (
                        type === 'Self-drive road trip' &&
                        !transportModes.includes('Self-drive car')
                      ) {
                        setTransportModes((prev) => [...prev, 'Self-drive car']);
                      }
                    }}
                    className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border cursor-pointer transition-colors ${
                      travellerType === type
                        ? 'bg-[#153C35] text-white border-[#153C35] dark:bg-[#D98254] dark:border-[#D98254]'
                        : 'bg-[#F7F5EF] dark:bg-[#0E1715] text-[#202522]/85 dark:text-[#EEF1ED]/85 border-[#153C35]/15 dark:border-white/15 hover:border-[#D98254]'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>

              {isSoloType && (
                <div className="p-5 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/14 dark:border-white/12 space-y-4">
                  <p className="text-xs font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                    Solo Traveller Preferences (optional — helps tailor pace &amp; logistics)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    <div className="space-y-1">
                      <label className="text-xs text-[#202522]/75 dark:text-[#EEF1ED]/75">
                        Is this your first solo trip?
                      </label>
                      <select
                        value={firstSoloTrip}
                        onChange={(e) => setFirstSoloTrip(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-[#15221F] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                      >
                        <option>Yes, first solo trip</option>
                        <option>No, experienced solo traveller</option>
                        <option>Prefer not to say</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-[#202522]/75 dark:text-[#EEF1ED]/75">
                        Group vs independent travel
                      </label>
                      <select
                        value={soloGroupPref}
                        onChange={(e) => setSoloGroupPref(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-[#15221F] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                      >
                        <option>Independent with flexible plans</option>
                        <option>Open to joining a small group</option>
                        <option>Prefer fully independent travel</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-[#202522]/75 dark:text-[#EEF1ED]/75">
                        Guided experiences
                      </label>
                      <select
                        value={soloGuided}
                        onChange={(e) => setSoloGuided(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-[#15221F] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                      >
                        <option>Selective local guides for key hikes/tours</option>
                        <option>Yes, prefer guided throughout</option>
                        <option>Self-guided with written notes</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-[#202522]/75 dark:text-[#EEF1ED]/75">
                        Social hostels or solo-friendly stays?
                      </label>
                      <select
                        value={soloSocialStay}
                        onChange={(e) => setSoloSocialStay(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-[#15221F] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                      >
                        <option>Yes, solo-friendly boutique stays / hostels</option>
                        <option>Prefer quiet private homestay / room</option>
                        <option>No strong preference</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-xs text-[#202522]/75 dark:text-[#EEF1ED]/75">
                        Private vs shared transport arrangement
                      </label>
                      <select
                        value={soloTransportPref}
                        onChange={(e) => setSoloTransportPref(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-[#15221F] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                      >
                        <option>Mix of private &amp; shared transfers</option>
                        <option>Private transport preferred</option>
                        <option>Shared / public transport preferred</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {isRiderType && (
                <div className="p-5 rounded-xl bg-[#D8C7A7]/20 dark:bg-[#D8C7A7]/10 border border-[#D98254]/35 space-y-4">
                  <p className="text-xs font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                    Rider &amp; Road-Trip Preferences
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    <div className="space-y-1">
                      <label className="text-xs text-[#202522]/75 dark:text-[#EEF1ED]/75">
                        Vehicle source
                      </label>
                      <select
                        value={riderVehicle}
                        onChange={(e) => setRiderVehicle(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-[#15221F] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                      >
                        <option>Own vehicle</option>
                        <option>Rental vehicle at destination hub</option>
                        <option>Guided motorbike tour</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-[#202522]/75 dark:text-[#EEF1ED]/75">
                        Approximate riding experience
                      </label>
                      <select
                        value={riderExperience}
                        onChange={(e) => setRiderExperience(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-[#15221F] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                      >
                        <option>Beginner — prefer wide highways</option>
                        <option>Intermediate highway &amp; ghat experience</option>
                        <option>Experienced mountain / remote touring</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-[#202522]/75 dark:text-[#EEF1ED]/75">
                        Preferred daily riding pace
                      </label>
                      <select
                        value={riderPace}
                        onChange={(e) => setRiderPace(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-[#15221F] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                      >
                        <option>Slow &amp; photographic (&lt;150 km/day)</option>
                        <option>Scenic &amp; relaxed (150–220 km/day)</option>
                        <option>Long-distance touring (250+ km/day)</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-[#202522]/75 dark:text-[#EEF1ED]/75">
                        Terrain preference
                      </label>
                      <select
                        value={riderTerrain}
                        onChange={(e) => setRiderTerrain(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-[#15221F] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                      >
                        <option>Paved scenic highways &amp; hill roads</option>
                        <option>Coastal loops &amp; rural village lanes</option>
                        <option>Mixed gravel / high-altitude passes</option>
                      </select>
                    </div>
                  </div>
                  <p className="text-[11px] text-[#202522]/75 dark:text-[#EEF1ED]/75 flex items-start gap-2">
                    <ShieldCheck
                      className="w-3.5 h-3.5 text-[#D98254] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>
                      Safety reminder: Always carry a valid driving licence, certified helmet,
                      protective gear, and vehicle papers. Check weather and local road restrictions
                      before departure. ROAMORA never collects licence numbers here.
                    </span>
                  </p>
                </div>
              )}
            </section>

            {/* STEP 2: Destination, Dates & Party */}
            <section
              id="step-destination"
              className="scroll-mt-40 bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-2xl p-6 sm:p-8 space-y-5"
            >
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#D98254]">Step 2 of 6</p>
                <h2 className="text-2xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                  Destinations, Starting Point &amp; Dates
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]">
                    Region
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['Domestic', 'International'] as RegionType[]).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => {
                          setRegion(r);
                          const first = allDestinations.find((d) => d.region === r);
                          if (first) setDestination(first.name);
                        }}
                        className={`py-2.5 text-xs font-medium rounded-lg border cursor-pointer ${
                          region === r
                            ? 'bg-[#153C35] text-white border-[#153C35]'
                            : 'bg-[#F7F5EF] dark:bg-[#0E1715] text-[#202522] dark:text-[#EEF1ED] border-[#153C35]/15 dark:border-white/15'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="tp-dest"
                    className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]"
                  >
                    Primary Destination
                  </label>
                  <select
                    id="tp-dest"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                  >
                    {destinationChoices.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name} ({d.stateOrCountry})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="tp-start"
                    className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]"
                  >
                    Starting City / Hub
                  </label>
                  <input
                    id="tp-start"
                    type="text"
                    value={startingLocation}
                    onChange={(e) => setStartingLocation(e.target.value)}
                    placeholder="e.g. Bengaluru, Delhi, Mumbai"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="tp-dep"
                    className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]"
                  >
                    Departure Date
                  </label>
                  <input
                    id="tp-dep"
                    type="date"
                    value={departureDate}
                    onChange={(e) => setDepartureDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="tp-ret"
                    className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]"
                  >
                    Return Date
                  </label>
                  <input
                    id="tp-ret"
                    type="date"
                    value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]">
                    Flexible Dates?
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['Yes', 'No'] as const).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setFlexibleDates(opt)}
                        className={`py-2.5 text-xs font-medium rounded-lg border cursor-pointer ${
                          flexibleDates === opt
                            ? 'bg-[#153C35] text-white border-[#153C35]'
                            : 'bg-[#F7F5EF] dark:bg-[#0E1715] text-[#202522] dark:text-[#EEF1ED] border-[#153C35]/15 dark:border-white/15'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {errors.dates && (
                <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5] flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  {errors.dates}
                </p>
              )}

              {/* Add nearby/multi-stop destinations */}
              <div className="space-y-2 pt-2">
                <p className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]">
                  Add nearby or extra destinations (optional multi-stop itinerary)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {DESTINATIONS.filter((d) => d.name !== destination).map((d) => {
                    const active = extraDestinations.includes(d.name);
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => toggleMulti(d.name, extraDestinations, setExtraDestinations)}
                        className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                          active
                            ? 'bg-[#D98254] text-white border-[#D98254]'
                            : 'bg-[#F7F5EF] dark:bg-[#0E1715] text-[#202522]/75 dark:text-[#EEF1ED]/75 border-[#153C35]/12 dark:border-white/12'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {d.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Party counts */}
              <div className="grid grid-cols-3 gap-3 pt-2 max-w-md">
                {[
                  { label: 'Adults', val: adults, set: setAdults, min: 1 },
                  { label: 'Children', val: children, set: setChildren, min: 0 },
                  { label: 'Senior Citizens', val: seniors, set: setSeniors, min: 0 },
                ].map((item) => (
                  <div key={item.label} className="space-y-1">
                    <label className="text-xs text-[#202522]/70 dark:text-[#EEF1ED]/70">
                      {item.label}
                    </label>
                    <input
                      type="number"
                      min={item.min}
                      max={25}
                      value={item.val}
                      onChange={(e) =>
                        item.set(Math.max(item.min, Number(e.target.value) || item.min))
                      }
                      className="w-full px-3 py-2 text-sm rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED] tabular-nums"
                    />
                  </div>
                ))}
              </div>
            </section>

            {/* STEP 3: Transportation & Interests */}
            <section
              id="step-transport"
              className="scroll-mt-40 bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-2xl p-6 sm:p-8 space-y-6"
            >
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#D98254]">Step 3 of 6</p>
                <h2 className="text-2xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                  Transportation Preferences &amp; Travel Interests
                </h2>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]">
                  Preferred transport modes (select all that apply)
                </p>
                <div className="flex flex-wrap gap-2">
                  {TRANSPORT_MODES.map((mode) => {
                    const active = transportModes.includes(mode);
                    return (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => toggleMulti(mode, transportModes, setTransportModes)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#153C35] text-white border-[#153C35]'
                            : 'bg-[#F7F5EF] dark:bg-[#0E1715] text-[#202522]/80 dark:text-[#EEF1ED]/80 border-[#153C35]/14 dark:border-white/14'
                        }`}
                      >
                        {mode}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5 max-w-sm">
                <label
                  htmlFor="tp-tstyle"
                  className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]"
                >
                  Transport comfort &amp; arrangement style
                </label>
                <select
                  id="tp-tstyle"
                  value={transportStyle}
                  onChange={(e) => setTransportStyle(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                >
                  {TRANSPORT_STYLES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]">
                  Travel interests
                </p>
                <div className="flex flex-wrap gap-2">
                  {INTEREST_OPTIONS.map((interest) => {
                    const active = preferences.includes(interest);
                    return (
                      <button
                        key={interest}
                        type="button"
                        onClick={() => toggleMulti(interest, preferences, setPreferences)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#D98254] text-white border-[#D98254]'
                            : 'bg-[#F7F5EF] dark:bg-[#0E1715] text-[#202522]/80 dark:text-[#EEF1ED]/80 border-[#153C35]/14 dark:border-white/14'
                        }`}
                      >
                        {interest}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* STEP 4: Accommodation, Food & Budget */}
            <section
              id="step-stay-food"
              className="scroll-mt-40 bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-2xl p-6 sm:p-8 space-y-6"
            >
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#D98254]">Step 4 of 6</p>
                <h2 className="text-2xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                  Stay Comfort, Dining &amp; Budget
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]">
                    Accommodation preference
                  </label>
                  <select
                    value={accommodation}
                    onChange={(e) => setAccommodation(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                  >
                    {ACCOMMODATION_OPTIONS.map((a) => (
                      <option key={a}>{a}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]">
                    Room category
                  </label>
                  <select
                    value={roomType}
                    onChange={(e) => setRoomType(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                  >
                    {ROOM_OPTIONS.map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]">
                    Meal plan (separate from local dining)
                  </label>
                  <select
                    value={mealPlan}
                    onChange={(e) => setMealPlan(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                  >
                    {MEAL_OPTIONS.map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]">
                  Dietary preferences
                </p>
                <div className="flex flex-wrap gap-2">
                  {DIET_OPTIONS.map((diet) => {
                    const active = foodPreferences.includes(diet);
                    return (
                      <button
                        key={diet}
                        type="button"
                        onClick={() => toggleMulti(diet, foodPreferences, setFoodPreferences)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                          active
                            ? 'bg-[#153C35] text-white border-[#153C35]'
                            : 'bg-[#F7F5EF] dark:bg-[#0E1715] text-[#202522]/80 dark:text-[#EEF1ED]/80 border-[#153C35]/14 dark:border-white/14'
                        }`}
                      >
                        {diet}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]">
                    Budget tier
                  </label>
                  <select
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                  >
                    {BUDGET_OPTIONS.map((b) => (
                      <option key={b}>{b}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]">
                    Preferred currency
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]">
                    Approx. total budget (optional)
                  </label>
                  <input
                    type="text"
                    value={customBudgetAmount}
                    onChange={(e) => setCustomBudgetAmount(e.target.value)}
                    placeholder="e.g. 35,000"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="tp-allergy"
                  className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]"
                >
                  Allergies &amp; special dietary notes (optional)
                </label>
                <input
                  id="tp-allergy"
                  type="text"
                  value={allergyNotes}
                  onChange={(e) => setAllergyNotes(e.target.value)}
                  placeholder="e.g. Peanut allergy, gluten-free breakfast requested, low spice"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                />
              </div>
            </section>

            {/* STEP 5: Interactive Drag-and-Drop Day-Wise Custom Itinerary Builder + AI */}
            <section
              id="step-itinerary"
              className="scroll-mt-40 bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-2xl p-6 sm:p-8 space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#D98254]">Step 5 of 6</p>
                  <h2 className="text-2xl font-semibold text-[#153C35] dark:text-[#D8C7A7] flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-[#D98254]" aria-hidden="true" />
                    <span>Drag-and-Drop Itinerary Builder</span>
                  </h2>
                  <p className="text-xs text-[#202522]/70 dark:text-[#EEF1ED]/70">
                    Drag the grip handle on any{' '}
                    <strong className="text-[#153C35] dark:text-[#D8C7A7]">activity</strong> to
                    reorder within a day or move across days (mouse, touch, or keyboard), and use
                    the arrow controls to shift full days.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select
                    aria-label="Number of days"
                    value={itineraryDaysCount}
                    onChange={(e) => setItineraryDaysCount(Number(e.target.value))}
                    className="px-3 py-2 text-xs rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                  >
                    {[2, 3, 4, 5, 6, 7, 8, 10].map((n) => (
                      <option key={n} value={n}>
                        {n} Days
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => void handleAiGenerateItinerary()}
                    disabled={aiLoading}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#D98254] rounded-lg hover:bg-[#C57044] disabled:opacity-60 cursor-pointer transition-colors"
                  >
                    {aiLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{aiLoading ? 'Generating...' : 'AI Build Plan'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRebuildItinerary}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#153C35] dark:text-[#D8C7A7] bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/18 rounded-lg hover:border-[#D98254] cursor-pointer"
                  >
                    <span>Reset Template</span>
                  </button>
                </div>
              </div>

              {aiError && (
                <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5] bg-[#991B1B]/10 px-3.5 py-2.5 rounded-lg">
                  {aiError}
                </p>
              )}

              {/* AI Generated Readiness & Packing Brief */}
              {aiBrief && (
                <div className="p-4 sm:p-5 rounded-xl bg-[#153C35]/[0.05] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-[#D8C7A7]/25 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                      {aiBrief.source === 'gemini' ? (
                        <>
                          <Sparkles className="w-4 h-4 text-[#D98254]" aria-hidden="true" />
                          <span>Smart Trip Brief · Gemini Live</span>
                        </>
                      ) : (
                        <>
                          <BookOpen className="w-4 h-4 text-[#D98254]" aria-hidden="true" />
                          <span>Smart Trip Brief · Verified Catalogue Mode</span>
                        </>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setAiBrief(null)}
                      aria-label="Dismiss AI brief"
                      className="text-xs text-[#202522]/55 dark:text-[#EEF1ED]/55 hover:text-[#153C35] dark:hover:text-white cursor-pointer"
                    >
                      Hide
                    </button>
                  </div>
                  {aiBrief.notice && (
                    <p className="text-[11px] text-[#202522]/65 dark:text-[#EEF1ED]/65">
                      {aiBrief.notice}
                    </p>
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    {aiBrief.packingTips.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="font-semibold text-[#153C35] dark:text-[#D8C7A7] flex items-center gap-1.5">
                          <Backpack className="w-3.5 h-3.5 text-[#D98254]" aria-hidden="true" />
                          <span>Suggested Packing Checklist</span>
                        </p>
                        <ul className="space-y-1 text-[#202522]/80 dark:text-[#EEF1ED]/80">
                          {aiBrief.packingTips.map((tip, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <span className="text-[#D98254]">•</span>
                              <span>{tip}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {aiBrief.readinessNotes.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="font-semibold text-[#153C35] dark:text-[#D8C7A7] flex items-center gap-1.5">
                          <Compass className="w-3.5 h-3.5 text-[#D98254]" aria-hidden="true" />
                          <span>Readiness &amp; Advisory Notes</span>
                        </p>
                        <ul className="space-y-1 text-[#202522]/80 dark:text-[#EEF1ED]/80">
                          {aiBrief.readinessNotes.map((note, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <span className="text-[#D98254]">•</span>
                              <span>{note}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Quick-add verified attractions */}
              {quickAddSuggestions.length > 0 && (
                <div className="p-3.5 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/10 dark:border-white/10 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#153C35] dark:text-[#D8C7A7]">
                      Quick-add local sights &amp; hidden gems to:
                    </span>
                    <select
                      aria-label="Target day for quick-add"
                      value={activeTargetDay}
                      onChange={(e) => setActiveTargetDay(Number(e.target.value))}
                      className="px-2 py-1 text-[11px] rounded bg-white dark:bg-[#15221F] border border-[#153C35]/15 dark:border-white/15 text-[#153C35] dark:text-[#D8C7A7]"
                    >
                      {itineraryDays.map((d, i) => (
                        <option key={d.id} value={i}>
                          Day {d.dayNumber} ({d.location})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {quickAddSuggestions.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => handleAddActivity(activeTargetDay, item)}
                        className="px-2.5 py-1 text-[11px] rounded-md bg-white dark:bg-[#15221F] border border-[#153C35]/14 dark:border-white/14 text-[#202522]/85 dark:text-[#EEF1ED]/85 hover:border-[#D98254] hover:text-[#153C35] dark:hover:text-[#D8C7A7] transition-colors cursor-pointer"
                      >
                        + {item}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* @dnd-kit Sortable Day & Activity Cards */}
              <SortableItineraryBuilder
                days={itineraryDays}
                onChangeDays={setItineraryDays}
                onMoveDay={handleMoveDay}
                onRemoveDay={handleRemoveDay}
                onUpdateDay={handleUpdateDay}
                onAddActivity={handleAddActivity}
                onRemoveActivity={handleRemoveActivity}
                onUpdateActivity={handleUpdateActivity}
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleAddDay}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#153C35] dark:text-[#D8C7A7] border border-dashed border-[#153C35]/30 dark:border-white/25 rounded-lg hover:border-[#D98254] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Custom Day</span>
                </button>
                <p className="text-[11px] text-[#202522]/60 dark:text-[#EEF1ED]/60 italic">
                  Generated itineraries are suggestions only; schedules and room availability
                  require confirmation.
                </p>
              </div>
            </section>

            {/* STEP 6: Contact, Accessibility & Submit */}
            <section
              id="step-contact"
              className="scroll-mt-40 bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-2xl p-6 sm:p-8 space-y-5"
            >
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#D98254]">Step 6 of 6</p>
                <h2 className="text-2xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                  Contact Details &amp; Enquiry Submission
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="tp-name"
                    className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]"
                  >
                    Full Name *
                  </label>
                  <input
                    id="tp-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                  />
                  {errors.fullName && (
                    <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5]">{errors.fullName}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="tp-email"
                    className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]"
                  >
                    Email Address *
                  </label>
                  <input
                    id="tp-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                  />
                  {errors.email && (
                    <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5]">{errors.email}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="tp-phone"
                    className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]"
                  >
                    Mobile Number *
                  </label>
                  <input
                    id="tp-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                  />
                  {errors.phone && (
                    <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5]">{errors.phone}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="tp-country"
                    className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]"
                  >
                    Country of Residence
                  </label>
                  <input
                    id="tp-country"
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="tp-access"
                  className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]"
                >
                  Accessibility or voluntary mobility/medical notes (optional)
                </label>
                <input
                  id="tp-access"
                  type="text"
                  value={accessibilityNotes}
                  onChange={(e) => setAccessibilityNotes(e.target.value)}
                  placeholder="e.g. Ground-floor room preference, step-free access, slower altitude pace"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="tp-notes"
                  className="text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]"
                >
                  Additional requests or comments
                </label>
                <textarea
                  id="tp-notes"
                  rows={3}
                  value={additionalRequirements}
                  onChange={(e) => setAdditionalRequirements(e.target.value)}
                  placeholder="Share celebration notes, preferred flight timings, or photography spots..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
                />
              </div>

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#153C35]/10 dark:border-white/10">
                <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65 max-w-md">
                  Frontend demonstration form: enquiries are stored locally in your browser (not
                  sent to a live booking supplier) and never charge a payment.
                </p>
                <button
                  type="submit"
                  className="px-7 py-3.5 text-sm font-medium text-white bg-[#D98254] rounded-lg hover:bg-[#C57044] transition-colors whitespace-nowrap cursor-pointer"
                >
                  Submit Travel Enquiry ({progressPercent}% Complete)
                </button>
              </div>
            </section>
          </form>

          {/* Live Sticky Trip Summary Sidebar */}
          <aside className="lg:col-span-4 lg:sticky lg:top-44 space-y-5">
            <div className="bg-white dark:bg-[#15221F] border border-[#153C35]/15 dark:border-white/12 rounded-2xl overflow-hidden shadow-sm">
              {primaryDestObj && (
                <div className="relative h-40 w-full overflow-hidden bg-[#153C35]">
                  <ResilientImage
                    src={primaryDestObj.image}
                    alt={primaryDestObj.imageAlt}
                    fallbackTitle={primaryDestObj.name}
                    className="w-full h-full object-cover"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-[#0F2C27]/90 via-[#0F2C27]/35 to-transparent"
                    aria-hidden="true"
                  />
                  <div className="absolute bottom-3 left-4 right-4 text-white">
                    <p className="text-[11px] text-[#D8C7A7]">
                      {primaryEnrichment?.discoveryStatus ?? primaryDestObj.region} · Live Trip
                      Summary
                    </p>
                    <h3 className="font-display text-lg font-semibold leading-snug truncate">
                      {allSelectedDestinations.join(' + ')}
                    </h3>
                  </div>
                </div>
              )}

              <div className="p-5 space-y-4">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2.5 rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715]">
                    <p className="font-display text-lg font-semibold text-[#153C35] dark:text-[#D8C7A7] tabular-nums">
                      {itineraryDays.length}
                    </p>
                    <p className="text-[10px] text-[#202522]/60 dark:text-[#EEF1ED]/60">Days</p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715]">
                    <p className="font-display text-lg font-semibold text-[#153C35] dark:text-[#D8C7A7] tabular-nums">
                      {totalTravellers}
                    </p>
                    <p className="text-[10px] text-[#202522]/60 dark:text-[#EEF1ED]/60">
                      Traveller{totalTravellers === 1 ? '' : 's'}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715]">
                    <p className="font-display text-lg font-semibold text-[#D98254] tabular-nums">
                      {totalActivities}
                    </p>
                    <p className="text-[10px] text-[#202522]/60 dark:text-[#EEF1ED]/60">
                      Activities
                    </p>
                  </div>
                </div>

                <dl className="space-y-3 text-xs border-y border-[#153C35]/10 dark:border-white/10 py-4">
                  <div className="flex items-start gap-2.5">
                    <MapPin
                      className="w-3.5 h-3.5 text-[#D98254] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <dt className="text-[#202522]/55 dark:text-[#EEF1ED]/55">Route</dt>
                      <dd className="font-medium text-[#202522] dark:text-[#EEF1ED] break-words">
                        {startingLocation.trim() ? `${startingLocation.trim()} → ` : ''}
                        {allSelectedDestinations.join(' → ')}
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Calendar
                      className="w-3.5 h-3.5 text-[#D98254] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="text-[#202522]/55 dark:text-[#EEF1ED]/55">Dates</dt>
                      <dd className="font-medium text-[#202522] dark:text-[#EEF1ED]">
                        {departureDate ? `${departureDate}` : 'Flexible start'}
                        {returnDate ? ` → ${returnDate}` : ''}
                        {flexibleDates === 'Yes' ? ' (Flexible)' : ''}
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Users
                      className="w-3.5 h-3.5 text-[#D98254] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="text-[#202522]/55 dark:text-[#EEF1ED]/55">Profile</dt>
                      <dd className="font-medium text-[#202522] dark:text-[#EEF1ED]">
                        {travellerType} · {adults}A
                        {children > 0 ? ` / ${children}C` : ''}
                        {seniors > 0 ? ` / ${seniors}S` : ''}
                      </dd>
                    </div>
                  </div>
                  <div>
                    <dt className="text-[#202522]/55 dark:text-[#EEF1ED]/55">Transport</dt>
                    <dd className="font-medium text-[#202522] dark:text-[#EEF1ED] mt-0.5">
                      {transportModes.length > 0 ? transportModes.join(', ') : 'Not selected'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#202522]/55 dark:text-[#EEF1ED]/55">Stay &amp; Dining</dt>
                    <dd className="font-medium text-[#202522] dark:text-[#EEF1ED] mt-0.5">
                      {accommodation} · {mealPlan}
                    </dd>
                    <dd className="text-[11px] text-[#202522]/65 dark:text-[#EEF1ED]/65 mt-0.5">
                      Diet: {foodPreferences.join(', ') || 'Flexible'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#202522]/55 dark:text-[#EEF1ED]/55">
                      Indicative Budget Tier
                    </dt>
                    <dd className="font-medium text-[#153C35] dark:text-[#D8C7A7] mt-0.5">
                      {customBudgetAmount
                        ? `${budget} · ${currency} ${customBudgetAmount}`
                        : `${budget} · ${currency}`}
                    </dd>
                    {primaryDestObj && (
                      <dd className="text-[11px] text-[#202522]/60 dark:text-[#EEF1ED]/60 mt-0.5">
                        Ref: {primaryDestObj.approximateBudget}
                      </dd>
                    )}
                  </div>
                </dl>

                {/* Day snapshot preview */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                    Itinerary Snapshot
                  </p>
                  <ol className="space-y-1 max-h-40 overflow-y-auto pr-1 text-[11px] text-[#202522]/80 dark:text-[#EEF1ED]/80">
                    {itineraryDays.map((d) => (
                      <li key={d.id} className="flex items-start justify-between gap-2">
                        <span className="truncate">
                          <strong className="text-[#153C35] dark:text-[#D8C7A7]">
                            D{d.dayNumber}:
                          </strong>{' '}
                          {d.title}
                        </span>
                        <span className="shrink-0 text-[#202522]/50 dark:text-[#EEF1ED]/50 tabular-nums">
                          {d.activities.length}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Quick Summary Actions */}
                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    onClick={handleSaveItinerary}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-[#153C35] rounded-lg hover:bg-[#0F2C27] cursor-pointer transition-colors"
                  >
                    <BookmarkCheck className="w-4 h-4 text-[#D98254]" aria-hidden="true" />
                    <span>{itinerarySavedToast ? 'Saved to Saved Trips!' : 'Save Draft Itinerary'}</span>
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopySummary()}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#153C35] dark:text-[#D8C7A7] bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/15 dark:border-white/15 rounded-lg hover:border-[#D98254] cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{copiedSummaryToast ? 'Copied!' : 'Copy'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#153C35] dark:text-[#D8C7A7] bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/15 dark:border-white/15 rounded-lg hover:border-[#D98254] cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Print</span>
                    </button>
                  </div>
                </div>

                <p className="text-[10px] text-[#202522]/55 dark:text-[#EEF1ED]/55 leading-relaxed">
                  Illustrative draft summary. Live transport, permits, and stay availability require
                  confirmation.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
