import { DESTINATIONS } from './destinations.ts';
import { getDestinationEnrichment } from './hiddenGemsAndRoutes.ts';
import { TRAVEL_PACKAGES } from './packagesAndStays.ts';
import type { Destination, ItineraryDayItem } from '../types/roamora.ts';

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function findMentionedDestinations(query: string): Destination[] {
  const norm = normalize(query);
  const matches: Destination[] = [];
  for (const dest of DESTINATIONS) {
    const nameNorm = normalize(dest.name);
    const idNorm = normalize(dest.id.replace(/-/g, ' '));
    const stateNorm = normalize(dest.stateOrCountry);
    const tokens = nameNorm.split(' ').filter((t) => t.length >= 4);
    const directHit =
      norm.includes(nameNorm) ||
      norm.includes(idNorm) ||
      (tokens.length > 0 && tokens.some((t) => norm.includes(t)));
    const stateHit =
      (stateNorm.includes('maldives') && norm.includes('maldives')) ||
      (stateNorm.includes('vietnam') && norm.includes('vietnam')) ||
      (stateNorm.includes('indonesia') && norm.includes('bali')) ||
      (stateNorm.includes('arunachal') && norm.includes('arunachal')) ||
      (stateNorm.includes('nagaland') && norm.includes('nagaland')) ||
      (stateNorm.includes('assam') && norm.includes('assam'));
    if (directHit || stateHit) {
      matches.push(dest);
    }
  }
  return matches;
}

function formatSingleDestinationBrief(dest: Destination): string {
  const enr = getDestinationEnrichment(dest.id);
  const pkgs = TRAVEL_PACKAGES.filter((p) => p.destinationId === dest.id);
  const lines: string[] = [];

  lines.push(
    `Planning Guide: ${dest.name} (${dest.stateOrCountry} · ${dest.region}${enr ? ` · ${enr.discoveryStatus}` : ''})`,
  );
  lines.push('');
  lines.push(`${dest.shortDescription}`);
  if (enr?.whySpecial) {
    lines.push(`Why it stands out: ${enr.whySpecial}`);
  }

  lines.push('');
  lines.push(`• Best season: ${dest.bestTimeToVisit}`);
  lines.push(`• Suggested duration: ${dest.suggestedDuration}`);
  lines.push(`• Indicative budget: ${dest.approximateBudget} (illustrative academic guide only)`);
  if (enr) {
    lines.push(
      `• Access & adventure: ${enr.accessibilityLevel} access · ${enr.adventureLevel} adventure level`,
    );
    lines.push(`• Nearest airport: ${enr.nearestAirport}`);
    lines.push(`• Nearest rail gateway: ${enr.nearestRail}`);
  }

  if (dest.specialAdvisory) {
    lines.push('');
    lines.push(`Important advisory: ${dest.specialAdvisory}`);
  }

  if (enr?.waterTransfer) {
    lines.push('');
    lines.push(
      `Water / Ferry Transfer: ${enr.waterTransfer.serviceType} from ${enr.waterTransfer.departureTerminal} to ${enr.waterTransfer.arrivalPoint}. ${enr.waterTransfer.bookingAndPermitNote}`,
    );
  }

  if (dest.attractions.length > 0) {
    lines.push('');
    lines.push(`Key sights: ${dest.attractions.slice(0, 4).join(' · ')}`);
  }

  if (dest.localFoods.length > 0) {
    lines.push(
      `Regional dishes to try: ${dest.localFoods
        .slice(0, 3)
        .map((f) => `${f.name} (${f.diet})`)
        .join(', ')}`,
    );
  }

  if (enr?.responsibleTourism && enr.responsibleTourism.length > 0) {
    lines.push('');
    lines.push('Good to know & responsible travel:');
    for (const tip of enr.responsibleTourism.slice(0, 3)) {
      lines.push(`- ${tip}`);
    }
  }

  if (pkgs.length > 0) {
    lines.push('');
    lines.push(
      `Sample ROAMORA package: ${pkgs[0].title} (${pkgs[0].duration} · ${pkgs[0].priceDisplay} — enquiry-based demonstration).`,
    );
  }

  return lines.join('\n');
}

