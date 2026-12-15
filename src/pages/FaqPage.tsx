import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { FAQ_GROUPS } from '../data/content';
import { PageRoute } from '../types/roamora';

interface FaqPageProps {
  onNavigate: (page: PageRoute) => void;
}

export function FaqPage({ onNavigate }: FaqPageProps) {
  const [openKey, setOpenKey] = useState<string>('general-0');

  return (
    <div className="pb-24">
      <section className="bg-[#153C35] text-[#F7F5EF] py-16 sm:py-24">
        <div className="max-w-4xl mx-auto px-5 sm:px-8 space-y-4">
          <p className="text-sm text-[#D8C7A7]">Frequently Asked Questions</p>
          <h1 className="text-4xl sm:text-5xl font-semibold text-white">
            Clear answers before you plan.
          </h1>
          <p className="text-base sm:text-lg text-[#F7F5EF]/80 leading-relaxed">
            Everything you need to know about destinations, sample packages, accommodation
            categories, meal preferences, and how travel enquiries work.
          </p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-5 sm:px-8 pt-12 space-y-12">
        {FAQ_GROUPS.map((group) => (
          <section key={group.id} className="space-y-4">
            <h2 className="text-2xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">{group.title}</h2>
            <div className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-xl divide-y divide-[#153C35]/10 dark:divide-white/10 overflow-hidden">
              {group.items.map((item, idx) => {
                const key = `${group.id}-${idx}`;
                const isOpen = openKey === key;
                return (
                  <div key={item.question}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenKey(isOpen ? '' : key)}
                      className="w-full px-6 py-4.5 flex items-center justify-between gap-4 text-left hover:bg-[#F7F5EF] dark:hover:bg-[#1C2F2B]/70 transition-colors cursor-pointer"
                    >
                      <span className="text-sm sm:text-base font-medium text-[#153C35] dark:text-[#D8C7A7]">
                        {item.question}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#153C35]/65 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-5 text-sm sm:text-base text-[#202522]/80 dark:text-[#EEF1ED]/80 leading-relaxed">
                        {item.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ))}

        <div className="bg-[#D8C7A7]/25 dark:bg-[#D8C7A7]/12 border border-[#D8C7A7] rounded-2xl p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">Still have a question?</h2>
            <p className="text-sm text-[#202522]/80 dark:text-[#EEF1ED]/80">
              Send us a message directly or start a customised travel enquiry.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="px-4 py-2.5 text-sm font-medium text-[#153C35] dark:text-[#D8C7A7] bg-white dark:bg-[#15221F] border border-[#153C35]/25 dark:border-white/22 rounded-lg hover:bg-[#F7F5EF] dark:hover:bg-[#1C2F2B] cursor-pointer"
            >
              Contact Us
            </button>
            <button
              type="button"
              onClick={() => onNavigate('plan')}
              className="px-4 py-2.5 text-sm font-medium text-white bg-[#153C35] rounded-lg hover:bg-[#0F2C27] cursor-pointer"
            >
              Plan Your Journey
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
