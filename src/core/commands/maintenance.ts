import { z } from 'zod';
import type {
  MaintenanceRecord,
  MaintenanceStatus,
  MaintenanceTask,
  PackUpdates,
  UpdateSchedule,
} from '../../shared/studio';
import {
  addRun,
  dateKey,
  describeUpdates,
  isDateKey,
  isDateTimeKey,
  legacySchedule,
  needsTask,
  normalizeSchedule,
  plannedRuns,
  restoreRun,
  taskTimes,
} from '../../shared/updateSchedule';
import { CurseForgeClient } from '../curseforgeApi';
import {
  discardPending,
  finishPending,
  maintenanceStatus,
  runMaintenance,
  type MaintenanceOptions,
} from '../maintenance/pipeline';
import {
  installMaintenanceTask,
  readMaintenanceTask,
  removeMaintenanceTask,
  syncMaintenanceTask,
} from '../maintenance/scheduledTask';
import { describeError, StudioError } from '../studio/analyze';
import { packOf, packParam } from './refs';
import { command, type CommandContext } from './registry';
import { locale, t } from '../../shared/i18n';

const OUTCOME: Record<MaintenanceRecord['outcome'], string> = {
  get 'up-to-date'() {
    return t('cli.upDate');
  },
  get manual() {
    return t('cli.doCurseforge');
  },
  get ready() {
    return t('cli.readyApprove');
  },
  get failed() {
    return t('cli.failed');
  },
  get created() {
    return t('cli.versionCreated');
  },
  get published() {
    return t('cli.published');
  },
  get skipped() {
    return t('cli.postponed');
  },
};

const date = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString(locale(), { dateStyle: 'short', timeStyle: 'short' }) : '—';

const options = (ctx: CommandContext): MaintenanceOptions => ({
  service: ctx.service,
  lock: ctx.maintenanceLock,
  onStep: (text) => ctx.progress(text),
  signal: ctx.signal,
});

async function task(ctx: CommandContext): Promise<MaintenanceTask | null> {
  return process.platform === 'win32' ? readMaintenanceTask(ctx.launcher).catch(() => null) : null;
}

/** Calendriers de tous les modpacks. */
async function schedules(ctx: CommandContext) {
  return (await ctx.service.overview()).packs.filter((p) => p.type === 'modpack').map((p) => p.updates);
}

/** Remet les heures de la tâche d'accord avec les calendriers (depuis l'application installée seulement). */
async function syncTask(ctx: CommandContext): Promise<void> {
  if (process.platform !== 'win32' || !ctx.launcher) return;
  await syncMaintenanceTask(ctx.launcher, await schedules(ctx)).catch(() => undefined);
}

const printRecord = (r: MaintenanceRecord) =>
  [
    `${r.name} — ${OUTCOME[r.outcome]} : ${r.message}`,
    ...r.changes.map((c) => `    ~ ${c}`),
    ...r.manual.map((c) => `    ⚠ ${c}`),
    ...(r.trialPath ? [t('cli.trial', { trialPath: r.trialPath })] : []),
    ...(r.claude ? [t('cli.claude', { claude: r.claude })] : []),
  ].join('\n');

function printTask(task: MaintenanceTask | null): string {
  if (!task) return t('cli.scheduledTaskUnknownWindows');
  if (!task.installed) return t('cli.scheduledTaskNoneRuns');
  const times = task.times.length ? t('cli.everyDay', { join: task.times.join(', ') }) : t('cli.noTimeNoCalendar');
  return [
    t('cli.scheduledTaskLastRun', {
      times,
      value: task.wake ? t('cli.wakesPc') : '',
      date: date(task.lastRunAt),
      date2: date(task.nextRunAt),
    }),
    ...(task.foreign ? [t('cli.startsAnotherInstallationApp')] : []),
  ].join('\n');
}

