import { useMemo, useState } from 'react';
import { ArrowUpRight, BedDouble, Check, Images, Mail, MapPin, Phone, Users } from 'lucide-react';
import { ROAMORA_IMAGES } from '../data/destinations';
import { ACCOMMODATION_CONCEPTS } from '../data/packagesAndStays';
import { getStayTierGallery, GalleryPhotoItem } from '../data/visualMedia';
import { DISTINCT_HOMESTAYS } from '../data/foodMenuAndHomestays';
import { useStore } from '../context/StoreContext';
import { AccommodationConcept, ComfortTier } from '../types/roamora';
import { ResilientImage } from '../components/ResilientImage';
import { StayTierGalleryModal } from '../components/StayTierGalleryModal';
import { PhotoGallery } from '../components/PhotoGallery';

interface StayPageProps {
  initialTier?: 'All' | ComfortTier;
  onEnquireStay: (concept: AccommodationConcept) => void;
}

const TIER_OVERVIEW = [
  {
    tier: '3-star-style' as ComfortTier,
    title: '3-Star-Style Comfort',
    types: 'Standard hotels · Homestays · Guesthouses · Basic cottages · Eco-lodges · Trekking camps',
    summary:
      'Clean, welcoming, practical bases rooted in local hospitality. The primary category available across remote valleys, river islands, and community islands.',
  },
  {
    tier: '4-star-style' as ComfortTier,
    title: '4-Star-Style Comfort',
    types: 'Boutique resorts · Premium cottages · Plantation resorts · Scenic lodges',
    summary:
      'Elevated design, scenic verandas, in-house regional dining, and spacious rooms suited for couples, families, and unhurried retreats.',
  },
  {
    tier: '5-star-style' as ComfortTier,
    title: '5-Star-Style Comfort',
    types: 'Luxury resorts · Private villas · Premium suites · Luxury nature retreats',
    summary:
      'Secluded architectural properties with private decks or pools, available only in mature destinations such as Coorg, Munnar, Goa, Manali, and Bali.',
  },
];

