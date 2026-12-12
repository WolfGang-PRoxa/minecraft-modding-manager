// Calendrier des mises à jour automatiques d'un modpack : quels passages sont prévus, lequel attend, comment le dire.
// Partagé par le moteur (passages de la tâche planifiée, commandes) et par la fenêtre (calendriers). Tout se calcule en
// heure locale du PC, celle de la tâche planifiée de Windows.
import {
  DEFAULT_SCHEDULE,
  type PackUpdates,
  type ScheduleRepeat,
  type UpdateFrequency,
  type UpdateSchedule,
} from './studio';
import { formatList, language, locale, t } from './i18n';

const DAY_MS = 24 * 3600 * 1000;
const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE = /^(\d{4})-(\d\d)-(\d\d)$/;
const DATE_TIME = /^(\d{4}-\d\d-\d\d)T(([01]\d|2[0-3]):[0-5]\d)$/;

/** Jour d'où se comptent les « tous les N » d'un calendrier sans premier jour : un lundi. */
const ANCHOR = '2024-01-01';

/**
 * Un passage lancé quelques minutes avant son heure compte comme à l'heure (horloge de Windows, tâche lancée un peu
 * tôt) : sinon il attendrait le lendemain.
 */
export const EARLY_MS = 5 * 60 * 1000;

/** Un modpack jamais passé ne rattrape que les passages du dernier jour. */
const FIRST_LOOKBACK_MS = DAY_MS;

/** Au plus loin en arrière (passages manqués, PC éteint) et en avant (prochain passage) : un peu plus d'un an. */
const HORIZON_MS = 400 * DAY_MS;

export const MAX_EVERY: Record<ScheduleRepeat, number> = { days: 365, weeks: 52, months: 12 };

export const pad = (n: number) => String(n).padStart(2, '0');

/** « AAAA-MM-JJ » d'une date locale. */
export const dateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** « HH:MM » d'une date locale. */
export const timeKey = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

/** Jour existant au format « AAAA-MM-JJ » (pas de 30 février). */
export function isDateKey(value: unknown): value is string {
  const m = typeof value === 'string' ? DATE.exec(value) : null;
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}

export const isTimeKey = (value: unknown): value is string => typeof value === 'string' && TIME.test(value);

export function isDateTimeKey(value: unknown): value is string {
  const m = typeof value === 'string' ? DATE_TIME.exec(value) : null;
  return Boolean(m && isDateKey(m[1]));
}

/** Date locale d'un jour et d'une heure. */
export function localDate(date: string, time = '00:00'): Date {
  const [y, mo, d] = date.split('-').map(Number);
  const [h, mi] = time.split(':').map(Number);
  return new Date(y, mo - 1, d, h, mi);
}

/** Numéro du jour, indépendant de l'heure d'été. */
const dayNumber = (y: number, m: number, d: number) => Math.round(Date.UTC(y, m, d) / DAY_MS);
/** 1 = lundi … 7 = dimanche. */
const isoWeekday = (y: number, m: number, d: number) => ((new Date(Date.UTC(y, m, d)).getUTCDay() + 6) % 7) + 1;
const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();

/** Le jour (année, mois de 0 à 11, jour) a-t-il un passage selon la règle du calendrier ? */
export function ruleMatches(schedule: UpdateSchedule, y: number, m: number, d: number): boolean {
  const key = `${y}-${pad(m + 1)}-${pad(d)}`;
  if (schedule.start && key < schedule.start) return false;
  if (schedule.end && key > schedule.end) return false;
  const [ay, am, ad] = (schedule.start ?? ANCHOR).split('-').map(Number);
  const every = Math.max(1, schedule.every);
  const day = dayNumber(y, m, d);
  const anchor = dayNumber(ay, am - 1, ad);
  switch (schedule.repeat) {
    case 'days': {
      const diff = day - anchor;
      return diff >= 0 && diff % every === 0;
    }
    case 'weeks': {
      const weekday = isoWeekday(y, m, d);
      if (!schedule.weekdays.includes(weekday)) return false;
      const weeks = Math.round((day - (weekday - 1) - (anchor - (isoWeekday(ay, am - 1, ad) - 1))) / 7);
      return weeks >= 0 && weeks % every === 0;
    }
    case 'months': {
      if (d !== Math.min(schedule.monthDay, daysInMonth(y, m))) return false;
      const months = (y - ay) * 12 + (m - (am - 1));
      return months >= 0 && months % every === 0;
    }
  }
}

