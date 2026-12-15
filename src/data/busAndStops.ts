import type { BusCoachInfo, BusStopPoint, TravelPackage } from '../types/roamora';

export interface PackageRouteMeta {
  coach: BusCoachInfo;
  amenities: string[];
  pickupStops: BusStopPoint[];
  dropStops: BusStopPoint[];
}

const SOUTH_HUB_STOPS: BusStopPoint[] = [
  {
    id: 'blr-majestic',
    city: 'Bengaluru',
    name: 'Kempegowda Bus Station (Majestic)',
    landmark: 'Platform 4, Opp. Metro East Gate',
    pickupTime: '06:00 AM',
    dropTime: '09:45 PM',
  },
  {
    id: 'blr-indiranagar',
    city: 'Bengaluru',
    name: 'Indiranagar 100ft Road',
    landmark: 'Near Metro Pillar 78, CMH Junction',
    pickupTime: '06:25 AM',
    dropTime: '09:20 PM',
  },
  {
    id: 'blr-silkboard',
    city: 'Bengaluru',
    name: 'Silk Board Junction',
    landmark: 'Outer Ring Road Service Bay (Southbound)',
    pickupTime: '06:45 AM',
    dropTime: '08:55 PM',
  },
  {
    id: 'mys-highway',
    city: 'Mysuru',
    name: 'Mysuru Ring Road Junction',
    landmark: 'Columbia Asia Hospital Circle',
    pickupTime: '08:30 AM',
    dropTime: '07:10 PM',
  },
];

const KERALA_TAMIL_STOPS: BusStopPoint[] = [
  {
    id: 'blr-electronic',
    city: 'Bengaluru',
    name: 'Electronic City Phase 1',
    landmark: 'Hosur Road Toll Plaza Boarding Bay',
    pickupTime: '09:30 PM (Eve)',
    dropTime: '06:30 AM',
  },
  {
    id: 'cok-vyttila',
    city: 'Kochi',
    name: 'Vyttila Mobility Hub',
    landmark: 'Bay 7, Interstate Tourist Coach Zone',
    pickupTime: '06:30 AM',
    dropTime: '08:40 PM',
  },
  {
    id: 'cbe-gandhipuram',
    city: 'Coimbatore',
    name: 'Gandhipuram Town Bus Bay',
    landmark: 'Omni Bus Stand Gate 2',
    pickupTime: '07:15 AM',
    dropTime: '07:50 PM',
  },
  {
    id: 'mdu-mattuthavani',
    city: 'Madurai',
    name: 'MGR Bus Terminus (Mattuthavani)',
    landmark: 'Coach Waiting Shelter B',
    pickupTime: '06:00 AM',
    dropTime: '08:30 PM',
  },
];

const NORTH_HIMALAYAN_STOPS: BusStopPoint[] = [
  {
    id: 'del-majnu',
    city: 'New Delhi',
    name: 'Majnu Ka Tila Tibetan Colony',
    landmark: 'Outer Ring Road Footbridge Coach Stand',
    pickupTime: '07:00 PM',
    dropTime: '08:15 AM',
  },
  {
    id: 'del-kashmiri',
    city: 'New Delhi',
    name: 'ISBT Kashmiri Gate',
    landmark: 'Interstate Volvo Gate 3',
    pickupTime: '07:30 PM',
    dropTime: '07:45 AM',
  },
  {
    id: 'chd-sector43',
    city: 'Chandigarh',
    name: 'ISBT Sector 43',
    landmark: 'Himalayan Express Bay 12',
    pickupTime: '11:45 PM',
    dropTime: '05:15 AM',
  },
  {
    id: 'jpr-sindhicamp',
    city: 'Jaipur / Transit',
    name: 'Regional Highway Transit Bay',
    landmark: 'Main Tourist Coach Pickup Shelter',
    pickupTime: '06:15 AM',
    dropTime: '09:00 PM',
  },
];