export function StayPage({ initialTier = 'All', onEnquireStay }: StayPageProps) {
  const { allDestinations, formatPriceText } = useStore();
  const [selectedTier, setSelectedTier] = useState<'All' | ComfortTier>(initialTier);
  const [selectedDestination, setSelectedDestination] = useState('All');
  const [galleryConcept, setGalleryConcept] = useState<AccommodationConcept | null>(null);
  const [activeHomestayId, setActiveHomestayId] = useState<string>(DISTINCT_HOMESTAYS[0].id);
  const [activeRoomIdx, setActiveRoomIdx] = useState<number>(0);

  const activeHomestay = useMemo(
    () => DISTINCT_HOMESTAYS.find((h) => h.id === activeHomestayId) ?? DISTINCT_HOMESTAYS[0],
    [activeHomestayId],
  );
  const activeRoom = activeHomestay.roomTypes[activeRoomIdx] ?? activeHomestay.roomTypes[0];

  const homestayGalleryPhotos: GalleryPhotoItem[] = useMemo(
    () =>
      activeHomestay.galleryImages.map((img, i) => ({
        id: `${activeHomestay.id}-gal-${i}`,
        src: img.src,
        alt: img.caption,
        caption: img.caption,
        category: i === 0 ? activeHomestay.location : 'Homestay View',
      })),
    [activeHomestay],
  );

  const filtered = useMemo(() => {
    return ACCOMMODATION_CONCEPTS.filter((item) => {
      if (selectedTier !== 'All' && item.tier !== selectedTier) return false;
      if (selectedDestination !== 'All' && item.destinationId !== selectedDestination) return false;
      return true;
    });
  }, [selectedTier, selectedDestination]);

  return (
    <div className="pb-24">
      <section className="bg-[#153C35] text-[#F7F5EF] py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-sm text-[#D8C7A7]">Stay &amp; Accommodation</p>
            <h1 className="text-4xl sm:text-5xl font-semibold text-white">
              Three transparent comfort categories, matched honestly to each place.
            </h1>
            <p className="text-base sm:text-lg text-[#F7F5EF]/80 leading-relaxed max-w-2xl">
              We only show tiers that genuinely exist at a destination—for example, basic trekking
              shelters in Dzükou Valley, community homestays on Majuli, and local guesthouses on
              Fulidhoo.
            </p>
          </div>
          <div className="lg:col-span-5">
            <div className="aspect-[4/3] overflow-hidden rounded-xl border border-white/15">
              <ResilientImage
                src={ROAMORA_IMAGES.boutiqueStay}
                alt="Minimalist timber suite looking out over misty green forest"
                fallbackTitle="ROAMORA Stays"
                loading="eager"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-12 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TIER_OVERVIEW.map((item) => {
            const active = selectedTier === item.tier;
            return (
              <button
                key={item.tier}
                type="button"
                onClick={() => setSelectedTier(active ? 'All' : item.tier)}
                className={`text-left p-6 sm:p-7 rounded-xl border transition-colors space-y-3 cursor-pointer ${
                  active
                    ? 'bg-[#153C35] text-white border-[#153C35]'
                    : 'bg-white dark:bg-[#15221F] text-[#202522] dark:text-[#EEF1ED] border-[#153C35]/12 dark:border-white/12 hover:border-[#153C35]/40 dark:hover:border-[#D8C7A7]/50'
                }`}
              >
                <p className={`text-xs font-medium ${active ? 'text-[#D8C7A7]' : 'text-[#D98254]'}`}>
                  {item.tier}
                </p>
                <h2 className={`text-xl font-semibold ${active ? 'text-white' : 'text-[#153C35] dark:text-[#D8C7A7]'}`}>
                  {item.title}
                </h2>
                <p className={`text-sm leading-relaxed ${active ? 'text-white/85' : 'text-[#202522]/75 dark:text-[#EEF1ED]/75'}`}>
                  {item.summary}
                </p>
                <p className={`text-xs pt-2 border-t ${active ? 'border-white/15 text-[#D8C7A7]' : 'border-[#153C35]/10 dark:border-white/10 text-[#202522]/60 dark:text-[#EEF1ED]/60'}`}>
                  {item.types}
                </p>
              </button>
            );
          })}
        </div>

        <div className="bg-[#D8C7A7]/25 dark:bg-[#D8C7A7]/12 border border-[#D8C7A7] rounded-xl px-5 py-4 text-xs sm:text-sm text-[#202522]/85 dark:text-[#EEF1ED]/85 leading-relaxed">
          <strong className="text-[#153C35] dark:text-[#D8C7A7]">Illustrative concepts only: </strong>
          ROAMORA does not invent real hotel names, verified star ratings, customer reviews, or
          hotel partnerships. Replace these illustrative stay concepts with verified property
          listings before real commercial use.
        </div>

        {/* Featured Distinct Homestays Explorer (Explicitly outside Coorg & Gokarna) */}
        <section className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-2xl p-6 sm:p-8 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-sm font-medium text-[#D98254]">
                Curated Homestays · Beyond Coorg &amp; Gokarna
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                Explore Distinct Location Homestays &amp; Room Visuals
              </h2>
              <p className="text-sm text-[#202522]/75 dark:text-[#EEF1ED]/75">
                Compare family-hosted stays in Chikmagalur, Tirthan Valley, Wayanad, Hampi, Ziro
                Valley, and Spiti Valley—complete with location-tailored room types, photo
                visualisations, facilities, and direct host coordination contacts.
              </p>
            </div>
          </div>

          {/* Location selector buttons */}
          <div className="flex flex-wrap gap-2">
            {DISTINCT_HOMESTAYS.map((hs) => {
              const isSelected = hs.id === activeHomestay.id;
              return (
                <button
                  key={hs.id}
                  type="button"
                  onClick={() => {
                    setActiveHomestayId(hs.id);
                    setActiveRoomIdx(0);
                  }}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#153C35] text-white border-[#153C35] dark:bg-[#D98254] dark:border-[#D98254]'
                      : 'bg-[#F7F5EF] dark:bg-[#0E1715] text-[#202522]/85 dark:text-[#EEF1ED]/85 border-[#153C35]/15 dark:border-white/15 hover:border-[#D98254]'
                  }`}
                >
                  {hs.location}
                </button>
              );
            })}
          </div>

          {/* Active homestay details + room type visualiser */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Room visualiser */}
            <div className="lg:col-span-7 space-y-4">
              <div className="relative aspect-[16/10] rounded-xl overflow-hidden bg-[#D8C7A7]/20">
                <ResilientImage
                  src={activeRoom.image}
                  alt={`${activeRoom.name} at ${activeHomestay.title}`}
                  fallbackTitle={activeRoom.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-4 sm:p-5 text-white">
                  <p className="text-xs text-[#D8C7A7]">
                    {activeHomestay.location} · {activeRoom.viewLabel}
                  </p>
                  <p className="text-lg font-semibold">{activeRoom.name}</p>
                  <p className="text-xs text-white/85 tabular-nums">
                    {activeRoom.bedConfig} · {activeRoom.maxGuests} · {activeRoom.sizeSqFt} ·{' '}
                    {formatPriceText(activeRoom.indicativeNightly)}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                  Select Room Type to Visualise ({activeHomestay.roomTypes.length} options)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {activeHomestay.roomTypes.map((room, idx) => {
                    const selected = idx === activeRoomIdx;
                    return (
                      <button
                        key={room.id}
                        type="button"
                        onClick={() => setActiveRoomIdx(idx)}
                        className={`text-left p-3 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                          selected
                            ? 'border-[#D98254] bg-[#D98254]/8 dark:bg-[#D98254]/15'
                            : 'border-[#153C35]/14 dark:border-white/14 bg-[#F7F5EF] dark:bg-[#0E1715] hover:border-[#D98254]/60'
                        }`}
                      >
                        <p className="text-xs font-semibold text-[#153C35] dark:text-[#F7F5EF] leading-snug">
                          {room.name}
                        </p>
                        <p className="text-[11px] text-[#202522]/70 dark:text-[#EEF1ED]/70 flex items-center gap-1">
                          <BedDouble className="w-3 h-3 text-[#D98254] shrink-0" aria-hidden="true" />
                          <span>{room.bedConfig}</span>
                        </p>
                        <p className="text-[11px] text-[#202522]/70 dark:text-[#EEF1ED]/70 flex items-center gap-1">
                          <Users className="w-3 h-3 text-[#D98254] shrink-0" aria-hidden="true" />
                          <span>{room.maxGuests}</span>
                        </p>
                        <p className="text-[11px] font-semibold text-[#D98254] tabular-nums pt-0.5">
                          {formatPriceText(room.indicativeNightly)}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Info, facilities, and host contact card */}
            <div className="lg:col-span-5 space-y-5">
              <div className="space-y-1.5">
                <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#D98254]" aria-hidden="true" />
                  <span>{activeHomestay.stateOrRegion}</span>
                </p>
                <h3 className="text-2xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                  {activeHomestay.title}
                </h3>
                <p className="text-xs text-[#D98254] font-medium">
                  {activeHomestay.elevationOrSetting}
                </p>
                <p className="text-sm text-[#202522]/80 dark:text-[#EEF1ED]/80 leading-relaxed pt-1">
                  {activeHomestay.description}
                </p>
              </div>

              <div className="space-y-2.5 pt-4 border-t border-[#153C35]/10 dark:border-white/10">
                <h4 className="text-xs font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                  Facilities Provided
                </h4>
                <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5 text-xs text-[#202522]/80 dark:text-[#EEF1ED]/80">
                  {activeHomestay.facilities.map((fac) => (
                    <li key={fac} className="flex items-start gap-2">
                      <Check
                        className="w-3.5 h-3.5 text-[#D98254] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{fac}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-4 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/14 dark:border-white/14 space-y-2.5">
                <p className="text-xs font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                  Host &amp; Booking Coordination Contact
                </p>
                <p className="text-xs text-[#202522]/75 dark:text-[#EEF1ED]/75">
                  {activeHomestay.hostLabel}
                </p>
                <div className="flex flex-col gap-2 pt-1 text-xs">
                  <a
                    href={`tel:${activeHomestay.hostPhone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-2 font-semibold text-[#153C35] dark:text-[#F7F5EF] hover:text-[#D98254] tabular-nums"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#D98254]" aria-hidden="true" />
                    <span>{activeHomestay.hostPhone}</span>
                  </a>
                  <a
                    href={`mailto:${activeHomestay.hostEmail}?subject=${encodeURIComponent(`Homestay Enquiry: ${activeHomestay.title} (${activeRoom.name})`)}`}
                    className="inline-flex items-center gap-2 font-medium text-[#153C35] dark:text-[#D8C7A7] hover:text-[#D98254] break-all"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#D98254] shrink-0" aria-hidden="true" />
                    <span>{activeHomestay.hostEmail}</span>
                  </a>
                </div>
                <p className="text-[11px] text-[#202522]/60 dark:text-[#EEF1ED]/60 pt-1">
                  {activeHomestay.deskNote}
                </p>
              </div>
            </div>
          </div>

          {/* Responsive photo gallery for the selected homestay */}
          <div className="pt-6 border-t border-[#153C35]/10 dark:border-white/10">
            <PhotoGallery
              title={`${activeHomestay.location} Homestay Gallery`}
              subtitle={`Property exteriors, surroundings, and room interiors for ${activeHomestay.title}.`}
              photos={homestayGalleryPhotos}
              compact
            />
          </div>
        </section>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {(['All', '3-star-style', '4-star-style', '5-star-style'] as const).map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setSelectedTier(tier)}
                className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                  selectedTier === tier
                    ? 'bg-[#153C35] text-white border-[#153C35]'
                    : 'bg-white dark:bg-[#15221F] text-[#202522]/80 dark:text-[#EEF1ED]/80 border-[#153C35]/15 dark:border-white/14 hover:bg-[#F7F5EF] dark:hover:bg-[#1C2F2B]'
                }`}
              >
                {tier === 'All' ? 'All Tiers' : tier}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter accommodation by destination"
            value={selectedDestination}
            onChange={(e) => setSelectedDestination(e.target.value)}
            className="px-3.5 py-2 text-sm bg-white dark:bg-[#15221F] border border-[#153C35]/15 dark:border-white/14 rounded-lg text-[#202522] dark:text-[#EEF1ED] sm:w-64"
          >
            <option value="All">All {allDestinations.length} Destinations</option>
            {allDestinations.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.availableTiers.length} {d.availableTiers.length === 1 ? 'tier' : 'tiers'})
              </option>
            ))}
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-xl p-10 text-center space-y-3">
            <h3 className="text-xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
              Tier not available for this destination
            </h3>
            <p className="text-sm text-[#202522]/70 dark:text-[#EEF1ED]/70 max-w-lg mx-auto">
              To keep listings honest and accurate, this comfort category is not offered in the
              selected destination. Switch to “All Tiers” to inspect available stay options.
            </p>
            <button
              type="button"
              onClick={() => setSelectedTier('All')}
              className="px-4 py-2 text-sm font-medium text-white bg-[#153C35] rounded-lg cursor-pointer"
            >
              Show Available Tiers
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filtered.map((concept) => {
              const gallery = getStayTierGallery(concept.destinationName, concept.tier, [
                concept.propertyType,
              ]);
              const cover = gallery[0]?.photos[0];
              const totalPhotos = gallery.reduce((sum, g) => sum + g.photos.length, 0);
              return (
                <article
                  key={concept.id}
                  className="bg-white dark:bg-[#15221F] border border-[#153C35]/10 dark:border-white/10 rounded-xl overflow-hidden flex flex-col justify-between"
                >
                  {cover && (
                    <button
                      type="button"
                      onClick={() => setGalleryConcept(concept)}
                      className="group relative aspect-[16/9] w-full overflow-hidden bg-[#D8C7A7]/25 cursor-pointer text-left"
                    >
                      <ResilientImage
                        src={cover.src}
                        alt={cover.caption}
                        fallbackTitle={concept.propertyType}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-md bg-[#0F2C27]/85 text-white">
                        <Images className="w-3.5 h-3.5 text-[#D98254]" aria-hidden="true" />
                        <span>View {totalPhotos} room &amp; hotel photos</span>
                      </span>
                    </button>
                  )}

                  <div className="p-6 sm:p-7 flex flex-col flex-1 justify-between gap-5">
                    <div className="space-y-4">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60">
                          {concept.destinationName} · {concept.region}
                        </p>
                        <span className="text-xs font-medium text-[#D98254] whitespace-nowrap">
                          {concept.tier}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                          {concept.propertyType}
                        </h3>
                        <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65 mt-0.5">
                          Area: {concept.area}
                        </p>
                      </div>

                      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm pt-3 border-t border-[#153C35]/10 dark:border-white/10">
                        <div>
                          <dt className="text-xs text-[#202522]/55 dark:text-[#EEF1ED]/55">
                            Room category
                          </dt>
                          <dd className="text-[#202522] dark:text-[#EEF1ED] font-medium">
                            {concept.roomCategory}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-[#202522]/55 dark:text-[#EEF1ED]/55">
                            Bathroom
                          </dt>
                          <dd className="text-[#202522] dark:text-[#EEF1ED]">{concept.bathroom}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-[#202522]/55 dark:text-[#EEF1ED]/55">
                            Surroundings
                          </dt>
                          <dd className="text-[#202522] dark:text-[#EEF1ED]">
                            {concept.surroundings}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-[#202522]/55 dark:text-[#EEF1ED]/55">
                            Typical stay
                          </dt>
                          <dd className="text-[#202522] dark:text-[#EEF1ED] tabular-nums">
                            {concept.typicalStay}
                          </dd>
                        </div>
                        <div className="sm:col-span-2">
                          <dt className="text-xs text-[#202522]/55 dark:text-[#EEF1ED]/55">
                            Meal availability
                          </dt>
                          <dd className="text-[#202522] dark:text-[#EEF1ED]">
                            {concept.mealAvailability}
                          </dd>
                        </div>
                        <div className="sm:col-span-2">
                          <dt className="text-xs text-[#202522]/55 dark:text-[#EEF1ED]/55">
                            Facilities
                          </dt>
                          <dd className="text-[#202522]/80 dark:text-[#EEF1ED]/80">
                            {concept.facilities.join(' · ')}
                          </dd>
                        </div>
                      </dl>

                      {concept.note && (
                        <p className="text-xs text-[#153C35] dark:text-[#D8C7A7] bg-[#D8C7A7]/25 dark:bg-[#D8C7A7]/12 rounded-lg px-3.5 py-2.5">
                          {concept.note}
                        </p>
                      )}
                    </div>

                    <div className="pt-4 border-t border-[#153C35]/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs text-[#202522]/70 dark:text-[#EEF1ED]/70 tabular-nums">
                        {formatPriceText(concept.indicativePrice)}
                      </span>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setGalleryConcept(concept)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#153C35] dark:text-[#D8C7A7] underline underline-offset-4 hover:text-[#D98254] cursor-pointer"
                        >
                          <Images className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Room photos</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onEnquireStay(concept)}
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#153C35] dark:text-[#D8C7A7] hover:text-[#D98254] whitespace-nowrap cursor-pointer"
                        >
                          <span>Enquire</span>
                          <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {galleryConcept && (
        <StayTierGalleryModal
          open={Boolean(galleryConcept)}
          destinationName={galleryConcept.destinationName}
          tier={galleryConcept.tier}
          availableTiers={
            allDestinations.find((d) => d.id === galleryConcept.destinationId)?.availableTiers ?? [
              galleryConcept.tier,
            ]
          }
          optionLabels={[galleryConcept.propertyType]}
          onClose={() => setGalleryConcept(null)}
          onSelectTierForEnquiry={() => onEnquireStay(galleryConcept)}
        />
      )}
    </div>
  );
}