/** Un passage prévu au calendrier d'un modpack. */
export interface PlannedRun {
  at: Date;
  /** Jour, « AAAA-MM-JJ ». */
  date: string;
  /** Heure, « HH:MM ». */
  time: string;
  /** `rule` : passage de la règle ; `added` : passage ajouté un par un (`AAAA-MM-JJTHH:MM`). */
  source: 'rule' | 'added';
  /** Passage de la règle retiré pour ce jour (montré seulement avec `withSkipped`). */
  skipped: boolean;
}

/** Les passages de la règle comptent seulement en `scheduled` ; les passages ajoutés, sauf en `never`. */
const usesRule = (frequency: UpdateFrequency) => frequency === 'scheduled';
const usesAdded = (frequency: UpdateFrequency) => frequency !== 'never';

/** Passages prévus entre `from` et `to` (compris), dans l'ordre. */
export function plannedRuns(
  updates: Pick<PackUpdates, 'frequency' | 'schedule'>,
  from: Date,
  to: Date,
  options: { withSkipped?: boolean } = {},
): PlannedRun[] {
  const { schedule, frequency } = updates;
  const runs: PlannedRun[] = [];
  if (usesRule(frequency)) {
    const skipped = new Set(schedule.skipped);
    const day = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    while (day.getTime() <= to.getTime()) {
      const y = day.getFullYear();
      const m = day.getMonth();
      const d = day.getDate();
      if (ruleMatches(schedule, y, m, d)) {
        const date = dateKey(day);
        const at = localDate(date, schedule.time);
        const isSkipped = skipped.has(date);
        if (at >= from && at <= to && (!isSkipped || options.withSkipped))
          runs.push({ at, date, time: schedule.time, source: 'rule', skipped: isSkipped });
      }
      day.setDate(d + 1);
    }
  }
  if (usesAdded(frequency)) {
    for (const entry of schedule.added) {
      const [date, time] = entry.split('T');
      const at = localDate(date, time);
      if (at >= from && at <= to) runs.push({ at, date, time, source: 'added', skipped: false });
    }
  }
  return runs.sort((a, b) => a.at.getTime() - b.at.getTime());
}

/**
 * Le passage qui attend : le dernier prévu depuis la dernière recherche (`checkedAt`) jusqu'à maintenant. Des passages
 * manqués (PC éteint) se rattrapent en un seul, pas autant de fois qu'ils ont été manqués. Jamais passé : seuls ceux
 * du dernier jour comptent.
 */
export function pendingRun(
  updates: Pick<PackUpdates, 'frequency' | 'schedule'>,
  checkedAt: string | null,
  now = new Date(),
): Date | null {
  const last = checkedAt ? Date.parse(checkedAt) : NaN;
  const floor = now.getTime() - (Number.isNaN(last) ? FIRST_LOOKBACK_MS : HORIZON_MS);
  const since = Number.isNaN(last) ? floor : Math.max(last + 1, floor);
  const runs = plannedRuns(updates, new Date(since), new Date(now.getTime() + EARLY_MS));
  return runs[runs.length - 1]?.at ?? null;
}

export function isDue(
  updates: Pick<PackUpdates, 'frequency' | 'schedule'>,
  checkedAt: string | null,
  now = new Date(),
): boolean {
  return pendingRun(updates, checkedAt, now) !== null;
}

/** Le prochain passage : celui qui attend, sinon le premier à venir dans l'année. */
export function nextRun(
  updates: Pick<PackUpdates, 'frequency' | 'schedule'>,
  checkedAt: string | null,
  now = new Date(),
): Date | null {
  const pending = pendingRun(updates, checkedAt, now);
  if (pending) return pending;
  return plannedRuns(updates, now, new Date(now.getTime() + HORIZON_MS))[0]?.at ?? null;
}

/**
 * Heures auxquelles la tâche planifiée doit passer chaque jour : celles des règles, et celles des passages ajoutés à
 * venir. Windows accepte 48 déclencheurs par tâche.
 */