export const maintenanceStatusCommand = command({
  name: 'maintenance status',
  summary: 'Automatic updates: settings of each modpack, last run, next one, and the scheduled task.',
  description:
    'A run = looking for updates of the source profile, trial copy, file check, game with players (server then real clients), comparing logs with the original profile, then a version “ready, to approve” (ready) or, with autoPublish, a version created and published. last.warnings: points to look at (new errors in the logs, game not possible) that hold back automatic publishing. last.outcome failed: message and trialPath say what to look at (tests check / tests players on the trial). updates.schedule: the modpack’s calendar (see maintenance configure); dueAt: next planned run.',
  params: z.object({}),
  kind: 'read',
  async run(_params, ctx) {
    return maintenanceStatus(ctx.service, ctx.maintenanceLock, await task(ctx));
  },
  print: (status: MaintenanceStatus) => {
    // Sans tâche planifiée, un calendrier ne lance rien : pas de date de prochain passage à annoncer.
    const noTask = status.task !== null && !status.task.installed;
    const waiting = noTask ? status.packs.filter((p) => needsTask(p.updates)).length : 0;
    return [
      printTask(status.task),
      ...(waiting ? [t('cli.packsWithCalendar', { count: waiting })] : []),
      ...(status.running ? [t('cli.runProgress', { running: status.running })] : []),
      '',
      ...status.packs.map((p) => {
        const u = p.updates;
        const head = `${p.name} (${p.folder}) — ${describeUpdates(u)}${u.channel === 'beta' ? t('cli.betasIncluded') : ''}${u.autoPublish ? t('cli.automaticPublishing2') : ''}`;
        const next = !p.dueAt ? '—' : noTask ? t('cli.noneNoScheduledTask') : date(p.dueAt);
        const lines = [t('cli.lastCheckNext', { date: date(p.checkedAt), next })];
        if (u.pinned.length)
          lines.push(t('cli.pinned2', { join: u.pinned.map((x) => `${x.name} (${x.projectId})`).join(', ') }));
        if (p.last) lines.push(printRecord(p.last).replace(/^/gm, '  '));
        return [head, ...lines].join('\n');
      }),
    ].join('\n');
  },
});

const FREQUENCIES = ['scheduled', 'manual', 'never', 'weekly', 'biweekly', 'monthly'] as const;
const DATE_PARAM = z.string().refine(isDateKey, t('cli.expectedDayYyyyMm'));
const DATE_TIME_PARAM = z.string().refine(isDateTimeKey, t('cli.expectedRunYyyyMm'));

