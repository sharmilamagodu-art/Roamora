import { useMemo, useState } from 'react';
import { ArrowRight, Check, Search } from 'lucide-react';
import { ROAMORA_IMAGES } from '../data/destinations';
import { FOOD_PREFERENCES, MEAL_PLANS } from '../data/content';
import { getDishImage } from '../data/visualMedia';
import { MealCourse, REGIONAL_FOOD_MENU } from '../data/foodMenuAndHomestays';
import { useStore } from '../context/StoreContext';
import { ResilientImage } from '../components/ResilientImage';

interface FoodPageProps {
  onApplyToPlanner: (mealPlan: string, foodPrefs: string[], destinationName?: string) => void;
}

const COURSE_TABS: ('All' | MealCourse)[] = [
  'All',
  'Breakfast',
  'Lunch',
  'Dinner',
  'Traditional Meals',
  'Desserts',
];

export function FoodPage({ onApplyToPlanner }: FoodPageProps) {
  const { allDestinations } = useStore();
  // Full 30-dish regional menu state
  const [menuDiet, setMenuDiet] = useState<'All' | 'Vegetarian' | 'Non-Vegetarian'>('All');
  const [menuCourse, setMenuCourse] = useState<'All' | MealCourse>('All');
  const [menuSearch, setMenuSearch] = useState('');

  // Per-destination regional food explorer state
  const [selectedDestId, setSelectedDestId] = useState<string>('gokarna');
  const [dietFilter, setDietFilter] = useState<'All' | 'Vegetarian' | 'Non-Vegetarian'>('All');

  // Meal plan builder state
  const [selectedMealPlan, setSelectedMealPlan] = useState<string>('Breakfast Only');
  const [selectedPrefs, setSelectedPrefs] = useState<string[]>(['Vegetarian']);

  const filteredMenu = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    return REGIONAL_FOOD_MENU.filter((item) => {
      if (menuDiet !== 'All' && item.diet !== menuDiet) return false;
      if (menuCourse !== 'All' && item.course !== menuCourse) return false;
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.regionLabel.toLowerCase().includes(q) &&
        !item.course.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [menuDiet, menuCourse, menuSearch]);

  const vegCount = useMemo(
    () => REGIONAL_FOOD_MENU.filter((d) => d.diet === 'Vegetarian').length,
    [],
  );
  const nonVegCount = useMemo(
    () => REGIONAL_FOOD_MENU.filter((d) => d.diet === 'Non-Vegetarian').length,
    [],
  );

  const currentDest = useMemo(
    () => allDestinations.find((d) => d.id === selectedDestId) ?? allDestinations[0],
    [allDestinations, selectedDestId],
  );

  const visibleDishes = useMemo(() => {
    if (dietFilter === 'All') return currentDest.localFoods;
    return currentDest.localFoods.filter(
      (dish) => dish.diet === dietFilter || dish.diet === 'Both Available',
    );
  }, [currentDest, dietFilter]);

  const togglePref = (id: string) => {
    setSelectedPrefs((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <div className="pb-24 bg-[#F7F5EF] dark:bg-[#0E1715]">
      <section className="bg-[#153C35] dark:bg-[#091210] text-[#F7F5EF] py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-sm text-[#D8C7A7]">Food &amp; Regional Menu</p>
            <h1 className="text-4xl sm:text-5xl font-semibold text-white">
              Regional cuisines &amp; full travel menu.
            </h1>
            <p className="text-base sm:text-lg text-[#F7F5EF]/80 leading-relaxed max-w-2xl">
              Explore {REGIONAL_FOOD_MENU.length} famous regional dishes ({vegCount} vegetarian &amp;{' '}
              {nonVegCount} non-vegetarian) across breakfast, lunch, dinner, traditional banana-leaf
              meals, and desserts—each matched with dish-specific photography.
            </p>
          </div>
          <div className="lg:col-span-5">
            <div className="aspect-[4/3] overflow-hidden rounded-xl border border-white/15">
              <ResilientImage
                src={ROAMORA_IMAGES.regionalCuisine}
                alt="Traditional regional South Indian meal with appam, curries, and brass coffee tumbler"
                fallbackTitle="Regional Cuisine"
                loading="eager"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-14 space-y-20">
        {/* 1. Complete 30-Dish Signature Regional Food Menu */}
        <section className="space-y-7">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="text-sm font-medium text-[#D98254]">Signature Travel Menu</p>
              <h2 className="text-3xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                {vegCount} Vegetarian &amp; {nonVegCount} Non-Vegetarian Varieties
              </h2>
              <p className="text-sm text-[#202522]/70 dark:text-[#EEF1ED]/70">
                Browse by meal course (Breakfast, Lunch, Dinner, Traditional Meals, Desserts) and
                dietary classification. Every dish displays a tailored photograph.
              </p>
            </div>

            <div className="relative w-full lg:w-72">
              <Search
                className="w-4 h-4 text-[#153C35]/50 dark:text-[#D8C7A7]/60 absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={menuSearch}
                onChange={(e) => setMenuSearch(e.target.value)}
                placeholder="Search dish or region..."
                aria-label="Search signature menu"
                className="w-full pl-10 pr-4 py-2 text-sm rounded-lg bg-white dark:bg-[#15221F] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
              />
            </div>
          </div>

          {/* Interactive filter controls */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-[#153C35]/12 dark:border-white/12">
            {/* Course tabs */}
            <div className="flex flex-wrap items-center gap-1.5">
              {COURSE_TABS.map((course) => (
                <button
                  key={course}
                  type="button"
                  onClick={() => setMenuCourse(course)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    menuCourse === course
                      ? 'bg-[#153C35] text-white dark:bg-[#D98254]'
                      : 'bg-white dark:bg-[#15221F] text-[#202522]/80 dark:text-[#EEF1ED]/80 border border-[#153C35]/14 dark:border-white/14 hover:border-[#D98254]'
                  }`}
                >
                  {course}
                </button>
              ))}
            </div>

            {/* Diet segmented control */}
            <div className="inline-flex items-center gap-1 p-1 bg-white dark:bg-[#15221F] border border-[#153C35]/15 dark:border-white/14 rounded-lg self-start">
              {(
                [
                  { id: 'All', label: `All (${REGIONAL_FOOD_MENU.length})` },
                  { id: 'Vegetarian', label: `Vegetarian (${vegCount})` },
                  { id: 'Non-Vegetarian', label: `Non-Veg (${nonVegCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMenuDiet(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    menuDiet === tab.id
                      ? tab.id === 'Vegetarian'
                        ? 'bg-emerald-800 text-white'
                        : tab.id === 'Non-Vegetarian'
                          ? 'bg-rose-800 text-white'
                          : 'bg-[#153C35] text-white'
                      : 'text-[#202522]/75 dark:text-[#EEF1ED]/75 hover:text-[#153C35] dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <p className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60 tabular-nums">
            Showing {filteredMenu.length} of {REGIONAL_FOOD_MENU.length} regional menu dishes
            {menuCourse !== 'All' ? ` · ${menuCourse}` : ''}
            {menuDiet !== 'All' ? ` · ${menuDiet}` : ''}
          </p>

          {filteredMenu.length === 0 ? (
            <div className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-xl p-10 text-center space-y-3">
              <p className="text-sm text-[#202522]/75 dark:text-[#EEF1ED]/75">
                No dishes match that filter combination.
              </p>
              <button
                type="button"
                onClick={() => {
                  setMenuDiet('All');
                  setMenuCourse('All');
                  setMenuSearch('');
                }}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-[#153C35] text-white cursor-pointer"
              >
                Reset Menu Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredMenu.map((item) => {
                const isVeg = item.diet === 'Vegetarian';
                return (
                  <article
                    key={item.id}
                    className="bg-white dark:bg-[#15221F] border border-[#153C35]/10 dark:border-white/10 rounded-xl overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-[#D8C7A7]/20">
                      <ResilientImage
                        src={item.image}
                        alt={`Illustrative serving of ${item.name}`}
                        fallbackTitle={item.name}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                    <div className="p-5 space-y-2 flex-1 flex flex-col">
                      <div className="flex items-center justify-between gap-2 text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65">
                        <span>
                          <span
                            className={
                              isVeg
                                ? 'text-emerald-700 dark:text-emerald-300 font-semibold'
                                : 'text-rose-700 dark:text-rose-300 font-semibold'
                            }
                          >
                            {item.diet}
                          </span>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span>{item.course}</span>
                        </span>
                        <span className="tabular-nums font-medium text-[#153C35] dark:text-[#D8C7A7]">
                          {item.indicativePrice}
                        </span>
                      </div>
                      <h3 className="text-lg font-semibold text-[#153C35] dark:text-[#F7F5EF] leading-snug">
                        {item.name}
                      </h3>
                      <p className="text-xs text-[#D98254] font-medium">
                        {item.regionLabel} · {item.spiceLevel} spice
                      </p>
                      <p className="text-sm text-[#202522]/75 dark:text-[#EEF1ED]/75 leading-relaxed pt-1 flex-1">
                        {item.description}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* 2. Per-Destination Cuisine Explorer (All 30 Destinations) */}
        <section className="space-y-8 pt-6 border-t border-[#153C35]/12 dark:border-white/12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="text-sm font-medium text-[#D98254]">By Destination</p>
              <h2 className="text-3xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                Local dishes across all {allDestinations.length} destinations
              </h2>
              <p className="text-sm text-[#202522]/70 dark:text-[#EEF1ED]/70">
                Select any destination to preview its local specialities with distinct dish-matched
                visuals (separate from package-included meals).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                aria-label="Choose destination for local food guide"
                value={selectedDestId}
                onChange={(e) => setSelectedDestId(e.target.value)}
                className="px-3.5 py-2.5 text-sm bg-white dark:bg-[#15221F] border border-[#153C35]/20 dark:border-white/18 rounded-lg text-[#202522] dark:text-[#EEF1ED]"
              >
                {allDestinations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} — {d.stateOrCountry}
                  </option>
                ))}
              </select>

              <div className="inline-flex items-center gap-1 p-1 bg-white dark:bg-[#15221F] border border-[#153C35]/15 dark:border-white/14 rounded-lg">
                {(['All', 'Vegetarian', 'Non-Vegetarian'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setDietFilter(option)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      dietFilter === option
                        ? 'bg-[#153C35] text-white'
                        : 'text-[#202522]/75 dark:text-[#EEF1ED]/75 hover:text-[#153C35] dark:hover:text-[#F7F5EF]'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleDishes.map((dish) => {
              const img = getDishImage(dish.name, dish.diet, currentDest.id);
              const isVeg = dish.diet === 'Vegetarian';
              const isNonVeg = dish.diet === 'Non-Vegetarian';
              return (
                <article
                  key={dish.name}
                  className="bg-white dark:bg-[#15221F] border border-[#153C35]/10 dark:border-white/10 rounded-xl overflow-hidden flex flex-col"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden bg-[#D8C7A7]/25">
                    <ResilientImage
                      src={img.src}
                      alt={img.alt}
                      fallbackTitle={dish.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6 space-y-2 flex-1">
                    <p className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60">
                      {currentDest.name} ·{' '}
                      <span
                        className={
                          isVeg
                            ? 'text-emerald-700 dark:text-emerald-300 font-semibold'
                            : isNonVeg
                              ? 'text-rose-700 dark:text-rose-300 font-semibold'
                              : 'text-[#202522]/80 dark:text-[#EEF1ED]/80 font-semibold'
                        }
                      >
                        {dish.diet}
                      </span>
                    </p>
                    <h3 className="text-xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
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
        </section>

        {/* 3. Interactive Meal Plan & Dietary Preference Builder */}
        <section className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-2xl p-6 sm:p-10 space-y-10">
          <div className="space-y-2 max-w-2xl">
            <p className="text-sm font-medium text-[#D98254]">Meal Plan Builder</p>
            <h2 className="text-3xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
              Select your preferred meal plan &amp; dietary notes.
            </h2>
            <p className="text-sm text-[#202522]/70 dark:text-[#EEF1ED]/70">
              Meals are only included when explicitly listed in your selected package. Carry your
              selections straight into the Custom Trip Planning form below.
            </p>
          </div>

          <div className="space-y-4">
            <h3 className="font-sans text-sm font-semibold text-[#153C35] dark:text-[#D8C7A7]">
              1. Choose a meal plan
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {MEAL_PLANS.map((plan) => {
                const active = selectedMealPlan === plan.id;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedMealPlan(plan.id)}
                    className={`text-left p-5 rounded-xl border transition-colors space-y-2 cursor-pointer ${
                      active
                        ? 'bg-[#153C35] text-white border-[#153C35]'
                        : 'bg-[#F7F5EF] dark:bg-[#0E1715] text-[#202522] dark:text-[#EEF1ED] border-[#153C35]/15 dark:border-white/14 hover:border-[#D98254]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-base">{plan.title}</span>
                      {active && <Check className="w-4 h-4 text-[#D8C7A7]" aria-hidden="true" />}
                    </div>
                    <p
                      className={`text-xs leading-relaxed ${
                        active ? 'text-white/80' : 'text-[#202522]/70 dark:text-[#EEF1ED]/70'
                      }`}
                    >
                      {plan.summary}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-sans text-sm font-semibold text-[#153C35] dark:text-[#D8C7A7]">
              2. Select dietary preferences
            </h3>
            <div className="flex flex-wrap gap-2.5">
              {FOOD_PREFERENCES.map((pref) => {
                const active = selectedPrefs.includes(pref.id);
                return (
                  <button
                    key={pref.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => togglePref(pref.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#153C35] text-white border-[#153C35]'
                        : 'bg-[#F7F5EF] dark:bg-[#0E1715] text-[#202522]/85 dark:text-[#EEF1ED]/85 border-[#153C35]/15 dark:border-white/14 hover:border-[#D98254]'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5 text-[#D8C7A7]" aria-hidden="true" />}
                    <span>{pref.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-[#153C35]/10 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs sm:text-sm text-[#202522]/75 dark:text-[#EEF1ED]/75">
              Selection: <strong className="text-[#153C35] dark:text-[#D8C7A7]">{selectedMealPlan}</strong>
              {selectedPrefs.length > 0 ? ` · ${selectedPrefs.join(', ')}` : ''}
            </p>
            <button
              type="button"
              onClick={() => onApplyToPlanner(selectedMealPlan, selectedPrefs, currentDest.name)}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#D98254] rounded-lg hover:bg-[#C57044] transition-colors cursor-pointer shrink-0"
            >
              <span>Apply to Trip Planner</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
