import { useMemo, useState } from 'react';
import { ArrowRight, Heart, RotateCcw, Search } from 'lucide-react';
import {
  getTravelScope,
  TRAVEL_STYLES,
  UPCOMING_DESTINATIONS,
  type TravelScope,
} from '../data/destinations';
import {
  getDestinationEnrichment,
  INDIAN_REGIONS,
  INTERNATIONAL_REGIONS,
} from '../data/hiddenGemsAndRoutes';
import { useStore } from '../context/StoreContext';
import { ComfortTier, Destination, DiscoveryStatus } from '../types/roamora';
import { ResilientImage } from '../components/ResilientImage';

interface DestinationsPageProps {
  initialStyleFilter?: string;
  favourites: string[];
  onToggleFavourite: (id: string) => void;
  onSelectDestination: (id: string) => void;
  onClearInitialStyle: () => void;
}

export function DestinationsPage({
  initialStyleFilter = 'All',
  favourites,
  onToggleFavourite,
  onSelectDestination,
  onClearInitialStyle,
}: DestinationsPageProps) {
  const { allDestinations } = useStore();
  const [scope, setScope] = useState<'All' | TravelScope>('All');
  const [subRegion, setSubRegion] = useState('All Regions');
  const [discoveryStatus, setDiscoveryStatus] = useState<'All' | DiscoveryStatus>('All');
  const [stateOrCountry, setStateOrCountry] = useState('All');
  const [category, setCategory] = useState(initialStyleFilter || 'All');
  const [budget, setBudget] = useState('All');
  const [duration, setDuration] = useState('All');
  const [tier, setTier] = useState<'All' | ComfortTier>('All');
  const [season, setSeason] = useState('All');
  const [keyword, setKeyword] = useState('');

  const scopeCounts = useMemo(() => {
    let local = 0;
    let national = 0;
    let international = 0;
    for (const d of allDestinations) {
      const s = getTravelScope(d.id, d.region, d.travelScopeOverride);
      if (s === 'Local') local += 1;
      else if (s === 'National') national += 1;
      else international += 1;
    }
    return { all: allDestinations.length, local, national, international };
  }, [allDestinations]);

  const locationOptions = useMemo(
    () => Array.from(new Set(allDestinations.map((d) => d.stateOrCountry))).sort(),
    [allDestinations],
  );

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return allDestinations.filter((dest) => {
      const enr = getDestinationEnrichment(dest.id);
      const destScope = getTravelScope(dest.id, dest.region, dest.travelScopeOverride);
      const statusLabel = dest.discoveryStatusOverride ?? enr?.discoveryStatus ?? 'Curated';
      if (scope !== 'All' && destScope !== scope) return false;
      if (subRegion !== 'All Regions' && enr?.subRegion !== subRegion) return false;
      if (discoveryStatus !== 'All' && statusLabel !== discoveryStatus) return false;
      if (stateOrCountry !== 'All' && dest.stateOrCountry !== stateOrCountry) return false;
      if (category !== 'All' && !dest.categories.includes(category)) return false;
      if (budget !== 'All' && dest.budgetTier !== budget) return false;
      if (duration !== 'All' && dest.durationCategory !== duration) return false;
      if (tier !== 'All' && !dest.availableTiers.includes(tier)) return false;
      if (season !== 'All' && !dest.seasonTags.includes(season)) return false;
      if (
        q &&
        !(
          dest.name.toLowerCase().includes(q) ||
          dest.stateOrCountry.toLowerCase().includes(q) ||
          dest.theme.toLowerCase().includes(q) ||
          dest.shortDescription.toLowerCase().includes(q) ||
          destScope.toLowerCase().includes(q) ||
          (enr?.discoveryCategory.toLowerCase().includes(q) ?? false) ||
          (enr?.subRegion.toLowerCase().includes(q) ?? false)
        )
      ) {
        return false;
      }
      return true;
    });
  }, [allDestinations, scope, subRegion, discoveryStatus, stateOrCountry, category, budget, duration, tier, season, keyword]);

  const localList = filtered.filter((d) => getTravelScope(d.id, d.region, d.travelScopeOverride) === 'Local');
  const nationalList = filtered.filter((d) => getTravelScope(d.id, d.region, d.travelScopeOverride) === 'National');
  const internationalList = filtered.filter((d) => getTravelScope(d.id, d.region, d.travelScopeOverride) === 'International');

  const hasFilters =
    scope !== 'All' ||
    subRegion !== 'All Regions' ||
    discoveryStatus !== 'All' ||
    stateOrCountry !== 'All' ||
    category !== 'All' ||
    budget !== 'All' ||
    duration !== 'All' ||
    tier !== 'All' ||
    season !== 'All' ||
    keyword.trim().length > 0;

  const resetFilters = () => {
    setScope('All');
    setSubRegion('All Regions');
    setDiscoveryStatus('All');
    setStateOrCountry('All');
    setCategory('All');
    setBudget('All');
    setDuration('All');
    setTier('All');
    setSeason('All');
    setKeyword('');
    onClearInitialStyle();
  };

  const renderCard = (dest: Destination) => {
    const enr = getDestinationEnrichment(dest.id);
    const saved = favourites.includes(dest.id);
    return (
      <article
        key={dest.id}
        className="group flex flex-col bg-white dark:bg-[#15221F] border border-[#153C35]/10 dark:border-white/10 rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#D8C7A7]/25 dark:bg-[#D8C7A7]/12">
          <ResilientImage
            src={dest.image}
            alt={dest.imageAlt}
            fallbackTitle={dest.name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
          <button
            type="button"
            onClick={() => onToggleFavourite(dest.id)}
            aria-label={saved ? `Remove ${dest.name} from favourites` : `Save ${dest.name} to favourites`}
            className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/92 dark:bg-[#0E1715]/90 border border-[#153C35]/15 dark:border-white/20 inline-flex items-center justify-center cursor-pointer hover:scale-105 transition-transform"
          >
            <Heart
              className={`w-4 h-4 ${
                saved ? 'fill-[#D98254] text-[#D98254]' : 'text-[#153C35] dark:text-[#D8C7A7]'
              }`}
            />
          </button>
        </div>
        <div className="flex flex-col flex-1 justify-between p-6 space-y-4">
          <div className="space-y-2">
            <p className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60">
              {getTravelScope(dest.id, dest.region, dest.travelScopeOverride)} ·{' '}
              {dest.discoveryStatusOverride ?? enr?.discoveryStatus ?? 'Curated'} ·{' '}
              {dest.suggestedDuration}
            </p>
            <h3 className="text-2xl font-semibold text-[#153C35] dark:text-[#D8C7A7] group-hover:text-[#D98254] transition-colors">
              {dest.name}
            </h3>
            <p className="text-xs font-medium text-[#D98254]">
              {dest.stateOrCountry} · {enr?.discoveryCategory ?? dest.theme}
            </p>
            <p className="text-sm text-[#202522]/75 dark:text-[#EEF1ED]/75 leading-relaxed">
              {dest.shortDescription}
            </p>
            {enr && (
              <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65 pt-1 leading-relaxed">
                <strong className="text-[#153C35] dark:text-[#D8C7A7]">Why special:</strong>{' '}
                {enr.whySpecial}
              </p>
            )}
          </div>

          <div className="pt-4 border-t border-[#153C35]/10 dark:border-white/10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#202522]/60 dark:text-[#EEF1ED]/60">
              <span>Access: {enr?.accessibilityLevel ?? 'Moderate'}</span>
              <span>Adventure: {enr?.adventureLevel ?? 'Moderate'}</span>
              <span>{dest.budgetTier}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60 truncate">
                Best: {dest.bestTimeToVisit}
              </span>
              <button
                type="button"
                onClick={() => onSelectDestination(dest.id)}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#153C35] dark:text-[#D8C7A7] hover:text-[#D98254] whitespace-nowrap cursor-pointer shrink-0"
              >
                <span>Discover More</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </article>
    );
  };

  const subRegionChoices =
    scope === 'Local'
      ? (['All Regions', 'South India'] as readonly string[])
      : scope === 'National'
        ? INDIAN_REGIONS.filter((r) => r !== 'South India')
        : scope === 'International'
          ? INTERNATIONAL_REGIONS
          : ([...INDIAN_REGIONS, ...INTERNATIONAL_REGIONS.slice(1)] as readonly string[]);

  return (
    <div className="pb-24">
      <section className="bg-[#153C35] dark:bg-[#091210] text-[#F7F5EF] py-16 sm:py-24 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-4">
          <p className="text-sm text-[#D8C7A7]">
            Hidden Gems Discovery Directory · {allDestinations.length} Destinations
          </p>
          <h1 className="text-4xl sm:text-5xl font-semibold text-white">
            Local, National &amp; International Escapes.
          </h1>
          <p className="text-base sm:text-lg text-[#F7F5EF]/80 max-w-2xl leading-relaxed">
            Explore {scopeCounts.local} local South India getaways, {scopeCounts.national} national
            Indian journeys, and {scopeCounts.international} international destinations—each with a
            unique photograph, regional food guide, and honest discovery classification.
          </p>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 -mt-8">
        <div className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F7F5EF] dark:bg-[#0E1715] rounded-lg border border-[#153C35]/10 dark:border-white/10">
                {[
                  { id: 'All' as const, label: `All (${scopeCounts.all})` },
                  { id: 'Local' as const, label: `Local (${scopeCounts.local})` },
                  { id: 'National' as const, label: `National (${scopeCounts.national})` },
                  { id: 'International' as const, label: `International (${scopeCounts.international})` },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setScope(item.id);
                      setSubRegion('All Regions');
                    }}
                    className={`px-3 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                      scope === item.id
                        ? 'bg-[#153C35] text-white'
                        : 'text-[#202522]/75 dark:text-[#EEF1ED]/75 hover:text-[#153C35] dark:hover:text-[#F7F5EF]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="inline-flex items-center gap-1 p-1 bg-[#F7F5EF] dark:bg-[#0E1715] rounded-lg border border-[#153C35]/10 dark:border-white/10">
                {(['All', 'Lesser-Known', 'Offbeat', 'Established'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setDiscoveryStatus(st)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      discoveryStatus === st
                        ? 'bg-[#D98254] text-white'
                        : 'text-[#202522]/75 dark:text-[#EEF1ED]/75'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative flex-1 max-w-sm">
              <Search
                className="w-4 h-4 text-[#202522]/45 dark:text-[#EEF1ED]/45 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Search destination, region, category..."
                aria-label="Filter destinations by keyword"
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/15 dark:border-white/14 rounded-lg text-[#202522] dark:text-[#EEF1ED] placeholder:text-[#202522]/45 dark:placeholder:text-[#EEF1ED]/45 focus:bg-white dark:focus:bg-[#15221F] focus:border-[#153C35]"
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {subRegionChoices.map((sr) => (
              <button
                key={sr}
                type="button"
                onClick={() => setSubRegion(sr)}
                className={`px-3 py-1 text-xs rounded-md border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  subRegion === sr
                    ? 'bg-[#153C35] text-white border-[#153C35]'
                    : 'bg-[#F7F5EF] dark:bg-[#0E1715] text-[#202522]/75 dark:text-[#EEF1ED]/75 border-[#153C35]/12 dark:border-white/12 hover:border-[#D98254]'
                }`}
              >
                {sr}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <select
              aria-label="Country or state"
              value={stateOrCountry}
              onChange={(e) => setStateOrCountry(e.target.value)}
              className="px-3 py-2 text-xs sm:text-sm bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/15 dark:border-white/14 rounded-lg text-[#202522] dark:text-[#EEF1ED]"
            >
              <option value="All">All States / Countries</option>
              {locationOptions.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>

            <select
              aria-label="Travel category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-2 text-xs sm:text-sm bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/15 dark:border-white/14 rounded-lg text-[#202522] dark:text-[#EEF1ED]"
            >
              <option value="All">All Travel Styles</option>
              {TRAVEL_STYLES.map((s) => (
                <option key={s.name} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Budget range"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              className="px-3 py-2 text-xs sm:text-sm bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/15 dark:border-white/14 rounded-lg text-[#202522] dark:text-[#EEF1ED]"
            >
              <option value="All">All Budgets</option>
              <option value="Under ₹10,000">Under ₹10,000</option>
              <option value="₹10,000 – ₹25,000">₹10,000 – ₹25,000</option>
              <option value="₹25,000+">₹25,000+</option>
            </select>

            <select
              aria-label="Duration"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="px-3 py-2 text-xs sm:text-sm bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/15 dark:border-white/14 rounded-lg text-[#202522] dark:text-[#EEF1ED]"
            >
              <option value="All">All Durations</option>
              <option value="1–2 Days">1–2 Days</option>
              <option value="3–4 Days">3–4 Days</option>
              <option value="5+ Days">5+ Days</option>
            </select>

            <select
              aria-label="Accommodation preference"
              value={tier}
              onChange={(e) => setTier(e.target.value as 'All' | ComfortTier)}
              className="px-3 py-2 text-xs sm:text-sm bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/15 dark:border-white/14 rounded-lg text-[#202522] dark:text-[#EEF1ED]"
            >
              <option value="All">All Stay Tiers</option>
              <option value="3-star-style">3-star-style</option>
              <option value="4-star-style">4-star-style</option>
              <option value="5-star-style">5-star-style</option>
            </select>

            <select
              aria-label="Travel season"
              value={season}
              onChange={(e) => setSeason(e.target.value)}
              className="px-3 py-2 text-xs sm:text-sm bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/15 dark:border-white/14 rounded-lg text-[#202522] dark:text-[#EEF1ED]"
            >
              <option value="All">All Seasons</option>
              <option value="Winter">Winter</option>
              <option value="Spring">Spring</option>
              <option value="Summer">Summer</option>
              <option value="Monsoon">Monsoon</option>
              <option value="Post-Monsoon">Post-Monsoon</option>
            </select>
          </div>

          <div className="flex items-center justify-between gap-4 text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65 pt-1">
            <p className="tabular-nums">
              Showing {filtered.length} of {allDestinations.length} detailed destinations
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 font-medium text-[#153C35] dark:text-[#D8C7A7] hover:text-[#D98254] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset filters</span>
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-14 space-y-20">
        {filtered.length === 0 && (
          <div className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-xl p-12 text-center space-y-4">
            <h2 className="text-2xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">No matching destinations</h2>
            <p className="text-sm text-[#202522]/70 dark:text-[#EEF1ED]/70 max-w-md mx-auto">
              Try relaxing one or more filter selections to see more domestic and international
              guides.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#153C35] rounded-lg hover:bg-[#0F2C27] cursor-pointer"
            >
              Show All Destinations
            </button>
          </div>
        )}

        {localList.length > 0 && (
          <section className="space-y-8">
            <div className="flex items-baseline justify-between gap-4 border-b border-[#153C35]/12 dark:border-white/12 pb-4">
              <div>
                <p className="text-xs font-medium text-[#D98254]">Local &amp; Regional</p>
                <h2 className="text-3xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                  South India &amp; Nearby Escapes
                </h2>
              </div>
              <span className="text-sm text-[#202522]/60 dark:text-[#EEF1ED]/60 tabular-nums">
                {localList.length} {localList.length === 1 ? 'destination' : 'destinations'}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {localList.map(renderCard)}
            </div>
          </section>
        )}

        {nationalList.length > 0 && (
          <section className="space-y-8">
            <div className="flex items-baseline justify-between gap-4 border-b border-[#153C35]/12 dark:border-white/12 pb-4">
              <div>
                <p className="text-xs font-medium text-[#D98254]">National</p>
                <h2 className="text-3xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                  Across India
                </h2>
              </div>
              <span className="text-sm text-[#202522]/60 dark:text-[#EEF1ED]/60 tabular-nums">
                {nationalList.length} {nationalList.length === 1 ? 'destination' : 'destinations'}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {nationalList.map(renderCard)}
            </div>
          </section>
        )}

        {internationalList.length > 0 && (
          <section className="space-y-8">
            <div className="flex items-baseline justify-between gap-4 border-b border-[#153C35]/12 dark:border-white/12 pb-4">
              <div>
                <p className="text-xs font-medium text-[#D98254]">International</p>
                <h2 className="text-3xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                  International Travel
                </h2>
              </div>
              <span className="text-sm text-[#202522]/60 dark:text-[#EEF1ED]/60 tabular-nums">
                {internationalList.length}{' '}
                {internationalList.length === 1 ? 'destination' : 'destinations'}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {internationalList.map(renderCard)}
            </div>
          </section>
        )}

        {/* Upcoming International Destinations (plain text) */}
        <section className="pt-6 border-t border-[#153C35]/12 dark:border-white/12 space-y-2">
          <h2 className="text-xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
            Upcoming International Countries
          </h2>
          <p className="text-sm text-[#202522]/75 dark:text-[#EEF1ED]/75 leading-relaxed">
            Coming soon:{' '}
            <span className="font-medium text-[#153C35] dark:text-[#F7F5EF]">
              {UPCOMING_DESTINATIONS.map((item) => item.name).join(', ')}
            </span>
            . Detailed guides and packages will be published once verified local partner information
            is added.
          </p>
        </section>
      </div>
    </div>
  );
}
