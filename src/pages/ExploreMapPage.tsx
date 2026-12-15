import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Compass,
  Heart,
  LocateFixed,
  MapPin,
  Navigation,
  Route,
  Ship,
} from 'lucide-react';
import {
  DESTINATION_ENRICHMENT,
  getDestinationEnrichment,
} from '../data/hiddenGemsAndRoutes';
import { EXTRA_EN_ROUTE_STOPS } from '../data/expandedCatalogue';
import { useStore } from '../context/StoreContext';
import { PageRoute } from '../types/roamora';
import { RouteVisualiser } from '../components/RouteVisualiser';
import { ResilientImage } from '../components/ResilientImage';
import { Explore3DRouteCanvas, RouteMapPoint } from '../components/Explore3DRouteCanvas';

interface ExploreMapPageProps {
  favourites: string[];
  onToggleFavourite: (id: string) => void;
  onSelectDestination: (id: string) => void;
  onNavigate: (page: PageRoute) => void;
}

const ORIGIN_CITIES: RouteMapPoint[] = [
  { id: 'orig-blr', label: 'Bengaluru (Bangalore)', lat: 12.9716, lng: 77.5946 },
  { id: 'orig-mys', label: 'Mysuru', lat: 12.2958, lng: 76.6394 },
  { id: 'orig-ixc', label: 'Mangaluru', lat: 12.9141, lng: 74.856 },
  { id: 'orig-hbx', label: 'Hubballi', lat: 15.3647, lng: 75.124 },
  { id: 'orig-hyd', label: 'Hyderabad', lat: 17.385, lng: 78.4867 },
  { id: 'orig-maa', label: 'Chennai', lat: 13.0827, lng: 80.2707 },
  { id: 'orig-cok', label: 'Kochi', lat: 9.9312, lng: 76.2673 },
  { id: 'orig-bom', label: 'Mumbai', lat: 19.076, lng: 72.8777 },
  { id: 'orig-pnq', label: 'Pune', lat: 18.5204, lng: 73.8567 },
  { id: 'orig-del', label: 'New Delhi', lat: 28.6139, lng: 77.209 },
  { id: 'orig-ccu', label: 'Kolkata', lat: 22.5726, lng: 88.3639 },
  { id: 'orig-gau', label: 'Guwahati', lat: 26.1445, lng: 91.7362 },
];

