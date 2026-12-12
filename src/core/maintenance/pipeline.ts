// Passage automatique d'un modpack : recherche des mises à jour de son profil source, copie d'essai, tests, puis
// version « prête, à valider » ou, si le modpack le permet, version créée et publiée. Chaque étape est une opération
// du StudioService (verrou, journal) : le passage ne fait rien que la fenêtre ou une commande ne sache faire.
import type { MaintenanceRecord, MaintenanceStatus, MaintenanceTask, PackView, ProfileView } from '../../shared/studio';
import type { OperationLock } from '../lock';
import { describeError, StudioError } from '../studio/analyze';
import type { StudioService } from '../studio/service';
import { parseVersionNumber } from '../studio/workspace';
import { pathExists } from '../fsutil';
import { describeIssue, newIssues } from '../gameTests/logIssues';
import { changeLine, versionNotes } from './notes';
import { isDue, nextRun } from '../../shared/updateSchedule';
import { currentRecord, readMaintenanceState, saveRecord } from './state';
import { t } from '../../shared/i18n';

export interface MaintenanceOptions {
  service: StudioService;
  /** Un seul passage à la fois, tous processus confondus (maintenance.lock). */
  lock: OperationLock;
  onStep?(text: string): void;
  signal?: AbortSignal;
}

/** Les modpacks à passer : ceux donnés (dossiers), ceux dont le tour est venu (`due`), ou tous sauf `never`. */
export interface MaintenanceRequest {
  folders?: string[];
  due?: boolean;
}

const RUN_LABEL = () => t('engine.automaticUpdates2');

function recordFor(
  pack: PackView,
  outcome: MaintenanceRecord['outcome'],
  message: string,
  extra: Partial<MaintenanceRecord> = {},
): MaintenanceRecord {
  return {
    packId: pack.id,
    folder: pack.folder,
    name: pack.name,
    at: new Date().toISOString(),
    outcome,
    message,
    changes: [],
    manual: [],
    profilePath: null,
    trialPath: null,
    version: null,
    claude: null,
    warnings: [],
    ...extra,
  };
}

/** Le profil source enregistré du modpack : un lien seulement deviné ne suffit pas pour travailler seul. */
async function sourceProfile(service: StudioService, folder: string): Promise<ProfileView | null> {
  const library = await service.library();
  if (library.error) throw new StudioError(library.error);
  return (
    library.folders.flatMap((f) => f.profiles).find((p) => p.pack?.folder === folder && p.link === 'saved') ?? null
  );
}