const NORTHEAST_STOPS: BusStopPoint[] = [
  {
    id: 'gau-paltan',
    city: 'Guwahati',
    name: 'Paltan Bazaar Tourist Stand',
    landmark: 'Opposite Railway Station Gate 1',
    pickupTime: '06:15 AM',
    dropTime: '08:30 PM',
  },
  {
    id: 'gau-khanapara',
    city: 'Guwahati',
    name: 'Khanapara Six Mile Flyover',
    landmark: 'Eastbound Highway Coach Bay',
    pickupTime: '06:45 AM',
    dropTime: '08:00 PM',
  },
  {
    id: 'jrhat-hub',
    city: 'Jorhat / Dimapur',
    name: 'Upper Assam & Nagaland Transit Point',
    landmark: 'ISBT Main Coach Concourse',
    pickupTime: '11:15 AM',
    dropTime: '04:45 PM',
  },
];

const WEST_COAST_STOPS: BusStopPoint[] = [
  {
    id: 'bom-dadar',
    city: 'Mumbai',
    name: 'Dadar East TT Circle',
    landmark: 'Below Swami Narayan Temple Flyover',
    pickupTime: '07:15 PM',
    dropTime: '07:30 AM',
  },
  {
    id: 'pnq-wakad',
    city: 'Pune',
    name: 'Wakad Highway Bridge',
    landmark: 'Mumbai–Bengaluru Expressway Bay',
    pickupTime: '09:45 PM',
    dropTime: '05:45 AM',
  },
  {
    id: 'goi-panaji',
    city: 'Panaji / Hubli',
    name: 'KTC Kadamba Interstate Stand',
    landmark: 'Platform 2 Coach Gate',
    pickupTime: '07:30 AM',
    dropTime: '08:15 PM',
  },
];

const INTERNATIONAL_HUB_STOPS: BusStopPoint[] = [
  {
    id: 'int-airport',
    city: 'Arrival Airport',
    name: 'International Arrival Terminal Coach Bay',
    landmark: 'Exit Gate B · ROAMORA Representative Desk',
    pickupTime: '09:30 AM',
    dropTime: '05:30 PM',
  },
  {
    id: 'int-central',
    city: 'City Centre Hub',
    name: 'Old Quarter / Downtown Transfer Hub',
    landmark: 'Central Heritage Plaza North Curb',
    pickupTime: '10:15 AM',
    dropTime: '06:15 PM',
  },
  {
    id: 'int-harbour',
    city: 'Coastal / Valley Pier',
    name: 'Regional Shuttle & Jetty Terminal',
    landmark: 'Boarding Pier / Shuttle Gate 1',
    pickupTime: '11:00 AM',
    dropTime: '04:45 PM',
  },
];

export const BASE_COACH_AMENITIES: string[] = [
  'AC Climate-Controlled Coach',
  'Reclining Push-Back Seats',
  'USB-C & 230V Charging Ports',
  'Onboard First-Aid & Safety Kit',
  'Complimentary Mineral Water',
  '20 kg Dedicated Luggage Bay',
];

export function generateBusSeatLabels(capacity: number, layout: '2+1' | '2+2' = '2+1'): string[] {
  const safeCap = Math.max(4, Math.min(60, capacity));
  const cols = layout === '2+1' ? ['A', 'B', 'C'] : ['A', 'B', 'C', 'D'];
  const labels: string[] = [];
  let row = 1;
  while (labels.length < safeCap) {
    for (const col of cols) {
      if (labels.length >= safeCap) break;
      labels.push(`${row}${col}`);
    }
    row += 1;
  }
  return labels;
}

export function getCoachInfoForPackage(pkg: TravelPackage, capacity: number): BusCoachInfo {
  const lowerDest = `${pkg.destinationId} ${pkg.stateOrCountry}`.toLowerCase();
  const safeCode = pkg.destinationId.replace(/[^a-z0-9]/gi, '').slice(0, 3).toUpperCase() || 'TRV';
  const num = (pkg.nights * 17 + (pkg.indicativePriceInr ?? 8500)) % 89 + 10;

  if (pkg.region === 'International') {
    return {
      coachCode: `ROAM-INT-${safeCode}${num}`,
      coachType: '2+1 Executive Tourist Shuttle & Hub Transfer',
      layout: '2+1',
      totalSeats: capacity,
    };
  }
  if (
    lowerDest.includes('manali') ||
    lowerDest.includes('spiti') ||
    lowerDest.includes('goa') ||
    lowerDest.includes('udaipur') ||
    lowerDest.includes('rajasthan')
  ) {
    return {
      coachCode: `ROAM-VLV-${safeCode}${num}`,
      coachType: '2+1 AC Semi-Sleeper Luxury Volvo Coach',
      layout: '2+1',
      totalSeats: capacity,
    };
  }
  return {
    coachCode: `ROAM-TMP-${safeCode}${num}`,
    coachType: '2+1 Executive AC Push-Back Tempo Traveller',
    layout: '2+1',
    totalSeats: capacity,
  };
}