const CORE_EN_ROUTE_STOPS: Record<string, string[]> = {
  coorg: ['Ramanagara Hills', 'Channapatna Toy Town', 'Mysuru Ring Road', 'Kushalnagar Bylakuppe Monastery', 'Dubare Elephant Camp Road'],
  gokarna: ['Tumakuru', 'Davanagere Benne Dosa Stop', 'Hubballi', 'Yellapur Magod Falls', 'Mirjan Fort'],
  munnar: ['Krishnagiri / Salem', 'Palakkad Gap', 'Kochi / Neriamangalam Bridge', 'Cheeyappara & Valara Waterfalls'],
  kolukkumalai: ['Udumalpet', 'Marayoor Sandalwood Forest', 'Munnar Town', 'Suryanelli Base Camp (4x4 Jeep)'],
  gandikota: ['Nandi Hills Turnoff', 'Lepakshi Veerabhadra Temple', 'Anantapur', 'Belum Underground Caves'],
  manali: ['Chandigarh Rock Garden', 'Kiratpur Sahib', 'Mandi Pandoh Dam', 'Kullu River Valley'],
  'tirthan-valley': ['Chandigarh', 'Bilaspur Gobind Sagar', 'Mandi', 'Aut Tunnel Gate', 'Banjar Valley'],
  goa: ['Davanagere', 'Hubballi', 'Dandeli / Anmod Ghat', 'Dudhsagar Foothills (Mollem)'],
  majuli: ['Kaziranga National Park Corridor', 'Jorhat Tea Gardens', 'Nimati Ghat Brahmaputra Ferry'],
  'dzukou-valley': ['Guwahati', 'Dimapur Gateway', 'Kohima War Cemetery', 'Viswema / Zakhama Trailhead'],
  'ziro-valley': ['Tezpur / Bhalukpong', 'Naharlagun Station', 'Kimin Checkpost (ILP)', 'Yazali River Gorge'],
  'fulidhoo-maldives': ['Malé (Velana Airport)', 'Hulhumalé / Villingili Channel', 'Vaavu Atoll Lagoon Crossing'],
  'ha-giang': ['Hanoi Old Quarter', 'Tuyen Quang River Town', 'Ha Giang City', 'Quan Ba Heaven Gate', 'Yen Minh Pine Forest'],
  'bali-sidemen': ['Denpasar (Ngurah Rai)', 'Sanur Coast Road', 'Klungkung Heritage Hall', 'Telaga Waja River Bridge'],
  ...EXTRA_EN_ROUTE_STOPS,
};

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function ExploreMapPage({
  favourites,
  onToggleFavourite,
  onSelectDestination,
  onNavigate,
}: ExploreMapPageProps) {
  const { allDestinations } = useStore();
  const [originId, setOriginId] = useState<string>('orig-blr');
  const [gpsOrigin, setGpsOrigin] = useState<RouteMapPoint | null>(null);
  const [gpsStatus, setGpsStatus] = useState<string>('');
  const [selectedDestId, setSelectedDestId] = useState<string>('gokarna');
  const [regionFilter, setRegionFilter] = useState<'All' | 'Domestic' | 'International'>('All');

  const destinationList = useMemo(() => {
    if (regionFilter === 'All') return allDestinations;
    return allDestinations.filter((d) => d.region === regionFilter);
  }, [allDestinations, regionFilter]);

  const activeDest = useMemo(
    () =>
      allDestinations.find((d) => d.id === selectedDestId) ??
      destinationList[0] ??
      allDestinations[0],
    [allDestinations, selectedDestId, destinationList],
  );
  const activeEnr = getDestinationEnrichment(activeDest.id);

  const originPoint: RouteMapPoint = useMemo(() => {
    if (originId === 'gps' && gpsOrigin) return gpsOrigin;
    return ORIGIN_CITIES.find((c) => c.id === originId) ?? ORIGIN_CITIES[0];
  }, [originId, gpsOrigin]);

  const destPoint: RouteMapPoint = useMemo(
    () => ({
      id: activeDest.id,
      label: activeDest.name,
      lat: activeEnr?.lat ?? activeDest.coordinates?.lat ?? 14.5479,
      lng: activeEnr?.lng ?? activeDest.coordinates?.lng ?? 74.3188,
    }),
    [activeDest, activeEnr],
  );

  const directKm = useMemo(
    () => haversineKm(originPoint.lat, originPoint.lng, destPoint.lat, destPoint.lng),
    [originPoint, destPoint],
  );

  const approxRoadKm = Math.round(directKm * 1.24);
  const isFlightRecommended = activeDest.region === 'International' || directKm > 680 || Boolean(activeEnr?.waterTransfer);
  const estDurationLabel = isFlightRecommended
    ? activeDest.region === 'International'
      ? `~${Math.max(2, Math.round(directKm / 650))}–${Math.max(3, Math.round(directKm / 500) + 1)} hrs flight + local transfer`
      : `~${Math.max(1.5, Math.round((directKm / 600) * 10) / 10)} hrs flight or ${Math.round(approxRoadKm / 55)} hrs rail/road`
    : `~${Math.max(1, Math.round((approxRoadKm / 52) * 10) / 10)} hrs scenic drive (~${approxRoadKm} km road)`;

  // Find OTHER ROAMORA destinations lying near the corridor between Origin and Destination!
  const nearbyCorridorDestinations = useMemo(() => {
    if (directKm < 120) return [];
    return allDestinations
      .filter((d) => d.id !== activeDest.id)
      .map((d) => {
        const enr = DESTINATION_ENRICHMENT[d.id];
        const lat = enr?.lat ?? d.coordinates?.lat;
        const lng = enr?.lng ?? d.coordinates?.lng;
        if (lat === undefined || lng === undefined) return null;
        const dFromOrig = haversineKm(originPoint.lat, originPoint.lng, lat, lng);
        const dToDest = haversineKm(lat, lng, destPoint.lat, destPoint.lng);
        // Detour overhead compared to direct flight/line
        const detour = dFromOrig + dToDest - directKm;
        const progress = dFromOrig / Math.max(directKm, 1);
        if (dFromOrig < 60 || dToDest < 50) return null;
        if (detour > Math.max(120, directKm * 0.18)) return null;
        return { dest: d, lat, lng, dFromOrig, detour, progress };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => a.progress - b.progress)
      .slice(0, 4);
  }, [allDestinations, originPoint, destPoint, activeDest.id, directKm]);

  const curatedMidStops = CORE_EN_ROUTE_STOPS[activeDest.id] ?? [
    `${activeEnr?.startingHub ?? activeDest.geography.split(',')[0] ?? 'Regional Hub'} gateway`,
    'Local scenic highway viewpoint',
  ];

  // Build 3D arc en-route waypoints (real corridor destinations or interpolated curated stops)
  const enRoute3DPoints: RouteMapPoint[] = useMemo(() => {
    if (nearbyCorridorDestinations.length > 0) {
      return nearbyCorridorDestinations.slice(0, 3).map((item) => ({
        id: `dest:${item.dest.id}`,
        label: item.dest.name,
        lat: item.lat,
        lng: item.lng,
      }));
    }
    const count = Math.min(2, curatedMidStops.length);
    return Array.from({ length: count }, (_, i) => {
      const frac = (i + 1) / (count + 1);
      return {
        id: `mid-${i}`,
        label: curatedMidStops[i],
        lat: originPoint.lat + (destPoint.lat - originPoint.lat) * frac,
        lng: originPoint.lng + (destPoint.lng - originPoint.lng) * frac,
      };
    });
  }, [nearbyCorridorDestinations, curatedMidStops, originPoint, destPoint]);

  const allPins: RouteMapPoint[] = useMemo(
    () =>
      allDestinations
        .map((d) => {
          const enr = DESTINATION_ENRICHMENT[d.id];
          const lat = enr?.lat ?? d.coordinates?.lat;
          const lng = enr?.lng ?? d.coordinates?.lng;
          if (lat === undefined || lng === undefined) return null;
          return { id: d.id, label: d.name, lat, lng };
        })
        .filter((x): x is RouteMapPoint => x !== null),
    [allDestinations],
  );

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Location access is not supported by this browser. Pick a starting city manually.');
      return;
    }
    setGpsStatus('Detecting your approximate location...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setGpsOrigin({
          id: 'gps',
          label: `My Location (${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°)`,
          lat: latitude,
          lng: longitude,
        });
        setOriginId('gps');
        setGpsStatus('Current location set as starting point.');
      },
      () => {
        setGpsStatus('Could not access GPS permission — using Bengaluru (you can select any city).');
      },
      { timeout: 7000 },
    );
  };

  return (
    <div className="bg-[#F7F5EF] dark:bg-[#0E1715] pb-24">
      <section className="bg-[#153C35] dark:bg-[#091210] text-[#F7F5EF] border-b border-white/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 sm:py-16 space-y-4">
          <p className="text-sm font-medium text-[#D8C7A7]">
            3D Interactive Route Globe &amp; En-Route Explorer
          </p>
          <h1 className="text-3xl sm:text-5xl font-semibold text-white max-w-3xl leading-tight">
            Trace your 3D route &amp; midway stops.
          </h1>
          <p className="text-sm sm:text-base text-[#F7F5EF]/80 max-w-2xl leading-relaxed">
            Pick your current location or starting city and choose any of our{' '}
            {allDestinations.length} destinations. Drag and zoom the 3D globe to inspect the journey
            arc, estimated distance, and scenic places you can visit along the way.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-8 space-y-8">
        {/* Route Selector Bar */}
        <div className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-4 space-y-1.5">
              <label
                htmlFor="route-origin"
                className="text-xs font-semibold text-[#153C35] dark:text-[#D8C7A7] flex items-center justify-between"
              >
                <span>From (Starting Location)</span>
                <button
                  type="button"
                  onClick={handleDetectLocation}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#D98254] hover:underline cursor-pointer"
                >
                  <LocateFixed className="w-3 h-3" aria-hidden="true" />
                  <span>Use My Location</span>
                </button>
              </label>
              <select
                id="route-origin"
                value={originId}
                onChange={(e) => setOriginId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
              >
                {gpsOrigin && <option value="gps">{gpsOrigin.label}</option>}
                {ORIGIN_CITIES.map((city) => (
                  <option key={city.id} value={city.id}>
                    {city.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-5 space-y-1.5">
              <label
                htmlFor="route-destination"
                className="text-xs font-semibold text-[#153C35] dark:text-[#D8C7A7]"
              >
                To (ROAMORA Destination · {destinationList.length} places)
              </label>
              <select
                id="route-destination"
                value={activeDest.id}
                onChange={(e) => setSelectedDestId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/18 dark:border-white/15 text-[#202522] dark:text-[#EEF1ED]"
              >
                {destinationList.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} — {d.stateOrCountry}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3 space-y-1.5">
              <span className="text-xs font-semibold text-[#153C35] dark:text-[#D8C7A7] block">
                Region Scope
              </span>
              <div className="inline-flex w-full rounded-lg border border-[#153C35]/18 dark:border-white/15 p-0.5 bg-[#F7F5EF] dark:bg-[#0E1715] text-xs">
                {(['All', 'Domestic', 'International'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRegionFilter(r)}
                    className={`flex-1 py-2 rounded-md font-medium cursor-pointer transition-colors ${
                      regionFilter === r
                        ? 'bg-[#153C35] text-white'
                        : 'text-[#202522]/75 dark:text-[#EEF1ED]/75'
                    }`}
                  >
                    {r === 'Domestic' ? 'India' : r === 'International' ? 'Global' : 'All'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {gpsStatus && (
            <p className="text-xs text-[#202522]/70 dark:text-[#EEF1ED]/70">{gpsStatus}</p>
          )}

          {/* Compact route summary strip */}
          <div className="pt-3 border-t border-[#153C35]/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm">
            <div className="flex flex-wrap items-center gap-2 font-medium text-[#153C35] dark:text-[#F7F5EF]">
              <span>{originPoint.label}</span>
              <ArrowRight className="w-4 h-4 text-[#D98254]" aria-hidden="true" />
              <span className="text-[#D98254] font-semibold">{activeDest.name}</span>
              <span className="text-[#202522]/55 dark:text-[#EEF1ED]/55 font-normal">
                ({activeDest.stateOrCountry})
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#202522]/75 dark:text-[#EEF1ED]/75 tabular-nums">
              <span>Straight distance: <strong>{directKm.toLocaleString()} km</strong></span>
              <span aria-hidden="true">·</span>
              <span>{estDurationLabel}</span>
            </div>
          </div>
        </div>

        {/* 3D Globe + Destination Quick Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-[#091A17] rounded-2xl p-2 sm:p-3 border border-[#153C35]/20 dark:border-white/12 space-y-2.5">
            <Explore3DRouteCanvas
              origin={originPoint}
              destination={destPoint}
              enRoutePoints={enRoute3DPoints}
              allPins={allPins}
              onSelectPin={(id) => setSelectedDestId(id)}
            />
            <div className="px-3 pb-1 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#D8C7A7]/85">
              <span>Drag to rotate 3D globe · Scroll to zoom · Click any pin to switch route</span>
              <div className="flex flex-wrap items-center gap-4">
                <span>Green: Start</span>
                <span>Gold: Midway stop</span>
                <span>Orange: Destination</span>
              </div>
            </div>
          </div>

          {/* Right column: Selected destination preview */}
          <aside className="lg:col-span-4 bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-2xl overflow-hidden">
            <div className="aspect-[16/10] w-full overflow-hidden bg-[#D8C7A7]/20">
              <ResilientImage
                src={activeDest.image}
                alt={activeDest.imageAlt}
                fallbackTitle={activeDest.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-[#D98254] font-medium">
                    {activeEnr?.discoveryStatus ?? activeDest.region} · {activeDest.suggestedDuration}
                  </p>
                  <h2 className="text-2xl font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                    {activeDest.name}
                  </h2>
                  <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65">
                    {activeDest.stateOrCountry}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleFavourite(activeDest.id)}
                  aria-label={`Save ${activeDest.name} to favourites`}
                  aria-pressed={favourites.includes(activeDest.id)}
                  className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[#153C35]/15 dark:border-white/15 cursor-pointer shrink-0"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      favourites.includes(activeDest.id)
                        ? 'fill-[#D98254] text-[#D98254]'
                        : 'text-[#153C35] dark:text-[#D8C7A7]'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </div>

              <p className="text-sm text-[#202522]/80 dark:text-[#EEF1ED]/80 leading-relaxed">
                {activeDest.shortDescription}
              </p>

              {activeEnr && (
                <dl className="space-y-2 text-xs pt-3 border-t border-[#153C35]/10 dark:border-white/10">
                  <div>
                    <dt className="text-[#202522]/55 dark:text-[#EEF1ED]/55">Primary Gateway</dt>
                    <dd className="font-medium text-[#153C35] dark:text-[#D8C7A7]">
                      {activeEnr.startingHub}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#202522]/55 dark:text-[#EEF1ED]/55">Nearest Airport</dt>
                    <dd className="text-[#202522] dark:text-[#EEF1ED]">{activeEnr.nearestAirport}</dd>
                  </div>
                  <div>
                    <dt className="text-[#202522]/55 dark:text-[#EEF1ED]/55">Nearest Railhead</dt>
                    <dd className="text-[#202522] dark:text-[#EEF1ED]">{activeEnr.nearestRail}</dd>
                  </div>
                  {activeEnr.waterTransfer && (
                    <div className="pt-1 flex items-start gap-2 text-[#153C35] dark:text-[#D8C7A7]">
                      <Ship className="w-3.5 h-3.5 text-[#D98254] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>Includes ferry/boat transfer: {activeEnr.waterTransfer.serviceType}</span>
                    </div>
                  )}
                </dl>
              )}

              <div className="pt-2 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => onSelectDestination(activeDest.id)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-[#153C35] rounded-lg hover:bg-[#0F2C27] cursor-pointer"
                >
                  <span>Open Full Guide &amp; Gallery</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('plan')}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-medium text-[#153C35] dark:text-[#D8C7A7] border border-[#153C35]/20 dark:border-white/20 rounded-lg hover:border-[#D98254] cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Plan Custom Itinerary</span>
                </button>
              </div>
            </div>
          </aside>
        </div>

        {/* En-Route Places You Can Visit In The Middle */}
        <section className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#D98254] flex items-center gap-1.5">
              <Route className="w-3.5 h-3.5" aria-hidden="true" />
              <span>En-Route Discovery · Between {originPoint.label} &amp; {activeDest.name}</span>
            </p>
            <h2 className="text-2xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
              Places You Can See Along the Way
            </h2>
            <p className="text-sm text-[#202522]/70 dark:text-[#EEF1ED]/70">
              Suggested scenic viewpoints, heritage stops, and café breaks along the final approach
              corridor to {activeDest.name}.
            </p>
          </div>

          {/* Step-by-step corridor stop timeline */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] border border-emerald-700/25 space-y-1">
              <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                <Navigation className="w-3 h-3" aria-hidden="true" />
                <span>Start</span>
              </p>
              <p className="text-sm font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                {originPoint.label}
              </p>
              <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65">Departure point</p>
            </div>

            {curatedMidStops.map((stop, idx) => (
              <div
                key={stop}
                className="p-4 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/12 dark:border-white/12 space-y-1"
              >
                <p className="text-[11px] font-semibold text-[#D98254] tabular-nums">
                  Midway Stop {idx + 1}
                </p>
                <p className="text-sm font-semibold text-[#153C35] dark:text-[#F7F5EF]">{stop}</p>
                <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65">
                  Scenic break / attraction along approach
                </p>
              </div>
            ))}

            <div className="p-4 rounded-xl bg-[#153C35] text-white space-y-1">
              <p className="text-[11px] font-semibold text-[#D8C7A7] flex items-center gap-1">
                <MapPin className="w-3 h-3 text-[#D98254]" aria-hidden="true" />
                <span>Destination</span>
              </p>
              <p className="text-sm font-semibold">{activeDest.name}</p>
              <p className="text-xs text-white/75 tabular-nums">
                ~{directKm.toLocaleString()} km direct
              </p>
            </div>
          </div>

          {/* Bonus: Other full ROAMORA destinations along this route corridor */}
          {nearbyCorridorDestinations.length > 0 && (
            <div className="pt-5 border-t border-[#153C35]/10 dark:border-white/10 space-y-3">
              <h3 className="text-sm font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                Pair With These ROAMORA Destinations Along Your Route
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {nearbyCorridorDestinations.map(({ dest, dFromOrig, detour }) => (
                  <button
                    key={dest.id}
                    type="button"
                    onClick={() => onSelectDestination(dest.id)}
                    className="group text-left bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/12 dark:border-white/12 rounded-xl overflow-hidden hover:border-[#D98254] transition-colors cursor-pointer"
                  >
                    <div className="aspect-[16/10] overflow-hidden">
                      <ResilientImage
                        src={dest.image}
                        alt={dest.imageAlt}
                        fallbackTitle={dest.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                    <div className="p-3.5 space-y-1">
                      <p className="text-sm font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                        {dest.name}
                      </p>
                      <p className="text-[11px] text-[#202522]/65 dark:text-[#EEF1ED]/65 tabular-nums">
                        {dFromOrig} km from start · +{detour} km detour
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Detailed Multi-Segment Transport Breakdown */}
        {activeEnr && (
          <RouteVisualiser destinationName={activeDest.name} enrichment={activeEnr} />
        )}
      </div>
    </div>
  );
}
