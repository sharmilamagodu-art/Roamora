import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  BedDouble,
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
  MapPin,
  X,
} from 'lucide-react';
import { ComfortTier } from '../types/roamora';
import { getStayTierGallery } from '../data/visualMedia';
import { useStore } from '../context/StoreContext';
import { ResilientImage } from './ResilientImage';

interface StayTierGalleryModalProps {
  open: boolean;
  destinationName: string;
  tier: ComfortTier;
  availableTiers?: ComfortTier[];
  optionLabels?: string[];
  onClose: () => void;
  onSelectTierForEnquiry?: (tier: ComfortTier, conceptTitle: string) => void;
}

const TIER_TITLES: Record<ComfortTier, string> = {
  '3-star-style': '3-Star-Style Comfort',
  '4-star-style': '4-Star-Style Comfort',
  '5-star-style': '5-Star-Style Comfort',
};

export function StayTierGalleryModal({
  open,
  destinationName,
  tier,
  availableTiers,
  optionLabels = [],
  onClose,
  onSelectTierForEnquiry,
}: StayTierGalleryModalProps) {
  const { formatPriceText } = useStore();
  const [activeTier, setActiveTier] = useState<ComfortTier>(tier);
  const [activeConceptIdx, setActiveConceptIdx] = useState(0);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  useEffect(() => {
    setActiveTier(tier);
    setActiveConceptIdx(0);
    setActivePhotoIdx(0);
  }, [tier, destinationName, open]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const concepts = getStayTierGallery(
    destinationName,
    activeTier,
    activeTier === tier ? optionLabels : [],
  );
  const currentConcept = concepts[activeConceptIdx] ?? concepts[0];
  const currentPhoto = currentConcept.photos[activePhotoIdx] ?? currentConcept.photos[0];
  const tierList =
    availableTiers && availableTiers.length > 0 ? availableTiers : ([activeTier] as ComfortTier[]);

  const handlePrevPhoto = () => {
    setActivePhotoIdx((prev) =>
      prev === 0 ? currentConcept.photos.length - 1 : prev - 1,
    );
  };

  const handleNextPhoto = () => {
    setActivePhotoIdx((prev) => (prev + 1) % currentConcept.photos.length);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0E1715]/75 backdrop-blur-[3px] flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stay-gallery-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl bg-white dark:bg-[#15221F] rounded-2xl border border-[#153C35]/15 dark:border-white/12 overflow-hidden max-h-[92vh] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 sm:px-7 py-4 bg-[#153C35] dark:bg-[#091210] text-white flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs text-[#D8C7A7]">
              {destinationName} · Town Stays &amp; Room Visual Preview
            </p>
            <h2 id="stay-gallery-title" className="text-lg sm:text-xl font-semibold truncate">
              {TIER_TITLES[activeTier]} Options in {destinationName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close accommodation gallery"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Tier Switcher Bar */}
        {tierList.length > 1 && (
          <div className="px-5 sm:px-7 py-3 bg-[#F7F5EF] dark:bg-[#0E1715] border-b border-[#153C35]/10 dark:border-white/10 flex flex-wrap items-center gap-2 shrink-0">
            <span className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65 mr-1">
              Available comfort tiers:
            </span>
            {tierList.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setActiveTier(t);
                  setActiveConceptIdx(0);
                  setActivePhotoIdx(0);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer transition-colors ${
                  activeTier === t
                    ? 'bg-[#153C35] text-white border-[#153C35] dark:bg-[#D98254] dark:border-[#D98254]'
                    : 'bg-white dark:bg-[#15221F] text-[#202522]/80 dark:text-[#EEF1ED]/80 border-[#153C35]/15 dark:border-white/15 hover:border-[#D98254]'
                }`}
              >
                {TIER_TITLES[t]}
              </button>
            ))}
          </div>
        )}

        {/* Scrollable Content */}
        <div className="overflow-y-auto p-5 sm:p-7 space-y-6">
          {/* Property Concept Tabs */}
          {concepts.length > 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {concepts.map((concept, idx) => {
                const selected = idx === activeConceptIdx;
                return (
                  <button
                    key={concept.id}
                    type="button"
                    onClick={() => {
                      setActiveConceptIdx(idx);
                      setActivePhotoIdx(0);
                    }}
                    className={`text-left rounded-xl border overflow-hidden transition-all cursor-pointer flex items-center gap-3 p-2.5 ${
                      selected
                        ? 'border-[#D98254] bg-[#F7F5EF] dark:bg-[#0E1715] ring-2 ring-[#D98254]/20'
                        : 'border-[#153C35]/12 dark:border-white/12 bg-white dark:bg-[#15221F] hover:border-[#D98254]/60'
                    }`}
                  >
                    <div className="w-16 h-14 rounded-lg overflow-hidden shrink-0 bg-[#D8C7A7]/25">
                      <ResilientImage
                        src={concept.photos[0].src}
                        alt={concept.title}
                        fallbackTitle={concept.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#153C35] dark:text-[#F7F5EF] line-clamp-1">
                        {concept.title}
                      </p>
                      <p className="text-[11px] text-[#D98254] mt-0.5 tabular-nums truncate">
                        {formatPriceText(concept.indicativeRange.replace(' (illustrative)', ''))}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Active Stay Photo Gallery + Room Specs */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Main Photo & Thumbnails */}
            <div className="lg:col-span-7 space-y-3">
              <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#0E1715] border border-[#153C35]/12 dark:border-white/12">
                <ResilientImage
                  src={currentPhoto.src}
                  alt={currentPhoto.caption}
                  fallbackTitle={currentConcept.title}
                  loading="eager"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-4 flex items-end justify-between gap-2 text-white">
                  <div>
                    <p className="text-xs font-semibold">{currentPhoto.label}</p>
                    <p className="text-[11px] text-white/80">{currentPhoto.caption}</p>
                  </div>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-black/50 tabular-nums shrink-0">
                    {activePhotoIdx + 1} / {currentConcept.photos.length}
                  </span>
                </div>

                {currentConcept.photos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={handlePrevPhoto}
                      aria-label="Previous room photo"
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 text-white inline-flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNextPhoto}
                      aria-label="Next room photo"
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 text-white inline-flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {currentConcept.photos.map((photo, idx) => (
                  <button
                    key={photo.label}
                    type="button"
                    onClick={() => setActivePhotoIdx(idx)}
                    className={`relative aspect-[4/3] rounded-lg overflow-hidden border-2 cursor-pointer transition-all ${
                      idx === activePhotoIdx
                        ? 'border-[#D98254] ring-2 ring-[#D98254]/25'
                        : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <ResilientImage
                      src={photo.src}
                      alt={photo.label}
                      fallbackTitle={photo.label}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-black/60 text-white text-[10px] px-1.5 py-0.5 truncate">
                      {photo.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Stay Details & Amenities */}
            <div className="lg:col-span-5 space-y-5">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#D98254]">{currentConcept.category}</p>
                <h3 className="text-2xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                  {currentConcept.title}
                </h3>
                <p className="text-sm font-semibold text-[#153C35] dark:text-[#D8C7A7] tabular-nums">
                  {formatPriceText(currentConcept.indicativeRange)}
                </p>
              </div>

              <p className="text-sm text-[#202522]/80 dark:text-[#EEF1ED]/80 leading-relaxed">
                {currentConcept.description}
              </p>

              <div className="space-y-2 text-xs bg-[#F7F5EF] dark:bg-[#0E1715] rounded-xl p-4 border border-[#153C35]/10 dark:border-white/10">
                <p className="flex items-start gap-2 text-[#202522]/85 dark:text-[#EEF1ED]/85">
                  <MapPin className="w-4 h-4 text-[#D98254] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{currentConcept.areaFeel}</span>
                </p>
                <p className="flex items-start gap-2 text-[#202522]/85 dark:text-[#EEF1ED]/85">
                  <BedDouble className="w-4 h-4 text-[#D98254] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{currentConcept.roomSpec}</span>
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                  Typical Room &amp; Property Facilities
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs text-[#202522]/80 dark:text-[#EEF1ED]/80">
                  {currentConcept.amenities.map((amenity) => (
                    <div key={amenity} className="flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-[#D98254] shrink-0" aria-hidden="true" />
                      <span className="truncate">{amenity}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-[#D8C7A7]/25 dark:bg-[#D8C7A7]/10 border border-[#D8C7A7]/60 dark:border-white/12 text-[11px] text-[#202522]/75 dark:text-[#EEF1ED]/75 flex items-start gap-2 leading-relaxed">
                <Info className="w-3.5 h-3.5 text-[#D98254] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Illustrative room &amp; hotel style preview. Actual property names, room photos,
                  official star ratings, and live nightly rates are confirmed at enquiry.
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-7 py-4 bg-[#F7F5EF] dark:bg-[#0E1715] border-t border-[#153C35]/12 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="text-sm font-medium text-[#202522]/75 dark:text-[#EEF1ED]/75 hover:text-[#153C35] dark:hover:text-white cursor-pointer"
          >
            Close preview
          </button>
          {onSelectTierForEnquiry && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectTierForEnquiry(activeTier, currentConcept.title);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#D98254] rounded-lg hover:bg-[#C57044] transition-colors cursor-pointer"
            >
              <span>Plan Trip with {TIER_TITLES[activeTier]}</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