function formatComparison(a: Destination, b: Destination): string {
  const ea = getDestinationEnrichment(a.id);
  const eb = getDestinationEnrichment(b.id);
  const lines = [
    `Comparison: ${a.name} vs ${b.name}`,
    '',
    `1. ${a.name} (${a.stateOrCountry}${ea ? ` · ${ea.discoveryStatus}` : ''})`,
    `• Theme: ${a.theme}`,
    `• Best season: ${a.bestTimeToVisit} · Duration: ${a.suggestedDuration}`,
    `• Access / Adventure: ${ea ? `${ea.accessibilityLevel} access · ${ea.adventureLevel} adventure` : a.budgetTier}`,
    `• Indicative budget: ${a.approximateBudget}`,
    `• Top highlights: ${a.attractions.slice(0, 3).join(', ')}`,
    ...(a.specialAdvisory ? [`• Note: ${a.specialAdvisory}`] : []),
    '',
    `2. ${b.name} (${b.stateOrCountry}${eb ? ` · ${eb.discoveryStatus}` : ''})`,
    `• Theme: ${b.theme}`,
    `• Best season: ${b.bestTimeToVisit} · Duration: ${b.suggestedDuration}`,
    `• Access / Adventure: ${eb ? `${eb.accessibilityLevel} access · ${eb.adventureLevel} adventure` : b.budgetTier}`,
    `• Indicative budget: ${b.approximateBudget}`,
    `• Top highlights: ${b.attractions.slice(0, 3).join(', ')}`,
    ...(b.specialAdvisory ? [`• Note: ${b.specialAdvisory}`] : []),
    '',
    `Which suits you best: Choose ${a.name} if you prefer ${a.categories.slice(0, 2).join(' & ').toLowerCase()}, or ${b.name} for ${b.categories.slice(0, 2).join(' & ').toLowerCase()}.`,
  ];
  return lines.join('\n');
}