export function taskTimes(all: Array<Pick<PackUpdates, 'frequency' | 'schedule'>>, now = new Date()): string[] {
  const times = new Set<string>();
  const today = dateKey(now);
  for (const updates of all) {
    if (usesRule(updates.frequency)) times.add(updates.schedule.time);
    if (!usesAdded(updates.frequency)) continue;
    for (const entry of updates.schedule.added) {
      const [date, time] = entry.split('T');
      if (date >= today) times.add(time);
    }
  }
  return [...times].sort().slice(0, 48);
}

/** Un modpack attend-il quelque chose de la tâche planifiée (règle, ou passage ajouté à venir) ? */
export function needsTask(updates: Pick<PackUpdates, 'frequency' | 'schedule'>, now = new Date()): boolean {
  return taskTimes([updates], now).length > 0;
}

/** Heure d'un passage : « 4 h », « 22 h 30 » en français, « 04:00 », « 22:30 » en anglais. */
export const formatRunTime = (time: string) => {
  if (language() !== 'fr') return time;
  const [h, m] = time.split(':');
  return m === '00' ? `${Number(h)} h` : `${Number(h)} h ${m}`;
};

/** Jour du mois sans article : « 1er », « 15 », « dernier jour » ; « 1st », « 15th », « last day ». */
export function monthDayName(day: number): string {
  if (day >= 31) return t('schedule.lastDay');
  if (language() === 'fr') return day === 1 ? '1er' : String(day);
  const suffix = new Intl.PluralRules('en-GB', { type: 'ordinal' }).select(day);
  return `${day}${{ one: 'st', two: 'nd', few: 'rd' }[suffix as 'one'] ?? 'th'}`;
}

/** Noms des jours, du lundi au dimanche, dans la langue de l'interface. */
export const weekdayNames = (): string[] =>
  Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(locale(), { weekday: 'long' }).format(new Date(2024, 0, 1 + i)),
  );

/** La règle du calendrier en quelques mots : « chaque lundi et jeudi à 4 h ». */
export function describeRule(schedule: UpdateSchedule): string {
  const time = formatRunTime(schedule.time);
  const n = schedule.every;
  switch (schedule.repeat) {
    case 'days':
      return n === 1 ? t('schedule.rule.everyDay', { time }) : t('schedule.rule.everyNDays', { n, time });
    case 'weeks': {
      const names = weekdayNames();
      const days = formatList(
        [...schedule.weekdays].sort().map((d) => names[d - 1]),
        'conjunction',
      );
      if (schedule.weekdays.length === 7)
        return n === 1 ? t('schedule.rule.everyDay', { time }) : t('schedule.rule.everyDayNWeeks', { n, time });
      if (n === 1) return t('schedule.rule.everyWeekday', { days, time });
      if (n === 2) return t('schedule.rule.everyOtherWeekday', { days, time });
      return t('schedule.rule.everyNWeeks', { n, days, time });
    }
    case 'months': {
      const day = monthDayName(schedule.monthDay);
      return n === 1 ? t('schedule.rule.everyMonth', { day, time }) : t('schedule.rule.everyNMonths', { n, day, time });
    }
  }
}

/** Le rythme d'un modpack en quelques mots, pour sa carte et les commandes. */
export function describeUpdates(updates: Pick<PackUpdates, 'frequency' | 'schedule'>, now = new Date()): string {
  if (updates.frequency === 'never') return t('schedule.never');
  const added = updates.schedule.added.filter((entry) => localDate(...(entry.split('T') as [string, string])) >= now);
  const extra = added.length ? ` ${t('schedule.addedRuns', { count: added.length })}` : '';
  if (updates.frequency === 'manual') return `${t('schedule.onDemand')}${extra}`;
  const day = (key: string) => localDate(key).toLocaleDateString(locale());
  const period = [
    updates.schedule.start && updates.schedule.start > dateKey(now)
      ? t('schedule.from', { date: day(updates.schedule.start) })
      : '',
    updates.schedule.end ? t('schedule.until', { date: day(updates.schedule.end) }) : '',
  ]
    .filter(Boolean)
    .join(' ');
  return `${describeRule(updates.schedule)}${period ? `, ${period}` : ''}${extra}`;
}

