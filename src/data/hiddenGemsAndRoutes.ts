import type { DiscoveryStatus } from '../types/roamora.ts';
import { EXTRA_DESTINATION_ENRICHMENT } from './expandedCatalogue.ts';

export type TransportMode = 'air' | 'rail' | 'road' | 'bus' | 'ferry' | 'boat' | 'local' | 'trek';

export interface RouteSegment {
  mode: TransportMode;
  from: string;
  to: string;
  hubSymbol: 'airport' | 'rail' | 'bus' | 'ferry' | 'boat' | 'road' | 'destination';
  approxDistance: string;
  approxDuration: string;
  operatorNote: string;
}

export interface WaterTransferAdvisory {
  departureTerminal: string;
  arrivalPoint: string;
  roadLinkNote: string;
  serviceType: string;
  bookingAndPermitNote: string;
}

export interface DestinationEnrichment {
  id: string;
  discoveryStatus: DiscoveryStatus;
  subRegion: string;
  discoveryCategory: string;
  lat: number;
  lng: number;
  whySpecial: string;
  accessibilityLevel: 'Easy' | 'Moderate' | 'Remote';
  adventureLevel: 'Relaxed' | 'Moderate' | 'High';
  startingHub: string;
  nearestAirport: string;
  nearestRail: string;
  routeSegments: RouteSegment[];
  alternativeRoutes: string[];
  waterTransfer?: WaterTransferAdvisory;
  safetyAndAccessibility: string[];
  responsibleTourism: string[];
  faqs: { q: string; a: string }[];
}

export const INDIAN_REGIONS = [
  'All Regions',
  'North India',
  'South India',
  'East India',
  'West India',
  'Central India',
  'Northeast India',
  'Himalayan Region',
  'Coastal India',
  'Island Destinations',
] as const;

export const INTERNATIONAL_REGIONS = [
  'All Regions',
  'Southeast Asia',
  'East Asia',
  'Middle East',
  'Europe',
  'Africa',
  'North America',
  'South America',
  'Oceania',
  'Indian Ocean Islands',
] as const;

export const FEATURED_DISCOVERY_CATEGORIES = [
  {
    name: 'Hidden Waterfalls',
    filterStyle: 'Nature',
    description: 'Forest cascades tucked behind coffee estates and mossy monsoon trails.',
  },
  {
    name: 'Secret Beaches',
    filterStyle: 'Beach Holidays',
    description: 'Quiet crescent coves reached by coastal footpaths or short boat hops.',
  },
  {
    name: 'Mountain Villages',
    filterStyle: 'Mountain Escapes',
    description: 'Highland timber hamlets where pace follows sunrise and harvest.',
  },
  {
    name: 'Forest Escapes',
    filterStyle: 'Eco and Slow Travel',
    description: 'Canopy-shaded sanctuaries rich in birdlife and crisp morning mist.',
  },
  {
    name: 'Unexplored Valleys',
    filterStyle: 'Offbeat Exploration',
    description: 'High-altitude amphitheatres and river basins far from expressways.',
  },
  {
    name: 'Islands and Coastal Escapes',
    filterStyle: 'Island Getaways',
    description: 'Community coral atolls, river islands, and unhurried shorelines.',
  },
  {
    name: 'Cultural and Heritage Gems',
    filterStyle: 'Cultural and Heritage',
    description: 'Living monasteries, agrarian traditions, and cliffside stone citadels.',
  },
  {
    name: 'Adventure Destinations',
    filterStyle: 'Adventure and Trekking',
    description: 'Valley treks, ridge jeeps, river crossings, and canyon bivouacs.',
  },
  {
    name: 'Scenic Road Trips',
    filterStyle: 'Road Trips',
    description: 'Switchback mountain loops built for slow stops and wide horizons.',
  },
  {
    name: 'Remote Nature Retreats',
    filterStyle: 'Eco and Slow Travel',
    description: 'Low-connectivity stays designed for reading, walking, and stargazing.',
  },
] as const;

