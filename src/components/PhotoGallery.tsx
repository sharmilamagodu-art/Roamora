import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { ResilientImage } from './ResilientImage';
import type { GalleryPhotoItem } from '../data/visualMedia';

interface PhotoGalleryProps {
  title: string;
  subtitle?: string;
  photos: GalleryPhotoItem[];
  compact?: boolean;
}

export function PhotoGallery({ title, subtitle, photos, compact = false }: PhotoGalleryProps) {
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      else if (e.key === 'ArrowRight') setLightboxIdx((prev) => (prev === null ? 0 : (prev + 1) % photos.length));
      else if (e.key === 'ArrowLeft')
        setLightboxIdx((prev) => (prev === null ? 0 : (prev - 1 + photos.length) % photos.length));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, photos.length]);

  if (photos.length === 0) return null;

  const active = lightboxIdx !== null ? photos[lightboxIdx] : null;
  const hero = photos[0];
  const rest = photos.slice(1, compact ? 5 : 6);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h3 className="text-xl sm:text-2xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
            {title}
          </h3>
          {subtitle && (
            <p className="text-xs sm:text-sm text-[#202522]/70 dark:text-[#EEF1ED]/70">{subtitle}</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => setLightboxIdx(0)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#153C35]/20 dark:border-white/20 text-[#153C35] dark:text-[#D8C7A7] hover:border-[#D98254] cursor-pointer transition-colors"
        >
          <Expand className="w-3.5 h-3.5" aria-hidden="true" />
          <span>View all {photos.length} photos</span>
        </button>
      </div>

      {/* Responsive editorial grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <button
          type="button"
          onClick={() => setLightboxIdx(0)}
          className="group relative md:col-span-7 aspect-[16/10] md:aspect-auto md:min-h-[340px] rounded-xl overflow-hidden bg-[#D8C7A7]/20 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D98254]"
        >
          <ResilientImage
            src={hero.src}
            alt={hero.alt}
            fallbackTitle={hero.caption}
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-4 text-white">
            <p className="text-[11px] text-[#D8C7A7] font-medium">{hero.category}</p>
            <p className="text-sm font-medium line-clamp-1">{hero.caption}</p>
          </div>
        </button>

        <div className="md:col-span-5 grid grid-cols-2 gap-3">
          {rest.slice(0, 4).map((photo, idx) => {
            const realIdx = idx + 1;
            const isLastWithMore = idx === 3 && photos.length > 5;
            return (
              <button
                key={photo.id}
                type="button"
                onClick={() => setLightboxIdx(realIdx)}
                className="group relative aspect-[4/3] rounded-xl overflow-hidden bg-[#D8C7A7]/20 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D98254]"
              >
                <ResilientImage
                  src={photo.src}
                  alt={photo.alt}
                  fallbackTitle={photo.caption}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-2.5 text-white">
                  <p className="text-[10px] text-[#D8C7A7]">{photo.category}</p>
                  <p className="text-[11px] font-medium line-clamp-1">{photo.caption}</p>
                </div>
                {isLastWithMore && (
                  <div className="absolute inset-0 bg-[#0F2C27]/65 flex items-center justify-center text-white text-sm font-semibold">
                    +{photos.length - 5} more
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-[11px] text-[#202522]/55 dark:text-[#EEF1ED]/55">
        Illustrative editorial photography showing destination scenery, regional cuisine, and stay concepts.
      </p>

      {/* Lightbox Modal */}
      {active && lightboxIdx !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${title} photo viewer`}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex flex-col items-center justify-between p-4 sm:p-6"
          onClick={() => setLightboxIdx(null)}
        >
          <div
            className="w-full max-w-5xl flex items-center justify-between text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-xs sm:text-sm">
              <span className="font-semibold text-[#D8C7A7]">{active.category}</span>
              <span className="mx-2 opacity-50" aria-hidden="true">·</span>
              <span className="tabular-nums opacity-80">
                {lightboxIdx + 1} / {photos.length}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setLightboxIdx(null)}
              aria-label="Close photo gallery"
              className="w-10 h-10 inline-flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <div
            className="relative w-full max-w-5xl flex-1 flex items-center justify-center my-4 min-h-0"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxIdx((lightboxIdx - 1 + photos.length) % photos.length)}
              aria-label="Previous photo"
              className="absolute left-2 sm:left-4 z-10 w-10 h-10 inline-flex items-center justify-center rounded-full bg-black/60 hover:bg-black/85 text-white border border-white/20 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>

            <div className="max-h-[72vh] w-full flex flex-col items-center justify-center gap-3">
              <img
                src={active.src}
                alt={active.alt}
                className="max-h-[64vh] w-auto max-w-full object-contain rounded-xl shadow-2xl"
              />
              <p className="text-xs sm:text-sm text-[#F7F5EF]/90 text-center max-w-2xl">
                {active.caption}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setLightboxIdx((lightboxIdx + 1) % photos.length)}
              aria-label="Next photo"
              className="absolute right-2 sm:right-4 z-10 w-10 h-10 inline-flex items-center justify-center rounded-full bg-black/60 hover:bg-black/85 text-white border border-white/20 cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Thumbnail strip */}
          <div
            className="w-full max-w-4xl flex items-center justify-center gap-2 overflow-x-auto pb-1"
            onClick={(e) => e.stopPropagation()}
          >
            {photos.map((p, i) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setLightboxIdx(i)}
                aria-label={`View photo ${i + 1}: ${p.caption}`}
                className={`w-16 h-11 rounded-md overflow-hidden shrink-0 border-2 cursor-pointer transition-all ${
                  i === lightboxIdx ? 'border-[#D98254] opacity-100 scale-105' : 'border-transparent opacity-55 hover:opacity-90'
                }`}
              >
                <img src={p.src} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
