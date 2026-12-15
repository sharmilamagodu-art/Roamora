import { FormEvent, useState } from 'react';
import { ArrowRight, ArrowUpRight, CheckCircle2, ShoppingBag } from 'lucide-react';
import { ROAMORA_IMAGES, TRAVEL_STYLES } from '../data/destinations';
import {
  JOURNAL_ARTICLES,
  STAY_CATEGORIES_HOME,
  WHY_CHOOSE_ROAMORA,
} from '../data/content';
import { FEATURED_DISCOVERY_CATEGORIES } from '../data/hiddenGemsAndRoutes';
import {
  FRIDAY_DEPARTURES,
  calculatePackagePrice,
  getPackageBasePriceInr,
} from '../data/bookingEngine';
import { generateBusSeatLabels, getPackageRouteMeta } from '../data/busAndStops';
import { useStore } from '../context/StoreContext';
import { ComfortTier, PageRoute, TravelPackage } from '../types/roamora';
import { ResilientImage } from '../components/ResilientImage';

interface HomePageProps {
  onNavigate: (page: PageRoute) => void;
  onSelectDestination: (id: string) => void;
  onFilterByStyle: (style: string) => void;
  onSelectPackage: (pkg: TravelPackage) => void;
  onEnquirePackage: (pkg: TravelPackage) => void;
  onFilterStayTier: (tier: ComfortTier) => void;
  onSelectArticle: (id: string) => void;
}

const FEATURED_DEST_IDS = [
  'coorg',
  'gokarna',
  'munnar',
  'manali',
  'goa',
  'bali-sidemen',
  'fulidhoo-maldives',
  'ha-giang',
];

const FEATURED_DISHES = [
  {
    name: 'Akki Rotti & Coorg Coffee',
    origin: 'Coorg, Karnataka',
    diet: 'Vegetarian',
    description: 'Warm rice-flour flatbreads paired with freshly brewed Arabica filter coffee from Kodagu estates.',
  },
  {
    name: 'Puttu, Appam & Stew',
    origin: 'Munnar & Kolukkumalai, Kerala',
    diet: 'Both Available',
    description: 'Steamed coconut-rice cylinders and lacy fermented hoppers served with fragrant highland curries.',
  },
  {
    name: 'Goan Fish Curry & Sol Kadhi',
    origin: 'Goa & Gokarna Coast',
    diet: 'Non-Vegetarian / Veg options',
    description: 'Coastal tamarind-coconut gravies balanced with cooling pink kokum and steamed boiled rice.',
  },
  {
    name: 'Nasi Campur & Mas Huni',
    origin: 'Bali & Fulidhoo, Maldives',
    diet: 'Both Available',
    description: 'Spiced island plates featuring Indonesian tempeh and sambal or Maldivian tuna and warm roshi.',
  },
];