export const maintenanceConfigure = command({
  name: 'maintenance configure',
  summary:
    'Sets a modpack’s automatic updates: calendar (repeat, days, time, period, removed or added runs), betas, automatic publishing, pinned mods.',
  description:
    'frequency: scheduled (on the calendar), manual (only on demand and at added runs, the default) or never; weekly, biweekly and monthly (old rhythms) give every Monday, every other Monday, the 1st of the month. Calendar, in the PC’s local time: repeat days | weeks | months, every (every N), weekdays (weeks: 1 = Monday … 7 = Sunday), monthDay (months: 1 to 31, 31 = last day), time (HH:MM), start / end (YYYY-MM-DD, “none” to remove). skip / unskip: days when the rule’s run is removed, or restored; add / remove: runs added one by one (YYYY-MM-DDTHH:MM). Giving a calendar setting switches the modpack to scheduled, unless frequency is given. The scheduled task follows the calendars’ times. autoPublish: a version that passes the tests is published on its own to the modpack’s targets (GitHub, CurseForge); otherwise it waits to be approved (maintenance validate). Only turn it on at the publisher’s explicit request. pin / unpin: CurseForge projects (projectId from “updates check”) to stop updating, or to update again.',
  params: z.object({
    pack: packParam,
    frequency: z.enum(FREQUENCIES).optional().describe('Rhythm of automatic runs.'),
    repeat: z.enum(['days', 'weeks', 'months']).optional().describe('Calendar repeat.'),
    every: z.number().int().min(1).max(365).optional().describe('Every N days, weeks or months.'),
    weekdays: z
      .array(z.number().int().min(1).max(7))
      .optional()
      .describe('Weekdays of the run (1 = Monday … 7 = Sunday).'),
    monthDay: z.number().int().min(1).max(31).optional().describe('Day of the month of the run (31 = last day).'),
    time: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
      .optional()
      .describe('Time of the run, HH:MM.'),
    start: z.string().optional().describe('First possible day, YYYY-MM-DD (none: no limit).'),
    end: z.string().optional().describe('Last possible day, YYYY-MM-DD (none: no end).'),
    skip: z.array(DATE_PARAM).optional().describe('Days when the rule’s run is removed.'),
    unskip: z.array(DATE_PARAM).optional().describe('Days when the rule’s run is restored.'),
    add: z.array(DATE_TIME_PARAM).optional().describe('Runs to add, YYYY-MM-DDTHH:MM.'),
    remove: z.array(DATE_TIME_PARAM).optional().describe('Added runs to remove.'),
    beta: z.boolean().optional().describe('Also accept beta versions of mods.'),
    autoPublish: z.boolean().optional().describe('Publish on its own a version that passes the tests.'),
    pin: z.array(z.number().int().positive()).optional().describe('CurseForge projects to pin.'),
    unpin: z.array(z.number().int().positive()).optional().describe('CurseForge projects to unpin.'),
  }),
  kind: 'write',
  async run(params, ctx) {
    const { pack: ref, frequency, beta, autoPublish, pin, unpin } = params;
    const pack = await packOf(ctx, ref);
    const pinned = new Map(pack.updates.pinned.map((p) => [p.projectId, p.name]));
    const added = (pin ?? []).filter((id) => !pinned.has(id));
    if (added.length) {
      const names = await CurseForgeClient.create({ dotenvDir: process.cwd() })
        .then((client) => client.getMods(added))
        .then((mods) => new Map(mods.map((m) => [m.id, m.name])))
        .catch(() => new Map<number, string>());
      for (const id of added) pinned.set(id, names.get(id) ?? t('cli.project', { projectId: id }));
    }
    for (const id of unpin ?? []) pinned.delete(id);
    const changes: Partial<PackUpdates> = { pinned: [...pinned].map(([projectId, name]) => ({ projectId, name })) };

    const legacy = frequency ? legacySchedule(frequency) : null;
    let schedule: UpdateSchedule = legacy ?? pack.updates.schedule;
    const dateOrNone = (value: string | undefined, current: string | null, flag: string) => {
      if (value === undefined) return current;
      if (value === 'none' || value === '') return null;
      if (!isDateKey(value)) throw new StudioError(t('cli.expectsDayYyyyMm', { flag }));
      return value;
    };
    const rule: Partial<UpdateSchedule> = {};
    if (params.repeat) rule.repeat = params.repeat;
    if (params.every !== undefined) rule.every = params.every;
    if (params.weekdays) rule.weekdays = params.weekdays;
    if (params.monthDay !== undefined) rule.monthDay = params.monthDay;
    if (params.time) rule.time = params.time;
    rule.start = dateOrNone(params.start, schedule.start, '--start');
    rule.end = dateOrNone(params.end, schedule.end, '--end');
    schedule = normalizeSchedule({ ...schedule, ...rule });
    for (const day of params.skip ?? []) schedule = { ...schedule, skipped: [...schedule.skipped, day] };
    for (const day of params.unskip ?? []) schedule = restoreRun(schedule, day);
    for (const at of params.add ?? []) schedule = addRun(schedule, at);
    if (params.remove) schedule = { ...schedule, added: schedule.added.filter((a) => !params.remove!.includes(a)) };
    schedule = normalizeSchedule(schedule);
    changes.schedule = schedule;

    const ruleChanged = ['repeat', 'every', 'weekdays', 'monthDay', 'time', 'start', 'end', 'skip', 'unskip'].some(
      (key) => params[key as keyof typeof params] !== undefined,
    );
    if (legacy) changes.frequency = 'scheduled';
    else if (frequency) changes.frequency = frequency as PackUpdates['frequency'];
    else if (ruleChanged && pack.updates.frequency !== 'scheduled') changes.frequency = 'scheduled';
    if (beta !== undefined) changes.channel = beta ? 'beta' : 'release';
    if (autoPublish !== undefined) changes.autoPublish = autoPublish;
    const updates = await ctx.service.updatePackUpdates(pack.folder, changes);
    await syncTask(ctx);
    return { pack: pack.folder, updates };
  },
  print: ({ pack, updates }) =>
    `${pack} : ${describeUpdates(updates)}${updates.channel === 'beta' ? t('cli.betasIncluded') : ''}, ` +
    `${updates.autoPublish ? t('cli.automaticPublishing') : t('cli.versionApprove')}` +
    `${updates.pinned.length ? t('cli.pinned', { join: updates.pinned.map((p) => p.name).join(', ') }) : ''}.`,
});