export function getPackageAmenities(pkg: TravelPackage): string[] {
  const amenities = [...BASE_COACH_AMENITIES];
  if (pkg.region === 'International') {
    amenities.push('Airport Meet & Greet Transfer', 'Local Pocket Wi-Fi Hotspot');
  } else if (
    pkg.stateOrCountry.toLowerCase().includes('himachal') ||
    pkg.stateOrCountry.toLowerCase().includes('arunachal') ||
    pkg.stateOrCountry.toLowerCase().includes('nagaland')
  ) {
    amenities.push('Warm Fleece Travel Blanket', 'Mountain Tour Marshal');
  } else {
    amenities.push('Wi-Fi Route Hotspot', 'Clean Comfort Stop Every 3 hrs');
  }
  return amenities;
}

export function getStopsForPackage(pkg: TravelPackage): {
  pickupStops: BusStopPoint[];
  dropStops: BusStopPoint[];
} {
  if (pkg.region === 'International') {
    return {
      pickupStops: INTERNATIONAL_HUB_STOPS,
      dropStops: INTERNATIONAL_HUB_STOPS,
    };
  }
  const loc = `${pkg.destinationId} ${pkg.stateOrCountry}`.toLowerCase();
  if (loc.includes('kerala') || loc.includes('munnar') || loc.includes('wayanad') || loc.includes('kolukkumalai') || loc.includes('tamil')) {
    return {
      pickupStops: [...KERALA_TAMIL_STOPS, ...SOUTH_HUB_STOPS.slice(0, 2)],
      dropStops: [...KERALA_TAMIL_STOPS, ...SOUTH_HUB_STOPS.slice(0, 2)],
    };
  }
  if (
    loc.includes('himachal') ||
    loc.includes('manali') ||
    loc.includes('tirthan') ||
    loc.includes('spiti') ||
    loc.includes('uttarakhand') ||
    loc.includes('rajasthan') ||
    loc.includes('ladakh')
  ) {
    return {
      pickupStops: NORTH_HIMALAYAN_STOPS,
      dropStops: NORTH_HIMALAYAN_STOPS,
    };
  }
  if (
    loc.includes('assam') ||
    loc.includes('majuli') ||
    loc.includes('nagaland') ||
    loc.includes('dzukou') ||
    loc.includes('arunachal') ||
    loc.includes('ziro') ||
    loc.includes('meghalaya') ||
    loc.includes('sikkim')
  ) {
    return {
      pickupStops: NORTHEAST_STOPS,
      dropStops: NORTHEAST_STOPS,
    };
  }
  if (loc.includes('goa') || loc.includes('maharashtra') || loc.includes('gujarat')) {
    return {
      pickupStops: WEST_COAST_STOPS,
      dropStops: WEST_COAST_STOPS,
    };
  }
  return {
    pickupStops: SOUTH_HUB_STOPS,
    dropStops: SOUTH_HUB_STOPS,
  };
}

export function getPackageRouteMeta(pkg: TravelPackage, capacity: number): PackageRouteMeta {
  const { pickupStops, dropStops } = getStopsForPackage(pkg);
  return {
    coach: getCoachInfoForPackage(pkg, capacity),
    amenities: getPackageAmenities(pkg),
    pickupStops,
    dropStops,
  };
}

export function formatStopLabel(stop?: BusStopPoint | null, mode: 'pickup' | 'drop' = 'pickup'): string {
  if (!stop) return 'Standard City Hub';
  const time = mode === 'pickup' ? stop.pickupTime : stop.dropTime;
  return `${stop.name} (${stop.city}) · ${time}`;
}
