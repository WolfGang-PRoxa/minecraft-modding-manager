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

const OUTCOME: Record<MaintenanceRecord['outcome'], string> = {
  'up-to-date': '✔ à jour',
  manual: '⚠ à faire dans CurseForge',
  ready: '★ prête, à valider',
  failed: '✖ échec',
  created: '✔ version créée',
  published: '✔ publiée',
  skipped: '· remis à plus tard',
};

const date = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '—';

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
    ...(r.trialPath ? [`    Essai : ${r.trialPath}`] : []),
    ...(r.claude ? [`    Claude : ${r.claude}`] : []),
  ].join('\n');

function printTask(t: MaintenanceTask | null): string {
  if (!t) return 'Tâche planifiée : inconnue (Windows seulement).';
  if (!t.installed) return 'Tâche planifiée : aucune (les passages ne se font qu’à la demande).';
  const times = t.times.length ? `chaque jour à ${t.times.join(', ')}` : 'aucune heure (aucun calendrier)';
  return [
    `Tâche planifiée : ${times}${t.wake ? ', réveille le PC' : ''} · dernier passage ${date(t.lastRunAt)} · prochain ${date(t.nextRunAt)}`,
    ...(t.foreign ? ['  ⚠ Elle lance une autre installation de l’application : recrée-la depuis celle-ci.'] : []),
  ].join('\n');
}

export const maintenanceStatusCommand = command({
  name: 'maintenance status',
  summary: 'Mises à jour automatiques : réglages de chaque modpack, dernier passage, prochain, et la tâche planifiée.',
  description:
    'Un passage = recherche des mises à jour du profil source, copie d’essai, vérification des fichiers, partie avec des ' +
    'joueurs (serveur puis vrais clients), comparaison des journaux avec le profil d’origine, puis version « prête, à ' +
    'valider » (ready) ou, si autoPublish, version créée et publiée. last.warnings : points à regarder (erreurs nouvelles ' +
    'dans les journaux, partie impossible) qui retiennent la publication automatique. last.outcome failed : message et ' +
    'trialPath disent quoi regarder (tests check / tests players sur l’essai). updates.schedule : calendrier du modpack ' +
    '(voir maintenance configure) ; dueAt : prochain passage prévu.',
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
      ...(waiting
        ? [
            `  ⚠ ${waiting} modpack${waiting > 1 ? 's ont' : ' a'} un calendrier, mais rien ne se lancera seul : crée la tâche ` +
              '(maintenance schedule, ou Paramètres → Mises à jour automatiques).',
          ]
        : []),
      ...(status.running ? [`Passage en cours (${status.running}).`] : []),
      '',
      ...status.packs.map((p) => {
        const u = p.updates;
        const head = `${p.name} (${p.folder}) — ${describeUpdates(u)}${u.channel === 'beta' ? ', bêtas comprises' : ''}${u.autoPublish ? ', publication automatique' : ''}`;
        const next = !p.dueAt ? '—' : noTask ? 'aucune, pas de tâche planifiée' : date(p.dueAt);
        const lines = [`  Dernière recherche : ${date(p.checkedAt)} · prochaine : ${next}`];
        if (u.pinned.length) lines.push(`  Figés : ${u.pinned.map((x) => `${x.name} (${x.projectId})`).join(', ')}`);
        if (p.last) lines.push(printRecord(p.last).replace(/^/gm, '  '));
        return [head, ...lines].join('\n');
      }),
    ].join('\n');
  },
});

const FREQUENCIES = ['scheduled', 'manual', 'never', 'weekly', 'biweekly', 'monthly'] as const;
const DATE_PARAM = z.string().refine(isDateKey, 'Jour attendu : AAAA-MM-JJ.');
const DATE_TIME_PARAM = z.string().refine(isDateTimeKey, 'Passage attendu : AAAA-MM-JJTHH:MM.');

