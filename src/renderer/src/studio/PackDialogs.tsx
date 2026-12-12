import { useEffect, useMemo, useState } from 'react';
import { Eye, FolderPlus, ImagePlus, PackagePlus, PencilLine, Trash2 } from 'lucide-react';
import type { CurseForgeInstanceInfo, ZipProgress } from '../../../shared/studio';
import { Button } from '../components/Button';
import { Cover } from '../components/Cover';
import { Notes } from '../components/Notes';
import { formatBytes, formatLoader, formatRelative } from '../lib/format';
import { Field, Modal, ProgressBar, Spinner, TextArea, TextInput } from './Modal';
import { errorMessage, openLink, useStudio } from './store';
import { t } from '../lib/i18n';

function usePack(folder: string) {
  return useStudio((s) => s.overview?.packs.find((p) => p.folder === folder) ?? null);
}

export function NewPackDialog() {
  const close = useStudio((s) => s.closeDialog);
  const run = useStudio((s) => s.run);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const folder = name
    .trim()
    .replace(/[<>:"/\\|?*]/g, '')
    .replace(/[. ]+$/, '')
    .replace(/\s+/g, '_');

  async function create() {
    setSaving(true);
    if (await run(window.studio.createPack(name), t('studio.packDialog.modpackCreated', { trim: name.trim() })))
      close();
    setSaving(false);
  }

  return (
    <Modal
      title={t('studio.packDialog.newModpack')}
      subtitle={t('studio.packDialog.createsFolderWillThen')}
      onClose={close}
      width="max-w-lg"
      footer={
        <>
          <div className="flex-1" />
          <Button variant="ghost" onClick={close}>
            {t('common.cancel')}
          </Button>
          <Button variant="primary" icon={FolderPlus} disabled={!folder || saving} onClick={() => void create()}>
            {t('studio.packDialog.create')}
          </Button>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (folder && !saving) void create();
        }}
      >
        <Field
          label={t('studio.packDialog.displayName')}
          hint={
            folder ? t('studio.packDialog.folderCreated', { folder }) : t('studio.packDialog.exampleHardcoreEndgame')
          }
        >
          <TextInput autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Hardcore Endgame" />
        </Field>
      </form>
    </Modal>
  );
}

export function PackInfoDialog({ folder }: { folder: string }) {
  const pack = usePack(folder);
  const close = useStudio((s) => s.closeDialog);
  const run = useStudio((s) => s.run);
  const [name, setName] = useState(pack?.name ?? '');
  const [description, setDescription] = useState(pack?.description ?? '');
  const [group, setGroup] = useState(pack?.group ?? '');
  const packs = useStudio((s) => s.overview?.packs);
  // Groupes déjà utilisés par les contenus du même type : proposés à la saisie.
  const groups = useMemo(
    () =>
      [...new Set((packs ?? []).filter((p) => p.type === pack?.type && p.group).map((p) => p.group!))].sort((a, b) =>
        a.localeCompare(b, 'fr'),
      ),
    [packs, pack?.type],
  );
  const [saving, setSaving] = useState(false);
  if (!pack) return null;

  async function save() {
    setSaving(true);
    if (
      await run(
        window.studio.updatePackInfo(folder, { name, description, group: group.trim() || null }),
        t('studio.packDialog.infoSaved'),
      )
    )
      close();
    setSaving(false);
  }

  return (
    <Modal
      title={t('studio.packDialog.modpackInfo')}
      subtitle={t('studio.packDialog.whatPlayersSeeApp')}
      onClose={close}
      footer={
        <>
          <div className="flex-1" />
          <Button variant="ghost" onClick={close}>
            {t('common.cancel')}
          </Button>
          <Button variant="primary" disabled={!name.trim() || saving} onClick={() => void save()}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        <div>
          <span className="mb-2 block text-xs font-semibold tracking-widest text-ink-400 uppercase">
            {t('studio.packDialog.coverImage')}
          </span>
          <div className="flex items-end gap-4">
            <Cover
              id={pack.id}
              name={name || pack.name}
              url={pack.coverUrl}
              className="aspect-[16/9] w-72 shrink-0 rounded-2xl ring-1 ring-tint/10"
            />
            <div className="flex flex-col gap-2">
              <Button size="sm" icon={ImagePlus} onClick={() => void run(window.studio.pickCover(folder))}>
                {t('studio.packDialog.chooseImage')}
              </Button>
              {pack.coverUrl && (
                <Button
                  size="sm"
                  variant="ghost"
                  icon={Trash2}
                  onClick={() => void run(window.studio.removeCover(folder))}
                >
                  {t('studio.packDialog.remove')}
                </Button>
              )}
            </div>
          </div>
          <p className="mt-2 text-xs text-ink-400">{t('studio.packDialog.pngJpgWebpIdeally')}</p>
        </div>
        <Field label={t('studio.packDialog.displayName')}>
          <TextInput value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label={t('studio.packDialog.shortDescription')} hint={t('studio.packDialog.oneTwoSentencesShown')}>
          <TextArea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t('studio.packDialog.hardSurvivalDungeonsTechnology')}
          />
        </Field>
        <Field label={t('studio.packDialog.group')} hint={t('studio.packDialog.putsContentSubfolderLeft')}>
          <TextInput
            value={group}
            onChange={(e) => setGroup(e.target.value)}
            list="studio-groups"
            maxLength={64}
            placeholder={t('studio.packDialog.noGroup')}
          />
          <datalist id="studio-groups">
            {groups.map((g) => (
              <option key={g} value={g} />
            ))}
          </datalist>
        </Field>
        <p className="text-xs text-ink-500">
          {t('studio.packDialog.id')} <span className="font-mono text-ink-300 select-text">{pack.id}</span>{' '}
          {t('studio.packDialog.usedGithubTagsRecognise')}
        </p>
      </div>
    </Modal>
  );
}

/**
 * Notes d'une version. `versions` : celles d'un groupe de versions d'un mod (une par jar), qui reçoivent toutes les
 * mêmes notes ; `version` est alors leur version de publication (`1.0.0`).
 */
export function NotesDialog({
  folder,
  version,
  versions,
}: {
  folder: string;
  version: number | string;
  versions?: string[];
}) {
  const pack = usePack(folder);
  const close = useStudio((s) => s.closeDialog);
  const run = useStudio((s) => s.run);
  const members = versions ? (pack?.contentVersions.filter((v) => versions.includes(v.version)) ?? []) : [];
  const current =
    typeof version === 'number'
      ? pack?.versions.find((v) => v.number === version)
      : versions
        ? members.find((v) => v.notes)
        : pack?.contentVersions.find((v) => v.version === version);
  const label = typeof version === 'number' ? `v${version}` : `version ${version}`;
  const differ = new Set(members.map((v) => v.notes)).size > 1;
  const [notes, setNotes] = useState(current?.notes ?? '');
  const [preview, setPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  if (!pack) return null;

  async function save() {
    setSaving(true);
    const saved = versions
      ? await run(
          (async () => {
            for (const member of versions) {
              const result = await window.studio.setNotes(folder, member, notes);
              if (!result.ok) return result;
            }
            return { ok: true as const };
          })(),
          t('studio.packDialog.notesSavedVersions', { count: versions.length }),
        )
      : await run(window.studio.setNotes(folder, version, notes), t('studio.packDialog.notesSaved'));
    if (saved) close();
    setSaving(false);
  }

  return (
    <Modal
      title={t('studio.packDialog.notes', { label })}
      subtitle={
        versions
          ? t('studio.packDialog.sameNotesVersionsSent', {
              name: pack.name,
              count: versions.length,
              value: differ ? t('studio.packDialog.theyHadDifferentNotes') : '',
            })
          : t('studio.packDialog.shownPlayersWhatS', { name: pack.name })
      }
      onClose={close}
      width="max-w-3xl"
      footer={
        <>
          <p className="flex-1 text-xs text-ink-400">{t('studio.packDialog.markdown')}</p>
          <Button variant="ghost" onClick={close}>
            {t('common.cancel')}
          </Button>
          <Button variant="primary" disabled={saving} onClick={() => void save()}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      <div className="mb-3 inline-flex rounded-xl bg-ink-950/60 p-1 ring-1 ring-inset ring-tint/[0.06]">
        {[
          { value: false, label: t('studio.packDialog.write'), icon: PencilLine },
          { value: true, label: t('studio.packDialog.preview'), icon: Eye },
        ].map((tab) => (
          <button
            key={tab.label}
            type="button"
            onClick={() => setPreview(tab.value)}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
              preview === tab.value ? 'bg-tint/10 text-ink-100' : 'text-ink-400 hover:text-ink-200'
            }`}
          >
            <tab.icon size={15} /> {tab.label}
          </button>
        ))}
      </div>
      {preview ? (
        <div className="min-h-72 rounded-xl bg-ink-950/40 px-5 py-4 ring-1 ring-inset ring-tint/[0.06]">
          <Notes markdown={notes} openLink={openLink} />
        </div>
      ) : (
        <TextArea
          autoFocus
          rows={14}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={t('studio.packDialog.notesPlaceholder')}
          className="font-mono text-[13px]"
        />
      )}
    </Modal>
  );
}

function InstanceRow({
  instance,
  selected,
  onSelect,
}: {
  instance: CurseForgeInstanceInfo;
  selected: boolean;
  onSelect: () => void;
}) {
  const meta = [
    instance.minecraftVersion && t('common.minecraftVersion', { minecraftVersion: instance.minecraftVersion }),
    formatLoader(instance.modLoader),
    instance.modCount !== null && t('common.mods', { count: instance.modCount }),
    instance.lastPlayed && t('studio.packDialog.played', { lastPlayed: formatRelative(instance.lastPlayed) }),
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left transition ${
        selected ? 'bg-grass-400/10 ring-1 ring-inset ring-grass-400/40' : 'hover:bg-tint/[0.05]'
      }`}
    >
      <span
        className={`flex size-4 shrink-0 items-center justify-center rounded-full ring-2 ${selected ? 'ring-grass-400' : 'ring-ink-500'}`}
      >
        {selected && <span className="size-2 rounded-full bg-grass-400" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium text-ink-100">{instance.name}</span>
        <span className="block truncate text-xs text-ink-400">{meta}</span>
      </span>
    </button>
  );
}

export function ImportDialog({ folder, profilePath }: { folder: string; profilePath?: string }) {
  const pack = usePack(folder);
  const close = useStudio((s) => s.closeDialog);
  const openDialog = useStudio((s) => s.openDialog);
  const pushToast = useStudio((s) => s.pushToast);
  const refresh = useStudio((s) => s.refresh);
  const [data, setData] = useState<{ dir: string; instances: CurseForgeInstanceInfo[] } | null>(null);
  const [selected, setSelected] = useState<string | null>(profilePath ?? null);
  const [includeSaves, setIncludeSaves] = useState(false);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<ZipProgress | null>(null);

  useEffect(() => {
    window.studio
      .listInstances()
      .then(setData)
      .catch((err: unknown) =>
        pushToast({ kind: 'error', title: t('studio.packDialog.instancesNotFound'), message: errorMessage(err) }),
      );
  }, [pushToast]);
  useEffect(() => window.studio.onZipProgress(setProgress), []);
  if (!pack) return null;

  async function start() {
    if (!selected) return;
    setRunning(true);
    setProgress(null);
    try {
      const result = await window.studio.zipInstance(folder, selected, includeSaves);
      if (result.ok) {
        pushToast({
          kind: 'success',
          title: t('studio.packDialog.created', { fileName: result.fileName }),
          message: t('studio.packDialog.addReleaseNotesThen'),
        });
        close();
      } else {
        pushToast({ kind: 'error', title: t('studio.packDialog.zipNotCreated'), message: result.error });
      }
    } catch (err) {
      pushToast({ kind: 'error', title: t('studio.packDialog.zipNotCreated'), message: errorMessage(err) });
    } finally {
      setRunning(false);
      void refresh();
    }
  }

  return (
    <Modal
      title={t('studio.packDialog.createVCurseforge', { nextVersion: pack.nextVersion })}
      subtitle={t('studio.packDialog.zipsInstanceStraightInto', { name: pack.name })}
      onClose={close}
      closable={!running}
      footer={
        running ? (
          <>
            <div className="flex-1">
              <div className="mb-1.5 flex justify-between text-xs text-ink-300 tabular-nums">
                <span>{t('studio.packDialog.compressing')}</span>
                {progress && progress.total > 0 && (
                  <span>
                    {formatBytes(progress.done)} / {formatBytes(progress.total)}
                  </span>
                )}
              </div>
              <ProgressBar ratio={progress && progress.total ? progress.done / progress.total : 0} />
            </div>
            <Button variant="ghost" onClick={() => void window.studio.cancelZip()}>
              {t('common.cancel')}
            </Button>
          </>
        ) : (
          <>
            <label className="flex flex-1 cursor-pointer items-center gap-2.5 text-sm text-ink-200">
              <input
                type="checkbox"
                checked={includeSaves}
                onChange={(e) => setIncludeSaves(e.target.checked)}
                className="size-4 accent-grass-400"
              />
              {t('studio.packDialog.includeWorldsSaves')}
            </label>
            <Button variant="ghost" onClick={close}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" icon={PackagePlus} disabled={!selected} onClick={() => void start()}>
              {t('studio.packDialog.createVZip', { folder: pack.folder, nextVersion: pack.nextVersion })}
            </Button>
          </>
        )
      }
    >
      {!data ? (
        <div className="flex items-center gap-3 py-6 text-ink-300">
          <Spinner /> {t('studio.packDialog.lookingCurseforgeInstances')}
        </div>
      ) : data.instances.length === 0 ? (
        <p className="py-4 text-sm text-ink-300">
          {t('studio.packDialog.noInstanceFound')}{' '}
          <span className="font-mono text-ink-200 select-text">{data.dir}</span>.
        </p>
      ) : (
        <>
          <p className="mb-3 text-xs text-ink-400">
            {t('studio.packDialog.instances')} <span className="font-mono select-text">{data.dir}</span>
          </p>
          <div className={`space-y-1 ${running ? 'pointer-events-none opacity-60' : ''}`}>
            {data.instances.map((instance) => (
              <InstanceRow
                key={instance.path}
                instance={instance}
                selected={selected === instance.path}
                onSelect={() => setSelected(instance.path)}
              />
            ))}
          </div>
        </>
      )}
      <p className="mt-4 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xs text-ink-400">
        {pack.settings.exclude.length > 0 ? (
          <>
            <span>{t('studio.packDialog.alsoExcludedModpackSettings')}</span>
            <span className="font-mono text-ink-300 select-text">{pack.settings.exclude.join(' · ')}</span>
          </>
        ) : (
          <span>{t('studio.packDialog.leaveOtherFilesOut')}</span>
        )}
        {!running && (
          <button
            type="button"
            onClick={() => openDialog({ kind: 'pack-settings', folder, tab: 'files' })}
            className="font-semibold text-grass-300 transition hover:text-grass-400"
          >
            {t('studio.packDialog.versionSettings')}
          </button>
        )}
      </p>
    </Modal>
  );
}

/** Crée un modpack depuis un profil CurseForge : son dossier, sa fiche, sa v1, et le lien vers le profil. */
export function FromProfileDialog({ profilePath, profileName }: { profilePath: string; profileName: string }) {
  const close = useStudio((s) => s.closeDialog);
  const pushToast = useStudio((s) => s.pushToast);
  const refresh = useStudio((s) => s.refresh);
  const select = useStudio((s) => s.select);
  const [name, setName] = useState(profileName.replace(/[~]/g, '').trim());
  const [includeSaves, setIncludeSaves] = useState(false);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<ZipProgress | null>(null);
  useEffect(() => window.studio.onZipProgress(setProgress), []);

  async function create() {
    setRunning(true);
    setProgress(null);
    try {
      const result = await window.studio.createPackFromProfile(name, profilePath, includeSaves);
      if (result.ok) {
        pushToast({
          kind: 'success',
          title: t('studio.packDialog.modpackCreated', { trim: name.trim() }),
          message: t('studio.packDialog.v1ReadyAddNotes'),
        });
        close();
        select({ kind: 'profile', path: profilePath });
      } else {
        pushToast({ kind: 'error', title: t('studio.packDialog.modpackNotCreated'), message: result.error });
      }
    } catch (err) {
      pushToast({ kind: 'error', title: t('studio.packDialog.modpackNotCreated'), message: errorMessage(err) });
    } finally {
      setRunning(false);
      void refresh();
    }
  }

  return (
    <Modal
      title={t('studio.packDialog.newModpackCurseforge')}
      subtitle={t('studio.packDialog.profileBecomesModpackSource', { profileName })}
      onClose={close}
      closable={!running}
      footer={
        running ? (
          <>
            <div className="flex-1">
              <div className="mb-1.5 flex justify-between text-xs text-ink-300 tabular-nums">
                <span>{t('studio.packDialog.compressing')}</span>
                {progress && progress.total > 0 && (
                  <span>
                    {formatBytes(progress.done)} / {formatBytes(progress.total)}
                  </span>
                )}
              </div>
              <ProgressBar ratio={progress && progress.total ? progress.done / progress.total : 0} />
            </div>
            <Button variant="ghost" onClick={() => void window.studio.cancelZip()}>
              {t('common.cancel')}
            </Button>
          </>
        ) : (
          <>
            <label className="flex flex-1 cursor-pointer items-center gap-2.5 text-sm text-ink-200">
              <input
                type="checkbox"
                checked={includeSaves}
                onChange={(e) => setIncludeSaves(e.target.checked)}
                className="size-4 accent-grass-400"
              />
              {t('studio.packDialog.includeWorldsSaves')}
            </label>
            <Button variant="ghost" onClick={close}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" icon={FolderPlus} disabled={!name.trim()} onClick={() => void create()}>
              {t('studio.packDialog.createModpackV1')}
            </Button>
          </>
        )
      }
    >
      <Field label={t('studio.packDialog.modpackName')} hint={t('studio.packDialog.shownPlayersPublishedId')}>
        <TextInput value={name} onChange={(e) => setName(e.target.value)} autoFocus disabled={running} />
      </Field>
    </Modal>
  );
}
