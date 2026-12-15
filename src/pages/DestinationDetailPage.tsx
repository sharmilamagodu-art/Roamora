import { useState } from 'react';
import { AlertTriangle, ArrowLeft, ArrowUpRight, Check, Heart, Images, MapPin } from 'lucide-react';
import { ComfortTier, Destination, TravelPackage } from '../types/roamora';
import { useStore } from '../context/StoreContext';
import { getDestinationEnrichment } from '../data/hiddenGemsAndRoutes';
import {
  getAttractionImage,
  getDestinationGallery,
  getDishImage,
  getStayTierGallery,
} from '../data/visualMedia';
import { getPackageBasePriceInr } from '../data/bookingEngine';
import { ResilientImage } from '../components/ResilientImage';
import { RouteVisualiser } from '../components/RouteVisualiser';
import { StayTierGalleryModal } from '../components/StayTierGalleryModal';
import { PhotoGallery } from '../components/PhotoGallery';
import { WeatherForecastWidget } from '../components/WeatherForecastWidget';

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

interface DestinationDetailPageProps {
  destination: Destination;
  isFavourite: boolean;
  onToggleFavourite: (id: string) => void;
  onBack: () => void;
  onSelectDestination?: (id: string) => void;
  onSelectPackage: (pkg: TravelPackage) => void;
  onStartEnquiry: (destination: Destination) => void;
}

