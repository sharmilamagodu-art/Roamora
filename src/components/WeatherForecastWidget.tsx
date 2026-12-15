import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck,
  Cloud,
  CloudDrizzle,
  CloudLightning,
  CloudRain,
  CloudSun,
  Compass,
  Droplets,
  Luggage,
  RefreshCw,
  Snowflake,
  Sun,
  Thermometer,
  Wind,
} from 'lucide-react';

interface WeatherForecastWidgetProps {
  destinationName: string;
  stateOrCountry: string;
  region: 'Domestic' | 'International';
  bestTimeToVisit: string;
  seasonTags: string[];
  categories?: string[];
  lat?: number;
  lng?: number;
}

interface DailyForecast {
  isoDate: string;
  dayLabel: string;
  dateLabel: string;
  wmoCode: number;
  condition: string;
  tempMaxC: number;
  tempMinC: number;
  rainChancePct: number;
  windMaxKmh: number;
}

interface WeatherSnapshot {
  source: 'live' | 'simulated';
  updatedAtLabel: string;
  currentTempC: number;
  currentHumidityPct: number;
  currentWindKmh: number;
  currentCondition: string;
  currentWmoCode: number;
  days: DailyForecast[];
}

function describeWmoCode(code: number): string {
  if (code === 0) return 'Clear Sky';
  if (code === 1) return 'Mainly Clear';
  if (code === 2) return 'Partly Cloudy';
  if (code === 3) return 'Overcast';
  if (code === 45 || code === 48) return 'Morning Mist';
  if (code >= 51 && code <= 57) return 'Light Drizzle';
  if (code >= 61 && code <= 67) return 'Rain Showers';
  if (code >= 71 && code <= 77) return 'Snowfall';
  if (code >= 80 && code <= 82) return 'Passing Showers';
  if (code >= 85 && code <= 86) return 'Snow Showers';
  if (code >= 95) return 'Thunderstorms';
  return 'Pleasant';
}

function WeatherIcon({ code, className = 'w-5 h-5' }: { code: number; className?: string }) {
  if (code === 0 || code === 1) {
    return <Sun className={`${className} text-amber-500 dark:text-amber-300`} aria-hidden="true" />;
  }
  if (code === 2) {
    return <CloudSun className={`${className} text-[#D98254]`} aria-hidden="true" />;
  }
  if (code === 3 || code === 45 || code === 48) {
    return <Cloud className={`${className} text-slate-500 dark:text-slate-300`} aria-hidden="true" />;
  }
  if (code >= 51 && code <= 57) {
    return <CloudDrizzle className={`${className} text-sky-600 dark:text-sky-300`} aria-hidden="true" />;
  }
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    return <CloudRain className={`${className} text-sky-600 dark:text-sky-300`} aria-hidden="true" />;
  }
  if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) {
    return <Snowflake className={`${className} text-cyan-500 dark:text-cyan-200`} aria-hidden="true" />;
  }
  if (code >= 95) {
    return <CloudLightning className={`${className} text-indigo-500 dark:text-indigo-300`} aria-hidden="true" />;
  }
  return <CloudSun className={`${className} text-[#D98254]`} aria-hidden="true" />;
}

function formatTemp(tempC: number, unit: 'C' | 'F'): string {
  const val = unit === 'C' ? Math.round(tempC) : Math.round((tempC * 9) / 5 + 32);
  return `${val}°${unit}`;
}