/** Recherche, essai et tests d'un modpack ; publie si le modpack le permet. Ne lève pas : l'échec est un résultat. */
export async function maintainPack(pack: PackView, options: MaintenanceOptions): Promise<MaintenanceRecord> {
  const { service } = options;
  const step = (text: string) => options.onStep?.(`${pack.name} : ${text}`);
  let base: Partial<MaintenanceRecord> = {};
  try {
    if (pack.errors.length) return recordFor(pack, 'failed', pack.errors[0]);
    const profile = await sourceProfile(service, pack.folder);
    if (!profile) return recordFor(pack, 'skipped', t('engine.noCurseforgeProfileLinked'));
    base = { profilePath: profile.path };
    if (profile.trialPath) {
      return recordFor(pack, 'skipped', t('engine.updateTrialAlreadyWaiting'), {
        ...base,
        trialPath: profile.trialPath,
      });
    }

    step(t('engine.lookingUpdates'));
    const { channel, pinned } = pack.updates;
    const pinnedIds = pinned.map((p) => p.projectId);
    const plan = await service.checkUpdates(profile.path, channel, pinnedIds);
    const manual = plan.updates.filter((u) => !u.downloadable).map(changeLine);
    if (!plan.updates.some((u) => u.downloadable)) {
      return manual.length
        ? recordFor(pack, 'manual', t('engine.updatesToDoInCurseForge', { count: manual.length }), { ...base, manual })
        : recordFor(pack, 'up-to-date', t('engine.allUpToDate', { count: plan.checked }), base);
    }

    step(t('engine.trialCopy'));
    const trial = await service.applyUpdatesToTrial(profile.path, { channel, pinned: pinnedIds }, (done, total, name) =>
      step(name ? t('engine.updating', { name, done, total }) : t('engine.updatesApplied2')),
    );
    base = {
      ...base,
      trialPath: trial.trialPath,
      changes: trial.applied.map(changeLine),
      manual: [
        ...manual,
        ...trial.skipped.filter((s) => s.update.downloadable).map((s) => `${changeLine(s.update)} (${s.reason})`),
      ],
    };

    step(t('engine.checkingFiles2'));
    const files = await service.checkProfile(trial.trialPath);
    const error = files.findings.find((f) => f.severity === 'error');
    if (error) return recordFor(pack, 'failed', t('engine.fileCheck', { message: error.message }), base);

    // Référence : les tests du profil d'origine (ses mods actuels), pour ne relever que les erreurs nouvelles.
    const warnings: string[] = [];
    let reference = await service.currentTests(profile.path);
    if (!reference.players && !reference.server) {
      step(t('engine.referenceTestOriginalProfile'));
      const players = await service.testPlayers(profile.path, step, { signal: options.signal });
      reference =
        players.outcome === 'unavailable'
          ? { ...reference, server: await service.testServer(profile.path, step, { signal: options.signal }) }
          : { ...reference, players, server: players.server };
    }

    step(t('engine.testGame2'));
    const players = await service.testPlayers(trial.trialPath, step, { signal: options.signal });
    let server = players.server;
    let played = t('engine.playersPlayed', { count: players.players.length });
    if (players.outcome === 'unavailable') {
      warnings.push(t('engine.gamePlayersNotPossible2', { message: players.message }));
      step(t('engine.serverTest3'));
      server = await service.testServer(trial.trialPath, step, { signal: options.signal });
      played = t('engine.noGamePlayers');
    }
    if (!server || server.outcome !== 'started')
      return recordFor(pack, 'failed', t('engine.serverTest2', { value: server?.message ?? players.message }), base);
    if (players.outcome === 'failed') {
      // Le profil d'origine ne passe pas non plus la partie : ce ne sont pas les mises à jour (jeu mal installé, test
      // qui ne sait pas lancer ce jeu…). Seul le serveur départage, et la publication automatique est retenue.
      if (reference.players?.outcome !== 'failed')
        return recordFor(pack, 'failed', t('engine.testGame', { message: players.message }), base);
      warnings.push(t('engine.gamePlayersNotPossible', { message: reference.players.message }));
      played = t('engine.gamePlayersAlsoFails');
    }

    // Seules les erreurs comptent : les avertissements changent trop d'un lancement à l'autre.
    const errorsOnly = (issues: ReturnType<typeof newIssues>) => issues.filter((i) => i.level === 'error');
    const freshErrors = [
      ...errorsOnly(
        newIssues(server.logIssues, reference.players?.server?.logIssues ?? reference.server?.logIssues),
      ).map((i) => t('engine.server', { describeIssue: describeIssue(i) })),
      ...(reference.players && players.outcome === 'passed'
        ? errorsOnly(newIssues(players.clientIssues, reference.players.clientIssues)).map((i) =>
            t('engine.game', { describeIssue: describeIssue(i) }),
          )
        : []),
    ];
    if (freshErrors.length) {
      warnings.push(t('engine.newLogErrors', { count: freshErrors.length }), ...freshErrors.slice(0, 8));
    }

    const ready = recordFor(pack, 'ready', t('engine.updatesTested', { count: base.changes!.length, played }), {
      ...base,
      warnings,
    });
    if (!pack.updates.autoPublish) return ready;
    if (warnings.length)
      return { ...ready, message: t('engine.automaticPublishingHeldBack', { message: ready.message }) };
    await saveRecord(ready);
    try {
      return await createVersion(pack, ready, { ...options, publish: true });
    } catch (err) {
      // Essai encore là : rien n'a été reporté (CurseForge resté ouvert, Minecraft lancé…). Les mises à jour ont
      // passé les tests : elles restent à valider plutôt que de compter comme un échec.
      if (!(await pathExists(ready.trialPath!))) throw err;
      return {
        ...ready,
        message: t('engine.automaticPublishingFailedApprove', {
          message: ready.message,
          describeError: describeError(err),
        }),
      };
    }
  } catch (err) {
    return recordFor(pack, 'failed', describeError(err), base);
  }
}

/**
 * Valide un essai prêt : il est reporté dans le profil source (CurseForge fermé le temps de l'écriture), qui devient
 * la version suivante du modpack, avec ses notes ; `publish` la publie sur les cibles du modpack.
 */
