import { ArrowRight } from 'lucide-react';
import { ROAMORA_IMAGES } from '../data/destinations';
import { PageRoute } from '../types/roamora';
import { ResilientImage } from '../components/ResilientImage';

interface AboutPageProps {
  onNavigate: (page: PageRoute) => void;
}

const APPROACH_ITEMS = [
  'Explore destinations.',
  'Discover local experiences.',
  'Compare stay preferences.',
  'Understand food options.',
  'Plan journeys according to individual requirements.',
];

const VALUES = [
  {
    number: '01.',
    title: 'Exploration',
    detail: 'Encouraging thoughtful curiosity across both familiar escapes and quieter offbeat valleys.',
  },
  {
    number: '02.',
    title: 'Authenticity',
    detail: 'Honest destination descriptions, local community context, and realistic stay categories.',
  },
  {
    number: '03.',
    title: 'Transparency',
    detail: 'Clear distinction between illustrative academic sample prices, enquiries, and confirmed bookings.',
  },
  {
    number: '04.',
    title: 'Customer convenience',
    detail: 'Bringing guides, packages, accommodation tiers, cuisine notes, and enquiries together seamlessly.',
  },
  {
    number: '05.',
    title: 'Responsible tourism',
    detail: 'Respecting local customs, permit rules, fragile mountain ecosystems, and community islands.',
  },
];

export function AboutPage({ onNavigate }: AboutPageProps) {
  return (
    <div className="pb-24">
      <section className="bg-[#153C35] text-[#F7F5EF] py-20 sm:py-28">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 max-w-4xl space-y-5">
          <p className="text-sm text-[#D8C7A7]">About ROAMORA</p>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold text-white leading-[1.08]">
            Discover the Story Behind ROAMORA.
          </h1>
          <p className="text-base sm:text-lg text-[#F7F5EF]/85 leading-relaxed max-w-2xl">
            ROAMORA is a travel and tourism platform created to make discovering and planning
            journeys simpler, more inspiring and more accessible. We bring together destination
            information, accommodation choices, local food experiences and personalised travel
            enquiries.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-5 sm:px-8 -mt-10">
        <div className="aspect-[16/7] w-full overflow-hidden rounded-2xl border border-[#153C35]/12 dark:border-white/12 bg-[#D8C7A7]/30 dark:bg-[#D8C7A7]/14">
          <ResilientImage
            src={ROAMORA_IMAGES.baliTerraces}
            alt="Stepped green rice terraces overlooking a quiet mountain valley at sunrise"
            fallbackTitle="ROAMORA Story"
            loading="eager"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-20 grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white dark:bg-[#15221F] border border-[#153C35]/10 dark:border-white/10 rounded-xl p-8 sm:p-10 space-y-3">
          <p className="text-sm font-medium text-[#D98254]">Our Vision</p>
          <h2 className="text-2xl sm:text-3xl font-semibold text-[#153C35] dark:text-[#D8C7A7] leading-snug">
            “To create a seamless travel discovery experience that connects people with meaningful
            destinations, experiences and memories.”
          </h2>
        </div>

        <div className="bg-white dark:bg-[#15221F] border border-[#153C35]/10 dark:border-white/10 rounded-xl p-8 sm:p-10 space-y-3">
          <p className="text-sm font-medium text-[#D98254]">Our Mission</p>
          <h2 className="text-2xl sm:text-3xl font-semibold text-[#153C35] dark:text-[#D8C7A7] leading-snug">
            “To simplify travel planning through accessible destination information, flexible travel
            choices and personalised itinerary enquiries.”
          </h2>
        </div>
      </section>

      <section className="bg-white dark:bg-[#15221F] border-y border-[#153C35]/10 dark:border-white/10 py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-sm font-medium text-[#D98254]">Our Approach</p>
            <h2 className="text-3xl sm:text-4xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
              Structured discovery before any commitment.
            </h2>
            <p className="text-base text-[#202522]/75 dark:text-[#EEF1ED]/75 leading-relaxed">
              Travellers make better decisions when realistic accommodation tiers, local dining
              traditions, and seasonal realities sit side by side.
            </p>
          </div>

          <ol className="lg:col-span-7 divide-y divide-[#153C35]/12 dark:divide-white/12 border-y border-[#153C35]/12 dark:border-white/12">
            {APPROACH_ITEMS.map((item, idx) => (
              <li key={item} className="py-5 flex items-baseline gap-4">
                <span className="font-display text-xl text-[#D98254] tabular-nums">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <span className="text-lg font-medium text-[#153C35] dark:text-[#D8C7A7]">{item}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-20 space-y-10">
        <div className="max-w-2xl space-y-3">
          <p className="text-sm font-medium text-[#D98254]">Our Values</p>
          <h2 className="text-3xl sm:text-4xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
            Principles behind every guide and form.
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {VALUES.map((val) => (
            <article
              key={val.title}
              className="bg-white dark:bg-[#15221F] border border-[#153C35]/10 dark:border-white/10 rounded-xl p-6 space-y-2.5"
            >
              <p className="text-xs text-[#D98254] tabular-nums font-medium">{val.number}</p>
              <h3 className="text-xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">{val.title}</h3>
              <p className="text-sm text-[#202522]/75 dark:text-[#EEF1ED]/75 leading-relaxed">{val.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="bg-[#D8C7A7]/25 dark:bg-[#D8C7A7]/12 border border-[#D8C7A7] rounded-2xl p-8 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">Academic Project Note</h2>
            <p className="text-sm text-[#202522]/80 dark:text-[#EEF1ED]/80 leading-relaxed">
              ROAMORA is developed as an MCA website development project demonstrating brand
              identity, responsive architecture, structured destination discovery, and custom travel
              enquiry workflows. It intentionally avoids invented founding histories, fabricated
              employee counts, awards, live supplier claims, or payment processing.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('plan')}
            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#153C35] rounded-lg hover:bg-[#0F2C27] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Try the Trip Planner</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}
