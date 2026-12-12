// Mises à jour automatiques d'un modpack, sur sa carte : rythme et dernier passage, passage immédiat, essai prêt à
// valider (ou qui a échoué), et la fenêtre de réglages (calendrier, bêtas, publication automatique, mods figés).
import { useEffect, useMemo, useState } from 'react';
import { Bot, CalendarDays, Check, FolderOpen, Pin, Search, Square, Trash2, Upload, X } from 'lucide-react';
import {
  DEFAULT_PACK_UPDATES,
  type MaintenanceRecord,
  type PackMaintenance,
  type PackUpdates,
  type PackView,
  type ZipMod,
} from '../../../shared/studio';
import { describeUpdates } from '../../../shared/updateSchedule';
import { Button } from '../components/Button';
import { Toggle } from '../components/Toggle';
import { formatDate } from '../lib/format';
import { configureUpdates, openMaintenanceSettings, useMaintenance, useTaskMissing } from './maintenanceStore';
import { Field, Modal, Spinner, TextInput } from './Modal';
import { openPath, useStudio } from './store';
import { PackScheduleEditor } from './UpdatesCalendar';
import { formatList, locale, t } from '../lib/i18n';

const dueFormat = () =>
  new Intl.DateTimeFormat(locale(), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: 'numeric',
    minute: '2-digit',
  });

/** « lundi 30 novembre à 04:00 », ou « en attente depuis … » pour un passage manqué que la tâche fera. */
function dueLabel(iso: string): string {
  const due = new Date(iso);
  const text = dueFormat().format(due);
  return due.getTime() < Date.now() - 5 * 60_000
    ? t('studio.maintenance.waitingSince', { text })
    : t('studio.maintenance.next', { text });
}

function usePackMaintenance(folder: string): PackMaintenance | null {
  return useMaintenance((s) => s.status?.packs.find((p) => p.folder === folder) ?? null);
}

/** Les lignes d'une liste, coupée au-delà de `max`. */
function Lines({ lines, max = 6 }: { lines: string[]; max?: number }) {
  if (!lines.length) return null;
  return (
    <ul className="mt-2 space-y-0.5 text-xs text-ink-300">
      {lines.slice(0, max).map((line) => (
        <li key={line} className="truncate" title={line}>
          · {line}
        </li>
      ))}
      {lines.length > max && (
        <li className="text-ink-400">{t('studio.maintenance.andOthers', { count: lines.length - max })}</li>
      )}
    </ul>
  );
}