/** Calendrier lu dans pack.json ou reçu d'une commande, remis au propre. */
export function normalizeSchedule(value: unknown): UpdateSchedule {
  const data = (value ?? {}) as Partial<Record<keyof UpdateSchedule, unknown>>;
  const repeat: ScheduleRepeat = (['days', 'weeks', 'months'] as const).includes(data.repeat as ScheduleRepeat)
    ? (data.repeat as ScheduleRepeat)
    : DEFAULT_SCHEDULE.repeat;
  const int = (v: unknown, min: number, max: number, fallback: number) => {
    const n = Number(v);
    return Number.isInteger(n) ? Math.min(max, Math.max(min, n)) : fallback;
  };
  const weekdays = [
    ...new Set(
      (Array.isArray(data.weekdays) ? data.weekdays : [])
        .map(Number)
        .filter((d) => Number.isInteger(d) && d >= 1 && d <= 7),
    ),
  ].sort();
  const dates = (v: unknown, valid: (x: unknown) => x is string) =>
    [...new Set((Array.isArray(v) ? v : []).filter(valid))].sort();
  return {
    repeat,
    every: int(data.every, 1, MAX_EVERY[repeat], 1),
    weekdays: weekdays.length ? weekdays : [...DEFAULT_SCHEDULE.weekdays],
    monthDay: int(data.monthDay, 1, 31, DEFAULT_SCHEDULE.monthDay),
    time: isTimeKey(data.time) ? data.time : DEFAULT_SCHEDULE.time,
    start: isDateKey(data.start) ? data.start : null,
    end: isDateKey(data.end) ? data.end : null,
    skipped: dates(data.skipped, isDateKey),
    added: dates(data.added, isDateTimeKey),
  };
}

/**
 * Les rythmes d'avant le calendrier (2.6 et avant), devenus des calendriers : chaque lundi, un lundi sur deux, le 1er
 * de chaque mois, à 4 h (l'heure proposée par défaut pour la tâche planifiée).
 */
export function legacySchedule(frequency: string): UpdateSchedule | null {
  switch (frequency) {
    case 'weekly':
      return { ...DEFAULT_SCHEDULE, repeat: 'weeks', every: 1, weekdays: [1] };
    case 'biweekly':
      return { ...DEFAULT_SCHEDULE, repeat: 'weeks', every: 2, weekdays: [1] };
    case 'monthly':
      return { ...DEFAULT_SCHEDULE, repeat: 'months', every: 1, monthDay: 1 };
    default:
      return null;
  }
}

/** Retire les exceptions passées depuis plus de 90 jours : elles ne servent plus. */
export function pruneSchedule(schedule: UpdateSchedule, now = new Date()): UpdateSchedule {
  const limit = dateKey(new Date(now.getTime() - 90 * DAY_MS));
  return {
    ...schedule,
    skipped: schedule.skipped.filter((d) => d >= limit),
    added: schedule.added.filter((d) => d.slice(0, 10) >= limit),
  };
}

/** Déplace un passage : celui de la règle est retiré de son jour, celui ajouté est remplacé. */
export function moveRun(
  schedule: UpdateSchedule,
  run: Pick<PlannedRun, 'source' | 'date' | 'time'>,
  to: string,
): UpdateSchedule {
  const next = removeRun(schedule, run);
  return { ...next, added: [...new Set([...next.added, to])].sort() };
}

/** Retire un passage du calendrier. */
export function removeRun(schedule: UpdateSchedule, run: Pick<PlannedRun, 'source' | 'date' | 'time'>): UpdateSchedule {
  if (run.source === 'added')
    return { ...schedule, added: schedule.added.filter((a) => a !== `${run.date}T${run.time}`) };
  return { ...schedule, skipped: [...new Set([...schedule.skipped, run.date])].sort() };
}

/** Rétablit le passage de la règle retiré d'un jour. */
export function restoreRun(schedule: UpdateSchedule, date: string): UpdateSchedule {
  return { ...schedule, skipped: schedule.skipped.filter((d) => d !== date) };
}

/** Ajoute un passage (« AAAA-MM-JJTHH:MM »). */
export function addRun(schedule: UpdateSchedule, at: string): UpdateSchedule {
  return { ...schedule, added: [...new Set([...schedule.added, at])].sort() };
}