export function answerConciergeQuery(query: string): string {
  const norm = normalize(query);
  const mentioned = findMentionedDestinations(query);

  // Side-by-side comparison
  if (mentioned.length >= 2 && (norm.includes('compare') || norm.includes(' vs ') || norm.includes('difference') || norm.includes('or'))) {
    return formatComparison(mentioned[0], mentioned[1]);
  }

  // Single destination deep dive
  if (mentioned.length === 1) {
    return formatSingleDestinationBrief(mentioned[0]);
  }

  // Meal plans & food queries
  if (norm.includes('meal') || norm.includes('food') || norm.includes('vegetarian') || norm.includes('vegan') || norm.includes('jain') || norm.includes('cuisine')) {
    return [
      'ROAMORA Meal Plans & Regional Cuisine Guide',
      '',
      'Package meal plans are separate from local dining recommendations:',
      '• Breakfast only — ideal if you want to explore local cafes and regional kitchens during the day.',
      '• Breakfast & dinner — best for remote hill valleys and plantation stays (Coorg, Tirthan, Ziro, Sidemen).',
      '• Full board / flexible — selectable inside the Custom Trip Planner.',
      '',
      'Dietary filters supported: Pure vegetarian, Non-vegetarian, Vegan, Jain, No onion & no garlic, and Seafood preference, plus an allergy notes field. Note that specific restaurant dietary fulfilment must always be confirmed directly before travel.',
      '',
      'Sample regional highlights: Coorg (Pandi Curry / Kadambuttu), Munnar (Appam & Stew), Majuli (Assamese Khar & Masor Tenga), Ziro (Apatani bamboo-shoot dishes), Fulidhoo (Mas Huni & Garudhiya), and Ha Giang (Thang Co / Pho).',
    ].join('\n');
  }

  // Package & pricing queries
  if (norm.includes('package') || norm.includes('price') || norm.includes('cost') || norm.includes('coupon') || norm.includes('discount')) {
    const priced = TRAVEL_PACKAGES.filter((p) => p.indicativePriceInr !== null);
    return [
      'ROAMORA Sample Packages (Academic Demonstration)',
      '',
      'All shown prices are illustrative only, not guaranteed live fares:',
      ...priced.map((p) => `• ${p.title} (${p.duration}) — ${p.priceDisplay}`),
      '',
      `Plus ${TRAVEL_PACKAGES.length - priced.length} additional enquiry-based itinerary templates across India and international destinations. You can also test clearly labelled demonstration coupon codes (DEMO10, SAMPLE1500, SOLODEMO) on the Packages page.`,
    ].join('\n');
  }

  // Regional / theme / season recommendation scoring
  const scored = DESTINATIONS.map((d) => {
    const enr = getDestinationEnrichment(d.id);
    const haystack = normalize(
      [
        d.name,
        d.stateOrCountry,
        d.region,
        d.theme,
        d.shortDescription,
        d.bestTimeToVisit,
        d.suggestedDuration,
        d.budgetTier,
        d.categories.join(' '),
        d.seasonTags.join(' '),
        d.attractions.join(' '),
        d.thingsToDo.join(' '),
        enr?.subRegion ?? '',
        enr?.discoveryStatus ?? '',
        enr?.discoveryCategory ?? '',
        enr?.whySpecial ?? '',
      ].join(' '),
    );
    let score = 0;
    const words = norm.split(' ').filter((w) => w.length >= 3);
    for (const w of words) {
      if (haystack.includes(w)) score += 2;
    }
    if ((norm.includes('south india') || norm.includes('southern')) && enr?.subRegion === 'South India') score += 8;
    if ((norm.includes('north india') || norm.includes('himalaya')) && (enr?.subRegion === 'Himalayan Region' || enr?.subRegion === 'North India')) score += 8;
    if ((norm.includes('northeast') || norm.includes('north east')) && enr?.subRegion === 'Northeast India') score += 8;
    if (norm.includes('international') && d.region === 'International') score += 6;
    if ((norm.includes('hill') || norm.includes('mountain') || norm.includes('tea') || norm.includes('coffee')) && (haystack.includes('hill') || haystack.includes('mountain') || haystack.includes('valley') || haystack.includes('plantation'))) score += 5;
    if ((norm.includes('quiet') || norm.includes('hidden') || norm.includes('offbeat') || norm.includes('lesser')) && (enr?.discoveryStatus === 'Lesser-Known' || enr?.discoveryStatus === 'Offbeat')) score += 5;
    if ((norm.includes('beach') || norm.includes('island') || norm.includes('coast') || norm.includes('ferry')) && (haystack.includes('beach') || haystack.includes('island') || Boolean(enr?.waterTransfer))) score += 6;
    if ((norm.includes('trek') || norm.includes('hike') || norm.includes('adventure')) && (haystack.includes('trek') || enr?.adventureLevel === 'High')) score += 5;
    if (norm.includes('3 day') || norm.includes('3-day') || norm.includes('weekend')) {
      if (d.suggestedDuration.includes('2') || d.suggestedDuration.includes('3') || d.suggestedDuration.includes('4')) score += 3;
    }
    return { dest: d, enr, score };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  if (scored.length > 0) {
    const lines = ['Here are the best-matching destinations from the ROAMORA catalogue:', ''];
    for (const { dest, enr } of scored) {
      lines.push(
        `• ${dest.name} (${dest.stateOrCountry}${enr ? ` · ${enr.discoveryStatus}` : ''}) — ${dest.theme}. Best: ${dest.bestTimeToVisit} · ${dest.suggestedDuration}.`,
      );
      if (enr?.whySpecial) {
        lines.push(`  Why visit: ${enr.whySpecial}`);
      }
    }
    lines.push('');
    lines.push('Ask me about any single destination (e.g. "What should I know before planning Fulidhoo, Maldives?") for routes, water transfers, local food, and readiness advisories.');
    return lines.join('\n');
  }

  // Fallback general summary
  return [
    `I can help you explore all ${DESTINATIONS.length} curated ROAMORA destinations:`,
    '• Local / South India (11): Coorg, Gokarna, Munnar, Gandikota, Kolukkumalai, Chikmagalur, Hampi, Sakleshpur, Wayanad, Badami & Pattadakal, and Dandeli.',
    '• National India (11): Manali, Goa, Tirthan Valley, Majuli, Dzükou Valley, Ziro Valley, Spiti Valley, Dawki & Shnongpdeng, Udaipur & Kumbhalgarh, Swaraj Dweep (Havelock), and Orchha.',
    '• International (8): Bali (Sidemen), Nusa Penida, Fulidhoo (Maldives), Ha Giang Loop, Sapa & Mu Cang Chai, Ella (Sri Lanka), Paro & Punakha (Bhutan), and Kyōto & Arashiyama (Japan).',
    '',
    'Try asking:',
    '- "What should I know before planning Fulidhoo, Maldives?"',
    '- "Compare Dzükou Valley and Tirthan Valley for trekking."',
    '- "Suggest a quiet 3-day hillside trip in South India."',
    '- "Explain ROAMORA meal plans and demo coupons."',
  ].join('\n');
}

export function localCatalogueSearch(
  query: string,
  filterKind?: 'all' | 'destination' | 'package',
) {
  const norm = normalize(query);
  const words = norm.split(' ').filter((w) => w.length >= 2);

  const items = [
    ...DESTINATIONS.map((d) => {
      const enr = getDestinationEnrichment(d.id);
      return {
        kind: 'destination' as const,
        id: d.id,
        destinationId: d.id,
        title: d.name,
        subtitle: `${d.stateOrCountry} · ${enr?.discoveryStatus ?? d.region}`,
        summary: d.shortDescription,
        image: d.image,
        meta: `${d.suggestedDuration} · ${d.budgetTier} · ${d.bestTimeToVisit}`,
        haystack: normalize(
          [
            d.name,
            d.stateOrCountry,
            d.region,
            d.theme,
            d.shortDescription,
            d.geography,
            d.bestTimeToVisit,
            d.categories.join(' '),
            d.seasonTags.join(' '),
            d.attractions.join(' '),
            d.thingsToDo.join(' '),
            d.localFoods.map((f) => `${f.name} ${f.diet}`).join(' '),
            enr?.subRegion ?? '',
            enr?.discoveryStatus ?? '',
            enr?.discoveryCategory ?? '',
            enr?.whySpecial ?? '',
          ].join(' '),
        ),
      };
    }),
    ...TRAVEL_PACKAGES.map((p) => ({
      kind: 'package' as const,
      id: p.id,
      destinationId: p.destinationId,
      title: p.title,
      subtitle: `${p.destinationName}, ${p.stateOrCountry} · Sample Package`,
      summary: p.shortIntro,
      image: p.image,
      meta: `${p.duration} · ${p.comfortTier} · ${p.priceDisplay}`,
      haystack: normalize(
        [
          p.title,
          p.destinationName,
          p.stateOrCountry,
          p.region,
          p.duration,
          p.comfortTier,
          p.shortIntro,
          p.attractions.join(' '),
        ].join(' '),
      ),
    })),
  ];

  const pool =
    filterKind === 'destination' || filterKind === 'package'
      ? items.filter((item) => item.kind === filterKind)
      : items;

  const ranked = pool
    .map((item) => {
      let hits = 0;
      if (norm && item.title.toLowerCase().includes(norm)) hits += 6;
      for (const w of words) {
        if (item.haystack.includes(w)) hits += 1;
      }
      const denom = Math.max(words.length + 2, 1);
      const score = Number(Math.min(0.98, Math.max(0.25, hits / denom)).toFixed(4));
      return {
        kind: item.kind,
        id: item.id,
        destinationId: item.destinationId,
        title: item.title,
        subtitle: item.subtitle,
        summary: item.summary,
        image: item.image,
        meta: item.meta,
        hits,
        score,
      };
    })
    .sort((a, b) => b.hits - a.hits || b.score - a.score)
    .slice(0, 8)
    .map(({ hits: _hits, ...rest }) => rest);

  return ranked;
}

export interface SmartItineraryRequest {
  destinations: string[];
  dayCount: number;
  travellerType: string;
  transportModes: string[];
  interests: string[];
  accommodation: string;
  mealPlan: string;
  foodPreferences: string[];
  budget: string;
  startingLocation?: string;
}

export interface SmartItineraryResponse {
  days: ItineraryDayItem[];
  highlights: string[];
  packingTips: string[];
  readinessNotes: string[];
}

export function buildSmartItinerary(req: SmartItineraryRequest): SmartItineraryResponse {
  const targets = req.destinations.length > 0 ? req.destinations : ['Coorg'];
  const count = Math.min(12, Math.max(2, Number(req.dayCount) || 4));
  const isRider = req.travellerType.toLowerCase().includes('rider') || req.travellerType.toLowerCase().includes('self-drive');
  const isSolo = req.travellerType.toLowerCase().includes('solo');
  const wantsVeg = req.foodPreferences.some((f) =>
    ['Pure vegetarian', 'Vegan', 'Jain', 'No onion and no garlic'].includes(f),
  );

  const days: ItineraryDayItem[] = [];
  const highlightsSet = new Set<string>();
  const packingSet = new Set<string>([
    'Government-issued photo ID (plus passport/visa documents for international trips)',
    'Reusable water bottle and small dry bag for waste-free trails',
    'Comfortable walking footwear suited to uneven village or hill paths',
  ]);
  const readinessSet = new Set<string>();

  for (let i = 0; i < count; i++) {
    const destName = targets[Math.min(targets.length - 1, Math.floor((i * targets.length) / count))];
    const destObj = DESTINATIONS.find((d) => d.name === destName);
    const enr = destObj ? getDestinationEnrichment(destObj.id) : undefined;
    const isFirst = i === 0;
    const isLast = i === count - 1;
    const prevDest =
      i > 0
        ? targets[Math.min(targets.length - 1, Math.floor(((i - 1) * targets.length) / count))]
        : null;
    const isTransferDay = prevDest !== null && prevDest !== destName;

    if (destObj && enr) {
      highlightsSet.add(`${destObj.name}: ${enr.whySpecial}`);
      if (destObj.specialAdvisory) readinessSet.add(`${destObj.name} — ${destObj.specialAdvisory}`);
      if (enr.waterTransfer) {
        readinessSet.add(
          `${destObj.name} water transfer: ${enr.waterTransfer.serviceType} (${enr.waterTransfer.departureTerminal} → ${enr.waterTransfer.arrivalPoint}). Confirm live weather & timings.`,
        );
        packingSet.add('Motion-sickness remedy & waterproof phone pouch for ferry/boat segments');
      }
      if (enr.adventureLevel === 'High') {
        packingSet.add('Layered weatherproof jacket, headlamp & basic trail first-aid kit');
      }
      if (enr.safetyAndAccessibility[0]) {
        readinessSet.add(`${destObj.name}: ${enr.safetyAndAccessibility[0]}`);
      }
    }

    const matchingFoods = destObj?.localFoods.filter((f) =>
      wantsVeg ? f.diet.toLowerCase().includes('veg') && !f.diet.toLowerCase().includes('non') : true,
    );
    const pickedFood =
      (matchingFoods && matchingFoods.length > 0
        ? matchingFoods[i % matchingFoods.length]
        : destObj?.localFoods[i % (destObj.localFoods.length || 1)]) ?? null;

    const activities: string[] = [];
    if (isFirst) {
      const origin = req.startingLocation?.trim() || enr?.startingHub || 'nearest gateway hub';
      activities.push(`Depart ${origin} & check in at ${destName}`);
      if (destObj?.attractions[0]) {
        activities.push(`Unhurried sunset stop: ${destObj.attractions[0]}`);
      }
      activities.push(
        isSolo
          ? 'Evening orientation walk & connect with local host for next-day trail timings'
          : 'Relaxed evening tea/coffee & neighbourhood orientation walk',
      );
    } else if (isLast) {
      activities.push('Slow morning walk & final viewpoint photograph');
      if (pickedFood) activities.push(`Farewell regional meal: try ${pickedFood.name}`);
      activities.push(`Check out & return transfer toward ${req.startingLocation?.trim() || enr?.startingHub || 'departure hub'}`);
    } else if (isTransferDay) {
      activities.push(`Morning scenic transit from ${prevDest} to ${destName}`);
      if (destObj?.attractions[0]) activities.push(`Afternoon stop: ${destObj.attractions[0]}`);
      activities.push('Evening rest & local market stroll');
    } else {
      const attr1 = destObj?.attractions[i % (destObj.attractions.length || 1)];
      const attr2 = destObj?.attractions[(i + 1) % (destObj.attractions.length || 1)];
      const todo = destObj?.thingsToDo[i % (destObj.thingsToDo.length || 1)];
      if (attr1) activities.push(`Morning: ${attr1}`);
      if (todo) activities.push(`Midday experience: ${todo}`);
      if (attr2 && attr2 !== attr1) activities.push(`Late afternoon: ${attr2}`);
      if (req.interests.includes('Photography')) {
        activities.push('Golden-hour landscape photography pause');
      }
    }

    const firstSeg = enr?.routeSegments[0];
    const modeLabel =
      req.transportModes.length > 0 ? req.transportModes.slice(0, 2).join(' / ') : 'Local transfer';

    days.push({
      id: `ai-day-${Date.now()}-${i}`,
      dayNumber: i + 1,
      location: destName,
      title: isFirst
        ? `Arrival in ${destName}`
        : isLast
          ? `Departure from ${destName}`
          : isTransferDay
            ? `Scenic transfer: ${prevDest} → ${destName}`
            : destObj?.suggestedItinerary[i % (destObj.suggestedItinerary.length || 1)]?.title ??
              `Hidden gems & slow exploration in ${destName}`,
      activities,
      travelSegment: isFirst
        ? firstSeg
          ? `${req.startingLocation?.trim() || firstSeg.from} → ${firstSeg.to} (${firstSeg.approxDuration})`
          : `${modeLabel} arrival transfer`
        : isLast
          ? `Return ${modeLabel.toLowerCase()} transfer`
          : isTransferDay
            ? `${prevDest} → ${destName} (${modeLabel})`
            : enr?.waterTransfer && i === 1
              ? `${enr.waterTransfer.serviceType} / local village loop`
              : `${modeLabel} · short local hops`,
      staySuggestion: isLast
        ? 'No overnight stay (departure day)'
        : `${req.accommodation} in ${destName}`,
      mealSuggestion: pickedFood
        ? `${req.mealPlan} · Try ${pickedFood.name} (${pickedFood.diet})`
        : req.mealPlan,
      estimatedNote: destObj
        ? `Indicative: ${destObj.approximateBudget} · ${req.budget} tier`
        : 'Suggested draft — confirm availability on enquiry',
    });
  }

  if (isRider) {
    packingSet.add('ISI/ECE-certified helmet, riding gloves, rain liner, tyre puncture kit & offline maps');
    readinessSet.add(
      'Rider safety reminder: Carry a valid driving licence, vehicle documents, and insurance. Check mountain/ghat weather & daylight hours before riding; avoid night riding on remote bends.',
    );
  }
  if (isSolo) {
    readinessSet.add(
      'Solo travel reminder: Share your daily base stay with a trusted contact and pre-arrange late-evening station/airport arrivals in remote valleys.',
    );
  }
  if (wantsVeg) {
    readinessSet.add(
      'Dietary note: Confirm pure vegetarian, vegan, or Jain kitchen preparation directly with hosts in remote islands/mountain valleys before departure.',
    );
  }

  return {
    days,
    highlights: Array.from(highlightsSet).slice(0, 4),
    packingTips: Array.from(packingSet).slice(0, 6),
    readinessNotes: Array.from(readinessSet).slice(0, 5),
  };
}

export interface DemoCoupon {
  code: string;
  label: string;
  discountType: 'percent' | 'fixed';
  value: number;
  minAmountInr: number;
  expiresAt: string; // YYYY-MM-DD
  active: boolean;
  eligibility: string;
  description: string;
}

export const DEMO_COUPONS: DemoCoupon[] = [
  {
    code: 'DEMO10',
    label: 'Demonstration Early-Enquiry 10%',
    discountType: 'percent',
    value: 10,
    minAmountInr: 8000,
    expiresAt: '2027-12-31',
    active: true,
    eligibility: 'Illustrative INR packages ≥ ₹8,000',
    description: 'Sample academic demonstration coupon showing percentage discount calculation.',
  },
  {
    code: 'SAMPLE1500',
    label: 'Sample Offbeat Valley ₹1,500 Off',
    discountType: 'fixed',
    value: 1500,
    minAmountInr: 12000,
    expiresAt: '2027-06-30',
    active: true,
    eligibility: 'Illustrative INR packages ≥ ₹12,000',
    description: 'Sample academic demonstration coupon showing fixed-value discount validation.',
  },
  {
    code: 'SOLODEMO',
    label: 'Test Solo & Rider 8% Benefit',
    discountType: 'percent',
    value: 8,
    minAmountInr: 5000,
    expiresAt: '2027-09-30',
    active: true,
    eligibility: 'All illustrative INR packages ≥ ₹5,000',
    description: 'Test coupon illustrating traveller-group promotional rules.',
  },
  {
    code: 'EXPIREDTEST',
    label: 'Expired Seasonal Test Code',
    discountType: 'percent',
    value: 15,
    minAmountInr: 5000,
    expiresAt: '2025-12-31',
    active: true,
    eligibility: 'Expired — included to test validation rejection',
    description: 'Deliberately expired demonstration coupon to verify expiry enforcement.',
  },
];
