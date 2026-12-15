import { useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragOverEvent,
  DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowDown, ArrowUp, GripVertical, Trash2, X } from 'lucide-react';
import type { ItineraryDayItem } from '../types/roamora';

interface SortableItineraryBuilderProps {
  days: ItineraryDayItem[];
  onChangeDays: (updater: (prev: ItineraryDayItem[]) => ItineraryDayItem[]) => void;
  onMoveDay: (index: number, dir: -1 | 1) => void;
  onRemoveDay: (index: number) => void;
  onUpdateDay: (index: number, patch: Partial<ItineraryDayItem>) => void;
  onAddActivity: (dayIdx: number, text: string) => void;
  onRemoveActivity: (dayIdx: number, actIdx: number) => void;
  onUpdateActivity: (dayIdx: number, actIdx: number, text: string) => void;
}

interface ActiveActivityDrag {
  dayId: string;
  dayNumber: number;
  actIdx: number;
  text: string;
}

const makeActivityId = (dayId: string, actIdx: number) => `act::${dayId}::${actIdx}`;
const makeDayDropId = (dayId: string) => `day-drop::${dayId}`;

function parseActivityId(raw: string): { dayId: string; actIdx: number } | null {
  if (!raw.startsWith('act::')) return null;
  const parts = raw.split('::');
  if (parts.length !== 3) return null;
  const actIdx = Number(parts[2]);
  if (!Number.isInteger(actIdx) || actIdx < 0) return null;
  return { dayId: parts[1], actIdx };
}

function parseDayDropId(raw: string): string | null {
  if (!raw.startsWith('day-drop::')) return null;
  return raw.slice('day-drop::'.length) || null;
}

interface SortableActivityRowProps {
  id: string;
  dayNumber: number;
  actIdx: number;
  text: string;
  onChangeText: (next: string) => void;
  onRemove: () => void;
}

function SortableActivityRow({
  id,
  dayNumber,
  actIdx,
  text,
  onChangeText,
  onRemove,
}: SortableActivityRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#15221F] border transition-colors ${
        isDragging
          ? 'opacity-35 border-dashed border-[#D98254]'
          : 'border-[#153C35]/12 dark:border-white/12 hover:border-[#153C35]/28 dark:hover:border-white/25'
      }`}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        title="Drag to reorder activity"
        aria-label={`Drag Day ${dayNumber} activity ${actIdx + 1}`}
        className="p-0.5 text-[#202522]/40 dark:text-[#EEF1ED]/40 hover:text-[#D98254] focus-visible:text-[#D98254] cursor-grab active:cursor-grabbing touch-none shrink-0"
      >
        <GripVertical className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
      <input
        type="text"
        value={text}
        onChange={(e) => onChangeText(e.target.value)}
        aria-label={`Day ${dayNumber} activity ${actIdx + 1}`}
        className="flex-1 min-w-0 text-xs bg-transparent text-[#202522] dark:text-[#EEF1ED] focus:outline-none"
      />
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove activity ${actIdx + 1}`}
        className="p-1 text-[#202522]/45 dark:text-[#EEF1ED]/45 hover:text-[#991B1B] dark:hover:text-[#FCA5A5] cursor-pointer shrink-0"
      >
        <X className="w-3 h-3" aria-hidden="true" />
      </button>
    </div>
  );
}

interface DroppableDayCardProps {
  day: ItineraryDayItem;
  dayIdx: number;
  totalDays: number;
  isHighlighted: boolean;
  draftVal: string;
  onDraftChange: (val: string) => void;
  onMoveDay: (index: number, dir: -1 | 1) => void;
  onRemoveDay: (index: number) => void;
  onUpdateDay: (index: number, patch: Partial<ItineraryDayItem>) => void;
  onAddActivity: (dayIdx: number, text: string) => void;
  onRemoveActivity: (dayIdx: number, actIdx: number) => void;
  onUpdateActivity: (dayIdx: number, actIdx: number, text: string) => void;
}