export const DESTINATION_ENRICHMENT: Record<string, DestinationEnrichment> = {
  coorg: {
    id: 'coorg',
    discoveryStatus: 'Established',
    subRegion: 'South India',
    discoveryCategory: 'Forest Escapes',
    lat: 12.4244,
    lng: 75.7382,
    whySpecial:
      'While Madikeri is well known, Coorg’s outer shade-grown coffee and spice estates offer quiet misty mornings and distinctive Kodava culinary heritage.',
    accessibilityLevel: 'Easy',
    adventureLevel: 'Relaxed',
    startingHub: 'Bengaluru / Mysuru',
    nearestAirport: 'Kannur International Airport (CNN) / Mysuru Airport (MYQ)',
    nearestRail: 'Mysuru Junction (MYS)',
    routeSegments: [
      {
        mode: 'rail',
        from: 'Bengaluru City',
        to: 'Mysuru Junction',
        hubSymbol: 'rail',
        approxDistance: '~140 km',
        approxDuration: '2 – 3 hrs (suggested)',
        operatorNote: 'Frequent trains; verify live Indian Railways timings.',
      },
      {
        mode: 'road',
        from: 'Mysuru Junction',
        to: 'Madikeri / Estate Zone',
        hubSymbol: 'road',
        approxDistance: '~120 km',
        approxDuration: '2.5 – 3.5 hrs (suggested)',
        operatorNote: 'Private taxi, rental car, or state KSRTC bus.',
      },
      {
        mode: 'local',
        from: 'Madikeri Bus Stand',
        to: 'Plantation Stay',
        hubSymbol: 'destination',
        approxDistance: '5 – 20 km',
        approxDuration: '15 – 40 min',
        operatorNote: 'Local jeep or auto-rickshaw for narrow estate lanes.',
      },
    ],
    alternativeRoutes: [
      'Direct self-drive / KSRTC bus from Bengaluru via NH275 (~255 km, 5–6.5 hrs).',
      'Fly into Kannur (CNN) and take a ghat road taxi (~92 km, 2.5–3 hrs).',
    ],
    safetyAndAccessibility: [
      'Well-paved main highways; some remote estate roads can be steep or muddy during peak monsoon (July–August).',
      'Carry light rain gear and leech-protective socks for wet-season plantation walks.',
    ],
    responsibleTourism: [
      'Walk only on permitted estate paths and ask before photographing workers or private coffee drying yards.',
      'Avoid single-use plastics near waterfalls and forest viewpoints.',
    ],
    faqs: [
      {
        q: 'Is Coorg considered an unexplored destination?',
        a: 'No—Madikeri is an established weekend destination. We label it Established honestly, while guiding travellers toward quieter outer estate valleys.',
      },
      {
        q: 'Do I need a car inside Coorg?',
        a: 'Public buses connect main towns, though a local taxi or self-drive vehicle makes estate viewpoints much easier to reach.',
      },
    ],
  },
  gokarna: {
    id: 'gokarna',
    discoveryStatus: 'Offbeat',
    subRegion: 'Coastal India',
    discoveryCategory: 'Secret Beaches',
    lat: 14.5479,
    lng: 74.3188,
    whySpecial:
      'A historic temple town bordered by rocky headlands hiding smaller coves like Half Moon and Paradise Beach reachable primarily by foot trail or boat.',
    accessibilityLevel: 'Moderate',
    adventureLevel: 'Moderate',
    startingHub: 'Goa / Bengaluru',
    nearestAirport: 'Dabolim Airport, Goa (GOI)',
    nearestRail: 'Gokarna Road (GOK) / Kumta (KT)',
    routeSegments: [
      {
        mode: 'rail',
        from: 'Bengaluru / Mumbai',
        to: 'Gokarna Road or Kumta Station',
        hubSymbol: 'rail',
        approxDistance: 'Overnight route',
        approxDuration: 'Varies by train',
        operatorNote: 'Konkan Railway line; confirm stoppages before booking.',
      },
      {
        mode: 'local',
        from: 'Gokarna Road Station',
        to: 'Kudle / Om Beach Headland',
        hubSymbol: 'bus',
        approxDistance: '~10 – 14 km',
        approxDuration: '25 – 35 min',
        operatorNote: 'Auto-rickshaw or local taxi transfer.',
      },
      {
        mode: 'boat',
        from: 'Om Beach Shoreline',
        to: 'Half Moon / Paradise Cove',
        hubSymbol: 'boat',
        approxDistance: '~2 – 4 km coastal hop',
        approxDuration: '15 – 25 min (weather permitting)',
        operatorNote: 'Local boatmen operate seasonally; coastal footpath is an alternative.',
      },
    ],
    alternativeRoutes: [
      'Overnight sleeper bus from Bengaluru to Gokarna checkpost (~485 km).',
      'Taxi south from Goa (GOI) via NH66 (~145 km, 3.5–4 hrs).',
    ],
    waterTransfer: {
      departureTerminal: 'Beachfront boarding points at Om Beach or Belekan (informal shore launch).',
      arrivalPoint: 'Half Moon Beach or Paradise Beach sand landing.',
      roadLinkNote: 'Auto-rickshaw or taxi required to reach Om Beach parking area first.',
      serviceType: 'Local private/shared boat operators (subject to sea conditions).',
      bookingAndPermitNote: 'Suspended during rough monsoon seas; always wear provided life jackets and confirm fares locally.',
    },
    safetyAndAccessibility: [
      'Headland trails between beaches are uneven and unlit after dusk—carry a torch and sturdy footwear.',
      'Check local lifeguard advisories for currents before swimming.',
    ],
    responsibleTourism: [
      'Dress modestly when visiting temple streets in Gokarna town.',
      'Pack out all waste from smaller coves without municipal bins.',
    ],
    faqs: [
      {
        q: 'Can boats reach Paradise Beach year-round?',
        a: 'No. Local boat hops depend heavily on calm winter sea conditions and are generally paused in monsoon months.',
      },
    ],
  },
  munnar: {
    id: 'munnar',
    discoveryStatus: 'Established',
    subRegion: 'South India',
    discoveryCategory: 'Mountain Villages',
    lat: 10.0889,
    lng: 77.0595,
    whySpecial:
      'High-altitude Western Ghats tea estates ringed by shola forest pockets, sweeping mist valleys, and quieter hamlets beyond town centre.',
    accessibilityLevel: 'Easy',
    adventureLevel: 'Relaxed',
    startingHub: 'Kochi (Cochin)',
    nearestAirport: 'Cochin International Airport (COK)',
    nearestRail: 'Aluva (AWY) / Ernakulam Junction (ERS)',
    routeSegments: [
      {
        mode: 'air',
        from: 'Major Indian Cities',
        to: 'Cochin International Airport (COK)',
        hubSymbol: 'airport',
        approxDistance: 'Air gateway',
        approxDuration: 'Flight time varies',
        operatorNote: 'Domestic and international connections available.',
      },
      {
        mode: 'road',
        from: 'COK Airport / Aluva',
        to: 'Munnar Hill Town',
        hubSymbol: 'road',
        approxDistance: '~110 km',
        approxDuration: '3.5 – 4.5 hrs (suggested)',
        operatorNote: 'Winding ghat highway via Kothamangalam; taxi or KSRTC bus.',
      },
      {
        mode: 'local',
        from: 'Munnar Town',
        to: 'Estate Viewpoints',
        hubSymbol: 'destination',
        approxDistance: '8 – 25 km',
        approxDuration: '20 – 50 min',
        operatorNote: 'Local cab or auto-rickshaw along scenic estate routes.',
      },
    ],
    alternativeRoutes: [
      'Road approach from Madurai, Tamil Nadu (~155 km, 4.5 hrs via Bodimettu pass).',
    ],
    safetyAndAccessibility: [
      'Curvy ghat roads with occasional thick fog; plan daytime arrivals whenever possible.',
    ],
    responsibleTourism: [
      'Stay outside marked tea-plucking rows to protect crops and follow wildlife sanctuary quiet rules.',
    ],
    faqs: [
      {
        q: 'How can I avoid crowds in Munnar?',
        a: 'Choose hillside stays 10–15 km outside the main town bazaar and begin sunrise outings early.',
      },
    ],
  },
  manali: {
    id: 'manali',
    discoveryStatus: 'Established',
    subRegion: 'Himalayan Region',
    discoveryCategory: 'Mountain Villages',
    lat: 32.2432,
    lng: 77.1892,
    whySpecial:
      'A classic Beas River valley gateway connecting cedar-clad hamlets like Old Manali, Sethan, and Naggar to high Himalayan passes.',
    accessibilityLevel: 'Moderate',
    adventureLevel: 'Moderate',
    startingHub: 'Delhi / Chandigarh',
    nearestAirport: 'Kullu–Manali Airport, Bhuntar (KUU)',
    nearestRail: 'Joginder Nagar / Chandigarh (CDG)',
    routeSegments: [
      {
        mode: 'bus',
        from: 'Delhi / Chandigarh',
        to: 'Manali Bus Terminal',
        hubSymbol: 'bus',
        approxDistance: '~300 – 520 km',
        approxDuration: '8 – 13 hrs (suggested)',
        operatorNote: 'HRTC Volvo or private coach; verify highway status in monsoon/winter.',
      },
      {
        mode: 'local',
        from: 'Manali Terminal',
        to: 'Old Manali / Surrounding Village',
        hubSymbol: 'destination',
        approxDistance: '3 – 15 km',
        approxDuration: '15 – 40 min',
        operatorNote: 'Local union taxi or auto-rickshaw.',
      },
    ],
    alternativeRoutes: [
      'Fly to Bhuntar (KUU) (weather-dependent flights) followed by a ~50 km river-valley taxi.',
    ],
    safetyAndAccessibility: [
      'Check snow-chain rules and BRO highway bulletins before crossing Atal Tunnel or mountain passes.',
    ],
    responsibleTourism: [
      'Use refillable bottles to reduce plastic waste in sensitive Himalayan watersheds.',
    ],
    faqs: [
      {
        q: 'Are flights to Bhuntar guaranteed?',
        a: 'Mountain weather can cause delays or cancellations; keep a buffer day or use Chandigarh road connections.',
      },
    ],
  },
  goa: {
    id: 'goa',
    discoveryStatus: 'Established',
    subRegion: 'Coastal India',
    discoveryCategory: 'Islands and Coastal Escapes',
    lat: 15.2993,
    lng: 74.124,
    whySpecial:
      'Beyond popular party strips, South Goa beaches, Divar and Chorao river islands, and Latin heritage quarters deliver calm coastal charm.',
    accessibilityLevel: 'Easy',
    adventureLevel: 'Relaxed',
    startingHub: 'Mumbai / Bengaluru',
    nearestAirport: 'Dabolim (GOI) / Manohar Intl, Mopa (GOX)',
    nearestRail: 'Madgaon (MAO) / Thivim (THVM)',
    routeSegments: [
      {
        mode: 'air',
        from: 'Major Cities',
        to: 'Mopa (GOX) or Dabolim (GOI)',
        hubSymbol: 'airport',
        approxDistance: 'Air gateway',
        approxDuration: 'Flight varies',
        operatorNote: 'Pick GOI for closer South Goa access, GOX for North Goa.',
      },
      {
        mode: 'road',
        from: 'Airport / Madgaon Rail',
        to: 'South Goa / Hinterland Stay',
        hubSymbol: 'road',
        approxDistance: '25 – 60 km',
        approxDuration: '45 – 90 min',
        operatorNote: 'Prepaid airport taxi, GoaMiles app, or Kadamba shuttle.',
      },
      {
        mode: 'ferry',
        from: 'Old Goa / Ribandar Jetty',
        to: 'Divar or Chorao Island (optional)',
        hubSymbol: 'ferry',
        approxDistance: '~1 km river crossing',
        approxDuration: '10 – 15 min',
        operatorNote: 'Public roll-on vehicle/passenger river ferries; confirm timings at jetty.',
      },
    ],
    alternativeRoutes: [
      'Konkan Railway trains from Mumbai or Bengaluru to Madgaon Junction.',
    ],
    waterTransfer: {
      departureTerminal: 'Ribandar or Old Goa river ferry ramps (for optional Chorao/Divar island trips).',
      arrivalPoint: 'Chorao or Divar Island jetty.',
      roadLinkNote: 'Road vehicle or scooter can board public flat-bottomed ferries.',
      serviceType: 'State River Navigation Department public ferries.',
      bookingAndPermitNote: 'Walk-on/roll-on service; no advance booking needed, verify last evening crossing locally.',
    },
    safetyAndAccessibility: [
      'Always wear helmets when riding rented two-wheelers and carry a valid driving licence.',
    ],
    responsibleTourism: [
      'Respect quiet village zones, heritage church dress etiquette, and turtle nesting stretches in South Goa.',
    ],
    faqs: [
      {
        q: 'Which part of Goa is quieter?',
        a: 'Agonda, Patnem, Galgibaga in South Goa and inland river islands like Divar are noticeably calmer.',
      },
    ],
  },
  'bali-sidemen': {
    id: 'bali-sidemen',
    discoveryStatus: 'Offbeat',
    subRegion: 'Southeast Asia',
    discoveryCategory: 'Unexplored Valleys',
    lat: -8.4848,
    lng: 115.4426,
    whySpecial:
      'A serene east-Bali terraced valley framed by Mount Agung, preserving hand-loom weaving traditions and unhurried village lanes away from south-coast traffic.',
    accessibilityLevel: 'Moderate',
    adventureLevel: 'Relaxed',
    startingHub: 'Denpasar (Ngurah Rai)',
    nearestAirport: 'Ngurah Rai International Airport (DPS)',
    nearestRail: 'No railway network on Bali',
    routeSegments: [
      {
        mode: 'air',
        from: 'International Hub',
        to: 'Denpasar Airport (DPS)',
        hubSymbol: 'airport',
        approxDistance: 'International flight',
        approxDuration: 'Varies',
        operatorNote: 'Check current Indonesian visa-on-arrival and Bali tourist levy rules.',
      },
      {
        mode: 'road',
        from: 'DPS Airport / Ubud',
        to: 'Sidemen Valley',
        hubSymbol: 'road',
        approxDistance: '~55 – 60 km',
        approxDuration: '1.5 – 2.5 hrs (traffic dependent)',
        operatorNote: 'Private driver transfer recommended for luggage.',
      },
      {
        mode: 'local',
        from: 'Sidemen Village',
        to: 'Rice Terrace Trails & Weaving Studios',
        hubSymbol: 'destination',
        approxDistance: 'Local paths',
        approxDuration: '10 – 30 min',
        operatorNote: 'Walking with a local village guide or short scooter hop.',
      },
    ],
    alternativeRoutes: [
      'Combine with Padang Bai harbour (~45 min south) for ferry/fast-boat connections to Nusa Penida or Lombok.',
    ],
    safetyAndAccessibility: [
      'Narrow hilly village roads; hire experienced local drivers rather than riding scooters without mountain experience.',
    ],
    responsibleTourism: [
      'Wear a sarong and sash when entering Balinese temples and support local endek/songket weavers directly.',
    ],
    faqs: [
      {
        q: 'How far is Sidemen from Ubud?',
        a: 'Roughly 35–40 km east, typically 1 to 1.5 hours by car depending on local traffic.',
      },
    ],
  },
  'fulidhoo-maldives': {
    id: 'fulidhoo-maldives',
    discoveryStatus: 'Lesser-Known',
    subRegion: 'Indian Ocean Islands',
    discoveryCategory: 'Islands and Coastal Escapes',
    lat: 3.6805,
    lng: 73.4162,
    whySpecial:
      'A small, welcoming local community island in Vaavu Atoll with clear lagoon shallows, cultural boduberu evenings, and guesthouses instead of walled private resorts.',
    accessibilityLevel: 'Moderate',
    adventureLevel: 'Relaxed',
    startingHub: 'Malé / Velana Intl Airport',
    nearestAirport: 'Velana International Airport (MLE)',
    nearestRail: 'Not applicable (island nation)',
    routeSegments: [
      {
        mode: 'air',
        from: 'International Hub',
        to: 'Velana International Airport (MLE)',
        hubSymbol: 'airport',
        approxDistance: 'International flight',
        approxDuration: 'Varies',
        operatorNote: 'Complete Maldives Traveller Declaration (IMUGA) prior to arrival as required.',
      },
      {
        mode: 'road',
        from: 'MLE Airport',
        to: 'Airport Jetty / Malé Villingili Terminal',
        hubSymbol: 'ferry',
        approxDistance: '1 – 6 km',
        approxDuration: '5 – 20 min',
        operatorNote: 'Walk to airport jetty for speedboats, or taxi/ferry to Malé for MTCC public ferry.',
      },
      {
        mode: 'ferry',
        from: 'Malé / Airport Jetty',
        to: 'Fulidhoo Island Harbour',
        hubSymbol: 'destination',
        approxDistance: '~57 km across Vaavu channel',
        approxDuration: '~1 hr 15 min speedboat / ~3.5 hrs public ferry',
        operatorNote: 'Verify exact weekly schedules; public ferries typically do not run on Fridays.',
      },
    ],
    alternativeRoutes: [
      'Private charter speedboat arranged directly through registered island guesthouses.',
    ],
    waterTransfer: {
      departureTerminal: 'Velana Airport Jetty (scheduled speedboats) or Malé MTCC Ferry Terminal (public ferry).',
      arrivalPoint: 'Fulidhoo Local Harbour Jetty.',
      roadLinkNote: 'Fulidhoo is a tiny walkable sand-lane island—no cars needed after landing.',
      serviceType: 'Scheduled operator speedboats or MTCC public passenger ferry.',
      bookingAndPermitNote: 'Advance reservation strongly recommended for speedboats; confirm Friday & monsoon schedule adjustments before flying.',
    },
    safetyAndAccessibility: [
      'Check swell advisories if prone to seasickness on open-atoll crossings.',
      'Basic clinic on island; comprehensive medical facilities are in Malé.',
    ],
    responsibleTourism: [
      'Local island norms: dress modestly (shoulders and knees covered) on village streets; swimwear is for designated bikini beach areas.',
      'Use reef-safe sunscreen and never touch or feed marine wildlife.',
    ],
    faqs: [
      {
        q: 'Is alcohol available on Fulidhoo?',
        a: 'No—Fulidhoo is an inhabited local Maldivian community island, where alcohol is not served.',
      },
    ],
  },
  'ha-giang': {
    id: 'ha-giang',
    discoveryStatus: 'Offbeat',
    subRegion: 'Southeast Asia',
    discoveryCategory: 'Scenic Road Trips',
    lat: 22.8233,
    lng: 104.9836,
    whySpecial:
      'Dramatic karst limestone canyons, Ma Pi Leng Pass, and multi-ethnic highland markets along Vietnam’s far northern mountain loop.',
    accessibilityLevel: 'Remote',
    adventureLevel: 'High',
    startingHub: 'Hanoi',
    nearestAirport: 'Noi Bai International Airport, Hanoi (HAN)',
    nearestRail: 'No direct rail to Ha Giang city',
    routeSegments: [
      {
        mode: 'air',
        from: 'International Hub',
        to: 'Noi Bai Airport, Hanoi (HAN)',
        hubSymbol: 'airport',
        approxDistance: 'Air gateway',
        approxDuration: 'Varies',
        operatorNote: 'Confirm Vietnam e-visa requirements before travel.',
      },
      {
        mode: 'bus',
        from: 'Hanoi',
        to: 'Ha Giang City',
        hubSymbol: 'bus',
        approxDistance: '~300 km',
        approxDuration: '6 – 7 hrs (daytime limousine / sleeper bus)',
        operatorNote: 'Verify pickup point and safety record of bus operator.',
      },
      {
        mode: 'road',
        from: 'Ha Giang City',
        to: 'Dong Van / Meo Vac Loop',
        hubSymbol: 'destination',
        approxDistance: '~350 km circuit',
        approxDuration: '3 – 4 days (suggested)',
        operatorNote: 'Private car with driver or licensed easy-rider motorcycle recommended.',
      },
    ],
    alternativeRoutes: [
      'Connect westward from Sapa via long scenic mountain road transfer (~6–7 hrs).',
    ],
    safetyAndAccessibility: [
      'Steep hairpin passes and sudden mountain fog; foreign riders require a valid 1968 IDP with motorcycle endorsement to legally self-ride.',
      'Check border-area permit rules (usually arranged easily in Ha Giang city for Dong Van/Meo Vac).',
    ],
    responsibleTourism: [
      'Ask permission before photographing local ethnic community members or children, and avoid handing out sweets/cash.',
    ],
    faqs: [
      {
        q: 'Can I do the Ha Giang Loop without riding a motorbike myself?',
        a: 'Yes—travellers can book an easy-rider pillion option with a licensed local guide or travel comfortably by private car.',
      },
    ],
  },
  gandikota: {
    id: 'gandikota',
    discoveryStatus: 'Lesser-Known',
    subRegion: 'South India',
    discoveryCategory: 'Cultural and Heritage Gems',
    lat: 14.8156,
    lng: 78.2869,
    whySpecial:
      'A dramatic red-quartzite gorge carved by the Pennar River beside a 13th-century hill fort complex—still far quieter than mainstream heritage circuits.',
    accessibilityLevel: 'Moderate',
    adventureLevel: 'Moderate',
    startingHub: 'Bengaluru / Hyderabad',
    nearestAirport: 'Kadapa Airport (CDP) / Bengaluru (BLR)',
    nearestRail: 'Jammalamadugu (JMDG) / Tadipatri (TU)',
    routeSegments: [
      {
        mode: 'rail',
        from: 'Bengaluru / Hyderabad',
        to: 'Tadipatri or Kadapa Station',
        hubSymbol: 'rail',
        approxDistance: 'Regional rail',
        approxDuration: '5 – 7 hrs (suggested)',
        operatorNote: 'Verify train timings and station transfers.',
      },
      {
        mode: 'road',
        from: 'Jammalamadugu / Tadipatri',
        to: 'Gandikota Fort Gate',
        hubSymbol: 'destination',
        approxDistance: '~15 – 55 km',
        approxDuration: '30 – 90 min',
        operatorNote: 'Local taxi or auto-rickshaw from Jammalamadugu town.',
      },
    ],
    alternativeRoutes: [
      'Direct weekend road drive from Bengaluru (~280 km, 5.5–6.5 hrs) or Hyderabad (~380 km, 7 hrs).',
    ],
    safetyAndAccessibility: [
      'Unfenced canyon boulders require cautious footing, especially during sunrise/sunset photos.',
      'Summer heat (March–May) is intense; carry extra water and sun protection.',
    ],
    responsibleTourism: [
      'Avoid littering or climbing fragile historic fort masonry; keep campfires away from rock edges.',
    ],
    faqs: [
      {
        q: 'Can Gandikota be paired with Belum Caves?',
        a: 'Yes—Belum Caves lies roughly 60 km away and makes a natural same-trip addition.',
      },
    ],
  },
  kolukkumalai: {
    id: 'kolukkumalai',
    discoveryStatus: 'Lesser-Known',
    subRegion: 'South India',
    discoveryCategory: 'Mountain Villages',
    lat: 10.0806,
    lng: 77.2211,
    whySpecial:
      'One of the world’s highest organic tea ridges overlooking rolling clouds above Tamil Nadu’s Theni border, reached via rugged estate 4x4 jeep track.',
    accessibilityLevel: 'Remote',
    adventureLevel: 'Moderate',
    startingHub: 'Suryanelli (near Munnar)',
    nearestAirport: 'Cochin (COK) / Madurai (IXM)',
    nearestRail: 'Madurai (MDU) / Aluva (AWY)',
    routeSegments: [
      {
        mode: 'road',
        from: 'Munnar Town',
        to: 'Suryanelli Base Point',
        hubSymbol: 'road',
        approxDistance: '~22 km',
        approxDuration: '45 – 60 min',
        operatorNote: 'Private car or taxi to Suryanelli jeep stand.',
      },
      {
        mode: 'local',
        from: 'Suryanelli Base',
        to: 'Kolukkumalai Ridge Peak',
        hubSymbol: 'destination',
        approxDistance: '~12 km rocky track',
        approxDuration: '1 – 1.25 hrs (4x4 only)',
        operatorNote: 'Authorised local 4x4 jeep required; standard cars cannot climb.',
      },
    ],
    alternativeRoutes: [
      'Approach Suryanelli from Bodinayakanur / Madurai side via Bodimettu ghat.',
    ],
    safetyAndAccessibility: [
      'Very bumpy 4x4 ascent—not recommended for travellers with severe back issues or limited mobility.',
      'Predawn ridge wind can be cold even when valley weather is mild.',
    ],
    responsibleTourism: [
      'Respect estate entry rules and buy authentic orthodox leaf tea from the historic estate outlet.',
    ],
    faqs: [
      {
        q: 'Can I drive my own hatchback up to Kolukkumalai?',
        a: 'No—only high-clearance 4x4 jeeps driven by local estate drivers handle the rocky switchbacks safely.',
      },
    ],
  },
  'tirthan-valley': {
    id: 'tirthan-valley',
    discoveryStatus: 'Lesser-Known',
    subRegion: 'Himalayan Region',
    discoveryCategory: 'Unexplored Valleys',
    lat: 31.6376,
    lng: 77.3497,
    whySpecial:
      'A peaceful riverside valley bordering the Great Himalayan National Park (GHNP) buffer zone—prized for wooden homestays, trout streams, and gentle forest trails.',
    accessibilityLevel: 'Moderate',
    adventureLevel: 'Moderate',
    startingHub: 'Delhi / Chandigarh',
    nearestAirport: 'Kullu–Manali Airport, Bhuntar (KUU)',
    nearestRail: 'Chandigarh (CDG)',
    routeSegments: [
      {
        mode: 'bus',
        from: 'Delhi / Chandigarh',
        to: 'Aut Tunnel Junction',
        hubSymbol: 'bus',
        approxDistance: '~260 – 470 km',
        approxDuration: '7 – 11 hrs (overnight coach)',
        operatorNote: 'Board any Manali-bound coach and alight before Aut Tunnel.',
      },
      {
        mode: 'road',
        from: 'Aut Tunnel',
        to: 'Gushaini / Banjar (Tirthan Valley)',
        hubSymbol: 'destination',
        approxDistance: '~30 – 36 km',
        approxDuration: '1 – 1.25 hrs',
        operatorNote: 'Local HRTC bus or pre-arranged homestay taxi.',
      },
    ],
    alternativeRoutes: [
      'Scenic drive over Jalori Pass from Shimla side (open seasonally, weather permitting).',
    ],
    safetyAndAccessibility: [
      'Mobile network is patchy deeper inside Gushaini and GHNP trails; download offline maps.',
    ],
    responsibleTourism: [
      'Obtain GHNP entry permits where required and strictly avoid disturbing river ecology.',
    ],
    faqs: [
      {
        q: 'Is Tirthan Valley quieter than Manali?',
        a: 'Yes—Tirthan is a conservation-focused valley with small villages and homestays rather than busy commercial malls.',
      },
    ],
  },
  majuli: {
    id: 'majuli',
    discoveryStatus: 'Lesser-Known',
    subRegion: 'Northeast India',
    discoveryCategory: 'Islands and Coastal Escapes',
    lat: 26.9546,
    lng: 94.1656,
    whySpecial:
      'One of the world’s largest inhabited river islands on the Brahmaputra, famed for Neo-Vaishnavite Satra monasteries, mask-making, and Mising bamboo villages.',
    accessibilityLevel: 'Moderate',
    adventureLevel: 'Relaxed',
    startingHub: 'Jorhat, Assam',
    nearestAirport: 'Jorhat Airport (JRH) / Dibrugarh (DIB)',
    nearestRail: 'Mariani Junction (MXN) / Jorhat Town (JTTN)',
    routeSegments: [
      {
        mode: 'air',
        from: 'Guwahati / Kolkata',
        to: 'Jorhat Airport (JRH)',
        hubSymbol: 'airport',
        approxDistance: 'Regional flight',
        approxDuration: 'Varies',
        operatorNote: 'Check flight days; Guwahati road/rail is an alternative.',
      },
      {
        mode: 'road',
        from: 'Jorhat Town / Airport',
        to: 'Nimati Ghat Ferry Terminal',
        hubSymbol: 'ferry',
        approxDistance: '~14 – 18 km',
        approxDuration: '30 – 45 min',
        operatorNote: 'Auto-rickshaw, e-rickshaw, or local cab.',
      },
      {
        mode: 'ferry',
        from: 'Nimati Ghat (South Bank)',
        to: 'Kamalabari / Aphalamukh Ghat (Majuli)',
        hubSymbol: 'boat',
        approxDistance: 'Brahmaputra crossing',
        approxDuration: '1 – 1.5 hrs (river level dependent)',
        operatorNote: 'IWT Assam public ferries; verify daytime departure slots locally.',
      },
      {
        mode: 'local',
        from: 'Kamalabari Ghat',
        to: 'Garamur / Village Homestay',
        hubSymbol: 'destination',
        approxDistance: '5 – 12 km',
        approxDuration: '15 – 25 min',
        operatorNote: 'Shared sumo, auto-rickshaw, or rented bicycle once checked in.',
      },
    ],
    alternativeRoutes: [
      'Overnight train or bus from Guwahati to Jorhat (~300 km), then morning ferry from Nimati Ghat.',
    ],
    waterTransfer: {
      departureTerminal: 'Nimati Ghat Ferry Terminal, north of Jorhat, Assam.',
      arrivalPoint: 'Kamalabari Ghat or Aphalamukh Ghat on Majuli Island.',
      roadLinkNote: 'Local road transfer needed on both sides (Jorhat→Nimati Ghat and Ghat→Garamur).',
      serviceType: 'Inland Water Transport (IWT) Assam passenger/Ro-Pax ferries.',
      bookingAndPermitNote: 'Daylight-only sailings; water levels and heavy fog or monsoon floods can alter timings. Confirm tickets at the official portal or ghat counter.',
    },
    safetyAndAccessibility: [
      'Always wear life jackets issued on Brahmaputra ferries and plan morning crossings to avoid missing the final boat.',
    ],
    responsibleTourism: [
      'Dress respectfully inside Satra monasteries and buy handmade masks or Mising textiles directly from artisans.',
    ],
    faqs: [
      {
        q: 'Can you reach Majuli at night?',
        a: 'No—river ferries across the Brahmaputra run only during daylight hours, so plan to stay overnight in Jorhat if arriving late.',
      },
    ],
  },
  'dzukou-valley': {
    id: 'dzukou-valley',
    discoveryStatus: 'Offbeat',
    subRegion: 'Northeast India',
    discoveryCategory: 'Adventure Destinations',
    lat: 25.5572,
    lng: 94.0725,
    whySpecial:
      'An undulating bamboo-carpeted highland valley straddling Nagaland and Manipur, blooming with seasonal Dzükou lilies and reached only on foot.',
    accessibilityLevel: 'Remote',
    adventureLevel: 'High',
    startingHub: 'Dimapur / Kohima',
    nearestAirport: 'Dimapur Airport (DMU)',
    nearestRail: 'Dimapur Railway Station (DMV)',
    routeSegments: [
      {
        mode: 'air',
        from: 'Guwahati / Kolkata / Delhi',
        to: 'Dimapur Airport (DMU)',
        hubSymbol: 'airport',
        approxDistance: 'Air gateway',
        approxDuration: 'Varies',
        operatorNote: 'Indian visitors require an Inner Line Permit (ILP) for Nagaland.',
      },
      {
        mode: 'road',
        from: 'Dimapur',
        to: 'Kohima → Viswema / Zakhama Village',
        hubSymbol: 'road',
        approxDistance: '~90 – 95 km',
        approxDuration: '3.5 – 4.5 hrs',
        operatorNote: 'Shared taxi or private cab via NH29.',
      },
      {
        mode: 'trek',
        from: 'Viswema Trailhead',
        to: 'Dzükou Valley Base Rest House',
        hubSymbol: 'destination',
        approxDistance: '~8 – 9 km uphill + ridge walk',
        approxDuration: '3.5 – 5 hrs on foot',
        operatorNote: 'Steep initial stairs followed by open ridge trail; local guide recommended.',
      },
    ],
    alternativeRoutes: [
      'Shorter but steeper trek starting from Zakhama village trailhead.',
    ],
    safetyAndAccessibility: [
      'Basic shared trekker dormitories and tents only—no luxury hotels, heated rooms, or reliable mobile signal inside the valley.',
      'Mandatory Nagaland ILP (for non-resident Indian citizens) and local entry/conservation fee at trailhead.',
    ],
    responsibleTourism: [
      'Strictly plastic-free zone; bags may be checked at the trail gate. Never pluck wild Dzükou lilies.',
    ],
    faqs: [
      {
        q: 'Are private resort rooms available inside Dzükou Valley?',
        a: 'No—overnight stays inside the valley are strictly basic community-managed rest-house dormitories or pitched tents.',
      },
    ],
  },
  'ziro-valley': {
    id: 'ziro-valley',
    discoveryStatus: 'Lesser-Known',
    subRegion: 'Northeast India',
    discoveryCategory: 'Cultural and Heritage Gems',
    lat: 27.5449,
    lng: 93.8197,
    whySpecial:
      'A serene pine-rimmed plateau home to the Apatani community, renowned for sustainable wet-rice-and-fish farming and wooden heritage villages.',
    accessibilityLevel: 'Remote',
    adventureLevel: 'Moderate',
    startingHub: 'Itanagar / Guwahati / North Lakhimpur',
    nearestAirport: 'Donyi Polo Airport, Itanagar (HGI) / Lilabari (IXI)',
    nearestRail: 'Naharlagun (NHLN)',
    routeSegments: [
      {
        mode: 'rail',
        from: 'Guwahati',
        to: 'Naharlagun Station (Arunachal)',
        hubSymbol: 'rail',
        approxDistance: '~335 km',
        approxDuration: '6 – 8 hrs (suggested)',
        operatorNote: 'Ensure approved Arunachal Pradesh ILP / PAP before boarding.',
      },
      {
        mode: 'road',
        from: 'Naharlagun / Itanagar',
        to: 'Hapoli / Old Ziro Plateau',
        hubSymbol: 'destination',
        approxDistance: '~100 – 115 km',
        approxDuration: '3.5 – 4.5 hrs',
        operatorNote: 'Shared sumo or private taxi up scenic forest highway.',
      },
    ],
    alternativeRoutes: [
      'Fly into Jorhat or Lilabari (Assam) and hire a hill cab via Kimin checkpost.',
    ],
    safetyAndAccessibility: [
      'Inner Line Permit (ILP) required for domestic tourists and Protected Area Permit (PAP) for foreign visitors—verify official Arunachal portals ahead of travel.',
    ],
    responsibleTourism: [
      'Always seek explicit consent before photographing Apatani elders or entering traditional home interiors.',
    ],
    faqs: [
      {
        q: 'Do I need a permit to visit Ziro Valley?',
        a: 'Yes—Arunachal Pradesh requires an official Inner Line Permit (ILP) for domestic visitors and a PAP for international visitors.',
      },
    ],
  },
  ...EXTRA_DESTINATION_ENRICHMENT,
};

export function getDestinationEnrichment(id: string): DestinationEnrichment | undefined {
  return DESTINATION_ENRICHMENT[id];
}
