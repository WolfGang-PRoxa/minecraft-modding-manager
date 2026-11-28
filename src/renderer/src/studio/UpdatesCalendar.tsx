// Calendriers des mises à jour automatiques : celui d'un modpack (dans ses réglages : règle, jours retirés, passages
// ajoutés) et le calendrier de tous les modpacks, où chaque passage se déplace, se retire, se rétablit ou s'ajoute.
import { useMemo, useState, type DragEvent, type ReactNode } from 'react';
import {
  AlarmClock,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleX,
  Plus,
  RotateCcw,
  Settings2,
  Trash2,
  X,
} from 'lucide-react';
import type { PackMaintenance, PackUpdates, UpdateFrequency, UpdateSchedule } from '../../../shared/studio';
import {
  addRun,
  dateKey,
  describeRule,
  describeUpdates,
  isDateKey,
  isTimeKey,
  MAX_EVERY,
  monthDayFr,
  moveRun,
  needsTask,
  nextRun,
  plannedRuns,
  removeRun,
  restoreRun,
  timeFr,
  WEEKDAYS,
  type PlannedRun,
} from '../../../shared/updateSchedule';
import { Button } from '../components/Button';
import { Select } from '../components/Select';
import { Toggle } from '../components/Toggle';
import { configureUpdates, openMaintenanceSettings, useMaintenance } from './maintenanceStore';
import { Modal, Spinner } from './Modal';
import { useStudio } from './store';

type ScheduleValue = Pick<PackUpdates, 'frequency' | 'schedule'>;

/** Couleur de chaque modpack dans le calendrier, dans l'ordre des cartes. */
const PACK_COLORS = ['#38bdf8', '#a78bfa', '#f472b6', '#fbbf24', '#34d399', '#fb923c', '#22d3ee', '#a3e635'];
const packColor = (index: number) => PACK_COLORS[index % PACK_COLORS.length];

const MONTHS = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });
const DAY_LABEL = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const SHORT_DAY = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const inputClass =
  'rounded-lg bg-ink-950/60 px-2.5 py-1.5 text-sm text-ink-100 ring-1 ring-tint/10 ring-inset focus:ring-grass-400/60 focus:outline-none';

const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
const addMonths = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth() + n, 1);

/** Les jours affichés pour un mois : des lundis aux dimanches qui l'entourent. */
function monthDays(month: Date): Date[] {
  const first = startOfMonth(month);
  const start = new Date(first);
  start.setDate(1 - ((first.getDay() + 6) % 7));
  const last = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  const days: Date[] = [];
  const day = new Date(start);
  while (day <= last || days.length % 7 !== 0) {
    days.push(new Date(day));
    day.setDate(day.getDate() + 1);
  }
  return days;
}

const gridRange = (month: Date) => {
  const days = monthDays(month);
  const end = new Date(days[days.length - 1]);
  end.setHours(23, 59, 59, 999);
  return { days, from: days[0], to: end };
};

function MonthNav({ month, onChange }: { month: Date; onChange(month: Date): void }) {
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        aria-label="Mois précédent"
        className="rounded-lg p-1.5 text-ink-300 hover:bg-tint/[0.06] hover:text-ink-100"
        onClick={() => onChange(addMonths(month, -1))}
      >
        <ChevronLeft size={16} />
      </button>
      <span className="min-w-36 text-center text-sm font-semibold text-ink-100">
        {capitalize(MONTHS.format(month))}
      </span>
      <button
        type="button"
        aria-label="Mois suivant"
        className="rounded-lg p-1.5 text-ink-300 hover:bg-tint/[0.06] hover:text-ink-100"
        onClick={() => onChange(addMonths(month, 1))}
      >
        <ChevronRight size={16} />
      </button>
      <button
        type="button"
        className="ml-1 rounded-lg px-2 py-1 text-xs font-semibold text-grass-300 hover:bg-tint/[0.06]"
        onClick={() => onChange(startOfMonth(new Date()))}
      >
        Aujourd’hui
      </button>
    </div>
  );
}