function DroppableDayCard({
  day,
  dayIdx,
  totalDays,
  isHighlighted,
  draftVal,
  onDraftChange,
  onMoveDay,
  onRemoveDay,
  onUpdateDay,
  onAddActivity,
  onRemoveActivity,
  onUpdateActivity,
}: DroppableDayCardProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: makeDayDropId(day.id),
  });

  const activityIds = day.activities.map((_, actIdx) => makeActivityId(day.id, actIdx));
  const activeBorder = isHighlighted || isOver;

  return (
    <div
      ref={setNodeRef}
      className={`p-4 sm:p-5 rounded-xl bg-[#F7F5EF] dark:bg-[#0E1715] border-2 transition-all space-y-3.5 ${
        activeBorder
          ? 'border-[#D98254] ring-2 ring-[#D98254]/20'
          : 'border-[#153C35]/12 dark:border-white/12'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-1 min-w-[200px]">
          <span className="px-2.5 py-1 text-xs font-semibold rounded-md bg-[#153C35] text-white tabular-nums shrink-0">
            Day {day.dayNumber}
          </span>
          <input
            type="text"
            value={day.title}
            onChange={(e) => onUpdateDay(dayIdx, { title: e.target.value })}
            aria-label={`Day ${day.dayNumber} title`}
            className="flex-1 min-w-0 px-2.5 py-1 text-sm font-semibold bg-white dark:bg-[#15221F] border border-[#153C35]/15 dark:border-white/15 rounded-md text-[#153C35] dark:text-[#F7F5EF]"
          />
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onMoveDay(dayIdx, -1)}
            disabled={dayIdx === 0}
            aria-label={`Move day ${day.dayNumber} up`}
            className="w-7 h-7 inline-flex items-center justify-center rounded border border-[#153C35]/15 dark:border-white/15 text-[#153C35] dark:text-[#D8C7A7] disabled:opacity-35 cursor-pointer"
          >
            <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onMoveDay(dayIdx, 1)}
            disabled={dayIdx === totalDays - 1}
            aria-label={`Move day ${day.dayNumber} down`}
            className="w-7 h-7 inline-flex items-center justify-center rounded border border-[#153C35]/15 dark:border-white/15 text-[#153C35] dark:text-[#D8C7A7] disabled:opacity-35 cursor-pointer"
          >
            <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onRemoveDay(dayIdx)}
            disabled={totalDays <= 1}
            aria-label={`Remove day ${day.dayNumber}`}
            className="w-7 h-7 inline-flex items-center justify-center rounded border border-[#991B1B]/25 text-[#991B1B] dark:text-[#FCA5A5] disabled:opacity-35 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Sortable Daily Activities List */}
      <div className="space-y-1.5">
        <p className="text-[11px] font-medium text-[#202522]/60 dark:text-[#EEF1ED]/60">
          Planned Activities ({day.activities.length}) — drag handle to reorder or drop onto another
          day
        </p>

        <SortableContext items={activityIds} strategy={verticalListSortingStrategy}>
          {day.activities.length === 0 ? (
            <div
              className={`py-4 px-3 rounded-lg border border-dashed text-xs text-center transition-colors ${
                activeBorder
                  ? 'border-[#D98254] bg-[#D98254]/10 text-[#153C35] dark:text-[#D8C7A7]'
                  : 'border-[#153C35]/20 dark:border-white/20 text-[#202522]/50 dark:text-[#EEF1ED]/50'
              }`}
            >
              Drop an activity here or add one below.
            </div>
          ) : (
            <div className="space-y-1.5">
              {day.activities.map((activity, actIdx) => (
                <SortableActivityRow
                  key={makeActivityId(day.id, actIdx)}
                  id={makeActivityId(day.id, actIdx)}
                  dayNumber={day.dayNumber}
                  actIdx={actIdx}
                  text={activity}
                  onChangeText={(next) => onUpdateActivity(dayIdx, actIdx, next)}
                  onRemove={() => onRemoveActivity(dayIdx, actIdx)}
                />
              ))}
            </div>
          )}
        </SortableContext>

        {/* Inline Add Activity input */}
        <div className="flex items-center gap-2 pt-1">
          <input
            type="text"
            value={draftVal}
            onChange={(e) => onDraftChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (draftVal.trim()) {
                  onAddActivity(dayIdx, draftVal);
                  onDraftChange('');
                }
              }
            }}
            placeholder={`Add activity to Day ${day.dayNumber}...`}
            className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-md bg-white/85 dark:bg-[#15221F]/85 border border-dashed border-[#153C35]/20 dark:border-white/20 text-[#202522] dark:text-[#EEF1ED]"
          />
          <button
            type="button"
            onClick={() => {
              if (!draftVal.trim()) return;
              onAddActivity(dayIdx, draftVal);
              onDraftChange('');
            }}
            className="px-2.5 py-1.5 text-[11px] font-medium rounded-md bg-[#153C35] text-white hover:bg-[#0F2C27] cursor-pointer shrink-0"
          >
            + Add
          </button>
        </div>
      </div>

      {/* Transit & Stay Meta Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1 border-t border-[#153C35]/8 dark:border-white/8">
        <div className="space-y-1">
          <span className="text-[#202522]/60 dark:text-[#EEF1ED]/60">Travel Segment</span>
          <input
            type="text"
            value={day.travelSegment}
            onChange={(e) => onUpdateDay(dayIdx, { travelSegment: e.target.value })}
            className="w-full px-2.5 py-1.5 rounded-md bg-white dark:bg-[#15221F] border border-[#153C35]/12 dark:border-white/12 text-[#202522] dark:text-[#EEF1ED]"
          />
        </div>
        <div className="space-y-1">
          <span className="text-[#202522]/60 dark:text-[#EEF1ED]/60">Stay &amp; Meals</span>
          <p className="px-2.5 py-1.5 rounded-md bg-white/70 dark:bg-[#15221F]/70 text-[#202522]/85 dark:text-[#EEF1ED]/85 truncate">
            {day.staySuggestion} · {day.mealSuggestion}
          </p>
        </div>
      </div>
    </div>
  );
}

export function SortableItineraryBuilder({
  days,
  onChangeDays,
  onMoveDay,
  onRemoveDay,
  onUpdateDay,
  onAddActivity,
  onRemoveActivity,
  onUpdateActivity,
}: SortableItineraryBuilderProps) {
  const [newActivityDrafts, setNewActivityDrafts] = useState<Record<string, string>>({});
  const [activeDrag, setActiveDrag] = useState<ActiveActivityDrag | null>(null);
  const [overDayId, setOverDayId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragStart = (event: DragStartEvent) => {
    const parsed = parseActivityId(String(event.active.id));
    if (!parsed) return;
    const sourceDay = days.find((d) => d.id === parsed.dayId);
    const text = sourceDay?.activities[parsed.actIdx];
    if (!sourceDay || text === undefined) return;
    setActiveDrag({
      dayId: sourceDay.id,
      dayNumber: sourceDay.dayNumber,
      actIdx: parsed.actIdx,
      text,
    });
    setOverDayId(sourceDay.id);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const overId = event.over ? String(event.over.id) : null;
    if (!overId) {
      setOverDayId(null);
      return;
    }
    const overAct = parseActivityId(overId);
    if (overAct) {
      setOverDayId(overAct.dayId);
      return;
    }
    const overDay = parseDayDropId(overId);
    setOverDayId(overDay);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDrag(null);
    setOverDayId(null);

    if (!over) return;
    const source = parseActivityId(String(active.id));
    if (!source) return;

    const overRaw = String(over.id);
    const targetAct = parseActivityId(overRaw);
    const targetDropDayId = parseDayDropId(overRaw);

    onChangeDays((prev) => {
      const sourceDayIdx = prev.findIndex((d) => d.id === source.dayId);
      if (sourceDayIdx === -1) return prev;

      if (targetAct) {
        const targetDayIdx = prev.findIndex((d) => d.id === targetAct.dayId);
        if (targetDayIdx === -1) return prev;

        if (sourceDayIdx === targetDayIdx) {
          if (source.actIdx === targetAct.actIdx) return prev;
          return prev.map((d, i) =>
            i === sourceDayIdx
              ? { ...d, activities: arrayMove(d.activities, source.actIdx, targetAct.actIdx) }
              : d,
          );
        }

        const copy = prev.map((d) => ({ ...d, activities: [...d.activities] }));
        const [moved] = copy[sourceDayIdx].activities.splice(source.actIdx, 1);
        if (moved === undefined) return prev;
        copy[targetDayIdx].activities.splice(targetAct.actIdx, 0, moved);
        return copy;
      }

      if (targetDropDayId) {
        const targetDayIdx = prev.findIndex((d) => d.id === targetDropDayId);
        if (targetDayIdx === -1 || targetDayIdx === sourceDayIdx) return prev;
        const copy = prev.map((d) => ({ ...d, activities: [...d.activities] }));
        const [moved] = copy[sourceDayIdx].activities.splice(source.actIdx, 1);
        if (moved === undefined) return prev;
        copy[targetDayIdx].activities.push(moved);
        return copy;
      }

      return prev;
    });
  };

  const handleDragCancel = () => {
    setActiveDrag(null);
    setOverDayId(null);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className="space-y-3.5">
        {days.map((day, idx) => (
          <DroppableDayCard
            key={day.id}
            day={day}
            dayIdx={idx}
            totalDays={days.length}
            isHighlighted={Boolean(activeDrag && overDayId === day.id && activeDrag.dayId !== day.id)}
            draftVal={newActivityDrafts[day.id] ?? ''}
            onDraftChange={(val) =>
              setNewActivityDrafts((prev) => ({ ...prev, [day.id]: val }))
            }
            onMoveDay={onMoveDay}
            onRemoveDay={onRemoveDay}
            onUpdateDay={onUpdateDay}
            onAddActivity={onAddActivity}
            onRemoveActivity={onRemoveActivity}
            onUpdateActivity={onUpdateActivity}
          />
        ))}
      </div>

      <DragOverlay>
        {activeDrag ? (
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white dark:bg-[#15221F] border-2 border-[#D98254] shadow-xl text-xs text-[#153C35] dark:text-[#F7F5EF] max-w-md">
            <GripVertical className="w-3.5 h-3.5 text-[#D98254] shrink-0" aria-hidden="true" />
            <span className="font-medium truncate">{activeDrag.text}</span>
            <span className="ml-auto pl-2 text-[10px] font-semibold text-[#D98254] shrink-0">
              Day {activeDrag.dayNumber}
            </span>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