const HOW_IT_WORKS = [
  {
    step: '01.',
    title: 'Discover your destination',
    description:
      'Browse detailed local, national, and international guides with seasonal notes, attractions, and local dishes.',
  },
  {
    step: '02.',
    title: 'Choose your package and stay preference',
    description: 'Compare illustrative itineraries and realistic 3-star, 4-star, or 5-star-style accommodation concepts.',
  },
  {
    step: '03.',
    title: 'Customise your travel and meal requirements',
    description: 'Select flexible dates, room arrangements, meal plans, and vegetarian, vegan, or Jain preferences.',
  },
  {
    step: '04.',
    title: 'Submit your enquiry',
    description: 'Send your custom travel brief for tailored review. Submitting an enquiry never locks in a paid booking.',
  },
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function HomePage({
  onNavigate,
  onSelectDestination,
  onFilterByStyle,
  onSelectPackage,
  onEnquirePackage,
  onFilterStayTier,
  onSelectArticle,
}: HomePageProps) {
  const {
    addToCart,
    getSeatsLeft,
    getDepartureCapacity,
    getOccupiedSeatNumbers,
    allDestinations,
    allPackages,
    addNewsletterEmail,
    siteSettings,
    isAdmin,
    formatPrice,
  } = useStore();
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterError, setNewsletterError] = useState('');
  const [newsletterDone, setNewsletterDone] = useState(false);

  const howItWorks = HOW_IT_WORKS.map((item, idx) =>
    idx === 0
      ? {
          ...item,
          description: `Browse ${allDestinations.length} detailed local, national, and international guides with seasonal notes, attractions, and local dishes.`,
        }
      : item,
  );

  const handleQuickAddHome = (pkg: TravelPackage) => {
    if (isAdmin) return;
    const dest = allDestinations.find((d) => d.id === pkg.destinationId);
    const tier: ComfortTier = dest?.availableTiers.includes('3-star-style')
      ? '3-star-style'
      : dest?.availableTiers[0] ?? pkg.comfortTier;
    const hotelOption =
      dest?.accommodationSummary.find((a) => a.tier === tier)?.options[0] ??
      `Standard ${tier.replace('-style', '')} Stay`;
    const firstDate =
      FRIDAY_DEPARTURES.find((d) => getSeatsLeft(pkg.id, d) >= 2) ??
      FRIDAY_DEPARTURES.find((d) => getSeatsLeft(pkg.id, d) >= 1) ??
      FRIDAY_DEPARTURES[0];
    const left = getSeatsLeft(pkg.id, firstDate);
    if (left <= 0) {
      onSelectPackage(pkg);
      return;
    }
    const adults = left >= 2 ? 2 : 1;
    const cap = getDepartureCapacity(pkg.id, firstDate);
    const occupied = new Set(getOccupiedSeatNumbers(pkg.id, firstDate));
    const availableSeats = generateBusSeatLabels(cap).filter((lbl) => !occupied.has(lbl)).slice(0, adults);
    const routeMeta = getPackageRouteMeta(pkg, cap);
    const breakdown = calculatePackagePrice({
      pkg,
      nights: pkg.nights,
      adults,
      children: 0,
      infants: 0,
      hotelTier: tier,
      mealPlan: 'breakfast',
      addOns: [],
    });
    addToCart(
      {
        id: `cart_${pkg.id}_${firstDate}_${Date.now().toString(36)}`,
        packageId: pkg.id,
        packageTitle: pkg.title,
        destinationId: pkg.destinationId,
        destinationName: pkg.destinationName,
        stateOrCountry: pkg.stateOrCountry,
        region: pkg.region,
        image: pkg.image,
        departureDate: firstDate,
        nights: pkg.nights,
        days: pkg.nights + 1,
        durationLabel: `${pkg.nights + 1}D / ${pkg.nights}N`,
        adults,
        children: 0,
        infants: 0,
        hotelTier: tier,
        hotelOption,
        mealPlan: 'breakfast',
        foodPreference: 'Veg',
        allergies: '',
        addOns: [],
        pickupStop: routeMeta.pickupStops[0],
        dropStop: routeMeta.dropStops[0],
        selectedSeats: availableSeats,
        coachCode: routeMeta.coach.coachCode,
        coachType: routeMeta.coach.coachType,
        amenities: routeMeta.amenities,
        breakdown,
        addedAt: new Date().toISOString(),
      },
      true,
    );
  };

  const featuredIdsToUse =
    siteSettings.featuredDestinationIds && siteSettings.featuredDestinationIds.length > 0
      ? siteSettings.featuredDestinationIds
      : FEATURED_DEST_IDS;

  const featuredDestinations = featuredIdsToUse
    .map((id) => allDestinations.find((d) => d.id === id))
    .filter((d): d is NonNullable<typeof d> => Boolean(d));

  const featuredPackages = allPackages.filter((p) => p.featuredOnHome).slice(0, 6);
  const featuredArticles = JOURNAL_ARTICLES.slice(0, 3);

  const handleNewsletter = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleaned = newsletterEmail.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(cleaned)) {
      setNewsletterError('Please enter a valid email address.');
      return;
    }
    setNewsletterError('');
    addNewsletterEmail(cleaned);
    setNewsletterDone(true);
    setNewsletterEmail('');
  };

  return (
    <div>
      {siteSettings.announcementEnabled && siteSettings.announcementText.trim() && (
        <div className="bg-[#D98254] text-white px-5 py-2.5 text-center text-xs sm:text-sm font-medium">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-3">
            <span>{siteSettings.announcementText}</span>
            <button
              type="button"
              onClick={() => onNavigate('packages')}
              className="underline underline-offset-2 font-semibold hover:opacity-90 cursor-pointer"
            >
              Browse Packages
            </button>
          </div>
        </div>
      )}

      {/* Section 2: Cinematic Hero */}
      <section className="relative min-h-[78vh] sm:min-h-[84vh] flex items-end bg-[#153C35] overflow-hidden">
        <div className="absolute inset-0">
          <ResilientImage
            src={ROAMORA_IMAGES.heroMountains}
            alt="Misty emerald mountain valleys illuminated by golden sunrise light"
            fallbackTitle="ROAMORA"
            loading="eager"
            className="w-full h-full object-cover object-center"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#0F2C27]/90 via-[#153C35]/45 to-[#0F2C27]/25"
            aria-hidden="true"
          />
        </div>

        <div className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-8 pt-28 pb-16 sm:pb-24">
          <div className="max-w-3xl space-y-6">
            <p className="text-sm sm:text-base text-[#D8C7A7] tracking-wide">
              {siteSettings.heroEyebrow}
            </p>
            <h1 className="font-display text-[clamp(2.5rem,6vw,4.75rem)] font-bold leading-[1.03] tracking-tight text-white">
              {siteSettings.heroTitle}
            </h1>
            <p className="text-base sm:text-lg text-[#F7F5EF]/90 leading-relaxed max-w-xl">
              {siteSettings.heroSubtitle}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('destinations')}
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm sm:text-base font-medium text-white bg-[#D98254] rounded-lg hover:bg-[#C57044] transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>{siteSettings.heroCtaLabel || 'Discover Hidden Gems'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('plan')}
                className="px-6 py-3.5 text-sm sm:text-base font-medium text-white border border-white/40 bg-white/10 backdrop-blur-xs rounded-lg hover:bg-white/20 transition-colors whitespace-nowrap cursor-pointer"
              >
                Plan Your Journey
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Brand Introduction */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-20 sm:py-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-5 space-y-3">
            <p className="text-sm font-medium text-[#D98254]">About ROAMORA</p>
            <h2 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold leading-[1.12] text-[#153C35] dark:text-[#D8C7A7]">
              Travel Beyond the Ordinary.
            </h2>
          </div>
          <div className="lg:col-span-7 space-y-6">
            <p className="text-base sm:text-lg text-[#202522]/80 dark:text-[#EEF1ED]/80 leading-relaxed">
              ROAMORA brings destinations, accommodation, local experiences and personalised travel
              planning together in one place. Whether you are looking for a peaceful weekend escape
              or an international adventure, discover a journey that matches your interests.
            </p>
            <div className="pt-4 border-t border-[#153C35]/12 dark:border-white/12 grid grid-cols-3 gap-6">
              <div>
                <p className="font-display text-2xl sm:text-3xl font-semibold text-[#153C35] dark:text-[#D8C7A7] tabular-nums">
                  {allDestinations.length}
                </p>
                <p className="text-xs sm:text-sm text-[#202522]/70 dark:text-[#EEF1ED]/70 mt-1">
                  Local, national &amp; international guides
                </p>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl font-semibold text-[#153C35] dark:text-[#D8C7A7] tabular-nums">
                  {allPackages.length}
                </p>
                <p className="text-xs sm:text-sm text-[#202522]/70 dark:text-[#EEF1ED]/70 mt-1">
                  Sample travel packages &amp; templates
                </p>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl font-semibold text-[#153C35] dark:text-[#D8C7A7] tabular-nums">
                  3
                </p>
                <p className="text-xs sm:text-sm text-[#202522]/70 dark:text-[#EEF1ED]/70 mt-1">
                  Transparent stay comfort categories
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Featured Destinations */}
      <section className="bg-white dark:bg-[#15221F] border-y border-[#153C35]/10 dark:border-white/10 py-20 sm:py-28">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <p className="text-sm font-medium text-[#D98254]">Featured Destinations</p>
              <h2 className="text-3xl sm:text-4xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                Places worth travelling slowly for.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('destinations')}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#153C35] dark:text-[#D8C7A7] hover:text-[#D98254] hover:underline underline-offset-4 self-start md:self-auto whitespace-nowrap cursor-pointer"
            >
              <span>View All Destinations</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredDestinations.map((dest) => (
              <article
                key={dest.id}
                className="group flex flex-col bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/10 dark:border-white/10 rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#D8C7A7]/30 dark:bg-[#D8C7A7]/14">
                  <ResilientImage
                    src={dest.image}
                    alt={dest.imageAlt}
                    fallbackTitle={dest.name}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-col flex-1 justify-between p-5 space-y-4">
                  <div className="space-y-2">
                    <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65">
                      {dest.stateOrCountry} · {dest.categories[0]}
                    </p>
                    <h3 className="text-xl font-semibold text-[#153C35] dark:text-[#D8C7A7] group-hover:text-[#D98254] transition-colors">
                      {dest.name}
                    </h3>
                    <p className="text-sm text-[#202522]/75 dark:text-[#EEF1ED]/75 leading-relaxed line-clamp-2">
                      {dest.shortDescription}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectDestination(dest.id)}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#153C35] dark:text-[#D8C7A7] hover:text-[#D98254] pt-3 border-t border-[#153C35]/10 dark:border-white/10 cursor-pointer"
                  >
                    <span>Explore</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Section 5: Explore by Travel Style */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-20 sm:py-28 space-y-12">
        <div className="max-w-2xl space-y-3">
          <p className="text-sm font-medium text-[#D98254]">Explore by Travel Style</p>
          <h2 className="text-3xl sm:text-4xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
            Start with the feeling you are looking for.
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#153C35]/12 dark:border-white/12">
          {TRAVEL_STYLES.map((style, index) => (
            <button
              key={style.name}
              type="button"
              onClick={() => onFilterByStyle(style.name)}
              className="group text-left p-6 sm:p-7 bg-[#F7F5EF] dark:bg-[#0E1715] hover:bg-white dark:hover:bg-[#1C2F2B] border-r border-b border-[#153C35]/12 dark:border-white/12 transition-colors flex flex-col justify-between gap-4 cursor-pointer"
            >
              <div className="space-y-2">
                <p className="text-xs text-[#202522]/55 dark:text-[#EEF1ED]/55 tabular-nums">
                  {String(index + 1).padStart(2, '0')}.
                </p>
                <h3 className="text-lg sm:text-xl font-semibold text-[#153C35] dark:text-[#D8C7A7] group-hover:text-[#D98254] transition-colors">
                  {style.name}
                </h3>
                <p className="text-sm text-[#202522]/75 dark:text-[#EEF1ED]/75 leading-relaxed">{style.description}</p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]">
                <span>Browse matches</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Section 6: Featured Travel Packages */}
      <section className="bg-white dark:bg-[#15221F] border-y border-[#153C35]/10 dark:border-white/10 py-20 sm:py-28">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <p className="text-sm font-medium text-[#D98254]">Featured Travel Packages</p>
              <h2 className="text-3xl sm:text-4xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                Sample journeys with clear inclusions.
              </h2>
              <p className="text-sm text-[#202522]/70 dark:text-[#EEF1ED]/70">
                Displayed prices are illustrative academic demonstration figures per person—not live
                quotations or guaranteed bookings.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('packages')}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#153C35] dark:text-[#D8C7A7] hover:text-[#D98254] hover:underline underline-offset-4 self-start md:self-auto whitespace-nowrap cursor-pointer"
            >
              <span>View All {allPackages.length} Packages</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {featuredPackages.map((pkg) => (
              <article
                key={pkg.id}
                className="flex flex-col sm:flex-row bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/10 dark:border-white/10 rounded-xl overflow-hidden"
              >
                <div className="sm:w-2/5 aspect-[4/3] sm:aspect-auto overflow-hidden bg-[#D8C7A7]/30 dark:bg-[#D8C7A7]/14 shrink-0">
                  <ResilientImage
                    src={pkg.image}
                    alt={pkg.imageAlt}
                    fallbackTitle={pkg.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex flex-col flex-1 justify-between p-6 space-y-4">
                  <div className="space-y-2">
                    <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65">
                      {pkg.destinationName} · {pkg.duration}
                    </p>
                    <h3 className="text-xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">{pkg.title}</h3>
                    <p className="text-sm text-[#202522]/75 dark:text-[#EEF1ED]/75 leading-relaxed">{pkg.shortIntro}</p>
                    <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65 pt-1">
                      {pkg.stayLabel} · {pkg.mealPlan}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#153C35]/12 dark:border-white/12 space-y-2.5">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div>
                        <p className="text-[11px] text-[#202522]/55 dark:text-[#EEF1ED]/55">
                          Per adult · 3-star · B&amp;B
                        </p>
                        <p className="font-display text-2xl font-semibold text-[#153C35] dark:text-[#D8C7A7] tabular-nums">
                          {formatPrice(getPackageBasePriceInr(pkg))}
                        </p>
                      </div>
                      {isAdmin ? (
                        <button
                          type="button"
                          onClick={() => onSelectPackage(pkg)}
                          className="px-3.5 py-2 text-xs font-semibold text-[#153C35] dark:text-[#D8C7A7] border border-[#153C35]/25 dark:border-white/22 rounded-lg hover:border-[#D98254] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          View Only (Admin)
                        </button>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectPackage(pkg)}
                            className="px-3.5 py-2 text-xs font-semibold text-white bg-[#D98254] rounded-lg hover:bg-[#C57044] transition-colors whitespace-nowrap cursor-pointer"
                          >
                            Book Now
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickAddHome(pkg)}
                            className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-[#153C35] dark:text-[#D8C7A7] border border-[#153C35]/25 dark:border-white/22 rounded-lg hover:bg-white dark:hover:bg-[#1C2F2B] transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Add to Cart</span>
                          </button>
                        </div>
                      )}
                    </div>
                    {!isAdmin && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => onEnquirePackage(pkg)}
                          className="text-[11px] text-[#202522]/65 dark:text-[#EEF1ED]/65 hover:text-[#D98254] underline underline-offset-2 cursor-pointer"
                        >
                          Custom Trip Enquiry
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Section 7: Why Choose ROAMORA */}
      <section className="bg-[#153C35] text-[#F7F5EF] py-20 sm:py-28">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-4 space-y-4">
            <p className="text-sm font-medium text-[#D8C7A7]">Why Choose ROAMORA</p>
            <h2 className="text-3xl sm:text-4xl font-semibold text-white leading-tight">
              Honest travel planning, organised clearly.
            </h2>
            <p className="text-sm sm:text-base text-[#F7F5EF]/80 leading-relaxed">
              Every guide, comfort category, and enquiry option is structured so you can plan
              realistically without inflated promises.
            </p>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-8">
            {WHY_CHOOSE_ROAMORA.map((benefit) => (
              <div
                key={benefit.number}
                className="pt-5 border-t border-white/15 space-y-1.5"
              >
                <h3 className="font-sans text-base font-semibold text-white">
                  <span className="text-[#D8C7A7] tabular-nums mr-2 font-normal">
                    {benefit.number}
                  </span>
                  {benefit.title}
                </h3>
                <p className="text-sm text-[#F7F5EF]/75 leading-relaxed">{benefit.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 8: Stay Your Way */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-20 sm:py-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
          <div className="lg:col-span-5">
            <div className="aspect-[4/3] lg:aspect-auto lg:h-full w-full overflow-hidden rounded-xl border border-[#153C35]/10 dark:border-white/10 bg-[#D8C7A7]/30 dark:bg-[#D8C7A7]/14">
              <ResilientImage
                src={ROAMORA_IMAGES.boutiqueStay}
                alt="Warm teak hillside cottage suite opening onto a misty green forest"
                fallbackTitle="Stay Your Way"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-between space-y-8">
            <div className="space-y-3">
              <p className="text-sm font-medium text-[#D98254]">Stay Your Way</p>
              <h2 className="text-3xl sm:text-4xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                Accommodation matched to each landscape.
              </h2>
              <p className="text-base text-[#202522]/75 dark:text-[#EEF1ED]/75 leading-relaxed">
                From community homestays in Majuli to serene tea-estate villas in Munnar, ROAMORA
                only shows stay tiers that genuinely suit the destination.
              </p>
            </div>

            <div className="divide-y divide-[#153C35]/12 dark:divide-white/12 border-y border-[#153C35]/12 dark:border-white/12">
              {STAY_CATEGORIES_HOME.map((item) => (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => onFilterStayTier(item.tier)}
                  className="w-full py-3.5 flex items-baseline justify-between gap-4 text-left group cursor-pointer"
                >
                  <div>
                    <span className="text-sm sm:text-base font-medium text-[#153C35] dark:text-[#D8C7A7] group-hover:text-[#D98254] transition-colors">
                      {item.title}
                    </span>
                    <span className="hidden sm:inline text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60 ml-3">
                      {item.summary}
                    </span>
                  </div>
                  <span className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60 whitespace-nowrap shrink-0">
                    {item.tier}
                  </span>
                </button>
              ))}
            </div>

            <div>
              <button
                type="button"
                onClick={() => onNavigate('stay')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#153C35] rounded-lg hover:bg-[#0F2C27] transition-colors cursor-pointer"
              >
                <span>Compare Comfort Categories</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Section 9: Taste the Destination */}
      <section className="bg-white dark:bg-[#15221F] border-y border-[#153C35]/10 dark:border-white/10 py-20 sm:py-28">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between space-y-8 order-2 lg:order-1">
            <div className="space-y-3">
              <p className="text-sm font-medium text-[#D98254]">Taste the Destination</p>
              <h2 className="text-3xl sm:text-4xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                Regional dishes and flexible meal planning.
              </h2>
              <p className="text-base text-[#202522]/75 dark:text-[#EEF1ED]/75 leading-relaxed">
                Understand authentic local specialities before you travel, and choose Breakfast
                Only, Half Board, or Full Board alongside vegetarian, vegan, or Jain preferences.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {FEATURED_DISHES.map((dish) => (
                <div
                  key={dish.name}
                  className="p-5 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/10 dark:border-white/10 space-y-2"
                >
                  <p className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60">
                    {dish.origin} · {dish.diet}
                  </p>
                  <h3 className="text-lg font-semibold text-[#153C35] dark:text-[#D8C7A7]">{dish.name}</h3>
                  <p className="text-sm text-[#202522]/75 dark:text-[#EEF1ED]/75 leading-relaxed">{dish.description}</p>
                </div>
              ))}
            </div>

            <div>
              <button
                type="button"
                onClick={() => onNavigate('food')}
                className="inline-flex items-center gap-2 text-sm font-medium text-[#153C35] dark:text-[#D8C7A7] hover:text-[#D98254] hover:underline underline-offset-4 cursor-pointer"
              >
                <span>Explore Food &amp; Meal Plans</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 order-1 lg:order-2">
            <div className="aspect-[4/3] lg:aspect-auto lg:h-full w-full overflow-hidden rounded-xl border border-[#153C35]/10 dark:border-white/10 bg-[#D8C7A7]/30 dark:bg-[#D8C7A7]/14">
              <ResilientImage
                src={ROAMORA_IMAGES.regionalCuisine}
                alt="Traditional South Indian meal served on a banana leaf with appam, curries, and brass coffee tumbler"
                fallbackTitle="Regional Cuisine"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 10: How ROAMORA Works */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-20 sm:py-28 space-y-12">
        <div className="max-w-2xl space-y-3">
          <p className="text-sm font-medium text-[#D98254]">How ROAMORA Works</p>
          <h2 className="text-3xl sm:text-4xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
            From inspiration to enquiry in four steps.
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {howItWorks.map((item) => (
            <div key={item.step} className="pt-6 border-t border-[#153C35]/20 dark:border-white/18 space-y-2.5">
              <p className="font-display text-2xl font-semibold text-[#D98254] tabular-nums">
                {item.step}
              </p>
              <h3 className="text-lg font-semibold text-[#153C35] dark:text-[#D8C7A7]">{item.title}</h3>
              <p className="text-sm text-[#202522]/75 dark:text-[#EEF1ED]/75 leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 11: Travel Inspiration / Journal */}
      <section className="bg-white dark:bg-[#15221F] border-y border-[#153C35]/10 dark:border-white/10 py-20 sm:py-28">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <p className="text-sm font-medium text-[#D98254]">Travel Journal</p>
              <h2 className="text-3xl sm:text-4xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                Field notes, guides, and practical tips.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('journal')}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#153C35] dark:text-[#D8C7A7] hover:text-[#D98254] hover:underline underline-offset-4 self-start md:self-auto whitespace-nowrap cursor-pointer"
            >
              <span>Read All 8 Articles</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {featuredArticles.map((article) => (
              <article key={article.id} className="group flex flex-col space-y-4">
                <button
                  type="button"
                  onClick={() => onSelectArticle(article.id)}
                  className="text-left space-y-4 cursor-pointer"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-[#153C35]/10 dark:border-white/10 bg-[#F7F5EF] dark:bg-[#0E1715]">
                    <ResilientImage
                      src={article.image}
                      alt={article.imageAlt}
                      fallbackTitle={article.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60">
                      {article.category} · {article.readTime}
                    </p>
                    <h3 className="text-xl font-semibold text-[#153C35] dark:text-[#D8C7A7] group-hover:text-[#D98254] transition-colors">
                      {article.title}
                    </h3>
                    <p className="text-sm text-[#202522]/75 dark:text-[#EEF1ED]/75 leading-relaxed line-clamp-3">
                      {article.intro}
                    </p>
                  </div>
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Section 12: Newsletter */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-20">
        <div className="bg-[#D8C7A7]/30 dark:bg-[#D8C7A7]/14 border border-[#D8C7A7] rounded-2xl p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-xl space-y-2">
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
              Stay Inspired. Travel More.
            </h2>
            <p className="text-sm sm:text-base text-[#202522]/80 dark:text-[#EEF1ED]/80">
              Receive seasonal destination notes, regional cuisine highlights, and new journal
              guides when published.
            </p>
          </div>

          <div className="w-full lg:w-auto lg:min-w-[380px]">
            {newsletterDone ? (
              <p className="inline-flex items-center gap-2 text-sm font-medium text-[#153C35] dark:text-[#D8C7A7] bg-white dark:bg-[#15221F] px-4 py-3 rounded-lg border border-[#153C35]/15 dark:border-white/14">
                <CheckCircle2 className="w-4 h-4 text-[#D98254] shrink-0" aria-hidden="true" />
                <span>Thank you! Your email has been saved for this demo.</span>
              </p>
            ) : (
              <form onSubmit={handleNewsletter} noValidate className="space-y-2">
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <label htmlFor="home-newsletter-email" className="sr-only">
                    Email address
                  </label>
                  <input
                    id="home-newsletter-email"
                    type="email"
                    value={newsletterEmail}
                    onChange={(e) => {
                      setNewsletterEmail(e.target.value);
                      if (newsletterError) setNewsletterError('');
                    }}
                    placeholder="Enter your email address"
                    className="flex-1 px-4 py-3 text-sm bg-white dark:bg-[#15221F] border border-[#153C35]/20 dark:border-white/18 rounded-lg text-[#202522] dark:text-[#EEF1ED] placeholder:text-[#202522]/45 dark:placeholder:text-[#EEF1ED]/45 focus:border-[#153C35]"
                  />
                  <button
                    type="submit"
                    className="px-6 py-3 text-sm font-medium text-white bg-[#153C35] rounded-lg hover:bg-[#0F2C27] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Subscribe
                  </button>
                </div>
                {newsletterError && (
                  <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5]">{newsletterError}</p>
                )}
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Section 12.2: Featured Discovery Categories (10 hidden-gem themes) */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-16 sm:py-22 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="text-sm font-medium text-[#D98254]">Featured Discovery Categories</p>
            <h2 className="text-3xl sm:text-4xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
              Explore lesser-known landscapes by character.
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('destinations')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#153C35] dark:text-[#D8C7A7] hover:text-[#D98254] hover:underline underline-offset-4 cursor-pointer self-start md:self-auto"
          >
            <span>Open Hidden Gems Directory</span>
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {FEATURED_DISCOVERY_CATEGORIES.map((cat, idx) => (
            <button
              key={cat.name}
              type="button"
              onClick={() => onFilterByStyle(cat.filterStyle)}
              className="group text-left p-5 rounded-xl bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 hover:border-[#D98254] transition-colors flex flex-col justify-between gap-3 cursor-pointer"
            >
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-[#D98254] tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </p>
                <h3 className="text-base font-semibold text-[#153C35] dark:text-[#F7F5EF] group-hover:text-[#D98254] transition-colors">
                  {cat.name}
                </h3>
                <p className="text-xs text-[#202522]/70 dark:text-[#EEF1ED]/70 leading-relaxed">
                  {cat.description}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#153C35] dark:text-[#D8C7A7]">
                <span>Discover</span>
                <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Section 12.5: Interactive Planning Lab */}
      <section className="bg-white dark:bg-[#15221F] border-t border-[#153C35]/10 dark:border-white/10 py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-10">
          <div className="max-w-2xl space-y-3">
            <p className="text-sm font-medium text-[#D98254]">Interactive Planning Lab</p>
            <h2 className="text-3xl sm:text-4xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
              Route maps, Gemini AI, and 3D terrain.
            </h2>
            <p className="text-sm sm:text-base text-[#202522]/75 dark:text-[#EEF1ED]/75 leading-relaxed">
              Trace multi-modal air, rail, road, and ferry transfers, match destinations by photo or
              mood, practice real-time voice translation, or orbit our procedural 3D relief models.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/12 dark:border-white/12 flex flex-col justify-between gap-6">
              <div className="space-y-2.5">
                <p className="text-xs font-medium text-[#D98254]">Routes &amp; Transfers</p>
                <h3 className="text-xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                  Explore Map &amp; Route Planner
                </h3>
                <p className="text-sm text-[#202522]/75 dark:text-[#EEF1ED]/75 leading-relaxed">
                  Plot hidden gems alongside gateway airports, railway stations, bus hubs, and
                  river/ocean ferry terminals with step-by-step transfer guides.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('explore-map')}
                className="inline-flex items-center gap-2 self-start px-4 py-2.5 text-sm font-medium text-white bg-[#153C35] dark:bg-[#D98254] rounded-lg hover:bg-[#0F2C27] dark:hover:bg-[#C57044] transition-colors cursor-pointer"
              >
                <span>Open Explore Map</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/12 dark:border-white/12 flex flex-col justify-between gap-6">
              <div className="space-y-2.5">
                <p className="text-xs font-medium text-[#D98254]">AI Travel Studio</p>
                <h3 className="text-xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                  Smart Match, Translate &amp; Research
                </h3>
                <p className="text-sm text-[#202522]/75 dark:text-[#EEF1ED]/75 leading-relaxed">
                  Semantic photo-and-text destination matching, live speech-to-speech translation,
                  live Google Search &amp; Maps grounding, deep research, and photo-to-video.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('ai-studio')}
                className="inline-flex items-center gap-2 self-start px-4 py-2.5 text-sm font-medium text-[#153C35] dark:text-[#D8C7A7] border border-[#153C35]/25 dark:border-white/20 rounded-lg hover:bg-white dark:hover:bg-[#1C2F2B] transition-colors cursor-pointer"
              >
                <span>Open AI Studio</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/12 dark:border-white/12 flex flex-col justify-between gap-6">
              <div className="space-y-2.5">
                <p className="text-xs font-medium text-[#D98254]">Interactive WebGL</p>
                <h3 className="text-xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                  3D Relief Explorer
                </h3>
                <p className="text-sm text-[#202522]/75 dark:text-[#EEF1ED]/75 leading-relaxed">
                  Switch between Himalayan Valley, Tea Estate Hills, and Tropical Lagoon biomes with
                  Daylight, Golden Hour, and Night Sky lighting on our compass plinth.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('explore-3d')}
                className="inline-flex items-center gap-2 self-start px-4 py-2.5 text-sm font-medium text-[#153C35] dark:text-[#D8C7A7] border border-[#153C35]/25 dark:border-white/20 rounded-lg hover:bg-white dark:hover:bg-[#1C2F2B] transition-colors cursor-pointer"
              >
                <span>Launch 3D Explorer</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Section 13: Final Call to Action */}
      <section className="relative bg-[#0F2C27] dark:bg-[#091210] text-white overflow-hidden border-t border-transparent dark:border-white/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20 sm:py-28 text-center space-y-6">
          <p className="text-sm text-[#D8C7A7]">
            ROAMORA is where every destination becomes a possibility and every journey begins with
            inspiration.
          </p>
          <h2 className="text-3xl sm:text-5xl font-semibold text-white max-w-3xl mx-auto leading-tight">
            Your Next Chapter Starts Somewhere Beautiful.
          </h2>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => onNavigate('plan')}
              className="px-8 py-4 text-sm sm:text-base font-medium text-white bg-[#D98254] rounded-lg hover:bg-[#C57044] transition-colors whitespace-nowrap cursor-pointer"
            >
              Plan Your Journey
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
