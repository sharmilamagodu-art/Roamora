import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { JOURNAL_ARTICLES } from '../data/content';
import { DESTINATIONS } from '../data/destinations';
import { TRAVEL_PACKAGES } from '../data/packagesAndStays';
import { TravelPackage } from '../types/roamora';
import { ResilientImage } from '../components/ResilientImage';

interface JournalPageProps {
  initialArticleId?: string | null;
  onSelectDestination: (id: string) => void;
  onSelectPackage: (pkg: TravelPackage) => void;
  onClearInitialArticle: () => void;
}

const CATEGORIES = [
  'All',
  'Destination Guides',
  'Travel Tips',
  'Adventure Stories',
  'Food and Culture',
  'Budget Travel',
  'International Travel',
  'Sustainable Tourism',
] as const;

export function JournalPage({
  initialArticleId = null,
  onSelectDestination,
  onSelectPackage,
  onClearInitialArticle,
}: JournalPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeArticleId, setActiveArticleId] = useState<string | null>(initialArticleId);

  const activeArticle = useMemo(
    () => JOURNAL_ARTICLES.find((a) => a.id === activeArticleId) ?? null,
    [activeArticleId],
  );

  const filtered = useMemo(() => {
    if (selectedCategory === 'All') return JOURNAL_ARTICLES;
    return JOURNAL_ARTICLES.filter((a) => a.category === selectedCategory);
  }, [selectedCategory]);

  if (activeArticle) {
    const relatedDest = DESTINATIONS.find((d) => d.id === activeArticle.relatedDestinationId);
    const relatedPkg = TRAVEL_PACKAGES.find((p) => p.id === activeArticle.relatedPackageId);

    return (
      <article className="pb-24">
        <div className="bg-[#153C35] text-[#F7F5EF] py-14 sm:py-20">
          <div className="max-w-4xl mx-auto px-5 sm:px-8 space-y-5">
            <button
              type="button"
              onClick={() => {
                setActiveArticleId(null);
                onClearInitialArticle();
              }}
              className="inline-flex items-center gap-2 text-sm text-[#D8C7A7] hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to Travel Journal</span>
            </button>
            <p className="text-xs sm:text-sm text-[#D8C7A7]">
              {activeArticle.category} · {activeArticle.readTime} · {activeArticle.dateLabel}
            </p>
            <h1 className="text-3xl sm:text-5xl font-semibold text-white leading-tight">
              {activeArticle.title}
            </h1>
            <p className="text-base sm:text-lg text-[#F7F5EF]/85 leading-relaxed">
              {activeArticle.intro}
            </p>
          </div>
        </div>

        <div className="max-w-4xl mx-auto px-5 sm:px-8 pt-10 space-y-10">
          <div className="aspect-[16/9] overflow-hidden rounded-xl border border-[#153C35]/10 dark:border-white/10">
            <ResilientImage
              src={activeArticle.image}
              alt={activeArticle.imageAlt}
              fallbackTitle={activeArticle.title}
              loading="eager"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="space-y-6 text-base sm:text-lg text-[#202522]/85 dark:text-[#EEF1ED]/85 leading-relaxed">
            {activeArticle.content.map((para) => (
              <p key={para}>{para}</p>
            ))}
          </div>

          <div className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-xl p-6 sm:p-8 space-y-3">
            <h2 className="text-xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">Practical Travel Tips</h2>
            <ul className="space-y-2 text-sm sm:text-base text-[#202522]/80 dark:text-[#EEF1ED]/80">
              {activeArticle.tips.map((tip) => (
                <li key={tip} className="flex items-start gap-2.5">
                  <span className="text-[#D98254] font-semibold">•</span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-[#153C35]/12 dark:border-white/12">
            {relatedDest && (
              <button
                type="button"
                onClick={() => onSelectDestination(relatedDest.id)}
                className="text-left p-5 bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-xl hover:border-[#153C35]/40 dark:hover:border-[#D8C7A7]/50 transition-colors space-y-1 cursor-pointer"
              >
                <p className="text-xs text-[#D98254] font-medium">Related Destination</p>
                <p className="text-lg font-semibold text-[#153C35] dark:text-[#D8C7A7]">{relatedDest.name}</p>
                <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65">{relatedDest.stateOrCountry}</p>
              </button>
            )}
            {relatedPkg && (
              <button
                type="button"
                onClick={() => onSelectPackage(relatedPkg)}
                className="text-left p-5 bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-xl hover:border-[#153C35]/40 dark:hover:border-[#D8C7A7]/50 transition-colors space-y-1 cursor-pointer"
              >
                <p className="text-xs text-[#D98254] font-medium">Related Sample Package</p>
                <p className="text-lg font-semibold text-[#153C35] dark:text-[#D8C7A7]">{relatedPkg.title}</p>
                <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65 tabular-nums">
                  {relatedPkg.duration} · {relatedPkg.priceDisplay}
                </p>
              </button>
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <div className="pb-24">
      <section className="bg-[#153C35] text-[#F7F5EF] py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-4">
          <p className="text-sm text-[#D8C7A7]">Travel Journal</p>
          <h1 className="text-4xl sm:text-5xl font-semibold text-white">
            Editorial stories, guides &amp; honest tips.
          </h1>
          <p className="text-base sm:text-lg text-[#F7F5EF]/80 max-w-2xl leading-relaxed">
            Original field notes covering India’s coffee hills, coastal walks, Himalayan escapes,
            and international slow-travel routes.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-10 space-y-10">
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                selectedCategory === category
                  ? 'bg-[#153C35] text-white border-[#153C35]'
                  : 'bg-white dark:bg-[#15221F] text-[#202522]/80 dark:text-[#EEF1ED]/80 border-[#153C35]/15 dark:border-white/14 hover:bg-[#F7F5EF] dark:hover:bg-[#1C2F2B]'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-xl p-10 text-center space-y-3">
            <h2 className="text-xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
              More {selectedCategory} stories coming soon
            </h2>
            <p className="text-sm text-[#202522]/70 dark:text-[#EEF1ED]/70">
              Browse all eight published articles in the journal directory.
            </p>
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className="px-4 py-2 text-sm font-medium text-white bg-[#153C35] rounded-lg cursor-pointer"
            >
              View All Articles
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filtered.map((article) => (
              <article
                key={article.id}
                className="group flex flex-col bg-white dark:bg-[#15221F] border border-[#153C35]/10 dark:border-white/10 rounded-xl overflow-hidden"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#D8C7A7]/25 dark:bg-[#D8C7A7]/12">
                  <ResilientImage
                    src={article.image}
                    alt={article.imageAlt}
                    fallbackTitle={article.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-col flex-1 justify-between p-6 space-y-4">
                  <div className="space-y-2">
                    <p className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60">
                      {article.category} · {article.readTime}
                    </p>
                    <h2 className="text-xl font-semibold text-[#153C35] dark:text-[#D8C7A7] group-hover:text-[#D98254] transition-colors">
                      {article.title}
                    </h2>
                    <p className="text-sm text-[#202522]/75 dark:text-[#EEF1ED]/75 leading-relaxed">{article.intro}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveArticleId(article.id);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#153C35] dark:text-[#D8C7A7] hover:text-[#D98254] pt-3 border-t border-[#153C35]/10 dark:border-white/10 cursor-pointer"
                  >
                    <span>Read Article</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