async function createVersion(
  pack: PackView,
  ready: MaintenanceRecord,
  options: MaintenanceOptions & { publish: boolean },
): Promise<MaintenanceRecord> {
  const { service } = options;
  const step = (text: string) => options.onStep?.(`${pack.name} : ${text}`);
  if (!ready.profilePath || !ready.trialPath) throw new StudioError(t('engine.trialDoesnTSay'));

  step(t('engine.carryingTrialOverInto2'));
  await service.promoteTrial(ready.profilePath);
  step(t('engine.creatingVersion2'));
  const fileName = await service.zipInstance(
    pack.folder,
    ready.profilePath,
    false,
    () => {},
    options.signal ?? new AbortController().signal,
  );
  const version = parseVersionNumber(fileName);
  if (!version) throw new StudioError(t('engine.versionCreatedUnderUnexpected', { fileName }));
  await service.setNotes(pack.folder, version, versionNotes(ready));
  const done = { ...ready, at: new Date().toISOString(), trialPath: null, version };
  if (!options.publish) return { ...done, outcome: 'created', message: t('engine.vCreatedPublish', { version }) };

  const targets: string[] = [];
  const errors: string[] = [];
  if (pack.github) {
    step(t('engine.publishingGithub'));
    const result = await service.publishPack(pack.folder, () => {}, options.signal ?? new AbortController().signal);
    if (result.ok) targets.push('GitHub');
    else errors.push(t('engine.github', { error: result.error }));
  }
  if (pack.curseforge) {
    step(t('engine.publishingCurseforge'));
    try {
      await service.publishToCurseForge(pack.folder, version, 'release', step);
      targets.push(t('engine.curseforgeModeration'));
    } catch (err) {
      errors.push(t('engine.curseforge', { describeError: describeError(err) }));
    }
  }
  if (errors.length)
    return { ...done, outcome: 'failed', message: t('engine.vCreatedButNot', { version, join: errors.join(' ') }) };
  return { ...done, outcome: 'published', message: t('engine.vPublished', { version, join: targets.join(' et ') }) };
}

async function withRunLock<T>(options: MaintenanceOptions, run: () => Promise<T>): Promise<T> {
  const release = await options.lock.acquire(RUN_LABEL());
  try {
    return await run();
  } finally {
    await release();
  }
}

/**
 * Les modpacks demandés, passés l'un après l'autre ; chaque résultat est enregistré dès qu'il est connu. Avec `due`
 * (tâche planifiée), la liste est relue après chaque modpack : un passage prévu pendant qu'un autre tournait (la
 * tâche ne se relance pas tant qu'elle tourne) se fait dans la foulée.
 */
export function runMaintenance(request: MaintenanceRequest, options: MaintenanceOptions): Promise<MaintenanceRecord[]> {
  return withRunLock(options, async () => {
    const records: MaintenanceRecord[] = [];
    const done = new Set<string>();
    for (;;) {
      const overview = await options.service.overview();
      if (!overview.settings.workspaceDir) throw new StudioError(t('engine.noContentsFolderChoose'));
      const state = await readMaintenanceState();
      const now = new Date();
      const pack = overview.packs.find((pack) => {
        if (pack.type !== 'modpack' || done.has(pack.id)) return false;
        if (request.folders) return request.folders.includes(pack.folder);
        if (request.due) return isDue(pack.updates, state[pack.id]?.checkedAt ?? null, now);
        return pack.updates.frequency !== 'never';
      });
      if (!pack || options.signal?.aborted) break;
      done.add(pack.id);
      const record = await maintainPack(pack, options);
      await saveRecord(record);
      records.push(record);
    }
    return records;
  });
}

/**
 * L'essai prêt d'un modpack : le dernier passage, s'il attend encore une décision. Un passage en attente dont l'essai a
 * disparu (reporté ou supprimé à côté) est retiré au passage, et renvoyé dans `cleared`.
 */
async function pendingTrial(pack: PackView): Promise<{ pending: MaintenanceRecord } | { cleared: MaintenanceRecord }> {
  const last = (await readMaintenanceState())[pack.id]?.last ?? null;
  const current = await currentRecord(last);
  if (last && current && current !== last) {
    await saveRecord(current, { replace: true });
    return { cleared: current };
  }
  if (!last?.trialPath || (last.outcome !== 'ready' && last.outcome !== 'failed')) {
    throw new StudioError(t('engine.hasNoUpdateTrial', { name: pack.name }));
  }
  return { pending: last };
}