export const maintenanceConfigure = command({
  name: 'maintenance configure',
  summary:
    'Règle les mises à jour automatiques d’un modpack : calendrier (répétition, jours, heure, période, passages retirés ou ajoutés), bêtas, publication automatique, mods figés.',
  description:
    'frequency : scheduled (selon le calendrier), manual (seulement à la demande et aux passages ajoutés, réglage par ' +
    'défaut) ou never ; weekly, biweekly et monthly (anciens rythmes) donnent chaque lundi, un lundi sur deux, le 1er ' +
    'du mois. Calendrier, en heure locale du PC : repeat days | weeks | months, every (tous les N), weekdays (semaines : ' +
    '1 = lundi … 7 = dimanche), monthDay (mois : 1 à 31, 31 = dernier jour), time (HH:MM), start / end (AAAA-MM-JJ, ' +
    '« none » pour retirer). skip / unskip : jours où le passage de la règle est retiré, ou rétabli ; add / remove : ' +
    'passages ajoutés un par un (AAAA-MM-JJTHH:MM). Donner un réglage du calendrier passe le modpack en scheduled, sauf ' +
    'frequency donné. La tâche planifiée suit les heures des calendriers. autoPublish : une version qui passe les tests ' +
    'est publiée seule sur les cibles du modpack (GitHub, CurseForge) ; sinon elle attend d’être validée (maintenance ' +
    'validate). Ne l’active qu’à la demande explicite du publieur. pin / unpin : projets CurseForge (projectId de ' +
    '« updates check ») à ne plus mettre à jour, ou à nouveau.',
  params: z.object({
    pack: packParam,
    frequency: z.enum(FREQUENCIES).optional().describe('Rythme des passages automatiques.'),
    repeat: z.enum(['days', 'weeks', 'months']).optional().describe('Répétition du calendrier.'),
    every: z.number().int().min(1).max(365).optional().describe('Tous les N jours, semaines ou mois.'),
    weekdays: z
      .array(z.number().int().min(1).max(7))
      .optional()
      .describe('Jours de la semaine du passage (1 = lundi … 7 = dimanche).'),
    monthDay: z.number().int().min(1).max(31).optional().describe('Jour du mois du passage (31 = dernier jour).'),
    time: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
      .optional()
      .describe('Heure du passage, HH:MM.'),
    start: z.string().optional().describe('Premier jour possible, AAAA-MM-JJ (none : sans limite).'),
    end: z.string().optional().describe('Dernier jour possible, AAAA-MM-JJ (none : sans fin).'),
    skip: z.array(DATE_PARAM).optional().describe('Jours où retirer le passage de la règle.'),
    unskip: z.array(DATE_PARAM).optional().describe('Jours où rétablir le passage de la règle.'),
    add: z.array(DATE_TIME_PARAM).optional().describe('Passages à ajouter, AAAA-MM-JJTHH:MM.'),
    remove: z.array(DATE_TIME_PARAM).optional().describe('Passages ajoutés à retirer.'),
    beta: z.boolean().optional().describe('Accepter aussi les versions bêta des mods.'),
    autoPublish: z.boolean().optional().describe('Publier seul une version qui passe les tests.'),
    pin: z.array(z.number().int().positive()).optional().describe('Projets CurseForge à figer.'),
    unpin: z.array(z.number().int().positive()).optional().describe('Projets CurseForge à ne plus figer.'),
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
      for (const id of added) pinned.set(id, names.get(id) ?? `Projet ${id}`);
    }
    for (const id of unpin ?? []) pinned.delete(id);
    const changes: Partial<PackUpdates> = { pinned: [...pinned].map(([projectId, name]) => ({ projectId, name })) };

    const legacy = frequency ? legacySchedule(frequency) : null;
    let schedule: UpdateSchedule = legacy ?? pack.updates.schedule;
    const dateOrNone = (value: string | undefined, current: string | null, flag: string) => {
      if (value === undefined) return current;
      if (value === 'none' || value === '') return null;
      if (!isDateKey(value)) throw new StudioError(`${flag} attend un jour AAAA-MM-JJ, ou none.`);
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
    `${pack} : ${describeUpdates(updates)}${updates.channel === 'beta' ? ', bêtas comprises' : ''}, ` +
    `${updates.autoPublish ? 'publication automatique' : 'version à valider'}` +
    `${updates.pinned.length ? `, figés : ${updates.pinned.map((p) => p.name).join(', ')}` : ''}.`,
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
  summary: 'Le calendrier de tous les modpacks : les passages automatiques prévus, jour par jour.',
  description:
    'Passages prévus de from (aujourd’hui par défaut) sur days jours (31 par défaut), en heure locale du PC. source : ' +
    'rule (règle du calendrier) ou added (ajouté un par un) ; skipped : passage de la règle retiré ce jour-là (seulement ' +
    'avec skipped). Pour changer un passage : maintenance configure (skip, unskip, add, remove).',
  params: z.object({
    from: DATE_PARAM.optional().describe('Premier jour, AAAA-MM-JJ (aujourd’hui par défaut).'),
    days: z.number().int().min(1).max(366).optional().describe('Nombre de jours montrés (31 par défaut).'),
    packs: z.array(z.string().min(1)).optional().describe('Seulement ces modpacks (dossier, identifiant ou nom).'),
    skipped: z.boolean().optional().describe('Montrer aussi les passages retirés.'),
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
    if (!runs.length) return `Aucun passage prévu du ${from} au ${to}.`;
    const lines = [`Passages prévus du ${from} au ${to} :`];
    let day = '';
    for (const r of runs) {
      const [d, t] = r.at.split('T');
      if (d !== day) {
        day = d;
        lines.push(
          new Date(`${d}T00:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }),
        );
      }
      lines.push(
        `  ${t}  ${r.pack} (${r.folder})${r.source === 'added' ? ' · ajouté' : ''}${r.skipped ? ' · retiré' : ''}`,
      );
    }
    return lines.join('\n');
  },
});

export const maintenanceRun = command({
  name: 'maintenance run',
  summary:
    'Lance un passage : mises à jour, copie d’essai et tests, pour les modpacks donnés, ceux dont le tour est venu, ou tous.',
  description:
    'Sans packs ni due : tous les modpacks sauf ceux réglés sur never. Plusieurs minutes par modpack qui a des mises à ' +
    'jour (partie de test avec des joueurs, dont les fenêtres du jeu). Un modpack réglé sur autoPublish est publié s’il passe les tests (irréversible sur ' +
    'CurseForge) : préviens le publieur avant. Un modpack dont un essai attend déjà une décision est laissé de côté.',
  params: z.object({
    packs: z.array(z.string().min(1)).optional().describe('Modpacks à passer (dossier, identifiant ou nom).'),
    due: z.boolean().optional().describe('Seulement ceux dont le tour est venu (ce que fait la tâche planifiée).'),
  }),
  kind: 'destructive',
  async run({ packs, due }, ctx) {
    const folders = packs ? await Promise.all(packs.map(async (ref) => (await packOf(ctx, ref)).folder)) : undefined;
    return runMaintenance({ folders, due }, options(ctx));
  },
  print: (records: MaintenanceRecord[]) =>
    records.length ? records.map(printRecord).join('\n') : 'Aucun modpack à passer.',
});

export const maintenanceValidate = command({
  name: 'maintenance validate',
  summary:
    'Valide l’essai en attente d’un modpack : il devient la version suivante (notes écrites), publiée sauf --no-publish.',
  description:
    'L’essai est reporté dans le profil source (CurseForge fermé puis rouvert ; refusé si Minecraft tourne depuis l’un ' +
    'des deux), la version est zippée depuis le profil, ses notes listent les mises à jour (à réécrire avec « packs ' +
    'notes » si besoin, avant de publier), puis elle est publiée sur GitHub et sur CurseForge selon les cibles du modpack. ' +
    'Un essai qui a échoué aux tests se valide aussi : seulement si le publieur l’a vérifié lui-même.',
  params: z.object({
    pack: packParam,
    publish: z.boolean().optional().describe('Publier la version créée (oui par défaut).'),
  }),
  kind: 'destructive',
  async run({ pack: ref, publish }, ctx) {
    return finishPending(await packOf(ctx, ref), publish !== false, options(ctx));
  },
  print: printRecord,
});

export const maintenanceDiscard = command({
  name: 'maintenance discard',
  summary: 'Abandonne l’essai en attente d’un modpack (corbeille) ; son profil source n’est pas touché.',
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
    'Crée ou retire la tâche planifiée de Windows qui fait les passages dont le tour est venu, aux heures des calendriers.',
  description:
    'La tâche passe chaque jour à chacune des heures des calendriers des modpacks (et des passages ajoutés à venir) ; ' +
    'elle suit d’elle-même les calendriers changés ensuite. wake : réveiller le PC en veille (il faut aussi « Autoriser ' +
    'les minuteurs de réveil » dans les options d’alimentation). La tâche ne tourne que si la session du publieur est ' +
    'ouverte (verrouillée suffit). Seulement depuis l’application installée (mpm.cmd ou Claude Code connecté par elle).',
  params: z.object({
    wake: z.boolean().optional().describe('Réveiller le PC en veille.'),
    off: z.boolean().optional().describe('Retirer la tâche.'),
  }),
  kind: 'write',
  async run({ wake, off }, ctx) {
    if (process.platform !== 'win32') throw new StudioError('La tâche planifiée n’existe que sous Windows.');
    if (off) {
      await removeMaintenanceTask();
      return readMaintenanceTask(ctx.launcher);
    }
    if (!ctx.launcher)
      throw new StudioError('La tâche planifiée se crée depuis l’application installée (mpm.cmd, ou ses Paramètres).');
    const current = await readMaintenanceTask(ctx.launcher);
    try {
      await installMaintenanceTask(ctx.launcher, {
        times: taskTimes(await schedules(ctx)),
        wake: wake ?? current.wake,
      });
    } catch (err) {
      throw new StudioError(`Windows refuse de créer la tâche : ${describeError(err)}`);
    }
    return readMaintenanceTask(ctx.launcher);
  },
  print: printTask,
});
