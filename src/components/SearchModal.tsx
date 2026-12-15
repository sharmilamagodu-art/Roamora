import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { JOURNAL_ARTICLES } from '../data/content';
import { useStore } from '../context/StoreContext';
import { TravelPackage } from '../types/roamora';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  onSelectDestination: (id: string) => void;
  onSelectPackage: (pkg: TravelPackage) => void;
  onSelectArticle: (id: string) => void;
}

export function SearchModal({
  open,
  onClose,
  onSelectDestination,
  onSelectPackage,
  onSelectArticle,
}: SearchModalProps) {
  const { allDestinations, allPackages, formatPriceText, isAdmin } = useStore();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.setTimeout(() => inputRef.current?.focus(), 40);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const trimmed = query.trim().toLowerCase();

  const destinationMatches = useMemo(() => {
    if (!trimmed) return allDestinations.slice(0, 5);
    return allDestinations.filter(
      (d) =>
        d.name.toLowerCase().includes(trimmed) ||
        d.stateOrCountry.toLowerCase().includes(trimmed) ||
        d.theme.toLowerCase().includes(trimmed) ||
        d.categories.some((c) => c.toLowerCase().includes(trimmed)) ||
        d.localFoods.some((f) => f.name.toLowerCase().includes(trimmed)),
    );
  }, [allDestinations, trimmed]);

  const packageMatches = useMemo(() => {
    if (!trimmed) return allPackages.slice(0, 4);
    return allPackages.filter(
      (p) =>
        p.title.toLowerCase().includes(trimmed) ||
        p.destinationName.toLowerCase().includes(trimmed) ||
        p.duration.toLowerCase().includes(trimmed),
    );
  }, [allPackages, trimmed]);

  const articleMatches = useMemo(() => {
    if (!trimmed) return [];
    return JOURNAL_ARTICLES.filter(
      (a) =>
        a.title.toLowerCase().includes(trimmed) ||
        a.category.toLowerCase().includes(trimmed) ||
        a.intro.toLowerCase().includes(trimmed),
    );
  }, [trimmed]);

  if (!open) return null;

  const hasAny =
    destinationMatches.length > 0 || packageMatches.length > 0 || articleMatches.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#202522]/60 dark:bg-black/75 backdrop-blur-[2px] flex items-start justify-center pt-16 sm:pt-24 px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Search ROAMORA"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-[#15221F] rounded-xl border border-[#153C35]/15 dark:border-white/12 overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 sm:px-5 py-3.5 border-b border-[#153C35]/12 dark:border-white/10">
          <Search className="w-5 h-5 text-[#153C35]/60 dark:text-[#D8C7A7] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search destinations, packages, regional dishes, or journal articles..."
            className="flex-1 text-sm sm:text-base text-[#202522] dark:text-[#EEF1ED] placeholder:text-[#202522]/45 dark:placeholder:text-[#EEF1ED]/45 bg-transparent focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#202522]/60 dark:text-[#EEF1ED]/70 hover:bg-[#F7F5EF] dark:hover:bg-white/10 hover:text-[#153C35] dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-4 sm:p-5 space-y-6">
          {!hasAny && (
            <p className="text-sm text-[#202522]/65 dark:text-[#EEF1ED]/65 py-8 text-center">
              No matches found for “{query}”. Try searching for Coorg, Bali, Maldives, Gokarna, or
              Puttu.
            </p>
          )}

          {destinationMatches.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-sans text-xs font-semibold text-[#153C35]/70 dark:text-[#D8C7A7] px-2">
                {trimmed ? 'Destinations' : 'Popular Destinations'}
              </h3>
              <ul className="divide-y divide-[#153C35]/8 dark:divide-white/8">
                {destinationMatches.slice(0, 6).map((dest) => (
                  <li key={dest.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectDestination(dest.id);
                        onClose();
                      }}
                      className="w-full flex items-center justify-between gap-4 px-2 py-2.5 text-left rounded-lg hover:bg-[#F7F5EF] dark:hover:bg-white/8 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#202522] dark:text-[#EEF1ED] truncate">{dest.name}</p>
                        <p className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/65 truncate">
                          {dest.stateOrCountry} · {dest.theme}
                        </p>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-[#153C35]/50 dark:text-[#D8C7A7]/70 shrink-0" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {packageMatches.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-sans text-xs font-semibold text-[#153C35]/70 dark:text-[#D8C7A7] px-2">
                {trimmed ? 'Travel Packages' : 'Featured Sample Packages'}
              </h3>
              <ul className="divide-y divide-[#153C35]/8 dark:divide-white/8">
                {packageMatches.slice(0, 5).map((pkg) => (
                  <li key={pkg.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectPackage(pkg);
                        onClose();
                      }}
                      className="w-full flex items-center justify-between gap-4 px-2 py-2.5 text-left rounded-lg hover:bg-[#F7F5EF] dark:hover:bg-white/8 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#202522] dark:text-[#EEF1ED] truncate">{pkg.title}</p>
                        <p className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/65 truncate tabular-nums">
                          {pkg.duration} · {formatPriceText(pkg.priceDisplay)}{isAdmin ? ' · View-Only' : ''}
                        </p>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-[#153C35]/50 dark:text-[#D8C7A7]/70 shrink-0" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {articleMatches.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-sans text-xs font-semibold text-[#153C35]/70 dark:text-[#D8C7A7] px-2">
                Travel Journal
              </h3>
              <ul className="divide-y divide-[#153C35]/8 dark:divide-white/8">
                {articleMatches.map((art) => (
                  <li key={art.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectArticle(art.id);
                        onClose();
                      }}
                      className="w-full flex items-center justify-between gap-4 px-2 py-2.5 text-left rounded-lg hover:bg-[#F7F5EF] dark:hover:bg-white/8 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#202522] dark:text-[#EEF1ED] truncate">{art.title}</p>
                        <p className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/65 truncate">
                          {art.category} · {art.readTime}
                        </p>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-[#153C35]/50 dark:text-[#D8C7A7]/70 shrink-0" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