interface CalendarEntry {
  at: string;
  pack: string;
  folder: string;
  source: 'rule' | 'added';
  skipped: boolean;
}

export const maintenanceCalendar = command({
  name: 'maintenance calendar',
  summary: 'The calendar of every modpack: the planned automatic runs, day by day.',
  description:
    'Runs planned from from (today by default) over days days (31 by default), in the PC’s local time. source: rule (calendar rule) or added (added one by one); skipped: rule run removed that day (only with skipped). To change a run: maintenance configure (skip, unskip, add, remove).',
  params: z.object({
    from: DATE_PARAM.optional().describe('First day, YYYY-MM-DD (today by default).'),
    days: z.number().int().min(1).max(366).optional().describe('Number of days shown (31 by default).'),
    packs: z.array(z.string().min(1)).optional().describe('Only these modpacks (folder, ID or name).'),
    skipped: z.boolean().optional().describe('Also show removed runs.'),
  }),
  kind: 'read',
  async run({ from, days, packs, skipped }, ctx) {
    const start = from ? new Date(`${from}T00:00:00`) : new Date(new Date().setHours(0, 0, 0, 0));
    const end = new Date(start);
    end.setDate(end.getDate() + (days ?? 31));
    end.setMilliseconds(-1);
    const wanted = packs ? new Set(await Promise.all(packs.map(async (ref) => (await packOf(ctx, ref)).folder))) : null;
    const entries: CalendarEntry[] = [];
    for (const pack of (await ctx.service.overview()).packs) {
      if (pack.type !== 'modpack' || (wanted && !wanted.has(pack.folder))) continue;
      for (const run of plannedRuns(pack.updates, start, end, { withSkipped: skipped === true }))
        entries.push({
          at: `${run.date}T${run.time}`,
          pack: pack.name,
          folder: pack.folder,
          source: run.source,
          skipped: run.skipped,
        });
    }
    entries.sort((a, b) => a.at.localeCompare(b.at) || a.pack.localeCompare(b.pack));
    return { from: dateKey(start), to: dateKey(end), runs: entries };
  },
  print: ({ from, to, runs }: { from: string; to: string; runs: CalendarEntry[] }) => {
    if (!runs.length) return t('cli.noRunPlanned', { from, to });
    const lines = [t('cli.runsPlanned', { from, to })];
    let day = '';
    for (const r of runs) {
      const [d, time] = r.at.split('T');
      if (d !== day) {
        day = d;
        lines.push(
          new Date(`${d}T00:00:00`).toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' }),
        );
      }
      lines.push(
        `  ${time}  ${r.pack} (${r.folder})${r.source === 'added' ? t('cli.added') : ''}${r.skipped ? t('cli.removed') : ''}`,
      );
    }
    return lines.join('\n');
  },
});

