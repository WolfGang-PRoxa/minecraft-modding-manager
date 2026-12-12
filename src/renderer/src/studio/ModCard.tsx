// Un mod, un pack de ressources ou un shader dans le Studio : son dossier lié (où son projet dépose ses jars, ou le
// dossier du pack en cours de création), ses versions, et leur publication sur GitHub, CurseForge et Modrinth.
import { useEffect, useState, type ReactNode } from 'react';
import {
  Blocks,
  FileArchive,
  FolderOpen,
  FolderSync,
  Gamepad2,
  Hourglass,
  Image,
  Link2Off,
  NotebookPen,
  PackagePlus,
  Pencil,
  Server,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { CONTENT_KINDS, LOADER_LABELS, type ContentKind, type ContentLoader } from '../../../shared/content';
import type { AvailableModVersion, CurseForgeVersion, ContentVersionView, PackView } from '../../../shared/studio';
import { Button, IconButton } from '../components/Button';
import { Cover } from '../components/Cover';
import { formatBytes, formatDate } from '../lib/format';
import { compareVersions, groupByRelease, releaseVersion } from '../../../shared/releases';
import { CurseForgeLine, useCurseForgeVersions, type CurseForgeVersions } from './CurseForgePanel';
import { ModrinthLine, ModrinthVersionStatus, useModrinthVersions, type ModrinthVersions } from './ModrinthPanel';
import { HangarLine, HangarVersionStatus, useHangarVersions, type HangarVersions } from './HangarPanel';
import { Field, Modal, Spinner, TextInput } from './Modal';
import { DANGER_HOVER, Message, Pill, RemoteOnlyRow, Row, STATUS, VersionBadge } from './PackCard';
import { openPath, useStudio } from './store';
import { publishEach, runPublication, useRunningPublication } from './publications';
import { PublicationBusyNote } from './PublicationsTray';
import { t } from '../lib/i18n';

/** Chargeurs à afficher : Quilt charge les mods Fabric, il n'est cité que pour un mod qui le vise seul. */
function loadersLabel(loaders: ContentLoader[]): string {
  return loaders
    .filter((l) => !(l === 'quilt' && loaders.includes('fabric')))
    .map((l) => LOADER_LABELS[l])
    .join(', ');
}

const SIDES = {
  get client() {
    return t('studio.modCard.clientOnly');
  },
  get server() {
    return t('studio.modCard.serverOnly');
  },
  get both() {
    return t('studio.modCard.clientServer');
  },
};

/** Icône et mention de chaque type de contenu (sauf le modpack, qui a sa propre carte). */
export const KIND_UI: Partial<Record<ContentKind, { icon: LucideIcon; badge: string }>> = {
  mod: {
    icon: Blocks,
    get badge() {
      return t('content.badge.mod');
    },
  },
  resourcepack: {
    icon: Image,
    get badge() {
      return t('content.badge.resourcepack');
    },
  },
  shader: {
    icon: Sun,
    get badge() {
      return t('content.badge.shader');
    },
  },
  plugin: {
    icon: Server,
    get badge() {
      return t('content.badge.plugin');
    },
  },
};

/** Mod ou plugin : jars, version déclarée, dossier lié dont on importe les versions. */
const jarBased = (pack: PackView) => pack.type === 'mod' || pack.type === 'plugin';

/** Versions numérotées par le Studio (pack de ressources, shader) : « v3 ». */
const numbered = (pack: PackView) => CONTENT_KINDS[pack.type].versioning === 'number';
export const versionLabel = (pack: PackView, version: string) =>
  numbered(pack) ? `v${version}` : `version ${version}`;

function fileMeta(pack: PackView, file: ContentVersionView['files'][number]): string {
  return [
    formatBytes(file.size),
    file.minecraftVersions.length
      ? t('studio.modCard.minecraft', { join: file.minecraftVersions.join(', ') })
      : t('studio.modCard.minecraftVersionNotSpecified'),
    loadersLabel(file.loaders),
    pack.type === 'mod' && SIDES[file.side],
  ]
    .filter(Boolean)
    .join(' · ');
}

const CURSEFORGE_LIVE = 'bg-curseforge/15 text-curseforge ring-curseforge/30';
const CURSEFORGE_REVIEW = 'bg-sky-400/15 text-sky-300 ring-sky-400/30';

/** Pastille d'un groupe : `n/total` quand une partie seulement de ses versions est en ligne. */
const share = (sent: number, total: number) => (total > 1 && sent < total ? ` (${sent}/${total})` : '');

/**
 * État sur CurseForge d'une version, ou des versions d'un groupe (`1.0.0+26.3-fabric`, `1.0.0+1.21.5-forge`…) :
 * rapprochées des fichiers du projet, ou bouton pour mettre en ligne celles qui n'y sont pas.
 */
function ModCurseForgeStatus({
  pack,
  versions,
  latest,
  curseforge,
}: {
  pack: PackView;
  versions: ContentVersionView[];
  latest: boolean;
  curseforge: CurseForgeVersions;
}) {
  const openDialog = useStudio((s) => s.openDialog);
  if (!pack.curseforge) return null;
  const found = versions.map((version) => curseforge.versions?.find((v) => v.version === version.version));
  const sent = found.filter((v): v is CurseForgeVersion => !!v);
  const missing = versions.filter((_, i) => !found[i]);
  let pill: ReactNode = null;
  if (sent.length) {
    const pending = sent.filter((v) => v.status !== 4 && v.status !== 10);
    pill = (
      <Pill className={pending.length ? CURSEFORGE_REVIEW : CURSEFORGE_LIVE}>
        {pending.length
          ? t('studio.modCard.curseforge', { label: pending[0].label, share: share(pending.length, versions.length) })
          : t('studio.modCard.publishedCurseforge', { share: share(sent.length, versions.length) })}
      </Pill>
    );
  }
  if (!missing.length) return pill;
  if (!curseforge.versions)
    return (
      pill ??
      (versions.some((v) => v.curseforgeFileId) ? <span className="text-xs text-ink-500">CurseForge…</span> : null)
    );
  // Seule la version la plus récente se publie : une plus ancienne passerait après des versions déjà en ligne.
  if (!latest || pack.errors.length) return pill;
  return (
    <>
      {pill}
      <Button
        size="sm"
        variant="ghost"
        icon={Upload}
        className="text-curseforge"
        onClick={() =>
          openDialog({
            kind: 'mod-curseforge-publish',
            folder: pack.folder,
            version: missing[0].version,
            versions: missing.length > 1 ? missing.map((v) => v.version) : undefined,
          })
        }
      >
        {sent.length
          ? t('studio.modCard.publishOthersCurseForge', { count: missing.length })
          : t('studio.modCard.publishCurseforge')}
      </Button>
    </>
  );
}

/** Version de Minecraft la plus récente visée par les jars d'une version (« 0 » si aucune). */
const newestMinecraft = (version: ContentVersionView) =>
  version.files
    .flatMap((f) => f.minecraftVersions)
    .sort(compareVersions)
    .at(-1) ?? '0';

/** Ligne d'une version, ou d'un groupe de versions qui ne diffèrent que par ce qui suit « + » (une par jar). */
function ModVersionRow({
  pack,
  release,
  versions,
  latest,
  curseforge,
  modrinth,
  hangar,
}: {
  pack: PackView;
  /** Version de publication : celle de l'unique version, ou ce qui précède « + » pour un groupe. */
  release: string;
  versions: ContentVersionView[];
  latest: boolean;
  curseforge: CurseForgeVersions;
  modrinth: ModrinthVersions;
  hangar: HangarVersions;
}) {
  const openDialog = useStudio((s) => s.openDialog);
  const group = versions.length > 1;
  const single = versions[0];
  // Jars d'un groupe : de la version de Minecraft la plus récente à la plus ancienne, puis par nom.
  const listed = group
    ? [...versions].sort(
        (a, b) =>
          compareVersions(newestMinecraft(b), newestMinecraft(a)) ||
          a.files[0].fileName.localeCompare(b.files[0].fileName),
      )
    : versions;
  const withNotes = versions.filter((v) => v.notes).length;
  // Statuts GitHub du groupe, chacun une fois, avec leur nombre.
  const statuses = [...new Set(versions.map((v) => v.remote))].map((remote) => ({
    remote,
    count: versions.filter((v) => v.remote === remote).length,
  }));
  const changes = versions.flatMap((v) => (group ? v.changes.map((change) => `${v.version} : ${change}`) : v.changes));
  return (
    <Row
      badge={<VersionBadge>{numbered(pack) ? `v${single.version}` : release.split('-')[0]}</VersionBadge>}
      aside={
        <>
          <Button
            size="sm"
            variant="ghost"
            icon={NotebookPen}
            onClick={() =>
              openDialog({
                kind: 'notes',
                folder: pack.folder,
                version: group ? release : single.version,
                versions: group ? versions.map((v) => v.version) : undefined,
              })
            }
            className={withNotes === versions.length ? 'text-grass-300' : withNotes ? 'text-amber-glow' : ''}
            title={
              group && withNotes > 0 && withNotes < versions.length
                ? t('studio.modCard.notesVersions', { withNotes, count: versions.length })
                : undefined
            }
          >
            {withNotes ? t('studio.modCard.notes') : t('studio.modCard.addNotes')}
          </Button>
          {!group && (
            <IconButton
              icon={Trash2}
              size={16}
              label={t('studio.modCard.delete2', { versionLabel: versionLabel(pack, single.version) })}
              className={DANGER_HOVER}
              onClick={() =>
                openDialog({
                  kind: 'delete',
                  target: { type: 'mod-version', folder: pack.folder, version: single.version },
                })
              }
            />
          )}
        </>
      }
    >
      <p className="font-medium text-ink-100 select-text">
        {numbered(pack)
          ? single.files[0]?.fileName
          : t('studio.modCard.version2', { value: group ? release : single.version })}
        {group && (
          <span className="ml-2 text-xs font-normal text-ink-400">
            {t('studio.modCard.versionsJars', {
              count: versions.length,
              reduce: versions.reduce((n, v) => n + v.files.length, 0),
            })}
          </span>
        )}
      </p>
      {listed.map((version) => (
        <div key={version.version} className={group ? 'group/version flex items-start gap-1' : undefined}>
          <div className="min-w-0">
            {version.files.map((file) => (
              <p key={file.fileName} className="mt-0.5 text-xs text-ink-400">
                {!numbered(pack) && <span className="font-mono text-ink-300 select-text">{file.fileName} · </span>}
                {fileMeta(pack, file)} · {formatDate(version.modifiedAt)}
              </p>
            ))}
          </div>
          {group && (
            <IconButton
              icon={Trash2}
              size={13}
              label={t('studio.modCard.delete2', { versionLabel: versionLabel(pack, version.version) })}
              className={`size-5! shrink-0 opacity-0 transition group-hover/version:opacity-100 focus-visible:opacity-100 ${DANGER_HOVER}`}
              onClick={() =>
                openDialog({
                  kind: 'delete',
                  target: { type: 'mod-version', folder: pack.folder, version: version.version },
                })
              }
            />
          )}
        </div>
      ))}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {pack.github &&
          statuses.map(({ remote, count }) => (
            <Pill key={remote} className={STATUS[remote].className} title={changes.join('\n') || undefined}>
              {STATUS[remote].label}
              {share(count, versions.length)}
            </Pill>
          ))}
        <ModCurseForgeStatus pack={pack} versions={versions} latest={latest} curseforge={curseforge} />
        <ModrinthVersionStatus pack={pack} versions={versions} latest={latest} modrinth={modrinth} />
        <HangarVersionStatus pack={pack} versions={versions} latest={latest} hangar={hangar} />
      </div>
      {versions.some((v) => v.remote === 'update') &&
        changes.map((change) => (
          <p key={change} className="mt-1 text-xs text-amber-glow/80">
            ↻ {change}
          </p>
        ))}
    </Row>
  );
}

/** Où le contenu prend ses versions : le dossier où le projet d'un mod dépose ses jars, ou celui d'un pack. */
function SourceLine({ pack, available }: { pack: PackView; available: AvailableModVersion[] | null }) {
  const openDialog = useStudio((s) => s.openDialog);
  const run = useStudio((s) => s.run);
  const mod = jarBased(pack);
  return (
    <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-300">
      <FolderSync size={14} className="shrink-0 text-ink-400" />
      {pack.source ? (
        <>
          <span>{mod ? t('studio.modCard.versionsTaken') : t('studio.modCard.packBeingMade')}</span>
          <button
            type="button"
            className="max-w-full truncate font-mono text-xs text-ink-200 hover:underline"
            onClick={() => openPath(pack.source!)}
            title={t('studio.modCard.openExplorer')}
          >
            {pack.source}
          </button>
          {available && available.length > 0 && (
            <button
              type="button"
              className="text-xs font-semibold text-grass-300 hover:text-grass-400"
              onClick={() => openDialog({ kind: 'mod-import', folder: pack.folder })}
            >
              {available.length > 1
                ? t('studio.modCard.versionsImport', { count: available.length })
                : t('studio.modCard.versionImport', { version: available[0].version })}
            </button>
          )}
          <button
            type="button"
            className="text-xs font-semibold text-ink-400 hover:text-ink-100"
            onClick={() => void run(window.studio.linkModSource(pack.folder, 'pick'))}
          >
            {t('studio.modCard.change')}
          </button>
          <IconButton
            icon={Link2Off}
            size={14}
            label={t('studio.modCard.removeLink')}
            className="size-7!"
            onClick={() => void run(window.studio.linkModSource(pack.folder, null), t('studio.modCard.linkRemoved'))}
          />
        </>
      ) : (
        <>
          <span>
            {t('studio.modCard.noLinkedFolderDrop')} {mod ? 'jars' : 'zips'} {t('studio.modCard.intoFolder')}
          </span>
          <button
            type="button"
            className="text-xs font-semibold text-grass-300 hover:text-grass-400"
            onClick={() => void run(window.studio.linkModSource(pack.folder, 'pick'), t('studio.modCard.folderLinked'))}
          >
            {mod ? t('studio.modCard.linkProjectFolder') : t('studio.modCard.linkPackFolder')}
          </button>
        </>
      )}
    </p>
  );
}

/** Versions du dossier lié pas encore importées, relues quand le mod change. */
function useAvailableVersions(pack: PackView): AvailableModVersion[] | null {
  const [available, setAvailable] = useState<AvailableModVersion[] | null>(null);
  const key = JSON.stringify([pack.source, pack.contentVersions.map((v) => v.version)]);
  useEffect(() => {
    setAvailable(null);
    if (!pack.source || !jarBased(pack)) return;
    let alive = true;
    void window.studio.availableModVersions(pack.folder).then((r) => alive && setAvailable(r.ok ? r.versions : []));
    return () => {
      alive = false;
    };
  }, [pack.folder, key]);
  return available;
}

/** Pack de ressources ou shader : versions de Minecraft visées, lues dans le zip ou données à la main. */
function MinecraftLine({ pack }: { pack: PackView }) {
  const openDialog = useStudio((s) => s.openDialog);
  const fromZip = pack.contentVersions[0]?.files[0]?.minecraftVersions ?? [];
  const shown = pack.minecraftVersions.length ? pack.minecraftVersions : fromZip;
  return (
    <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-300">
      <Gamepad2 size={14} className="shrink-0 text-ink-400" />
      {shown.length ? (
        <span>
          {t('studio.modCard.minecraft', { join: shown.join(', ') })}
          <span className="text-ink-500">
            {pack.minecraftVersions.length
              ? t('studio.modCard.enteredHand')
              : pack.type === 'plugin'
                ? t('studio.modCard.apiVersionOldestTargeted')
                : t('studio.modCard.packMcmeta')}
          </span>
        </span>
      ) : (
        <span className="text-amber-glow">{t('studio.modCard.minecraftVersionsSpecifyPublishing')}</span>
      )}
      <button
        type="button"
        className="text-xs font-semibold text-grass-300 hover:text-grass-400"
        onClick={() => openDialog({ kind: 'minecraft-versions', folder: pack.folder })}
      >
        {t('studio.modCard.change')}
      </button>
    </p>
  );
}

export function ModCard({ pack, index }: { pack: PackView; index: number }) {
  const openDialog = useStudio((s) => s.openDialog);
  const run = useStudio((s) => s.run);
  const kind = KIND_UI[pack.type] ?? KIND_UI.mod!;
  const label = CONTENT_KINDS[pack.type].label;
  const curseforge = useCurseForgeVersions(pack.folder, pack.curseforge);
  const modrinth = useModrinthVersions(pack.folder, pack.modrinth);
  const hangar = useHangarVersions(pack.folder, pack.hangar);
  const available = useAvailableVersions(pack);
  const empty = !pack.contentVersions.length && !pack.remoteOnly.length && !pack.pending.length;

  return (
    <section
      className="animate-rise relative overflow-hidden rounded-3xl bg-ink-850 ring-1 ring-tint/[0.06]"
      style={{ animationDelay: `${Math.min(index, 6) * 50}ms` }}
    >
      <div className="flex gap-6 p-6">
        <button
          type="button"
          onClick={() => openDialog({ kind: 'pack-info', folder: pack.folder })}
          className="group relative aspect-square w-32 shrink-0 overflow-hidden rounded-2xl ring-1 ring-tint/10"
          title={t('studio.modCard.changeImage')}
        >
          <Cover id={pack.id} name={pack.name} url={pack.coverUrl} className="absolute inset-0" />
          <span className="absolute inset-0 flex items-center justify-center bg-ink-950/60 text-sm font-semibold text-ink-100 opacity-0 transition group-hover:opacity-100">
            <Pencil size={16} className="mr-2" /> {t('studio.modCard.image')}
          </span>
        </button>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink-100">{pack.name}</h2>
            <span className="inline-flex items-center gap-1 rounded-md bg-tint/[0.06] px-1.5 py-0.5 text-[11px] font-bold tracking-wide text-ink-300 uppercase">
              <kind.icon size={11} /> {kind.badge}
            </span>
            <span className="font-mono text-xs text-ink-500 select-text" title={t('studio.modCard.idPublishedGithub')}>
              {pack.id}
            </span>
          </div>
          {pack.description ? (
            <p className="mt-1.5 line-clamp-2 text-sm text-ink-300">{pack.description}</p>
          ) : (
            <p className="mt-1.5 text-sm text-ink-500 italic">{t('studio.modCard.noDescriptionYet')}</p>
          )}
          <SourceLine pack={pack} available={available} />
          {pack.type !== 'mod' && <MinecraftLine pack={pack} />}
          {pack.type !== 'plugin' && <CurseForgeLine pack={pack} curseforge={curseforge} />}
          <ModrinthLine pack={pack} modrinth={modrinth} />
          {pack.type === 'plugin' && <HangarLine pack={pack} hangar={hangar} />}
          <div className="mt-auto flex flex-wrap gap-2 pt-4">
            <Button size="sm" icon={Pencil} onClick={() => openDialog({ kind: 'pack-info', folder: pack.folder })}>
              {t('studio.modCard.infoImage')}
            </Button>
            {pack.source && jarBased(pack) && (
              <Button
                size="sm"
                icon={PackagePlus}
                disabled={!available?.length}
                onClick={() => openDialog({ kind: 'mod-import', folder: pack.folder })}
              >
                {t('studio.modCard.importVersions')}
              </Button>
            )}
            {pack.source && !jarBased(pack) && (
              <Button
                size="sm"
                icon={PackagePlus}
                onClick={() =>
                  void run(
                    window.studio.zipContentVersion(pack.folder),
                    t('studio.modCard.vCreatedPackFolder', { nextVersion: pack.nextVersion }),
                  )
                }
              >
                {t('studio.modCard.createVFolder', { nextVersion: pack.nextVersion })}
              </Button>
            )}
            <Button size="sm" variant="ghost" icon={FolderOpen} onClick={() => openPath(pack.dir)}>
              {t('common.openFolder')}
            </Button>
            <IconButton
              icon={Trash2}
              size={16}
              label={t('studio.modCard.delete', { label })}
              className={`ml-auto ${DANGER_HOVER}`}
              onClick={() => openDialog({ kind: 'delete', target: { type: 'pack', folder: pack.folder } })}
            />
          </div>
        </div>
      </div>

      {pack.errors.length > 0 && (
        <div className="mx-6 mb-4 rounded-xl bg-red-500/10 px-4 py-3 ring-1 ring-inset ring-red-400/25">
          <p className="text-sm font-semibold text-red-300">{t('studio.modCard.wonTPublishedUntil', { label })}</p>
          {pack.errors.map((error) => (
            <p key={error} className="mt-1 text-sm text-ink-200 select-text">
              {error}
            </p>
          ))}
        </div>
      )}

      <div className="border-t border-tint/[0.05] px-2 py-2">
        {pack.pending.map((zip, i) => (
          <Row
            key={zip.fileName}
            badge={<VersionBadge tone="muted">{zip.error ? '—' : `v${pack.nextVersion + i}`}</VersionBadge>}
            aside={
              zip.error ? (
                <Pill className={STATUS.blocked.className}>{t('studio.modCard.rejected')}</Pill>
              ) : (
                <Pill className="bg-tint/[0.06] text-ink-200 ring-tint/10" icon={Hourglass}>
                  {t('studio.modCard.organize')}
                </Pill>
              )
            }
          >
            <p className="font-medium break-all text-ink-200 select-text">{zip.fileName}</p>
            <p className="mt-0.5 text-xs text-ink-400">
              {formatBytes(zip.size)} · {formatDate(zip.modifiedAt)}
            </p>
            {zip.error && <Message tone="error">{zip.error}</Message>}
          </Row>
        ))}
        {groupByRelease(pack.contentVersions).map((group, i) => (
          <ModVersionRow
            key={group.version}
            pack={pack}
            release={group.version}
            versions={group.members}
            latest={i === 0}
            curseforge={curseforge}
            modrinth={modrinth}
            hangar={hangar}
          />
        ))}
        {pack.remoteOnly.map((version) => (
          <RemoteOnlyRow key={version.tag} pack={pack} version={version} />
        ))}
        {pack.badJars.map((jar) => (
          <Row key={jar.fileName} badge={<VersionBadge tone="muted">—</VersionBadge>}>
            <p className="font-medium break-all text-ink-200 select-text">{jar.fileName}</p>
            <Message tone="error">{jar.error}</Message>
          </Row>
        ))}
        {empty && !pack.badJars.length && (
          <div className="flex items-center gap-4 px-4 py-5 text-sm text-ink-400">
            <FileArchive size={22} className="shrink-0 text-ink-500" />
            <span>
              {jarBased(pack) ? t('studio.modCard.noVersionYetImport') : t('studio.modCard.noVersionYetCreate')}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}

function usePack(folder: string) {
  return useStudio((s) => s.overview?.packs.find((p) => p.folder === folder) ?? null);
}

/** Choix des versions du dossier lié à copier dans le Studio. */
export function ModImportDialog({ folder }: { folder: string }) {
  const pack = usePack(folder);
  const close = useStudio((s) => s.closeDialog);
  const pushToast = useStudio((s) => s.pushToast);
  const refresh = useStudio((s) => s.refresh);
  const [available, setAvailable] = useState<AvailableModVersion[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [chosen, setChosen] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void window.studio.availableModVersions(folder).then((r) => {
      if (!r.ok) return setError(r.error);
      setAvailable(r.versions);
      setChosen(new Set(r.versions.slice(0, 1).map((v) => v.version)));
    });
  }, [folder]);
  if (!pack) return null;

  const toggle = (version: string) => {
    const next = new Set(chosen);
    if (next.has(version)) next.delete(version);
    else next.add(version);
    setChosen(next);
  };

  async function importVersions() {
    setBusy(true);
    try {
      const result = await window.studio.importModVersions(folder, [...chosen]);
      if (!result.ok)
        return pushToast({ kind: 'error', title: t('studio.modCard.importFailed'), message: result.error });
      pushToast({
        kind: 'success',
        title:
          result.imported.length > 1
            ? t('studio.modCard.versionsImported', { count: result.imported.length })
            : t('studio.modCard.versionImported', { value: result.imported[0] }),
        message: t('studio.modCard.theyWillGoGithub'),
      });
      close();
    } finally {
      setBusy(false);
      void refresh();
    }
  }

  return (
    <Modal
      title={t('studio.modCard.importVersions')}
      subtitle={t('studio.modCard.jarsCopiedIntoMod', { value: pack.source ?? t('studio.modCard.linkedFolder') })}
      onClose={close}
      closable={!busy}
      footer={
        <>
          <div className="flex-1" />
          <Button variant="ghost" disabled={busy} onClick={close}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="primary"
            icon={PackagePlus}
            disabled={busy || !chosen.size}
            onClick={() => void importVersions()}
          >
            {chosen.size > 1
              ? t('studio.modCard.importCount', { count: chosen.size })
              : t('studio.modCard.importTheVersion')}
          </Button>
        </>
      }
    >
      {error ? (
        <p className="text-sm text-red-300 select-text">{error}</p>
      ) : !available ? (
        <p className="flex items-center gap-2 text-sm text-ink-300">
          <Spinner /> {t('studio.modCard.readingLinkedFolder')}
        </p>
      ) : !available.length ? (
        <p className="text-sm text-ink-400">{t('studio.modCard.allVersionsLinkedFolder')}</p>
      ) : (
        <ul className="divide-y divide-tint/[0.05]">
          {available.map((v) => (
            <li key={v.version}>
              <label className="flex cursor-pointer items-start gap-3 py-3">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={chosen.has(v.version)}
                  onChange={() => toggle(v.version)}
                />
                <span className="min-w-0">
                  <span className="block font-medium text-ink-100">
                    {t('common.versionNumber', { version: v.version })}
                  </span>
                  {v.files.map((f) => (
                    <span key={f.fileName} className="block text-xs text-ink-400">
                      <span className="font-mono">{f.fileName}</span>{' '}
                      {t('studio.modCard.minecraft2', {
                        value: f.minecraftVersions.join(', ') || '?',
                        loadersLabel: loadersLabel(f.loaders),
                      })}
                    </span>
                  ))}
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

/**
 * Mise en ligne d'une version du mod sur CurseForge, après confirmation. `versions` : celles d'un groupe pas encore
 * envoyées, qui partent l'une après l'autre ; `version` est alors l'une d'elles.
 */
export function PublishModCurseForgeDialog({
  folder,
  version,
  versions,
}: {
  folder: string;
  version: string;
  versions?: string[];
}) {
  const pack = usePack(folder);
  const close = useStudio((s) => s.closeDialog);
  const pushToast = useStudio((s) => s.pushToast);
  const [releaseType, setReleaseType] = useState<'release' | 'beta' | 'alpha'>('release');
  const busy = useRunningPublication();
  const wanted = versions ?? [version];
  const views = pack?.contentVersions.filter((v) => wanted.includes(v.version)) ?? [];
  if (!pack || views.length !== wanted.length) return null;
  const group = views.length > 1;
  const label = group
    ? t('studio.modCard.versions2', { versionLabel: versionLabel(pack, releaseVersion(version)), count: views.length })
    : versionLabel(pack, version);
  const dependencies = [...new Set(views.flatMap((v) => v.files.flatMap((f) => f.dependencies)))];
  const notes = [...new Set(views.map((v) => v.notes))];

  function publish() {
    // La fenêtre se ferme : l'envoi continue en arrière-plan.
    close();
    void runPublication({
      target: 'curseforge',
      subject: `${pack!.name}, ${label}`,
      run: () => publishEach(wanted, (v) => window.studio.publishModCurseForge(folder, v, releaseType)),
      onSuccess: (result) =>
        pushToast({
          kind: 'success',
          title: t(group ? 'studio.modCard.sentCurseForgeMany' : 'studio.modCard.sentCurseForgeOne', {
            name: pack!.name,
            label,
          }),
          message: result.unknownDependencies.length
            ? `${t(group ? 'studio.modCard.visibleAfterModerationMany' : 'studio.modCard.visibleAfterModerationOne')} ${t('studio.modCard.unknownDependencies', { list: result.unknownDependencies.join(', ') })}`
            : t(group ? 'studio.modCard.visibleAfterModerationMany' : 'studio.modCard.visibleAfterModerationOne'),
          sticky: result.unknownDependencies.length > 0,
        }),
    });
  }

  return (
    <Modal
      title={t('studio.modCard.publishCurseforge2', { label })}
      subtitle={t('studio.modCard.eachFileSentMod', { value: group ? t('studio.modCard.oneVersionAfterAnother') : '' })}
      onClose={close}
      footer={
        <>
          <PublicationBusyNote busy={busy} />
          <Button variant="ghost" onClick={close}>
            {t('common.cancel')}
          </Button>
          <Button variant="primary" icon={Upload} disabled={!!busy} onClick={publish}>
            {t('studio.modCard.publishCurseforge')}
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-sm">
        <div className={group ? 'max-h-64 space-y-2 overflow-auto' : 'space-y-4'}>
          {views.flatMap((view) =>
            view.files.map((file) => (
              <div
                key={file.fileName}
                className={`rounded-xl bg-ink-950/50 ring-1 ring-inset ring-tint/[0.06] ${group ? 'px-3 py-2' : 'px-4 py-3'}`}
              >
                <p className="text-ink-300">
                  {t('studio.modCard.displayName')}{' '}
                  <span className="font-mono text-ink-100 select-text">
                    {numbered(pack) ? `${pack.name} v${view.version}` : file.fileName.replace(/\.jar$/i, '')}
                  </span>
                </p>
                <p className="mt-1 text-xs text-ink-400">{fileMeta(pack, file)}</p>
              </div>
            )),
          )}
        </div>
        <p className="text-ink-300">
          {t('studio.modCard.requiredDependencies')}{' '}
          <span className="text-ink-100">{dependencies.length ? dependencies.join(', ') : 'aucune'}</span>
          {dependencies.length > 0 && (
            <span className="text-ink-400"> {t('studio.modCard.linkedTheirCurseforgeProject')}</span>
          )}
        </p>
        <PublishNotes notes={notes} version={group ? releaseVersion(version) : version} />
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold tracking-widest text-ink-400 uppercase">
            {t('studio.modCard.type')}
          </span>
          {(['release', 'beta', 'alpha'] as const).map((type) => (
            <label key={type} className="flex cursor-pointer items-center gap-1.5 text-ink-200">
              <input
                type="radio"
                name="mod-release-type"
                checked={releaseType === type}
                onChange={() => setReleaseType(type)}
              />
              {type === 'release'
                ? t('studio.modCard.release')
                : type === 'beta'
                  ? t('studio.modCard.beta')
                  : t('studio.modCard.alpha')}
            </label>
          ))}
        </div>
        {!group && (
          <p className="text-xs text-ink-500">
            {t('studio.modCard.modified', { modifiedAt: formatDate(views[0].modifiedAt) })}
          </p>
        )}
      </div>
    </Modal>
  );
}

/** Notes envoyées avec une version, ou avec celles d'un groupe (`notes` : leurs notes, chacune une fois). */
export function PublishNotes({ notes, version }: { notes: string[]; version: string }) {
  const shown = notes.find(Boolean) ?? '';
  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold tracking-widest text-ink-400 uppercase">
        {t('studio.modCard.releaseNotes')}
      </p>
      {shown ? (
        <pre className="max-h-40 overflow-auto rounded-xl bg-ink-950/60 p-3 font-sans text-[13px] whitespace-pre-wrap text-ink-200 select-text">
          {shown}
        </pre>
      ) : (
        <p className="text-amber-glow">{t('studio.modCard.noNotesYetVersion', { version })}</p>
      )}
      {notes.length > 1 && <p className="mt-1.5 text-xs text-amber-glow">{t('studio.modCard.theseVersionsDonT')}</p>}
    </div>
  );
}

/** Versions de Minecraft d'un pack de ressources ou d'un shader, données à la main. */
export function MinecraftVersionsDialog({ folder }: { folder: string }) {
  const pack = usePack(folder);
  const close = useStudio((s) => s.closeDialog);
  const pushToast = useStudio((s) => s.pushToast);
  const refresh = useStudio((s) => s.refresh);
  const [text, setText] = useState((pack?.minecraftVersions ?? []).join(', '));
  const [busy, setBusy] = useState(false);
  if (!pack) return null;
  const fromZip = pack.contentVersions[0]?.files[0]?.minecraftVersions ?? [];

  async function save(versions: string[]) {
    setBusy(true);
    try {
      const result = await window.studio.setMinecraftVersions(folder, versions);
      if (!result.ok)
        return pushToast({ kind: 'error', title: t('studio.modCard.couldNotSave'), message: result.error });
      pushToast({
        kind: 'success',
        title: result.versions.length
          ? t('studio.modCard.minecraft', { join: result.versions.join(', ') })
          : t('studio.modCard.versionsReadZip'),
      });
      close();
    } finally {
      setBusy(false);
      void refresh();
    }
  }

  return (
    <Modal
      title={t('studio.modCard.minecraftVersions')}
      subtitle={t('studio.modCard.sentCurseforgeModrinthDescribed', { name: pack.name })}
      onClose={close}
      closable={!busy}
      footer={
        <>
          {pack.minecraftVersions.length > 0 && pack.type === 'resourcepack' && (
            <Button variant="ghost" disabled={busy} onClick={() => void save([])}>
              {t('studio.modCard.useOnesZip')}
            </Button>
          )}
          <div className="flex-1" />
          <Button variant="ghost" disabled={busy} onClick={close}>
            {t('common.cancel')}
          </Button>
          <Button variant="primary" disabled={busy} onClick={() => void save(text.split(/[\s,;]+/).filter(Boolean))}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      <Field
        label={t('studio.modCard.versions')}
        hint={
          pack.type === 'shader'
            ? t('studio.modCard.shaderDoesnTSay')
            : pack.type === 'plugin'
              ? t('studio.modCard.apiVersionOnlyGives', {
                  value: fromZip.join(', ') || t('studio.modCard.missingValue'),
                })
              : t('studio.modCard.readPackMcmetaOnly', {
                  value: fromZip.join(', ') || t('studio.modCard.noneRecognised'),
                })
        }
      >
        <TextInput value={text} onChange={(e) => setText(e.target.value)} placeholder="26.3" autoFocus />
      </Field>
    </Modal>
  );
}

/** Créer un mod (depuis le dossier de ses jars), un pack de ressources ou un shader (depuis son dossier ou un zip). */
export function NewContentDialog() {
  const close = useStudio((s) => s.closeDialog);
  const pushToast = useStudio((s) => s.pushToast);
  const refresh = useStudio((s) => s.refresh);
  const select = useStudio((s) => s.select);
  const [busy, setBusy] = useState(false);

  async function create(
    run: () => Promise<{ ok: true; folder: string | null } | { ok: false; error: string }>,
    what: string,
  ) {
    setBusy(true);
    try {
      const result = await run();
      if (!result.ok)
        return pushToast({ kind: 'error', title: t('studio.modCard.couldNotCreate'), message: result.error });
      if (!result.folder) return;
      await refresh();
      select({ kind: 'pack', folder: result.folder });
      pushToast({ kind: 'success', title: t('studio.modCard.created', { what }) });
      close();
    } finally {
      setBusy(false);
    }
  }

  const choices: Array<{ kind: ContentKind; text: string; actions: Array<{ label: string; run: () => void }> }> = [
    {
      kind: 'mod',
      text: t('studio.modCard.folderWhereProjectDrops'),
      actions: [
        {
          label: t('studio.modCard.chooseJarsFolder'),
          run: () => void create(() => window.studio.createModFromSource(), t('content.badge.mod')),
        },
      ],
    },
    {
      kind: 'resourcepack',
      text: t('studio.modCard.folderPackBeingMade'),
      actions: [
        {
          label: t('studio.modCard.chooseFolder'),
          run: () =>
            void create(
              () => window.studio.createPackContent('resourcepack', 'folder'),
              t('content.badge.resourcepack'),
            ),
        },
        {
          label: t('studio.modCard.chooseZip'),
          run: () =>
            void create(() => window.studio.createPackContent('resourcepack', 'zip'), t('content.badge.resourcepack')),
        },
      ],
    },
    {
      kind: 'shader',
      text: t('studio.modCard.folderShaderBeingMade'),
      actions: [
        {
          label: t('studio.modCard.chooseFolder'),
          run: () => void create(() => window.studio.createPackContent('shader', 'folder'), t('content.badge.shader')),
        },
        {
          label: t('studio.modCard.chooseZip'),
          run: () => void create(() => window.studio.createPackContent('shader', 'zip'), t('content.badge.shader')),
        },
      ],
    },
    {
      kind: 'plugin',
      text: t('studio.modCard.serverPluginPaperSpigot'),
      actions: [
        {
          label: t('studio.modCard.chooseJarsFolder'),
          run: () => void create(() => window.studio.createModFromSource('plugin'), t('content.badge.plugin')),
        },
      ],
    },
  ];

  return (
    <Modal
      title={t('studio.modCard.newContent')}
      subtitle={t('studio.modCard.willHaveFolderContents')}
      onClose={close}
      closable={!busy}
      width="max-w-3xl"
    >
      <div className="space-y-3">
        {choices.map(({ kind, text, actions }) => {
          const ui = KIND_UI[kind]!;
          return (
            <div
              key={kind}
              className="flex items-start gap-4 rounded-2xl bg-ink-800/50 p-4 ring-1 ring-inset ring-tint/[0.06]"
            >
              <ui.icon size={22} className="mt-0.5 shrink-0 text-grass-300" />
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg font-bold text-ink-100">{ui.badge}</p>
                <p className="mt-0.5 text-sm text-ink-300">{text}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {actions.map((action) => (
                    <Button key={action.label} size="sm" disabled={busy} onClick={action.run}>
                      {action.label}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}