function buildSimulatedForecast(
  destinationName: string,
  stateOrCountry: string,
  seasonTags: string[],
  lat?: number,
): WeatherSnapshot {
  const combined = `${destinationName} ${stateOrCountry} ${seasonTags.join(' ')}`.toLowerCase();
  const isHighAltitude =
    combined.includes('himachal') ||
    combined.includes('manali') ||
    combined.includes('tirthan') ||
    combined.includes('dzukou') ||
    combined.includes('dzükou') ||
    combined.includes('ziro') ||
    combined.includes('ha giang') ||
    combined.includes('spiti') ||
    combined.includes('kashmir') ||
    combined.includes('leh') ||
    (typeof lat === 'number' && lat > 26 && combined.includes('mountain'));

  const isCoastal =
    combined.includes('beach') ||
    combined.includes('coast') ||
    combined.includes('island') ||
    combined.includes('gokarna') ||
    combined.includes('goa') ||
    combined.includes('maldives') ||
    combined.includes('andaman') ||
    combined.includes('pondicherry') ||
    combined.includes('varkala');

  const month = new Date().getMonth(); // 0-11
  const isCoolSeason = month >= 10 || month <= 1;
  const isMonsoon = month >= 5 && month <= 8;

  let baseMax = isHighAltitude ? (isCoolSeason ? 12 : 21) : isCoastal ? 30 : 26;
  let baseMin = isHighAltitude ? (isCoolSeason ? 2 : 10) : isCoastal ? 23 : 16;
  if (!isHighAltitude && isCoolSeason) {
    baseMax -= 2;
    baseMin -= 2;
  }

  // Deterministic seed per destination name so numbers stay steady across re-renders
  let seed = 0;
  for (let i = 0; i < destinationName.length; i++) {
    seed = (seed * 31 + destinationName.charCodeAt(i)) % 997;
  }

  const candidateCodes = isMonsoon
    ? [61, 80, 2, 51, 3]
    : isHighAltitude
      ? [1, 2, 45, 0, 2]
      : isCoastal
        ? [0, 1, 2, 1, 80]
        : [1, 2, 0, 45, 2];

  const days: DailyForecast[] = Array.from({ length: 5 }, (_, idx) => {
    const dt = new Date();
    dt.setDate(dt.getDate() + idx);
    const isoDate = dt.toISOString().slice(0, 10);
    const dayLabel =
      idx === 0
        ? 'Today'
        : dt.toLocaleDateString('en-IN', { weekday: 'short' });
    const dateLabel = dt.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
    });

    const offset = ((seed + idx * 7) % 5) - 2;
    const wmoCode = candidateCodes[(seed + idx) % candidateCodes.length];
    const rainBase = isMonsoon ? 65 : wmoCode >= 51 ? 45 : wmoCode === 2 ? 20 : 8;
    const rainChancePct = Math.min(95, Math.max(5, rainBase + ((seed + idx * 11) % 15) - 5));
    const tempMaxC = baseMax + offset;
    const tempMinC = Math.min(tempMaxC - 4, baseMin + Math.round(offset * 0.6));
    const windMaxKmh = (isCoastal ? 18 : isHighAltitude ? 14 : 11) + ((seed + idx * 3) % 9);

    return {
      isoDate,
      dayLabel,
      dateLabel,
      wmoCode,
      condition: describeWmoCode(wmoCode),
      tempMaxC,
      tempMinC,
      rainChancePct,
      windMaxKmh,
    };
  });

  const today = days[0];
  return {
    source: 'simulated',
    updatedAtLabel: new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    }),
    currentTempC: Math.round((today.tempMaxC + today.tempMinC) / 2 + 2),
    currentHumidityPct: isCoastal ? 74 : isMonsoon ? 84 : isHighAltitude ? 58 : 64,
    currentWindKmh: today.windMaxKmh,
    currentCondition: today.condition,
    currentWmoCode: today.wmoCode,
    days,
  };
}

function getPackingHint(days: DailyForecast[]): string {
  const maxRain = Math.max(...days.map((d) => d.rainChancePct));
  const minLow = Math.min(...days.map((d) => d.tempMinC));
  const maxHigh = Math.max(...days.map((d) => d.tempMaxC));

  if (minLow <= 6) {
    return 'Chilly mornings & nights ahead — pack thermal layers, a windproof jacket, and warm socks.';
  }
  if (maxRain >= 55) {
    return 'Passing showers likely over the next 5 days — carry a light rain shell and waterproof footwear cover.';
  }
  if (maxHigh >= 31) {
    return 'Warm daytime conditions — pack breathable cottons, high-SPF sunscreen, and carry water on outdoor trails.';
  }
  return 'Comfortable travel window ahead — light breathable daytime wear with one evening layer is ideal.';
}