export function DestinationDetailPage({
  destination,
  isFavourite,
  onToggleFavourite,
  onBack,
  onSelectDestination,
  onSelectPackage,
  onStartEnquiry,
}: DestinationDetailPageProps) {
  const { allDestinations, allPackages, isAdmin, formatPrice, formatPriceText } = useStore();
  const [foodDietFilter, setFoodDietFilter] = useState<'All' | 'Vegetarian' | 'Non-Vegetarian'>('All');
  const [stayModalState, setStayModalState] = useState<{
    open: boolean;
    tier: ComfortTier;
    options: string[];
  }>({ open: false, tier: '3-star-style', options: [] });

  const relatedPackages = allPackages.filter(
    (pkg) => pkg.destinationId === destination.id,
  );
  const enrichment = getDestinationEnrichment(destination.id);
  const effectiveLat = enrichment?.lat ?? destination.coordinates?.lat;
  const effectiveLng = enrichment?.lng ?? destination.coordinates?.lng;

  const visibleFoods = destination.localFoods.filter((dish) => {
    if (foodDietFilter === 'All') return true;
    return dish.diet === foodDietFilter || dish.diet === 'Both Available';
  });

  const nearbyDestinations =
    typeof effectiveLat === 'number' && typeof effectiveLng === 'number'
      ? allDestinations
          .filter((d) => d.id !== destination.id)
          .map((d) => {
            const otherEnr = getDestinationEnrichment(d.id);
            const otherLat = otherEnr?.lat ?? d.coordinates?.lat;
            const otherLng = otherEnr?.lng ?? d.coordinates?.lng;
            if (typeof otherLat !== 'number' || typeof otherLng !== 'number') return null;
            return {
              dest: d,
              discoveryStatus: otherEnr?.discoveryStatus ?? d.discoveryStatusOverride ?? 'Curated',
              whySpecial: otherEnr?.whySpecial ?? d.shortDescription,
              distanceKm: haversineKm(effectiveLat, effectiveLng, otherLat, otherLng),
            };
          })
          .filter((item): item is NonNullable<typeof item> => item !== null)
          .sort((a, b) => a.distanceKm - b.distanceKm)
          .slice(0, 3)
      : [];

  return (
    <div className="pb-24">
      {/* Header Banner */}
      <section className="relative bg-[#153C35] text-white overflow-hidden">
        <div className="absolute inset-0">
          <ResilientImage
            src={destination.image}
            alt={destination.imageAlt}
            fallbackTitle={destination.name}
            loading="eager"
            className="w-full h-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#0F2C27]/92 via-[#153C35]/55 to-[#0F2C27]/35"
            aria-hidden="true"
          />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 pt-10 pb-16 sm:pb-24 space-y-8">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm text-[#F7F5EF]/90 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Destinations</span>
          </button>

          <div className="max-w-3xl space-y-4">
            <p className="text-sm text-[#D8C7A7]">
              {enrichment?.discoveryStatus ? `${enrichment.discoveryStatus} · ` : ''}
              {enrichment?.subRegion ?? destination.region} · {destination.stateOrCountry} ·{' '}
              {destination.suggestedDuration}
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold text-white">
              {destination.name}
            </h1>
            <p className="text-base sm:text-lg text-[#F7F5EF]/90 leading-relaxed">
              {destination.theme} — {destination.shortDescription}
            </p>
            {enrichment?.whySpecial && (
              <p className="text-sm text-[#D8C7A7] leading-relaxed border-l-2 border-[#D98254] pl-3.5">
                {enrichment.whySpecial}
              </p>
            )}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onStartEnquiry(destination)}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#D98254] rounded-lg hover:bg-[#C57044] transition-colors cursor-pointer"
              >
                <span>Plan a Custom Trip to {destination.name}</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onToggleFavourite(destination.id)}
                aria-pressed={isFavourite}
                className={`inline-flex items-center gap-2 px-5 py-3 text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                  isFavourite
                    ? 'bg-white text-[#153C35] border-white hover:bg-[#F7F5EF]'
                    : 'bg-[#0F2C27]/65 text-white border-white/35 hover:bg-[#0F2C27]/90'
                }`}
              >
                <Heart
                  className={`w-4 h-4 ${isFavourite ? 'fill-[#D98254] text-[#D98254]' : ''}`}
                  aria-hidden="true"
                />
                <span>{isFavourite ? 'Saved to Favourites' : 'Save to Favourites'}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-14 grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Main Editorial Column */}
        <div className="lg:col-span-8 space-y-12">
          {destination.specialAdvisory && (
            <div
              role="note"
              className="bg-[#D8C7A7]/30 dark:bg-[#D8C7A7]/14 border border-[#D98254]/50 rounded-xl p-6 flex items-start gap-3.5"
            >
              <AlertTriangle className="w-5 h-5 text-[#D98254] shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-sm text-[#202522] dark:text-[#EEF1ED] leading-relaxed font-medium">
                {destination.specialAdvisory}
              </p>
            </div>
          )}

          {/* 1 & 2: Introduction & Geography */}
          <section className="space-y-4">
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
              01. Overview &amp; Geography
            </h2>
            <p className="text-base text-[#202522]/85 dark:text-[#EEF1ED]/85 leading-relaxed">
              {destination.introduction}
            </p>
            <p className="text-sm sm:text-base text-[#202522]/75 dark:text-[#EEF1ED]/75 leading-relaxed bg-white dark:bg-[#15221F] border border-[#153C35]/10 dark:border-white/10 rounded-xl p-5">
              <span className="font-semibold text-[#153C35] dark:text-[#D8C7A7]">Location &amp; Terrain: </span>
              {destination.geography}
            </p>
          </section>

          {/* Responsive Photo Gallery */}
          <section className="pt-8 border-t border-[#153C35]/12 dark:border-white/12">
            <PhotoGallery
              title={`${destination.name} Photo Gallery`}
              subtitle="Click any frame to open the fullscreen gallery viewer with keyboard & thumbnail navigation."
              photos={getDestinationGallery(destination)}
            />
          </section>

          {/* 3: Best Time to Visit & Dynamic 5-Day Weather Forecast */}
          <section className="space-y-4 pt-8 border-t border-[#153C35]/12 dark:border-white/12">
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
              02. Best Time to Visit &amp; 5-Day Weather Forecast
            </h2>
            <p className="text-base text-[#202522]/80 dark:text-[#EEF1ED]/80 leading-relaxed">
              {destination.bestTimeToVisit}
            </p>
            <p className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60">
              Primary seasons: {destination.seasonTags.join(' · ')} (weather and local access remain
              subject to seasonal variation)
            </p>
            <WeatherForecastWidget
              destinationName={destination.name}
              stateOrCountry={destination.stateOrCountry}
              region={destination.region}
              bestTimeToVisit={destination.bestTimeToVisit}
              seasonTags={destination.seasonTags}
              categories={destination.categories}
              lat={effectiveLat}
              lng={effectiveLng}
            />
          </section>

          {/* 4: Main Attractions with visual photo cards */}
          <section className="space-y-5 pt-8 border-t border-[#153C35]/12 dark:border-white/12">
            <div className="space-y-1">
              <h2 className="text-2xl sm:text-3xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                03. Main Attractions
              </h2>
              <p className="text-xs sm:text-sm text-[#202522]/65 dark:text-[#EEF1ED]/65">
                Visual highlights of key places to visit in {destination.name} (illustrative
                editorial previews).
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {destination.attractions.map((item, idx) => {
                const media = getAttractionImage(item, destination.id, idx);
                return (
                  <article
                    key={item}
                    className="group bg-white dark:bg-[#15221F] border border-[#153C35]/10 dark:border-white/10 rounded-xl overflow-hidden shadow-xs hover:border-[#D98254]/60 transition-colors"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#D8C7A7]/25">
                      <ResilientImage
                        src={media.src}
                        alt={media.caption}
                        fallbackTitle={item}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 text-[10px] font-semibold rounded bg-[#0F2C27]/80 text-[#F7F5EF] tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>
                    <div className="p-3.5 space-y-0.5">
                      <h3 className="text-sm font-semibold text-[#153C35] dark:text-[#F7F5EF] leading-snug">
                        {item}
                      </h3>
                      <p className="text-[11px] text-[#202522]/60 dark:text-[#EEF1ED]/60">
                        {destination.name} attraction
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* 5: Things to Do */}
          <section className="space-y-4 pt-8 border-t border-[#153C35]/12 dark:border-white/12">
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
              04. Things to Do
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm sm:text-base text-[#202522]/80 dark:text-[#EEF1ED]/80">
              {destination.thingsToDo.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 p-3.5 rounded-xl bg-white dark:bg-[#15221F] border border-[#153C35]/10 dark:border-white/10"
                >
                  <Check
                    className="w-4 h-4 text-[#D98254] shrink-0 mt-1"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* 6: Suggested Itinerary */}
          <section className="space-y-5 pt-8 border-t border-[#153C35]/12 dark:border-white/12">
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
              05. Suggested Itinerary ({destination.suggestedDuration})
            </h2>
            <ol className="space-y-4">
              {destination.suggestedItinerary.map((step) => (
                <li
                  key={step.day}
                  className="bg-white dark:bg-[#15221F] border border-[#153C35]/10 dark:border-white/10 rounded-xl p-5 sm:p-6 space-y-1.5"
                >
                  <p className="text-xs font-semibold text-[#D98254]">{step.day}</p>
                  <h3 className="text-lg font-semibold text-[#153C35] dark:text-[#D8C7A7]">{step.title}</h3>
                  <p className="text-sm sm:text-base text-[#202522]/75 dark:text-[#EEF1ED]/75 leading-relaxed">
                    {step.details}
                  </p>
                </li>
              ))}
            </ol>
          </section>

          {/* 7 & 8: Interactive Accommodation Options & Comfort Tiers with Room Gallery */}
          <section className="space-y-5 pt-8 border-t border-[#153C35]/12 dark:border-white/12">
            <div className="space-y-1.5">
              <h2 className="text-2xl sm:text-3xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                06. Accommodation Options &amp; Comfort Tiers
              </h2>
              <p className="text-sm text-[#202522]/65 dark:text-[#EEF1ED]/65">
                Click any comfort tier below to inspect illustrative town hotel exteriors, room
                interiors, amenities, and indicative nightly ranges for {destination.name}.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {destination.accommodationSummary.map((group) => {
                const previewConcepts = getStayTierGallery(
                  destination.name,
                  group.tier,
                  group.options,
                );
                const coverImg = previewConcepts[0]?.photos[0];
                const totalPhotos = previewConcepts.reduce((sum, c) => sum + c.photos.length, 0);
                return (
                  <button
                    key={group.tier}
                    type="button"
                    onClick={() =>
                      setStayModalState({
                        open: true,
                        tier: group.tier,
                        options: group.options,
                      })
                    }
                    className="group text-left bg-white dark:bg-[#15221F] border border-[#153C35]/14 dark:border-white/12 hover:border-[#D98254] rounded-xl overflow-hidden transition-all cursor-pointer flex flex-col shadow-xs"
                  >
                    {coverImg && (
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#D8C7A7]/25">
                        <ResilientImage
                          src={coverImg.src}
                          alt={coverImg.caption}
                          fallbackTitle={group.label}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-md bg-[#0F2C27]/85 text-white">
                          <Images className="w-3.5 h-3.5 text-[#D98254]" aria-hidden="true" />
                          <span>
                            {previewConcepts.length} stay style
                            {previewConcepts.length === 1 ? '' : 's'} · {totalPhotos} photos
                          </span>
                        </span>
                      </div>
                    )}
                    <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                      <div className="space-y-1.5">
                        <h3 className="text-base font-semibold text-[#153C35] dark:text-[#D8C7A7] group-hover:text-[#D98254] transition-colors">
                          {group.label}
                        </h3>
                        <p className="text-sm text-[#202522]/80 dark:text-[#EEF1ED]/80">
                          {group.options.join(' · ')}
                        </p>
                      </div>
                      <p className="pt-2 text-xs font-medium text-[#D98254] inline-flex items-center gap-1">
                        <span>View town hotels &amp; room photos</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 9 & 10: Local Food Guide with Photos & Veg / Non-Veg Filter */}
          <section className="space-y-5 pt-8 border-t border-[#153C35]/12 dark:border-white/12">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1.5">
                <h2 className="text-2xl sm:text-3xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                  07. Local Food Guide
                </h2>
                <p className="text-sm text-[#202522]/65 dark:text-[#EEF1ED]/65">
                  Regional specialities in {destination.name} — filter by vegetarian or
                  non-vegetarian preference (separate from package meal plans).
                </p>
              </div>

              <div
                role="group"
                aria-label="Filter local food by dietary preference"
                className="inline-flex items-center gap-1 p-1 bg-white dark:bg-[#15221F] border border-[#153C35]/15 dark:border-white/15 rounded-lg shrink-0 self-start sm:self-auto"
              >
                {(['All', 'Vegetarian', 'Non-Vegetarian'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setFoodDietFilter(option)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 ${
                      foodDietFilter === option
                        ? 'bg-[#153C35] text-white dark:bg-[#D98254]'
                        : 'text-[#202522]/75 dark:text-[#EEF1ED]/75 hover:text-[#153C35] dark:hover:text-white'
                    }`}
                  >
                    {option === 'Vegetarian' && (
                      <span className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true" />
                    )}
                    {option === 'Non-Vegetarian' && (
                      <span className="w-2 h-2 rounded-full bg-rose-500" aria-hidden="true" />
                    )}
                    <span>{option}</span>
                  </button>
                ))}
              </div>
            </div>

            {visibleFoods.length === 0 ? (
              <p className="text-sm text-[#202522]/65 dark:text-[#EEF1ED]/65 bg-white dark:bg-[#15221F] border border-[#153C35]/10 dark:border-white/10 rounded-xl p-6">
                No {foodDietFilter.toLowerCase()} dishes are listed yet for {destination.name}.
                Switch to &ldquo;All&rdquo; to view all regional dishes.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {visibleFoods.map((dish) => {
                  const dishImg = getDishImage(dish.name, dish.diet, destination.id);
                  const isVeg = dish.diet === 'Vegetarian';
                  const isNonVeg = dish.diet === 'Non-Vegetarian';
                  return (
                    <article
                      key={dish.name}
                      className="bg-white dark:bg-[#15221F] border border-[#153C35]/10 dark:border-white/10 rounded-xl overflow-hidden flex flex-col"
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#D8C7A7]/25">
                        <ResilientImage
                          src={dishImg.src}
                          alt={dishImg.alt}
                          fallbackTitle={dish.name}
                          className="w-full h-full object-cover"
                        />
                        <span
                          className={`absolute top-2.5 right-2.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-semibold rounded-md backdrop-blur-sm ${
                            isVeg
                              ? 'bg-emerald-900/85 text-emerald-100'
                              : isNonVeg
                                ? 'bg-rose-900/85 text-rose-100'
                                : 'bg-[#0F2C27]/85 text-[#F7F5EF]'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isVeg ? 'bg-emerald-400' : isNonVeg ? 'bg-rose-400' : 'bg-[#D8C7A7]'
                            }`}
                            aria-hidden="true"
                          />
                          {dish.diet}
                        </span>
                      </div>
                      <div className="p-4 sm:p-5 space-y-1.5 flex-1">
                        <h3 className="text-base font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                          {dish.name}
                        </h3>
                        <p className="text-sm text-[#202522]/75 dark:text-[#EEF1ED]/75 leading-relaxed">
                          {dish.description}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            <div className="bg-[#D8C7A7]/25 dark:bg-[#D8C7A7]/12 border border-[#D8C7A7]/70 dark:border-[#D8C7A7]/30 rounded-xl p-5 space-y-1">
              <h3 className="font-sans text-sm font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                Suggested Package Meal Plans
              </h3>
              <p className="text-sm text-[#202522]/80 dark:text-[#EEF1ED]/80">
                {destination.suggestedMealPlans.join(' · ')}
              </p>
            </div>
          </section>

          {/* 11 & 13: Travel Tips & Important Information */}
          <section className="space-y-4 pt-8 border-t border-[#153C35]/12 dark:border-white/12">
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
              08. Practical Travel Tips
            </h2>
            <ul className="space-y-2.5 text-sm sm:text-base text-[#202522]/80 dark:text-[#EEF1ED]/80">
              {destination.travelTips.map((tip) => (
                <li key={tip} className="flex items-start gap-2.5">
                  <span className="text-[#D98254] font-semibold">•</span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65 bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-lg p-4 leading-relaxed">
              <strong className="text-[#153C35] dark:text-[#D8C7A7]">Important travel information: </strong>
              {destination.importantNotice}
            </p>
          </section>

          {/* 09: Smart Transportation & Multi-Modal Route Planner */}
          {enrichment && (
            <section className="space-y-4 pt-8 border-t border-[#153C35]/12 dark:border-white/12">
              <div className="space-y-1">
                <h2 className="text-2xl sm:text-3xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                  09. Transportation &amp; Multi-Modal Route
                </h2>
                <p className="text-sm text-[#202522]/65 dark:text-[#EEF1ED]/65">
                  Accessibility: <strong>{enrichment.accessibilityLevel}</strong> · Adventure Level:{' '}
                  <strong>{enrichment.adventureLevel}</strong>
                </p>
              </div>
              <RouteVisualiser destinationName={destination.name} enrichment={enrichment} />
            </section>
          )}

          {/* 10: Safety, Local Customs & Responsible Tourism */}
          {enrichment && (
            <section className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-8 border-t border-[#153C35]/12 dark:border-white/12">
              <div className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-xl p-6 space-y-3">
                <h2 className="text-lg font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                  Safety &amp; Accessibility
                </h2>
                <ul className="space-y-2 text-sm text-[#202522]/80 dark:text-[#EEF1ED]/80">
                  {enrichment.safetyAndAccessibility.map((note) => (
                    <li key={note} className="flex items-start gap-2">
                      <span className="text-[#D98254] font-semibold">•</span>
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-xl p-6 space-y-3">
                <h2 className="text-lg font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                  Local Customs &amp; Responsible Travel
                </h2>
                <ul className="space-y-2 text-sm text-[#202522]/80 dark:text-[#EEF1ED]/80">
                  {enrichment.responsibleTourism.map((note) => (
                    <li key={note} className="flex items-start gap-2">
                      <span className="text-[#D98254] font-semibold">•</span>
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          )}

          {/* 11: Destination FAQs */}
          {enrichment && enrichment.faqs.length > 0 && (
            <section className="space-y-4 pt-8 border-t border-[#153C35]/12 dark:border-white/12">
              <h2 className="text-2xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                10. Quick Questions about {destination.name}
              </h2>
              <div className="space-y-3">
                {enrichment.faqs.map((item) => (
                  <div
                    key={item.q}
                    className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-xl p-5 space-y-1.5"
                  >
                    <h3 className="font-sans text-sm font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                      {item.q}
                    </h3>
                    <p className="text-sm text-[#202522]/75 dark:text-[#EEF1ED]/75 leading-relaxed">
                      {item.a}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 11. Discover More Around Here (coordinate-based proximity) */}
          {nearbyDestinations.length > 0 && (
            <section className="space-y-4 pt-2 border-t border-[#153C35]/10 dark:border-white/10">
              <div className="space-y-1">
                <h2 className="text-2xl sm:text-3xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                  11. Discover More Around Here
                </h2>
                <p className="text-xs sm:text-sm text-[#202522]/70 dark:text-[#EEF1ED]/70">
                  Closest destinations in the ROAMORA catalogue based on straight-line geographic
                  distance (road or air route distances will be longer).
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {nearbyDestinations.map(({ dest, discoveryStatus, whySpecial, distanceKm }) => (
                  <article
                    key={dest.id}
                    className="flex flex-col bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-xl overflow-hidden"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-[#D8C7A7]/25">
                      <ResilientImage
                        src={dest.image}
                        alt={dest.imageAlt}
                        fallbackTitle={dest.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-4 flex flex-col flex-1 justify-between space-y-3">
                      <div className="space-y-1">
                        <p className="text-[11px] text-[#D98254] font-medium inline-flex items-center gap-1 tabular-nums">
                          <MapPin className="w-3 h-3" aria-hidden="true" />
                          <span>
                            ~{distanceKm.toLocaleString('en-IN')} km away · {discoveryStatus}
                          </span>
                        </p>
                        <h3 className="text-base font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                          {dest.name}
                        </h3>
                        <p className="text-xs text-[#202522]/70 dark:text-[#EEF1ED]/70 line-clamp-2">
                          {whySpecial}
                        </p>
                      </div>
                      {onSelectDestination && (
                        <button
                          type="button"
                          onClick={() => onSelectDestination(dest.id)}
                          className="text-left text-xs font-medium text-[#153C35] dark:text-[#D8C7A7] hover:text-[#D98254] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>Open destination</span>
                          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Sticky Sidebar: Quick Facts + Related Packages + CTA */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-xl p-6 space-y-5 lg:sticky lg:top-24">
            <h2 className="text-xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">At a Glance</h2>
            <dl className="space-y-3.5 text-sm border-y border-[#153C35]/10 dark:border-white/10 py-4">
              <div>
                <dt className="text-xs text-[#202522]/55 dark:text-[#EEF1ED]/55">Region &amp; Location</dt>
                <dd className="font-medium text-[#202522] dark:text-[#EEF1ED] mt-0.5">
                  {destination.region} · {destination.stateOrCountry}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#202522]/55 dark:text-[#EEF1ED]/55">Suggested Duration</dt>
                <dd className="font-medium text-[#202522] dark:text-[#EEF1ED] mt-0.5 tabular-nums">
                  {destination.suggestedDuration}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#202522]/55 dark:text-[#EEF1ED]/55">Approximate Budget</dt>
                <dd className="font-medium text-[#202522] dark:text-[#EEF1ED] mt-0.5 leading-snug tabular-nums">
                  {formatPriceText(destination.approximateBudget)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#202522]/55 dark:text-[#EEF1ED]/55">Available Comfort Tiers</dt>
                <dd className="font-medium text-[#202522] dark:text-[#EEF1ED] mt-0.5">
                  {destination.availableTiers.join(' · ')}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#202522]/55 dark:text-[#EEF1ED]/55">Travel Styles</dt>
                <dd className="text-[#202522]/80 dark:text-[#EEF1ED]/80 mt-0.5">{destination.categories.join(' · ')}</dd>
              </div>
            </dl>

            {relatedPackages.length > 0 && (
              <div className="space-y-3">
                <h3 className="font-sans text-xs font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                  Related Travel Package
                </h3>
                {relatedPackages.map((pkg) => (
                  <div
                    key={pkg.id}
                    className="p-4 rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/10 dark:border-white/10 space-y-2"
                  >
                    <p className="font-medium text-sm text-[#153C35] dark:text-[#D8C7A7]">{pkg.title}</p>
                    <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65 tabular-nums">
                      {pkg.duration} · {formatPrice(getPackageBasePriceInr(pkg))}
                    </p>
                    {isAdmin ? (
                      <p className="text-[11px] font-medium text-[#202522]/55 dark:text-[#EEF1ED]/55">
                        Admin view-only · Package booking disabled
                      </p>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectPackage(pkg)}
                        className="text-xs font-medium text-[#D98254] hover:underline underline-offset-4 cursor-pointer"
                      >
                        View package sheet
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {isAdmin ? (
              <div className="w-full px-4 py-3 text-xs font-medium text-[#153C35] dark:text-[#D8C7A7] bg-[#D8C7A7]/25 dark:bg-white/5 border border-[#153C35]/15 dark:border-white/15 rounded-lg">
                Admin View-Only Mode: Admins can preview destinations here, while package booking and purchasing are locked.
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onStartEnquiry(destination)}
                className="w-full px-5 py-3 text-sm font-medium text-white bg-[#153C35] rounded-lg hover:bg-[#0F2C27] transition-colors cursor-pointer"
              >
                Custom Enquiry for {destination.name}
              </button>
            )}
          </div>
        </aside>
      </div>
      <StayTierGalleryModal
        open={stayModalState.open}
        destinationName={destination.name}
        tier={stayModalState.tier}
        availableTiers={destination.availableTiers}
        optionLabels={stayModalState.options}
        onClose={() => setStayModalState((prev) => ({ ...prev, open: false }))}
        onSelectTierForEnquiry={() => onStartEnquiry(destination)}
      />
    </div>
  );
}