/**
 * Valide l'essai en attente d'un modpack : version créée depuis le profil mis à jour, publiée si `publish`. Un essai
 * qui a échoué aux tests se valide aussi, à la demande (le publieur a vérifié lui-même).
 */
export function finishPending(
  pack: PackView,
  publish: boolean,
  options: MaintenanceOptions,
): Promise<MaintenanceRecord> {
  return withRunLock(options, async () => {
    const found = await pendingTrial(pack);
    if ('cleared' in found) throw new StudioError(t('engine.trialNoLongerExists', { name: pack.name }));
    const pending = found.pending;
    let record: MaintenanceRecord;
    try {
      record = await createVersion(pack, pending, { ...options, publish });
    } catch (err) {
      // L'essai a pu être reporté avant l'erreur : ce qui reste à faire se lit dans le message.
      const trialLeft = await pathExists(pending.trialPath!);
      record = {
        ...pending,
        at: new Date().toISOString(),
        outcome: 'failed',
        message: describeError(err),
        trialPath: trialLeft ? pending.trialPath : null,
      };
    }
    await saveRecord(record, { replace: true });
    return record;
  });
}

/** Abandonne l'essai en attente d'un modpack (corbeille). */
export function discardPending(pack: PackView, options: MaintenanceOptions): Promise<MaintenanceRecord> {
  return withRunLock(options, async () => {
    const found = await pendingTrial(pack);
    // Plus d'essai sur le disque : il n'y a plus rien à abandonner, la section disparaît.
    if ('cleared' in found) return found.cleared;
    const pending = found.pending;
    await options.service.discardTrial(pending.profilePath!);
    const record: MaintenanceRecord = {
      ...pending,
      at: new Date().toISOString(),
      outcome: 'skipped',
      message: t('engine.trialDropped'),
      trialPath: null,
    };
    await saveRecord(record, { replace: true });
    return record;
  });
}

/** Réglages, dernier passage et prochain passage de chaque modpack. */
export async function maintenanceStatus(
  service: StudioService,
  lock: OperationLock,
  task: MaintenanceTask | null,
): Promise<MaintenanceStatus> {
  const [overview, state] = await Promise.all([service.overview(), readMaintenanceState()]);
  const running = lock.currentSync();
  // Un essai en attente dont le dossier a disparu ne s'affiche plus comme tel.
  const lasts = new Map(
    await Promise.all(
      overview.packs.map(async (pack) => [pack.id, await currentRecord(state[pack.id]?.last ?? null)] as const),
    ),
  );
  return {
    packs: overview.packs
      .filter((pack) => pack.type === 'modpack')
      .map((pack) => {
        const stored = state[pack.id];
        const due = nextRun(pack.updates, stored?.checkedAt ?? null);
        return {
          folder: pack.folder,
          packId: pack.id,
          name: pack.name,
          updates: pack.updates,
          checkedAt: stored?.checkedAt ?? null,
          dueAt: due?.toISOString() ?? null,
          last: lasts.get(pack.id) ?? null,
        };
      }),
    task,
    running: running ? running.holder : null,
  };
}

/** Résumé d'un passage en une phrase, pour une notification. */
export function summarize(records: MaintenanceRecord[]): string | null {
  const count = (outcome: MaintenanceRecord['outcome']) => records.filter((r) => r.outcome === outcome);
  const parts = [
    ...count('published').map((r) => `${r.name} : ${r.message}`),
    ...count('ready').map((r) => t('engine.updateReadyApprove', { name: r.name })),
    ...count('created').map((r) => `${r.name} : ${r.message}`),
    ...count('failed').map((r) => t('engine.failed', { name: r.name, message: r.message })),
    ...count('manual').map((r) => `${r.name} : ${r.message}`),
    // Passé sans rien faire parce qu'un essai attend : sans ce rappel, le modpack ne serait plus jamais mis à jour.
    ...count('skipped')
      .filter((r) => r.trialPath)
      .map((r) => t('engine.updateTrialWaitingDecision', { name: r.name })),
  ];
  return parts.length ? parts.join('\n') : null;
}