function buildSeasonalRecommendation(params: {
  destinationName: string;
  seasonTags: string[];
  bestTimeToVisit: string;
  categories: string[];
  snapshot: WeatherSnapshot;
}): {
  statusLabel: string;
  toneClass: string;
  currentMonthLabel: string;
  summary: string;
  activities: string[];
  packingList: string[];
} {
  const { destinationName, seasonTags, bestTimeToVisit, categories, snapshot } = params;
  const now = new Date();
  const monthIdx = now.getMonth(); // 0=Jan..11=Dec
  const currentMonthLabel = now.toLocaleDateString('en-IN', { month: 'long' });
  const joinedTags = `${seasonTags.join(' ')} ${bestTimeToVisit}`.toLowerCase();

  const isWinterNow = monthIdx === 11 || monthIdx === 0 || monthIdx === 1;
  const isSpringSummerNow = monthIdx >= 2 && monthIdx <= 4;
  const isMonsoonNow = monthIdx >= 5 && monthIdx <= 8;
  const isAutumnNow = monthIdx === 9 || monthIdx === 10;

  const matchesWinter = joinedTags.includes('winter') || joinedTags.includes('dec') || joinedTags.includes('jan') || joinedTags.includes('feb');
  const matchesSummer = joinedTags.includes('summer') || joinedTags.includes('spring') || joinedTags.includes('mar') || joinedTags.includes('apr') || joinedTags.includes('may');
  const matchesMonsoon = joinedTags.includes('monsoon') || joinedTags.includes('jul') || joinedTags.includes('aug') || joinedTags.includes('mist');
  const matchesAutumn = joinedTags.includes('autumn') || joinedTags.includes('oct') || joinedTags.includes('nov') || joinedTags.includes('post-monsoon');

  const isIdealNow =
    (isWinterNow && matchesWinter) ||
    (isSpringSummerNow && matchesSummer) ||
    (isMonsoonNow && matchesMonsoon) ||
    (isAutumnNow && matchesAutumn);

  const avgRain =
    snapshot.days.reduce((s, d) => s + d.rainChancePct, 0) / Math.max(1, snapshot.days.length);
  const minTemp = Math.min(...snapshot.days.map((d) => d.tempMinC));
  const maxTemp = Math.max(...snapshot.days.map((d) => d.tempMaxC));

  let statusLabel = isIdealNow ? 'Peak Seasonal Window' : 'Shoulder Season Visit';
  let toneClass = isIdealNow
    ? 'text-emerald-700 dark:text-emerald-300 border-emerald-500/30 bg-emerald-500/8'
    : 'text-[#D98254] border-[#D98254]/30 bg-[#D98254]/8';

  if (avgRain >= 60 && !matchesMonsoon) {
    statusLabel = 'Wet / Caution Window';
    toneClass = 'text-amber-700 dark:text-amber-300 border-amber-500/30 bg-amber-500/8';
  }

  const summary = isIdealNow
    ? `${currentMonthLabel} falls directly inside ${destinationName}'s ideal seasonal window (${seasonTags.join(', ')}). Expect comfortable sightseeing visibility and active local stays.`
    : `${currentMonthLabel} is outside the busiest peak window (${seasonTags.join(', ')}), offering quieter trails and lighter homestay demand. Recommended primary window: ${bestTimeToVisit.split('.')[0]}.`;

  const catText = categories.join(' ').toLowerCase();
  const activities: string[] = [];
  if (catText.includes('beach') || catText.includes('island') || catText.includes('coast')) {
    activities.push(
      avgRain > 50
        ? 'Coastal headland viewpoints & calm indoor heritage cafés'
        : 'Sunrise shoreline walks, kayaking & sunset cove visits',
    );
  } else if (catText.includes('mountain') || catText.includes('trek') || catText.includes('hill')) {
    activities.push(
      minTemp <= 8
        ? 'Crisp early-morning ridge viewpoints & warm plantation/hearth meals'
        : 'Guided forest trails, waterfall circuits & golden-hour valley stops',
    );
  } else {
    activities.push('Slow walking loops around local markets, heritage sites & regional eateries');
  }
  activities.push(
    snapshot.currentWindKmh > 20
      ? 'Plan exposed ridge/boat excursions for calmer morning hours'
      : 'Full-day outdoor exploration windows remain favourable through dusk',
  );

  const packingList: string[] = [];
  if (minTemp <= 8) packingList.push('Thermal base layer & windproof fleece');
  else if (minTemp <= 16) packingList.push('Light evening sweater or packable shell');
  else packingList.push('Breathable cotton or linen layers');

  if (avgRain >= 45) packingList.push('Compact rain poncho & grippy quick-dry shoes');
  else packingList.push('UV sunglasses, cap & reusable hydration bottle');

  if (maxTemp >= 28) packingList.push('Broad-spectrum SPF 50+ sunscreen');
  else packingList.push('Comfortable walking shoes for uneven stone/trail paths');

  return {
    statusLabel,
    toneClass,
    currentMonthLabel,
    summary,
    activities,
    packingList,
  };
}