export const maintenanceRun = command({
  name: 'maintenance run',
  summary: 'Starts a run: updates, trial copy and tests, for the given modpacks, the ones whose turn has come, or all.',
  description:
    'Without packs or due: every modpack except those set to never. Several minutes per modpack that has updates (test game with players, including the game windows). A modpack set to autoPublish is published if it passes the tests (irreversible on CurseForge): warn the publisher first. A modpack whose trial is already waiting for a decision is left out.',
  params: z.object({
    packs: z.array(z.string().min(1)).optional().describe('Modpacks to run (folder, ID or name).'),
    due: z.boolean().optional().describe('Only those whose turn has come (what the scheduled task does).'),
  }),
  kind: 'destructive',
  async run({ packs, due }, ctx) {
    const folders = packs ? await Promise.all(packs.map(async (ref) => (await packOf(ctx, ref)).folder)) : undefined;
    return runMaintenance({ folders, due }, options(ctx));
  },
  print: (records: MaintenanceRecord[]) =>
    records.length ? records.map(printRecord).join('\n') : t('cli.noModpackRun'),
});

export const maintenanceValidate = command({
  name: 'maintenance validate',
  summary:
    'Approves a modpack’s waiting trial: it becomes the next version (notes written), published unless --no-publish.',
  description:
    'The trial is carried over into the source profile (CurseForge closed then reopened; refused if Minecraft is running from either), the version is zipped from the profile, its notes list the updates (to rewrite with “packs notes” if needed, before publishing), then it is published on GitHub and CurseForge according to the modpack’s targets. A trial that failed the tests can be approved too: only if the publisher checked it themselves.',
  params: z.object({
    pack: packParam,
    publish: z.boolean().optional().describe('Publish the created version (yes by default).'),
  }),
  kind: 'destructive',
  async run({ pack: ref, publish }, ctx) {
    return finishPending(await packOf(ctx, ref), publish !== false, options(ctx));
  },
  print: printRecord,
});

export const maintenanceDiscard = command({
  name: 'maintenance discard',
  summary: 'Drops a modpack’s waiting trial (Recycle Bin); its source profile isn’t touched.',
  params: z.object({ pack: packParam }),
  kind: 'destructive',
  async run({ pack: ref }, ctx) {
    return discardPending(await packOf(ctx, ref), options(ctx));
  },
  print: printRecord,
});

export const maintenanceSchedule = command({
  name: 'maintenance schedule',
  summary:
    'Creates or removes the Windows scheduled task that does the runs whose turn has come, at the calendars’ times.',
  description:
    'The task runs every day at each of the times of the modpacks’ calendars (and of upcoming added runs); it follows calendars changed later on its own. wake: wake the PC from sleep (“Allow wake timers” is also needed in the power options). The task only runs if the publisher’s session is open (locked is enough). Only from the installed app (mpm.cmd or Claude Code connected through it).',
  params: z.object({
    wake: z.boolean().optional().describe('Wake the PC from sleep.'),
    off: z.boolean().optional().describe('Remove the task.'),
  }),
  kind: 'write',
  async run({ wake, off }, ctx) {
    if (process.platform !== 'win32') throw new StudioError(t('cli.scheduledTaskOnlyExists'));
    if (off) {
      await removeMaintenanceTask();
      return readMaintenanceTask(ctx.launcher);
    }
    if (!ctx.launcher) throw new StudioError(t('cli.scheduledTaskCreatedInstalled'));
    const current = await readMaintenanceTask(ctx.launcher);
    try {
      await installMaintenanceTask(ctx.launcher, {
        times: taskTimes(await schedules(ctx)),
        wake: wake ?? current.wake,
      });
    } catch (err) {
      throw new StudioError(t('cli.windowsRefusesCreateTask', { describeError: describeError(err) }));
    }
    return readMaintenanceTask(ctx.launcher);
  },
  print: printTask,
});