/** Grille d'un mois, du lundi au dimanche. */
function MonthGrid({
  month,
  compact = false,
  selected,
  renderDay,
  onDayClick,
  onDrop,
}: {
  month: Date;
  compact?: boolean;
  selected?: string | null;
  renderDay(date: string): ReactNode;
  onDayClick?(date: string): void;
  onDrop?(date: string, event: DragEvent): void;
}) {
  const days = useMemo(() => monthDays(month), [month]);
  const today = dateKey(new Date());
  const [over, setOver] = useState<string | null>(null);
  return (
    <div>
      <div className="grid grid-cols-7 gap-1 pb-1">
        {WEEKDAYS.map((d) => (
          <div key={d} className="text-center text-[11px] font-semibold tracking-wider text-ink-400 uppercase">
            {compact ? d.slice(0, 1) : d.slice(0, 3)}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((day) => {
          const key = dateKey(day);
          const outside = day.getMonth() !== month.getMonth();
          return (
            <div
              key={key}
              role={onDayClick ? 'button' : undefined}
              tabIndex={onDayClick ? 0 : undefined}
              onClick={() => onDayClick?.(key)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onDayClick?.(key)}
              onDragOver={
                onDrop
                  ? (e) => {
                      e.preventDefault();
                      setOver(key);
                    }
                  : undefined
              }
              onDragLeave={onDrop ? () => setOver((o) => (o === key ? null : o)) : undefined}
              onDrop={
                onDrop
                  ? (e) => {
                      e.preventDefault();
                      setOver(null);
                      onDrop(key, e);
                    }
                  : undefined
              }
              className={`flex flex-col rounded-lg p-1 text-left ring-1 ring-inset transition ${
                compact ? 'min-h-12' : 'min-h-24'
              } ${outside ? 'opacity-45' : ''} ${
                over === key
                  ? 'bg-grass-400/10 ring-grass-400/50'
                  : selected === key
                    ? 'bg-tint/[0.06] ring-grass-400/40'
                    : 'ring-tint/[0.05] hover:bg-tint/[0.03]'
              } ${onDayClick ? 'cursor-pointer' : ''}`}
            >
              <span
                className={`mb-0.5 inline-flex size-5 items-center justify-center self-start rounded-full text-[11px] ${
                  key === today ? 'bg-grass-400 font-bold text-ink-950' : 'text-ink-300'
                }`}
              >
                {day.getDate()}
              </span>
              <div className="flex min-w-0 flex-col gap-0.5">{renderDay(key)}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const FREQUENCY_CHOICES: Array<{ value: UpdateFrequency; label: string; hint: string }> = [
  { value: 'scheduled', label: 'Selon un calendrier', hint: 'Aux jours et à l’heure choisis.' },
  {
    value: 'manual',
    label: 'À la demande',
    hint: 'Quand tu le lances, et aux passages ajoutés un par un au calendrier.',
  },
  { value: 'never', label: 'Jamais', hint: 'Pas même quand tous les modpacks sont mis à jour d’un coup.' },
];

const REPEAT_OPTIONS = (n: number) => [
  { value: 'days' as const, label: n > 1 ? 'jours' : 'jour' },
  { value: 'weeks' as const, label: n > 1 ? 'semaines' : 'semaine' },
  { value: 'months' as const, label: 'mois' },
];

const MONTH_DAYS = [
  ...Array.from({ length: 30 }, (_, i) => ({ value: i + 1, label: monthDayFr(i + 1).replace(/^le /, '') })),
  { value: 31, label: 'dernier jour' },
];

/** Règle du calendrier : répétition, jours, heure, période. */
function RuleFields({ schedule, onChange }: { schedule: UpdateSchedule; onChange(schedule: UpdateSchedule): void }) {
  const set = (changes: Partial<UpdateSchedule>) => onChange({ ...schedule, ...changes });
  const toggleDay = (day: number) => {
    const has = schedule.weekdays.includes(day);
    if (has && schedule.weekdays.length === 1) return;
    set({ weekdays: has ? schedule.weekdays.filter((d) => d !== day) : [...schedule.weekdays, day].sort() });
  };
  return (
    <div className="space-y-3 rounded-xl bg-ink-950/40 p-3.5 ring-1 ring-inset ring-tint/[0.06]">
      <div className="flex flex-wrap items-center gap-2 text-sm text-ink-200">
        Tous les
        <input
          type="number"
          min={1}
          max={MAX_EVERY[schedule.repeat]}
          value={schedule.every}
          aria-label="Intervalle"
          onChange={(e) => {
            const n = Math.round(Number(e.target.value));
            if (Number.isFinite(n)) set({ every: Math.min(MAX_EVERY[schedule.repeat], Math.max(1, n)) });
          }}
          className={`${inputClass} w-16`}
        />
        <Select
          size="sm"
          label="Répétition"
          value={schedule.repeat}
          options={REPEAT_OPTIONS(schedule.every)}
          onChange={(repeat) => set({ repeat, every: Math.min(schedule.every, MAX_EVERY[repeat]) })}
        />
        {schedule.repeat === 'months' && (
          <>
            , le
            <Select
              size="sm"
              label="Jour du mois"
              value={schedule.monthDay}
              options={MONTH_DAYS}
              onChange={(monthDay) => set({ monthDay })}
            />
          </>
        )}
        à
        <input
          type="time"
          value={schedule.time}
          aria-label="Heure du passage"
          onChange={(e) => isTimeKey(e.target.value) && set({ time: e.target.value })}
          className={inputClass}
        />
      </div>
      {schedule.repeat === 'weeks' && (
        <div className="flex flex-wrap gap-1.5">
          {WEEKDAYS.map((name, i) => {
            const day = i + 1;
            const on = schedule.weekdays.includes(day);
            return (
              <button
                key={name}
                type="button"
                aria-pressed={on}
                title={name}
                onClick={() => toggleDay(day)}
                className={`h-8 min-w-11 rounded-lg px-2 text-xs font-semibold capitalize ring-1 ring-inset transition ${
                  on
                    ? 'bg-grass-400/15 text-grass-300 ring-grass-400/40'
                    : 'text-ink-400 ring-tint/10 hover:bg-tint/[0.05] hover:text-ink-200'
                }`}
              >
                {name.slice(0, 3)}
              </button>
            );
          })}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2 text-sm text-ink-200">
        À partir du
        <input
          type="date"
          value={schedule.start ?? ''}
          aria-label="Premier jour"
          onChange={(e) => set({ start: isDateKey(e.target.value) ? e.target.value : null })}
          className={inputClass}
        />
        jusqu’au
        <input
          type="date"
          value={schedule.end ?? ''}
          aria-label="Dernier jour"
          min={schedule.start ?? undefined}
          onChange={(e) => set({ end: isDateKey(e.target.value) ? e.target.value : null })}
          className={inputClass}
        />
        {(schedule.start || schedule.end) && (
          <button
            type="button"
            className="text-xs font-semibold text-ink-400 hover:text-ink-200"
            onClick={() => set({ start: null, end: null })}
          >
            Sans limite
          </button>
        )}
      </div>
      <p className="text-xs text-ink-400">
        {capitalize(describeRule(schedule))}
        {schedule.end && schedule.start && schedule.end < schedule.start ? ' : la période est vide.' : '.'}
        {schedule.repeat !== 'months' && schedule.every > 1 && !schedule.start
          ? ' Les intervalles se comptent depuis le premier jour : choisis-le pour caler les passages.'
          : ''}
      </p>
    </div>
  );
}

/** Un passage dans le petit calendrier d'un modpack. */
function RunDot({ run, color, onClick }: { run: PlannedRun; color: string; onClick(): void }) {
  const title = run.skipped
    ? `Passage retiré le ${run.date} : clique pour le rétablir`
    : run.source === 'added'
      ? `Passage ajouté à ${timeFr(run.time)} : clique pour le retirer`
      : `Passage à ${timeFr(run.time)} : clique pour le retirer ce jour-là`;
  return (
    <button
      type="button"
      title={title}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={`truncate rounded px-1 text-left text-[10px] leading-4 font-semibold ${run.skipped ? 'text-ink-500 line-through' : 'text-ink-950'}`}
      style={run.skipped ? undefined : { background: color }}
    >
      {run.time}
      {run.source === 'added' ? ' +' : ''}
    </button>
  );
}

/**
 * Calendrier d'un modpack, dans ses réglages : rythme, règle, passages retirés ou ajoutés, aperçu du mois. Rien n'est
 * enregistré ici : la valeur remonte à `onChange`.
 */
export function PackScheduleEditor({
  value,
  onChange,
  color = PACK_COLORS[0],
  narrow = false,
}: {
  value: ScheduleValue;
  onChange(value: ScheduleValue): void;
  color?: string;
  /** Colonne étroite (calendrier général) : les choix du rythme l'un sous l'autre. */
  narrow?: boolean;
}) {
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [addDate, setAddDate] = useState('');
  const [addTime, setAddTime] = useState(value.schedule.time);
  const { schedule, frequency } = value;
  const setSchedule = (next: UpdateSchedule) => onChange({ ...value, schedule: next });
  const runs = useMemo(() => {
    const { from, to } = gridRange(month);
    return plannedRuns(value, new Date(Math.max(from.getTime(), Date.now())), to, { withSkipped: true });
  }, [value, month]);
  const now = new Date();
  const upcoming = plannedRuns(value, now, new Date(now.getTime() + 400 * 86_400_000)).slice(0, 5);
  const futureAdded = schedule.added.filter((a) => a.slice(0, 10) >= dateKey(now));
  const futureSkipped = schedule.skipped.filter((d) => d >= dateKey(now));

  const toggle = (run: PlannedRun) =>
    setSchedule(run.skipped ? restoreRun(schedule, run.date) : removeRun(schedule, run));

  return (
    <div className="space-y-4">
      <div className={`grid gap-1.5 ${narrow ? '' : 'sm:grid-cols-3'}`}>
        {FREQUENCY_CHOICES.map((f) => (
          <label
            key={f.value}
            className={`flex cursor-pointer items-start gap-2.5 rounded-xl px-3 py-2.5 ring-1 ring-inset ${frequency === f.value ? 'bg-grass-400/10 ring-grass-400/40' : 'ring-tint/[0.06] hover:bg-tint/[0.04]'}`}
          >
            <input
              type="radio"
              name="frequency"
              className="mt-1 accent-grass-400"
              checked={frequency === f.value}
              onChange={() => onChange({ ...value, frequency: f.value })}
            />
            <span>
              <span className="block text-sm text-ink-100">{f.label}</span>
              <span className="block text-xs text-ink-400">{f.hint}</span>
            </span>
          </label>
        ))}
      </div>

      {frequency === 'scheduled' && <RuleFields schedule={schedule} onChange={setSchedule} />}

      {frequency !== 'never' && (
        <div className="space-y-3">
          {/* Dans le calendrier général, la grande grille montre déjà le mois. */}
          {!narrow && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-ink-400">
                  {frequency === 'scheduled'
                    ? 'Clique un passage pour le retirer ce jour-là (ou le rétablir), un jour vide pour y ajouter un passage.'
                    : 'Clique un jour pour y ajouter un passage, un passage pour le retirer.'}
                </p>
                <MonthNav month={month} onChange={setMonth} />
              </div>
              <MonthGrid
                month={month}
                compact
                onDayClick={(date) => {
                  if (date < dateKey(new Date()) || runs.some((r) => r.date === date)) return;
                  setSchedule(addRun(schedule, `${date}T${addTime}`));
                }}
                renderDay={(date) =>
                  runs
                    .filter((r) => r.date === date)
                    .map((r) => <RunDot key={`${r.source}${r.time}`} run={r} color={color} onClick={() => toggle(r)} />)
                }
              />
            </>
          )}
          <div className="flex flex-wrap items-center gap-2 text-sm text-ink-200">
            Ajouter un passage le
            <input
              type="date"
              value={addDate}
              min={dateKey(now)}
              aria-label="Jour du passage ajouté"
              onChange={(e) => setAddDate(e.target.value)}
              className={inputClass}
            />
            à
            <input
              type="time"
              value={addTime}
              aria-label="Heure du passage ajouté"
              onChange={(e) => isTimeKey(e.target.value) && setAddTime(e.target.value)}
              className={inputClass}
            />
            <Button
              size="sm"
              icon={Plus}
              disabled={!isDateKey(addDate)}
              onClick={() => {
                setSchedule(addRun(schedule, `${addDate}T${addTime}`));
                setMonth(startOfMonth(new Date(`${addDate}T00:00`)));
                setAddDate('');
              }}
            >
              Ajouter
            </Button>
          </div>
          {(futureAdded.length > 0 || (frequency === 'scheduled' && futureSkipped.length > 0)) && (
            <div className="flex flex-wrap gap-1.5">
              {futureAdded.map((a) => {
                const [date, time] = a.split('T');
                return (
                  <span
                    key={a}
                    className="inline-flex items-center gap-1.5 rounded-full bg-tint/[0.07] py-1 pr-1.5 pl-3 text-xs text-ink-100"
                  >
                    <Plus size={11} /> {SHORT_DAY.format(new Date(`${date}T00:00`))} à {timeFr(time)}
                    <button
                      type="button"
                      aria-label="Retirer ce passage"
                      className="rounded-full p-0.5 text-ink-400 hover:bg-tint/10 hover:text-ink-100"
                      onClick={() => setSchedule(removeRun(schedule, { source: 'added', date, time }))}
                    >
                      <X size={12} />
                    </button>
                  </span>
                );
              })}
              {frequency === 'scheduled' &&
                futureSkipped.map((d) => (
                  <span
                    key={d}
                    className="inline-flex items-center gap-1.5 rounded-full bg-tint/[0.04] py-1 pr-1.5 pl-3 text-xs text-ink-400"
                  >
                    <span className="line-through">{SHORT_DAY.format(new Date(`${d}T00:00`))}</span> retiré
                    <button
                      type="button"
                      aria-label="Rétablir ce passage"
                      title="Rétablir"
                      className="rounded-full p-0.5 text-ink-400 hover:bg-tint/10 hover:text-ink-100"
                      onClick={() => setSchedule(restoreRun(schedule, d))}
                    >
                      <RotateCcw size={12} />
                    </button>
                  </span>
                ))}
            </div>
          )}
          <p className="text-xs text-ink-400">
            {upcoming.length
              ? `Prochains passages : ${upcoming.map((r) => `${SHORT_DAY.format(r.at)} à ${timeFr(r.time)}`).join(' · ')}.`
              : 'Aucun passage prévu dans l’année.'}
          </p>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Calendrier de tous les modpacks

interface CalendarRun extends PlannedRun {
  pack: PackMaintenance;
  color: string;
}

const runKey = (r: { pack: PackMaintenance; source: string; date: string; time: string }) =>
  `${r.pack.folder}|${r.source}|${r.date}T${r.time}`;

/** Un passage dans le calendrier de tous les modpacks : se déplace en le glissant sur un autre jour. */
function RunChip({ run, active, onSelect }: { run: CalendarRun; active: boolean; onSelect(): void }) {
  const past = run.at.getTime() < Date.now();
  const movable = !run.skipped && !past;
  return (
    <button
      type="button"
      draggable={movable}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', runKey(run));
        e.dataTransfer.effectAllowed = 'move';
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      title={`${run.pack.name} · ${timeFr(run.time)}${run.source === 'added' ? ' · ajouté' : ''}${run.skipped ? ' · retiré' : ''}${movable ? ' · glisse-le sur un autre jour pour le déplacer' : ''}`}
      className={`flex min-w-0 items-center gap-1 rounded-md py-0.5 pr-1 pl-1.5 text-left text-[11px] leading-4 ring-1 ring-inset ${
        active ? 'ring-ink-100' : 'ring-transparent'
      } ${run.skipped ? 'text-ink-500 line-through' : past ? 'text-ink-400' : 'text-ink-100'} ${movable ? 'cursor-grab' : ''}`}
      style={{
        background: run.skipped ? 'transparent' : `color-mix(in oklab, ${run.color} ${past ? 10 : 20}%, transparent)`,
        boxShadow: `inset 3px 0 0 ${run.skipped ? 'transparent' : run.color}`,
      }}
    >
      <span className="shrink-0 font-semibold tabular-nums">{run.time}</span>
      <span className="truncate">{run.pack.name}</span>
      {run.source === 'added' && <Plus size={10} className="shrink-0" />}
    </button>
  );
}

/** Le dernier passage d'un modpack, sur son jour. */
function LastRunChip({ pack, color }: { pack: PackMaintenance; color: string }) {
  const last = pack.last!;
  const failed = last.outcome === 'failed';
  return (
    <span
      title={`${pack.name} : ${last.message}`}
      className={`flex min-w-0 items-center gap-1 px-1 text-[11px] leading-4 ${failed ? 'text-red-300' : 'text-ink-400'}`}
    >
      {failed ? (
        <CircleX size={11} className="shrink-0" />
      ) : (
        <CircleCheck size={11} className="shrink-0" style={{ color }} />
      )}
      <span className="truncate">{pack.name}</span>
    </span>
  );
}

/** Le calendrier de tous les modpacks : chaque passage prévu, réglable d'ici. */
export function UpdatesCalendarDialog({ folder }: { folder?: string }) {
  const close = useStudio((s) => s.closeDialog);
  const openDialog = useStudio((s) => s.openDialog);
  const status = useMaintenance((s) => s.status);
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selectedDay, setSelectedDay] = useState<string | null>(dateKey(new Date()));
  const [selectedRun, setSelectedRun] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(folder ?? null);
  const [showSkipped, setShowSkipped] = useState(true);
  const [busy, setBusy] = useState(false);

  const packs = useMemo(() => status?.packs ?? [], [status]);
  const colors = useMemo(() => new Map(packs.map((p, i) => [p.folder, packColor(i)])), [packs]);
  const runs = useMemo(() => {
    // Ce qui est passé se lit dans le dernier passage de chaque modpack, pas dans les passages prévus.
    const { from: start, to } = gridRange(month);
    const from = new Date(Math.max(start.getTime(), Date.now()));
    const all: CalendarRun[] = [];
    for (const pack of packs)
      for (const run of plannedRuns(pack.updates, from, to, { withSkipped: showSkipped }))
        all.push({ ...run, pack, color: colors.get(pack.folder)! });
    return all.sort((a, b) => a.at.getTime() - b.at.getTime() || a.pack.name.localeCompare(b.pack.name));
  }, [packs, colors, month, showSkipped]);
  const byKey = useMemo(() => new Map(runs.map((r) => [runKey(r), r])), [runs]);
  const taskMissing = status?.task != null && !status.task.installed && packs.some((p) => needsTask(p.updates));

  async function apply(pack: PackMaintenance, schedule: UpdateSchedule, success: string, frequency?: UpdateFrequency) {
    setBusy(true);
    try {
      await configureUpdates(pack.folder, { schedule, ...(frequency ? { frequency } : {}) }, success);
    } finally {
      setBusy(false);
    }
  }

  function onDrop(date: string, event: DragEvent) {
    const run = byKey.get(event.dataTransfer.getData('text/plain'));
    if (!run || run.date === date) return;
    const target = `${date}T${run.time}`;
    if (new Date(`${target}:00`).getTime() < Date.now()) return;
    setSelectedDay(date);
    setSelectedRun(null);
    void apply(
      run.pack,
      moveRun(run.pack.updates.schedule, run, target),
      `${run.pack.name} : passage déplacé au ${DAY_LABEL.format(new Date(`${date}T00:00`))}`,
    );
  }

  const editingPack = editing ? (packs.find((p) => p.folder === editing) ?? null) : null;

  return (
    <Modal
      title="Calendrier des mises à jour"
      subtitle="Tous les passages automatiques prévus, modpack par modpack. Glisse un passage sur un autre jour pour le déplacer, clique un jour pour en ajouter ou en retirer."
      onClose={close}
      width="max-w-7xl"
    >
      {!status ? (
        <p className="flex items-center gap-2 text-sm text-ink-400">
          <Spinner size={14} /> Lecture des calendriers…
        </p>
      ) : !packs.length ? (
        <p className="text-sm text-ink-400">Aucun modpack dans le dossier des contenus.</p>
      ) : (
        <div className="flex flex-col gap-5 lg:flex-row">
          <div className="min-w-0 flex-1">
            {taskMissing && (
              <div className="mb-3 flex flex-wrap items-center gap-3 rounded-xl bg-amber-glow/10 px-3.5 py-2.5 text-xs text-amber-glow ring-1 ring-inset ring-amber-glow/25">
                <AlarmClock size={14} />
                <span className="flex-1">Pas de tâche planifiée : aucun de ces passages ne se lancera seul.</span>
                <button type="button" className="font-semibold hover:text-ink-100" onClick={openMaintenanceSettings}>
                  Activer la tâche
                </button>
              </div>
            )}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <MonthNav month={month} onChange={setMonth} />
              <label className="flex items-center gap-2 text-xs text-ink-300">
                <Toggle
                  size="sm"
                  label="Montrer les passages retirés"
                  checked={showSkipped}
                  onChange={setShowSkipped}
                />
                Passages retirés
              </label>
            </div>
            <MonthGrid
              month={month}
              selected={selectedDay}
              onDayClick={(date) => {
                setSelectedDay(date);
                setSelectedRun(null);
                setEditing(null);
              }}
              onDrop={onDrop}
              renderDay={(date) => (
                <>
                  {packs
                    .filter((p) => p.last && dateKey(new Date(p.last.at)) === date)
                    .map((p) => (
                      <LastRunChip key={`last-${p.folder}`} pack={p} color={colors.get(p.folder)!} />
                    ))}
                  {runs
                    .filter((r) => r.date === date)
                    .map((r) => (
                      <RunChip
                        key={runKey(r)}
                        run={r}
                        active={selectedRun === runKey(r)}
                        onSelect={() => {
                          setSelectedDay(date);
                          setSelectedRun(runKey(r));
                          setEditing(null);
                        }}
                      />
                    ))}
                </>
              )}
            />
          </div>

          <aside className="w-full shrink-0 space-y-5 lg:w-80">
            {editingPack ? (
              <PackEditor
                key={editingPack.folder}
                pack={editingPack}
                color={colors.get(editingPack.folder)!}
                onDone={() => setEditing(null)}
              />
            ) : (
              selectedDay && (
                <DayPanel
                  date={selectedDay}
                  runs={runs.filter((r) => r.date === selectedDay)}
                  packs={packs}
                  colors={colors}
                  selectedRun={selectedRun}
                  busy={busy}
                  onApply={apply}
                />
              )
            )}
            <div>
              <p className="mb-2 text-xs font-semibold tracking-widest text-ink-400 uppercase">Modpacks</p>
              <ul className="space-y-1">
                {packs.map((p) => {
                  const next = nextRun(p.updates, p.checkedAt);
                  return (
                    <li key={p.folder}>
                      <button
                        type="button"
                        onClick={() => setEditing(p.folder)}
                        className={`flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left ring-1 ring-inset transition ${
                          editing === p.folder
                            ? 'bg-tint/[0.06] ring-grass-400/40'
                            : 'ring-transparent hover:bg-tint/[0.04]'
                        }`}
                      >
                        <span
                          className="mt-1.5 size-2.5 shrink-0 rounded-full"
                          style={{ background: colors.get(p.folder) }}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm text-ink-100">{p.name}</span>
                          <span className="block text-xs text-ink-400">
                            {capitalize(describeUpdates(p.updates))}
                            {next ? ` · prochain ${SHORT_DAY.format(next)}` : ''}
                          </span>
                        </span>
                        <Settings2 size={14} className="mt-1 shrink-0 text-ink-400" />
                      </button>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-2 text-[11px] text-ink-400">
                Les autres réglages (bêtas, publication, mods figés) sont dans{' '}
                <button
                  type="button"
                  className="font-semibold text-grass-300 hover:text-grass-400"
                  onClick={() => editingPack && openDialog({ kind: 'updates', folder: editingPack.folder })}
                  disabled={!editingPack}
                >
                  {editingPack ? `les réglages de ${editingPack.name}` : 'les réglages de chaque modpack'}
                </button>
                .
              </p>
            </div>
          </aside>
        </div>
      )}
    </Modal>
  );
}

/** Le jour choisi : ses passages (déplacer, retirer, rétablir) et l'ajout d'un passage. */
function DayPanel({
  date,
  runs,
  packs,
  colors,
  selectedRun,
  busy,
  onApply,
}: {
  date: string;
  runs: CalendarRun[];
  packs: PackMaintenance[];
  colors: Map<string, string>;
  selectedRun: string | null;
  busy: boolean;
  onApply(pack: PackMaintenance, schedule: UpdateSchedule, success: string, frequency?: UpdateFrequency): Promise<void>;
}) {
  const candidates = packs.filter((p) => p.updates.frequency !== 'never');
  const [packFolder, setPackFolder] = useState(candidates[0]?.folder ?? '');
  const [time, setTime] = useState(() => candidates[0]?.updates.schedule.time ?? '04:00');
  const past = new Date(`${date}T23:59`).getTime() < Date.now();
  const label = capitalize(DAY_LABEL.format(new Date(`${date}T00:00`)));
  const addPack = candidates.find((p) => p.folder === packFolder) ?? null;

  return (
    <div>
      <p className="mb-2 text-xs font-semibold tracking-widest text-ink-400 uppercase">{label}</p>
      {runs.length === 0 && <p className="text-sm text-ink-400">Aucun passage prévu ce jour-là.</p>}
      <ul className="space-y-2">
        {runs.map((r) => (
          <RunRow key={runKey(r)} run={r} active={selectedRun === runKey(r)} busy={busy} onApply={onApply} />
        ))}
      </ul>
      {!past && candidates.length > 0 && (
        <div className="mt-4 space-y-2 rounded-xl bg-ink-950/40 p-3 ring-1 ring-inset ring-tint/[0.06]">
          <p className="text-xs font-semibold text-ink-200">Ajouter un passage ce jour-là</p>
          <Select
            size="sm"
            label="Modpack"
            value={packFolder}
            options={candidates.map((p) => ({ value: p.folder, label: p.name }))}
            onChange={(f) => {
              setPackFolder(f);
              const pack = candidates.find((p) => p.folder === f);
              if (pack) setTime(pack.updates.schedule.time);
            }}
            className="w-full"
          />
          <div className="flex items-center gap-2">
            <input
              type="time"
              value={time}
              aria-label="Heure du passage"
              onChange={(e) => isTimeKey(e.target.value) && setTime(e.target.value)}
              className={inputClass}
            />
            <Button
              size="sm"
              icon={Plus}
              disabled={busy || !addPack || new Date(`${date}T${time}`).getTime() < Date.now()}
              onClick={() =>
                addPack &&
                void onApply(
                  addPack,
                  addRun(addPack.updates.schedule, `${date}T${time}`),
                  `${addPack.name} : passage ajouté`,
                )
              }
            >
              Ajouter
            </Button>
          </div>
          {addPack && (
            <p className="flex items-center gap-1.5 text-[11px] text-ink-400">
              <span className="size-2 rounded-full" style={{ background: colors.get(addPack.folder) }} />
              {addPack.updates.frequency === 'manual'
                ? 'Modpack à la demande : ce passage s’ajoute sans changer son rythme.'
                : `En plus de sa règle (${describeRule(addPack.updates.schedule)}).`}
            </p>
          )}
        </div>
      )}
      {candidates.length < packs.length && (
        <p className="mt-2 text-[11px] text-ink-400">
          Les modpacks réglés sur « Jamais » ne reçoivent aucun passage : change leur rythme dans la liste ci-dessous.
        </p>
      )}
    </div>
  );
}

/** Un passage du jour choisi : le déplacer (jour et heure), le retirer ou le rétablir. */
function RunRow({
  run,
  active,
  busy,
  onApply,
}: {
  run: CalendarRun;
  active: boolean;
  busy: boolean;
  onApply(pack: PackMaintenance, schedule: UpdateSchedule, success: string): Promise<void>;
}) {
  const [moving, setMoving] = useState(false);
  const [date, setDate] = useState(run.date);
  const [time, setTime] = useState(run.time);
  const past = run.at.getTime() < Date.now();
  const schedule = run.pack.updates.schedule;
  const target = `${date}T${time}`;
  const valid = isDateKey(date) && isTimeKey(time) && new Date(target).getTime() >= Date.now();

  return (
    <li
      className={`rounded-xl p-2.5 ring-1 ring-inset ${active ? 'bg-tint/[0.05] ring-grass-400/40' : 'ring-tint/[0.06]'}`}
    >
      <div className="flex items-start gap-2">
        <span className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ background: run.color }} />
        <div className="min-w-0 flex-1">
          <p className={`truncate text-sm ${run.skipped ? 'text-ink-400 line-through' : 'text-ink-100'}`}>
            {run.pack.name}
          </p>
          <p className="text-xs text-ink-400">
            {timeFr(run.time)} ·{' '}
            {run.skipped ? 'retiré ce jour-là' : run.source === 'added' ? 'passage ajouté' : 'selon son calendrier'}
            {past && !run.skipped ? ' · passé' : ''}
          </p>
        </div>
      </div>
      {!past && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {run.skipped ? (
            <Button
              size="sm"
              variant="ghost"
              icon={RotateCcw}
              disabled={busy}
              onClick={() =>
                void onApply(run.pack, restoreRun(schedule, run.date), `${run.pack.name} : passage rétabli`)
              }
            >
              Rétablir
            </Button>
          ) : (
            <>
              <Button size="sm" variant="ghost" icon={CalendarDays} onClick={() => setMoving((m) => !m)}>
                Déplacer
              </Button>
              <Button
                size="sm"
                variant="ghost"
                icon={Trash2}
                disabled={busy}
                onClick={() => void onApply(run.pack, removeRun(schedule, run), `${run.pack.name} : passage retiré`)}
              >
                Retirer
              </Button>
            </>
          )}
        </div>
      )}
      {moving && !run.skipped && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={date}
            min={dateKey(new Date())}
            aria-label="Nouveau jour"
            onChange={(e) => setDate(e.target.value)}
            className={inputClass}
          />
          <input
            type="time"
            value={time}
            aria-label="Nouvelle heure"
            onChange={(e) => setTime(e.target.value)}
            className={inputClass}
          />
          <Button
            size="sm"
            variant="primary"
            disabled={busy || !valid || target === `${run.date}T${run.time}`}
            onClick={() =>
              void onApply(run.pack, moveRun(schedule, run, target), `${run.pack.name} : passage déplacé`).then(() =>
                setMoving(false),
              )
            }
          >
            Déplacer
          </Button>
        </div>
      )}
    </li>
  );
}

/** Le calendrier d'un modpack, réglé depuis le calendrier général. */
function PackEditor({ pack, color, onDone }: { pack: PackMaintenance; color: string; onDone(): void }) {
  const [value, setValue] = useState<ScheduleValue>({
    frequency: pack.updates.frequency,
    schedule: pack.updates.schedule,
  });
  const [busy, setBusy] = useState(false);
  const changed =
    value.frequency !== pack.updates.frequency ||
    JSON.stringify(value.schedule) !== JSON.stringify(pack.updates.schedule);
  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <span className="size-2.5 rounded-full" style={{ background: color }} />
        <p className="min-w-0 flex-1 truncate text-sm font-semibold text-ink-100">{pack.name}</p>
        <button
          type="button"
          aria-label="Fermer"
          className="rounded-lg p-1 text-ink-400 hover:bg-tint/[0.06] hover:text-ink-100"
          onClick={onDone}
        >
          <X size={14} />
        </button>
      </div>
      <PackScheduleEditor value={value} onChange={setValue} color={color} narrow />
      <div className="mt-4 flex gap-2">
        <Button
          size="sm"
          variant="primary"
          disabled={busy || !changed}
          onClick={() => {
            setBusy(true);
            void configureUpdates(pack.folder, value, `${pack.name} : calendrier enregistré`)
              .then((ok) => ok && onDone())
              .finally(() => setBusy(false));
          }}
        >
          Enregistrer
        </Button>
        <Button size="sm" variant="ghost" onClick={onDone}>
          Annuler
        </Button>
      </div>
    </div>
  );
}
