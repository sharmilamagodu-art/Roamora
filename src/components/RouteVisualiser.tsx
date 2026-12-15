import {
  Anchor,
  ArrowRight,
  Bus,
  Car,
  Footprints,
  MapPin,
  Plane,
  Ship,
  Train,
} from 'lucide-react';
import { DestinationEnrichment, TransportMode } from '../data/hiddenGemsAndRoutes';

interface RouteVisualiserProps {
  destinationName: string;
  enrichment: DestinationEnrichment;
  compact?: boolean;
}

function getModeIcon(mode: TransportMode) {
  switch (mode) {
    case 'air':
      return Plane;
    case 'rail':
      return Train;
    case 'bus':
      return Bus;
    case 'ferry':
      return Ship;
    case 'boat':
      return Anchor;
    case 'trek':
      return Footprints;
    default:
      return Car;
  }
}

const MODE_LABELS: Record<TransportMode, string> = {
  air: 'Air',
  rail: 'Rail',
  road: 'Road Transfer',
  bus: 'Bus / Coach',
  ferry: 'Ferry',
  boat: 'Boat / Speedboat',
  local: 'Local Transfer',
  trek: 'Foot Trail / Trek',
};

export function RouteVisualiser({
  destinationName,
  enrichment,
  compact = false,
}: RouteVisualiserProps) {
  return (
    <div className="space-y-5">
      {/* Horizontal step chain preview */}
      <div className="p-4 sm:p-5 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] border border-[#153C35]/12 dark:border-white/12 overflow-x-auto">
        <div className="flex items-center gap-2 min-w-max">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#15221F] border border-[#153C35]/15 dark:border-white/15 text-xs font-medium text-[#153C35] dark:text-[#D8C7A7]">
            <MapPin className="w-3.5 h-3.5 text-[#D98254]" aria-hidden="true" />
            <span>{enrichment.startingHub}</span>
          </span>

          {enrichment.routeSegments.map((seg, idx) => {
            const Icon = getModeIcon(seg.mode);
            return (
              <div key={`${seg.from}-${idx}`} className="flex items-center gap-2">
                <div className="flex items-center gap-1 text-[11px] text-[#202522]/65 dark:text-[#EEF1ED]/65 px-2">
                  <Icon className="w-3.5 h-3.5 text-[#153C35] dark:text-[#D8C7A7]" aria-hidden="true" />
                  <span>{MODE_LABELS[seg.mode]}</span>
                  <ArrowRight className="w-3 h-3 text-[#D98254]" aria-hidden="true" />
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border ${
                    idx === enrichment.routeSegments.length - 1
                      ? 'bg-[#153C35] text-white border-[#153C35]'
                      : 'bg-white dark:bg-[#15221F] text-[#202522] dark:text-[#EEF1ED] border-[#153C35]/15 dark:border-white/15'
                  }`}
                >
                  {seg.to}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Nearest gateways */}
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="p-3.5 rounded-lg bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12">
          <dt className="text-[#202522]/60 dark:text-[#EEF1ED]/60 flex items-center gap-1.5">
            <Plane className="w-3.5 h-3.5 text-[#D98254]" aria-hidden="true" />
            <span>Nearest Airport</span>
          </dt>
          <dd className="font-medium text-[#153C35] dark:text-[#F7F5EF] mt-1">
            {enrichment.nearestAirport}
          </dd>
        </div>
        <div className="p-3.5 rounded-lg bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12">
          <dt className="text-[#202522]/60 dark:text-[#EEF1ED]/60 flex items-center gap-1.5">
            <Train className="w-3.5 h-3.5 text-[#D98254]" aria-hidden="true" />
            <span>Nearest Railway Station</span>
          </dt>
          <dd className="font-medium text-[#153C35] dark:text-[#F7F5EF] mt-1">
            {enrichment.nearestRail}
          </dd>
        </div>
      </dl>

      {/* Step-by-step segment breakdown */}
      <ol className="space-y-3">
        {enrichment.routeSegments.map((seg, idx) => {
          const Icon = getModeIcon(seg.mode);
          return (
            <li
              key={`${seg.to}-${idx}`}
              className="flex items-start gap-3.5 p-4 rounded-xl bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12"
            >
              <div className="w-9 h-9 rounded-lg bg-[#153C35]/10 dark:bg-[#D8C7A7]/15 text-[#153C35] dark:text-[#D8C7A7] flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#153C35] dark:text-[#F7F5EF]">
                    Step {idx + 1}: {seg.from} → {seg.to}
                  </p>
                  <span className="text-xs font-medium text-[#D98254] tabular-nums">
                    {seg.approxDistance} · {seg.approxDuration}
                  </span>
                </div>
                <p className="text-xs text-[#202522]/75 dark:text-[#EEF1ED]/75 leading-relaxed">
                  {MODE_LABELS[seg.mode]} — {seg.operatorNote}
                </p>
              </div>
            </li>
          );
        })}
      </ol>

      {/* Dedicated Water / Ferry Advisory for coastal, river-island & atoll gems */}
      {enrichment.waterTransfer && (
        <div className="p-5 rounded-xl bg-[#153C35]/6 dark:bg-[#153C35]/35 border border-[#153C35]/20 dark:border-[#D8C7A7]/25 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#153C35] dark:text-[#D8C7A7]">
            <Ship className="w-4 h-4 text-[#D98254]" aria-hidden="true" />
            <span>Ferry &amp; Boat Transfer Details — {destinationName}</span>
          </div>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#202522]/85 dark:text-[#EEF1ED]/85">
            <div>
              <dt className="font-semibold text-[#153C35] dark:text-[#D8C7A7]">Departure Terminal</dt>
              <dd className="mt-0.5">{enrichment.waterTransfer.departureTerminal}</dd>
            </div>
            <div>
              <dt className="font-semibold text-[#153C35] dark:text-[#D8C7A7]">Arrival Point</dt>
              <dd className="mt-0.5">{enrichment.waterTransfer.arrivalPoint}</dd>
            </div>
            <div>
              <dt className="font-semibold text-[#153C35] dark:text-[#D8C7A7]">Road Link</dt>
              <dd className="mt-0.5">{enrichment.waterTransfer.roadLinkNote}</dd>
            </div>
            <div>
              <dt className="font-semibold text-[#153C35] dark:text-[#D8C7A7]">Service Type</dt>
              <dd className="mt-0.5">{enrichment.waterTransfer.serviceType}</dd>
            </div>
          </dl>
          <p className="text-xs text-[#202522]/75 dark:text-[#EEF1ED]/80 pt-1">
            <strong className="text-[#153C35] dark:text-[#D8C7A7]">Reservations &amp; Conditions:</strong>{' '}
            {enrichment.waterTransfer.bookingAndPermitNote}
          </p>
        </div>
      )}

      {/* Alternative routes */}
      {!compact && enrichment.alternativeRoutes.length > 0 && (
        <div className="space-y-1.5 text-xs text-[#202522]/75 dark:text-[#EEF1ED]/75">
          <p className="font-semibold text-[#153C35] dark:text-[#D8C7A7]">Alternative Approaches</p>
          <ul className="list-disc pl-5 space-y-1">
            {enrichment.alternativeRoutes.map((alt) => (
              <li key={alt}>{alt}</li>
            ))}
          </ul>
        </div>
      )}

      <p className="text-[11px] text-[#202522]/60 dark:text-[#EEF1ED]/60 italic">
        Suggested route guide only — distances, durations, and ferry/train connections are
        indicative estimates and require confirmation against live official timetables before travel.
      </p>
    </div>
  );
}