/** L'essai en attente : prêt à valider, ou qui a échoué aux tests. */
function PendingTrial({ pack, record }: { pack: PackView; record: MaintenanceRecord }) {
  const validate = useMaintenance((s) => s.validate);
  const discard = useMaintenance((s) => s.discard);
  const busy = useMaintenance((s) => s.running !== null);
  const ready = record.outcome === 'ready';
  const targets = [pack.github && 'GitHub', pack.curseforge && 'CurseForge'].filter(Boolean).join(' et ');
  return (
    <div
      className={`mt-3 rounded-xl p-3.5 ring-1 ring-inset ${ready ? 'bg-grass-400/[0.07] ring-grass-400/25' : 'bg-red-500/[0.07] ring-red-400/25'}`}
    >
      <p className={`text-sm font-semibold ${ready ? 'text-grass-300' : 'text-red-300'}`}>
        {ready ? t('studio.maintenance.updateReadyApprove2') : t('studio.maintenance.updateFailsTests')}
      </p>
      <p className="mt-0.5 text-xs text-ink-300">{record.message}</p>
      <Lines lines={record.changes} />
      {record.manual.length > 0 && (
        <p className="mt-2 text-xs text-amber-glow" title={record.manual.join('\n')}>
          {t('studio.maintenance.doCurseforgeDownloadReserved', { count: record.manual.length })}
        </p>
      )}
      {(record.warnings?.length ?? 0) > 0 && (
        <div className="mt-2 rounded-lg bg-amber-glow/10 p-2.5 text-xs text-amber-glow ring-1 ring-inset ring-amber-glow/25">
          <p className="font-semibold">{t('studio.maintenance.lookBeforePublishing')}</p>
          <ul className="mt-1 space-y-0.5 text-ink-200">
            {record.warnings!.map((w) => (
              <li key={w} className="break-words select-text">
                {w}
              </li>
            ))}
          </ul>
        </div>
      )}
      {record.claude && (
        <div className="mt-3 flex gap-2 rounded-lg bg-ink-950/50 p-2.5 text-xs text-ink-200">
          <Bot size={14} className="mt-0.5 shrink-0 text-ink-400" />
          <p className="whitespace-pre-wrap select-text">{record.claude}</p>
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {ready ? (
          <>
            <Button
              size="sm"
              variant="primary"
              icon={Upload}
              disabled={busy}
              onClick={() => void validate(pack.folder, true)}
            >
              {t('studio.maintenance.createVPublish', { nextVersion: pack.nextVersion })}
              {targets ? ` sur ${targets}` : ''}
            </Button>
            <Button size="sm" icon={Check} disabled={busy} onClick={() => void validate(pack.folder, false)}>
              {t('studio.maintenance.createWithoutPublishing')}
            </Button>
          </>
        ) : (
          <Button
            size="sm"
            icon={Check}
            disabled={busy}
            title={t('studio.maintenance.createsVersionWithoutPublishing')}
            onClick={() => void validate(pack.folder, false)}
          >
            {t('studio.maintenance.approveAnyway')}
          </Button>
        )}
        {record.trialPath && (
          <Button size="sm" variant="ghost" icon={FolderOpen} onClick={() => openPath(record.trialPath!)}>
            {t('studio.maintenance.seeTrial')}
          </Button>
        )}
        <Button size="sm" variant="ghost" icon={Trash2} disabled={busy} onClick={() => void discard(pack.folder)}>
          {t('studio.maintenance.discard')}
        </Button>
      </div>
      <p className="mt-2 text-[11px] text-ink-400">
        {t('studio.maintenance.trialCurseforgeAfterRestart', { pop: record.trialPath?.split(/[\\/]/).pop() })}
      </p>
    </div>
  );
}

/** Dernier passage terminé, en une ligne. */
function LastRun({ record }: { record: MaintenanceRecord }) {
  const tone =
    record.outcome === 'failed' ? 'text-red-300' : record.outcome === 'manual' ? 'text-amber-glow' : 'text-ink-400';
  return (
    <p className={`mt-1 text-xs ${tone}`} title={[...record.changes, ...record.manual].join('\n') || undefined}>
      {t('studio.maintenance.lastRun', { at: formatDate(record.at), message: record.message })}
    </p>
  );
}

/** Sur la carte : les mises à jour automatiques du modpack. */
export function UpdatesLine({ pack }: { pack: PackView }) {
  const info = usePackMaintenance(pack.folder);
  const running = useMaintenance((s) => s.running);
  const step = useMaintenance((s) => s.step);
  const run = useMaintenance((s) => s.run);
  const openDialog = useStudio((s) => s.openDialog);
  const updates = info?.updates ?? pack.updates;
  const last = info?.last ?? null;
  const pending = last && (last.outcome === 'ready' || last.outcome === 'failed') && last.trialPath ? last : null;
  const mine = running === pack.folder;
  // Sans tâche planifiée, aucun passage ne se lancera seul : pas de date de prochain passage, mais un avertissement.
  const taskMissing = useTaskMissing(updates);

  return (
    <div className="mt-1.5 text-sm text-ink-300">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className={`size-1.5 shrink-0 rounded-full ${taskMissing ? 'bg-amber-glow' : 'bg-sky-400'}`} />
        <span>
          {t('studio.maintenance.updates', { describeUpdates: describeUpdates(updates) })}
          {!taskMissing && info?.dueAt ? ` · ${dueLabel(info.dueAt)}` : ''}
          {updates.autoPublish ? t('studio.maintenance.publishedThemselves') : ''}
        </span>
        {taskMissing && (
          <span className="text-xs text-amber-glow" title={t('studio.maintenance.calendarSaysWhenModpack')}>
            {t('studio.maintenance.noScheduledTaskNothing')}
          </span>
        )}
        {taskMissing && (
          <button
            type="button"
            className="text-xs font-semibold text-amber-glow hover:text-ink-100"
            onClick={openMaintenanceSettings}
          >
            {t('studio.maintenance.enableTask')}
          </button>
        )}
        <button
          type="button"
          className="text-xs font-semibold text-grass-300 hover:text-grass-400"
          onClick={() => openDialog({ kind: 'updates', folder: pack.folder })}
        >
          {t('studio.maintenance.settings')}
        </button>
        <button
          type="button"
          className="text-xs font-semibold text-grass-300 hover:text-grass-400"
          onClick={() => openDialog({ kind: 'calendar', folder: pack.folder })}
        >
          {t('studio.maintenance.calendar')}
        </button>
        {!mine && !pending && (
          <button
            type="button"
            disabled={running !== null}
            className="text-xs font-semibold text-grass-300 hover:text-grass-400 disabled:opacity-40"
            onClick={() => void run(pack.folder)}
          >
            {t('studio.maintenance.searchNow')}
          </button>
        )}
      </p>
      {mine && (
        <p className="mt-1.5 flex items-center gap-2 text-xs text-ink-200">
          <Spinner size={13} /> {step ?? t('studio.maintenance.lookingUpdates')}
          <button
            type="button"
            className="inline-flex items-center gap-1 font-semibold text-ink-400 hover:text-ink-200"
            onClick={() => void window.studio.cancelMaintenance()}
          >
            <Square size={11} /> {t('studio.maintenance.stop')}
          </button>
        </p>
      )}
      {pending && !mine ? <PendingTrial pack={pack} record={pending} /> : last && !mine && <LastRun record={last} />}
    </div>
  );
}

/** Mods du zip le plus récent du modpack, pour choisir ceux à figer. */
function useLatestMods(pack: PackView | null): ZipMod[] | null {
  const [mods, setMods] = useState<ZipMod[] | null>(null);
  const folder = pack?.folder ?? null;
  const latest = pack?.versions[0]?.fileName ?? null;
  useEffect(() => {
    if (!folder || !latest) return setMods([]);
    let alive = true;
    void window.studio.getZipContents(folder, latest).then(
      (contents) => alive && setMods(contents.mods.filter((m) => m.addonId !== null)),
      () => alive && setMods([]),
    );
    return () => {
      alive = false;
    };
  }, [folder, latest]);
  return mods;
}

/** Réglages des mises à jour automatiques d'un modpack. */
export function UpdatesDialog({ folder }: { folder: string }) {
  const pack = useStudio((s) => s.overview?.packs.find((p) => p.folder === folder) ?? null);
  const close = useStudio((s) => s.closeDialog);
  const openDialog = useStudio((s) => s.openDialog);
  const [updates, setUpdates] = useState<PackUpdates | null>(pack?.updates ?? null);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const mods = useLatestMods(pack);
  const taskMissing = useTaskMissing(updates ?? DEFAULT_PACK_UPDATES);
  const pinnedIds = useMemo(() => new Set(updates?.pinned.map((p) => p.projectId)), [updates]);
  if (!pack || !updates) return null;

  const set = (changes: Partial<PackUpdates>) => setUpdates({ ...updates, ...changes });
  const q = query.trim().toLowerCase();
  const candidates = (mods ?? [])
    .filter((m) => !pinnedIds.has(m.addonId!) && (!q || [m.name, m.fileName].some((v) => v?.toLowerCase().includes(q))))
    .slice(0, 8);

  async function save() {
    setBusy(true);
    const ok = await configureUpdates(folder, updates!, t('studio.maintenance.automaticUpdatesSaved'));
    setBusy(false);
    if (ok) close();
  }

  return (
    <Modal
      title={t('studio.maintenance.automaticUpdates')}
      subtitle={t('studio.maintenance.eachRunLooksUpdates', { name: pack.name })}
      onClose={close}
      closable={!busy}
      footer={
        <>
          <div className="flex-1" />
          <Button variant="ghost" onClick={close}>
            {t('common.cancel')}
          </Button>
          <Button variant="primary" disabled={busy} onClick={() => void save()}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="text-xs font-semibold tracking-widest text-ink-400 uppercase">
              {t('studio.maintenance.calendar')}
            </p>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-grass-300 hover:text-grass-400"
              onClick={() => openDialog({ kind: 'calendar', folder })}
              title={t('studio.maintenance.changesNotSavedHere')}
            >
              <CalendarDays size={13} /> {t('studio.maintenance.calendarAllModpacks')}
            </button>
          </div>
          <PackScheduleEditor
            value={{ frequency: updates.frequency, schedule: updates.schedule }}
            onChange={(value) => set(value)}
          />
          <p className={`mt-3 text-xs ${taskMissing ? 'text-amber-glow' : 'text-ink-400'}`}>
            {taskMissing
              ? t('studio.maintenance.noScheduledTaskYet')
              : t('studio.maintenance.automaticRunsNeedScheduled')}
          </p>
        </div>

        <div className="flex items-center justify-between gap-6">
          <div>
            <div className="text-sm font-medium text-ink-100">{t('studio.maintenance.acceptBetaVersionsMods')}</div>
            <div className="mt-0.5 text-xs text-ink-400">{t('studio.maintenance.otherwiseOnlyStableVersions')}</div>
          </div>
          <Toggle
            label={t('studio.maintenance.acceptBetaVersions')}
            checked={updates.channel === 'beta'}
            onChange={(beta) => set({ channel: beta ? 'beta' : 'release' })}
          />
        </div>

        <div className="flex items-center justify-between gap-6">
          <div>
            <div className="text-sm font-medium text-ink-100">{t('studio.maintenance.publishItselfWhenTests')}</div>
            <div className="mt-0.5 text-xs text-ink-400">
              {t('studio.maintenance.autoPublishHint', {
                targets:
                  formatList(
                    [pack.github && 'GitHub', pack.curseforge && 'CurseForge'].filter((x): x is string => !!x),
                  ) || t('studio.maintenance.itsTargets'),
              })}
            </div>
          </div>
          <Toggle
            label={t('studio.maintenance.publishItself')}
            checked={updates.autoPublish}
            onChange={(autoPublish) => set({ autoPublish })}
          />
        </div>

        <div>
          <p className="mb-1 text-xs font-semibold tracking-widest text-ink-400 uppercase">
            {t('studio.maintenance.pinnedMods')}
          </p>
          <p className="mb-2 text-xs text-ink-400">{t('studio.maintenance.neverUpdatedSpecificVersion')}</p>
          {updates.pinned.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-1.5">
              {updates.pinned.map((p) => (
                <span
                  key={p.projectId}
                  className="inline-flex items-center gap-1.5 rounded-full bg-tint/[0.07] py-1 pr-1.5 pl-3 text-xs text-ink-100"
                >
                  <Pin size={11} /> {p.name}
                  <button
                    type="button"
                    aria-label={t('studio.maintenance.stopPinning', { name: p.name })}
                    className="rounded-full p-0.5 text-ink-400 hover:bg-tint/10 hover:text-ink-100"
                    onClick={() => set({ pinned: updates.pinned.filter((x) => x.projectId !== p.projectId) })}
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
          )}
          <Field label={t('studio.maintenance.pinMod')}>
            <div className="relative">
              <Search size={14} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-400" />
              <TextInput
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('studio.maintenance.modName')}
                className="pl-8"
              />
            </div>
          </Field>
          {mods === null ? (
            <p className="mt-2 flex items-center gap-2 text-xs text-ink-400">
              <Spinner size={12} /> {t('studio.maintenance.readingModsLatestVersion')}
            </p>
          ) : q || candidates.length ? (
            <div className="mt-2 flex flex-col">
              {candidates.map((m) => (
                <button
                  key={m.addonId}
                  type="button"
                  className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm text-ink-200 hover:bg-tint/[0.06]"
                  onClick={() =>
                    set({ pinned: [...updates.pinned, { projectId: m.addonId!, name: m.name ?? m.fileName }] })
                  }
                >
                  <Pin size={12} className="text-ink-400" /> {m.name ?? m.fileName}
                  <span className="truncate text-xs text-ink-500">{m.fileName}</span>
                </button>
              ))}
              {!candidates.length && (
                <p className="px-2.5 py-1.5 text-xs text-ink-400">{t('studio.maintenance.noModMatches')}</p>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </Modal>
  );
}