export function WeatherForecastWidget({
  destinationName,
  stateOrCountry,
  region,
  bestTimeToVisit,
  seasonTags,
  categories = [],
  lat,
  lng,
}: WeatherForecastWidgetProps) {
  const [unit, setUnit] = useState<'C' | 'F'>('C');
  const [loading, setLoading] = useState(false);

  const fallbackSnapshot = useMemo(
    () => buildSimulatedForecast(destinationName, stateOrCountry, seasonTags, lat),
    [destinationName, stateOrCountry, seasonTags, lat],
  );

  const [snapshot, setSnapshot] = useState<WeatherSnapshot>(fallbackSnapshot);

  // Reset immediately when switching destination
  useEffect(() => {
    setSnapshot(fallbackSnapshot);
  }, [fallbackSnapshot]);

  const effectiveCoords = useMemo(() => {
    if (typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)) {
      return { lat, lng };
    }
    // Sensible regional fallback coordinates when a new custom destination hasn't specified exact coordinates
    return region === 'International'
      ? { lat: -8.452, lng: 115.446 }
      : { lat: 12.9716, lng: 77.5946 };
  }, [lat, lng, region]);

  const fetchLiveForecast = useCallback(async () => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5500);
    setLoading(true);
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(
        effectiveCoords.lat,
      )}&longitude=${encodeURIComponent(
        effectiveCoords.lng,
      )}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max&timezone=auto&forecast_days=5`;

      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error('Open-Meteo HTTP error');

      const data = (await res.json()) as {
        current?: {
          temperature_2m?: number;
          relative_humidity_2m?: number;
          weather_code?: number;
          wind_speed_10m?: number;
        };
        daily?: {
          time?: string[];
          weather_code?: number[];
          temperature_2m_max?: number[];
          temperature_2m_min?: number[];
          precipitation_probability_max?: number[];
          wind_speed_10m_max?: number[];
        };
      };

      const times = data.daily?.time ?? [];
      if (times.length < 5) throw new Error('Incomplete daily forecast');

      const days: DailyForecast[] = times.slice(0, 5).map((isoDate, idx) => {
        const dt = new Date(`${isoDate}T00:00:00`);
        const wmo = Number(data.daily?.weather_code?.[idx] ?? 1);
        return {
          isoDate,
          dayLabel: idx === 0 ? 'Today' : dt.toLocaleDateString('en-IN', { weekday: 'short' }),
          dateLabel: dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
          wmoCode: wmo,
          condition: describeWmoCode(wmo),
          tempMaxC: Number(data.daily?.temperature_2m_max?.[idx] ?? 24),
          tempMinC: Number(data.daily?.temperature_2m_min?.[idx] ?? 16),
          rainChancePct: Number(data.daily?.precipitation_probability_max?.[idx] ?? 10),
          windMaxKmh: Math.round(Number(data.daily?.wind_speed_10m_max?.[idx] ?? 10)),
        };
      });

      const curWmo = Number(data.current?.weather_code ?? days[0].wmoCode);
      setSnapshot({
        source: 'live',
        updatedAtLabel: new Date().toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        currentTempC: Number(data.current?.temperature_2m ?? days[0].tempMaxC),
        currentHumidityPct: Math.round(Number(data.current?.relative_humidity_2m ?? 65)),
        currentWindKmh: Math.round(Number(data.current?.wind_speed_10m ?? days[0].windMaxKmh)),
        currentCondition: describeWmoCode(curWmo),
        currentWmoCode: curWmo,
        days,
      });
    } catch {
      // Fall back cleanly to climate-calibrated simulation
      setSnapshot(fallbackSnapshot);
    } finally {
      window.clearTimeout(timer);
      setLoading(false);
    }
  }, [effectiveCoords.lat, effectiveCoords.lng, fallbackSnapshot]);

  useEffect(() => {
    void fetchLiveForecast();
  }, [fetchLiveForecast]);

  const packingHint = useMemo(() => getPackingHint(snapshot.days), [snapshot.days]);
  const seasonalRec = useMemo(
    () =>
      buildSeasonalRecommendation({
        destinationName,
        seasonTags,
        bestTimeToVisit,
        categories,
        snapshot,
      }),
    [destinationName, seasonTags, bestTimeToVisit, categories, snapshot],
  );

  return (
    <div className="bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 rounded-xl p-5 sm:p-6 space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#153C35]/10 dark:border-white/10">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65">
            <span className="font-semibold text-[#153C35] dark:text-[#D8C7A7]">
              Live Weather &amp; 5-Day Outlook · {destinationName}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {snapshot.source === 'live'
                ? `Live Meteorological Feed (Open-Meteo · Updated ${snapshot.updatedAtLabel})`
                : 'Seasonal Climate Simulation (Offline Fallback)'}
            </span>
          </div>
          <p className="text-xs text-[#202522]/60 dark:text-[#EEF1ED]/60 tabular-nums">
            Coordinates: {effectiveCoords.lat.toFixed(2)}°N, {effectiveCoords.lng.toFixed(2)}°E ·
            Peak seasons: {seasonTags.join(', ')}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div
            role="group"
            aria-label="Temperature unit"
            className="inline-flex items-center p-0.5 rounded-lg bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/12 dark:border-white/12"
          >
            {(['C', 'F'] as const).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => setUnit(u)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  unit === u
                    ? 'bg-[#153C35] text-white dark:bg-[#D98254]'
                    : 'text-[#202522]/75 dark:text-[#EEF1ED]/75 hover:text-[#153C35] dark:hover:text-white'
                }`}
              >
                °{u}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void fetchLiveForecast()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#153C35]/15 dark:border-white/15 text-[#153C35] dark:text-[#D8C7A7] hover:border-[#D98254] transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{loading ? 'Updating…' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Current Conditions Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/10 dark:border-white/10 rounded-xl p-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-white dark:bg-[#15221F] border border-[#153C35]/10 dark:border-white/10 flex items-center justify-center shrink-0">
            <WeatherIcon code={snapshot.currentWmoCode} className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs text-[#202522]/65 dark:text-[#EEF1ED]/65">
              Right now in {destinationName}
            </p>
            <div className="flex items-baseline gap-2.5">
              <span className="text-2xl sm:text-3xl font-semibold text-[#153C35] dark:text-[#F7F5EF] tabular-nums">
                {formatTemp(snapshot.currentTempC, unit)}
              </span>
              <span className="text-sm font-medium text-[#D98254]">
                {snapshot.currentCondition}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs text-[#202522]/80 dark:text-[#EEF1ED]/80 tabular-nums">
          <div className="flex items-center gap-1.5">
            <Droplets className="w-4 h-4 text-sky-600 dark:text-sky-300" aria-hidden="true" />
            <span>Humidity: {snapshot.currentHumidityPct}%</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Wind className="w-4 h-4 text-[#153C35] dark:text-[#D8C7A7]" aria-hidden="true" />
            <span>Wind: {snapshot.currentWindKmh} km/h</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Thermometer className="w-4 h-4 text-[#D98254]" aria-hidden="true" />
            <span>
              Today: {formatTemp(snapshot.days[0].tempMinC, unit)} –{' '}
              {formatTemp(snapshot.days[0].tempMaxC, unit)}
            </span>
          </div>
        </div>
      </div>

      {/* 5-Day Forecast Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {snapshot.days.map((day, index) => (
          <div
            key={day.isoDate}
            className={`rounded-xl p-3.5 border transition-colors flex flex-col justify-between space-y-3 ${
              index === 0
                ? 'bg-[#153C35]/[0.04] dark:bg-[#D8C7A7]/[0.06] border-[#153C35]/25 dark:border-[#D8C7A7]/30'
                : 'bg-[#F7F5EF]/60 dark:bg-white/[0.03] border-[#153C35]/10 dark:border-white/10'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                  {day.dayLabel}
                </p>
                <p className="text-[11px] text-[#202522]/60 dark:text-[#EEF1ED]/60 tabular-nums">
                  {day.dateLabel}
                </p>
              </div>
              <WeatherIcon code={day.wmoCode} className="w-5 h-5 shrink-0" />
            </div>

            <div className="space-y-1">
              <p className="text-xs font-medium text-[#202522]/85 dark:text-[#EEF1ED]/85">
                {day.condition}
              </p>
              <div className="flex items-baseline justify-between text-xs tabular-nums">
                <span className="font-semibold text-[#153C35] dark:text-[#D8C7A7]">
                  {formatTemp(day.tempMaxC, unit)}
                </span>
                <span className="text-[#202522]/60 dark:text-[#EEF1ED]/60">
                  Low {formatTemp(day.tempMinC, unit)}
                </span>
              </div>
            </div>

            <div className="space-y-1 pt-1 border-t border-[#153C35]/10 dark:border-white/10 text-[11px] text-[#202522]/65 dark:text-[#EEF1ED]/65 tabular-nums">
              <div className="flex items-center justify-between">
                <span>Rain</span>
                <span>{day.rainChancePct}%</span>
              </div>
              <div className="h-1 w-full rounded-full bg-[#153C35]/10 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-sky-600 dark:bg-sky-400 rounded-full"
                  style={{ width: `${Math.min(100, Math.max(4, day.rainChancePct))}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Seasonal Recommendations Block */}
      <div className="rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/12 dark:border-white/12 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarCheck className="w-4 h-4 text-[#D98254]" aria-hidden="true" />
            <h3 className="font-sans text-sm font-semibold text-[#153C35] dark:text-[#F7F5EF]">
              Seasonal Recommendations · {seasonalRec.currentMonthLabel}
            </h3>
          </div>
          <span className={`px-2.5 py-0.5 rounded-md border text-[11px] font-semibold ${seasonalRec.toneClass}`}>
            {seasonalRec.statusLabel}
          </span>
        </div>

        <p className="text-xs text-[#202522]/80 dark:text-[#EEF1ED]/80 leading-relaxed">
          {seasonalRec.summary}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#153C35]/10 dark:border-white/10 text-xs">
          <div className="space-y-1.5">
            <p className="font-semibold text-[#153C35] dark:text-[#D8C7A7] flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-[#D98254]" aria-hidden="true" />
              <span>Recommended Activities Now</span>
            </p>
            <ul className="space-y-1 text-[#202522]/75 dark:text-[#EEF1ED]/75">
              {seasonalRec.activities.map((act) => (
                <li key={act}>• {act}</li>
              ))}
            </ul>
          </div>

          <div className="space-y-1.5">
            <p className="font-semibold text-[#153C35] dark:text-[#D8C7A7] flex items-center gap-1.5">
              <Luggage className="w-3.5 h-3.5 text-[#D98254]" aria-hidden="true" />
              <span>What to Pack ({packingHint.split('—')[0].trim()})</span>
            </p>
            <ul className="space-y-1 text-[#202522]/75 dark:text-[#EEF1ED]/75">
              {seasonalRec.packingList.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
