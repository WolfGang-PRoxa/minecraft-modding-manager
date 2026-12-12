// Publication d'un modpack sur CurseForge depuis sa carte : lien avec le projet, réglages (fichiers joints à l'export,
// GitHub ou non), versions déjà sur le projet et leur état, et mise en ligne d'une version.
import { useEffect, useMemo, useState } from 'react';
import { ExternalLink, Link2, SlidersHorizontal, Upload } from 'lucide-react';
import { CONTENT_KINDS } from '../../../shared/content';
import type { CurseForgeVersion, PackCurseForge, PackView, VersionView } from '../../../shared/studio';
import { Button, IconButton } from '../components/Button';
import { Toggle } from '../components/Toggle';
import { formatDate } from '../lib/format';
import { Field, Modal, Spinner, TextArea, TextInput } from './Modal';
import { TestsPill } from './ProfileTests';
import { runPublication, useRunningPublication } from './publications';
import { PublicationBusyNote } from './PublicationsTray';
import { openLink, useStudio } from './store';
import { t } from '../lib/i18n';

/** Chemin des pages de projet CurseForge de chaque type. */
const CF_PATHS: Record<string, string> = {
  modpack: 'modpacks',
  mod: 'mc-mods',
  resourcepack: 'texture-packs',
  shader: 'shaders',
  plugin: 'bukkit-plugins',
};

function usePack(folder: string) {
  return useStudio((s) => s.overview?.packs.find((p) => p.folder === folder) ?? null);
}

/** Versions du projet CurseForge lié (null tant qu'elles ne sont pas lues). */
export interface CurseForgeVersions {
  versions: CurseForgeVersion[] | null;
  error: string | null;
  /** Version du projet par numéro (la plus récente pour un numéro répété). */
  byNumber: Map<number, CurseForgeVersion>;
  /** Plus haut numéro sur CurseForge (0 sans version), null tant qu'il n'est pas connu. */
  highest: number | null;
}

/** Relues quand le lien ou les fichiers envoyés par l'application changent. */
export function useCurseForgeVersions(folder: string, curseforge: PackCurseForge | null): CurseForgeVersions {
  const [state, setState] = useState<{ versions: CurseForgeVersion[] | null; error: string | null }>({
    versions: null,
    error: null,
  });
  const key = curseforge ? JSON.stringify([curseforge.projectId, curseforge.files]) : '';
  useEffect(() => {
    setState({ versions: null, error: null });
    if (!key) return;
    let alive = true;
    void window.studio
      .curseForgeVersions(folder)
      .then(
        (r) => alive && setState(r.ok ? { versions: r.versions, error: null } : { versions: null, error: r.error }),
      );
    return () => {
      alive = false;
    };
  }, [folder, key]);
  return useMemo(() => {
    const byNumber = new Map<number, CurseForgeVersion>();
    for (const v of state.versions ?? []) if (v.number !== null && !byNumber.has(v.number)) byNumber.set(v.number, v);
    const highest = state.versions ? Math.max(0, ...byNumber.keys()) : null;
    return { ...state, byNumber, highest };
  }, [state]);
}

const STATUS_TONES = {
  live: 'bg-curseforge/15 text-curseforge ring-curseforge/30',
  review: 'bg-sky-400/15 text-sky-300 ring-sky-400/30',
  refused: 'bg-red-500/15 text-red-300 ring-red-400/30',
  neutral: 'bg-tint/[0.04] text-ink-300 ring-tint/10',
};

/** Pastille d'une version sur CurseForge, d'après son FileStatus. */
function statusPill(status: number): { tone: keyof typeof STATUS_TONES; label: string } {
  if (status === 4 || status === 10) return { tone: 'live', label: t('studio.curseforge.publishedCurseforge') };
  if (status === 0) return { tone: 'refused', label: t('studio.curseforge.notFoundCurseforge') };
  if (status === 7) return { tone: 'refused', label: t('studio.curseforge.deleted') };
  if ([2, 5, 6, 15].includes(status)) return { tone: 'refused', label: t('studio.curseforge.rejectedCurseforge') };
  if (status === 8) return { tone: 'neutral', label: t('studio.curseforge.archived') };
  if (status === 12) return { tone: 'neutral', label: t('studio.curseforge.deprecated') };
  return { tone: 'review', label: t('studio.curseforge.underModeration') };
}

function CurseForgeStatePill({ state }: { state: CurseForgeVersion }) {
  const { tone, label } = statusPill(state.status);
  return (
    <span
      title={t('studio.curseforge.curseforge2', {
        label: state.label,
        value: state.displayName ? ` (${state.displayName})` : '',
      })}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ring-1 ring-inset ${STATUS_TONES[tone]}`}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}

/** Sur la ligne d'une version : l'état sur CurseForge de la version de même numéro, ou le bouton pour l'y publier. */
export function CurseForgeVersionStatus({
  pack,
  version,
  curseforge,
}: {
  pack: PackView;
  version: VersionView;
  curseforge: CurseForgeVersions;
}) {
  const openDialog = useStudio((s) => s.openDialog);
  if (!pack.curseforge) return null;
  const state = curseforge.byNumber.get(version.number);
  if (state) return <CurseForgeStatePill state={state} />;
  if (curseforge.highest === null) {
    return pack.curseforge.files[String(version.number)] && !curseforge.error ? (
      <span className="text-xs text-ink-500">{t('studio.curseforge.curseforge')}</span>
    ) : null;
  }
  // Seule la dernière version se publie, et seulement au-delà de la plus haute du projet : une version plus ancienne
  // passerait après des versions déjà sur CurseForge.
  if (
    version.error ||
    !version.analysis ||
    version.number !== pack.versions[0]?.number ||
    version.number <= curseforge.highest
  )
    return null;
  return (
    <Button
      size="sm"
      variant="ghost"
      icon={Upload}
      className="text-curseforge"
      onClick={() => openDialog({ kind: 'curseforge-publish', folder: pack.folder, version: version.number })}
    >
      {t('studio.curseforge.publishCurseforge')}
    </Button>
  );
}

/** Sur la carte : où le modpack est publié, et les versions de son projet CurseForge. */
export function CurseForgeLine({ pack, curseforge }: { pack: PackView; curseforge: CurseForgeVersions }) {
  const openDialog = useStudio((s) => s.openDialog);
  const count = curseforge.versions?.length ?? 0;
  return (
    <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-300">
      <span className="size-1.5 shrink-0 rounded-full bg-curseforge" />
      {pack.curseforge ? (
        <>
          <span>
            {t('studio.curseforge.published')}{' '}
            <button
              type="button"
              className="font-semibold text-curseforge hover:underline"
              onClick={() => pack.curseforge?.url && openLink(pack.curseforge.url)}
            >
              CurseForge
            </button>
            {pack.github ? t('studio.curseforge.github') : t('studio.curseforge.only')}
          </span>
          {curseforge.versions ? (
            <button
              type="button"
              className="text-ink-400 hover:text-ink-100 hover:underline"
              onClick={() => openDialog({ kind: 'curseforge-versions', folder: pack.folder })}
            >
              ·{' '}
              {count
                ? `${t('common.versions', { count })}${curseforge.byNumber.size ? t('studio.curseforge.latestV', { highest: curseforge.highest ?? '' }) : ''}`
                : t('studio.curseforge.noVersionYet')}
            </button>
          ) : curseforge.error ? (
            <span className="text-ink-500" title={curseforge.error}>
              {t('studio.curseforge.versionsUnreadable')}
            </span>
          ) : (
            <span className="text-ink-500">{t('studio.curseforge.versions')}</span>
          )}
          <button
            type="button"
            className="text-xs font-semibold text-grass-300 hover:text-grass-400"
            onClick={() => openDialog({ kind: 'curseforge', folder: pack.folder })}
          >
            {t('studio.curseforge.settings')}
          </button>
        </>
      ) : (
        <>
          <span>{t('studio.curseforge.publishedGithub')}</span>
          <button
            type="button"
            className="text-xs font-semibold text-grass-300 hover:text-grass-400"
            onClick={() => openDialog({ kind: 'curseforge', folder: pack.folder })}
          >
            {t('studio.curseforge.alsoPublishCurseforge')}
          </button>
        </>
      )}
    </p>
  );
}

const RELEASE_TYPES: Record<number, string> = {
  get 1() {
    return t('studio.curseforge.release');
  },
  get 2() {
    return t('studio.curseforge.beta');
  },
  get 3() {
    return t('studio.curseforge.alpha');
  },
};

/** Toutes les versions du projet CurseForge : envoyées par l'application ou mises en ligne depuis le site. */
export function CurseForgeVersionsDialog({ folder }: { folder: string }) {
  const pack = usePack(folder);
  const close = useStudio((s) => s.closeDialog);
  const { versions, error } = useCurseForgeVersions(folder, pack?.curseforge ?? null);
  if (!pack) return null;
  const local = new Set(pack.versions.map((v) => v.number));

  return (
    <Modal
      title={t('studio.curseforge.versionsCurseforge')}
      subtitle={
        versions
          ? t('studio.curseforge.versionsOnProject', { count: versions.length, name: pack.name })
          : t('studio.curseforge.project', { name: pack.name })
      }
      onClose={close}
      width="max-w-3xl"
      footer={
        <>
          {pack.curseforge?.url && (
            <Button variant="ghost" icon={ExternalLink} onClick={() => openLink(pack.curseforge!.url!)}>
              {t('studio.curseforge.openProjectPage')}
            </Button>
          )}
          <div className="flex-1" />
          <Button variant="primary" onClick={close}>
            {t('common.close')}
          </Button>
        </>
      }
    >
      {error ? (
        <p className="text-sm text-red-300 select-text">{error}</p>
      ) : !versions ? (
        <p className="flex items-center gap-2 text-sm text-ink-300">
          <Spinner /> {t('studio.curseforge.readingCurseforge')}
        </p>
      ) : !versions.length ? (
        <p className="text-sm text-ink-400">{t('studio.curseforge.noVersionProjectYet')}</p>
      ) : (
        <ul className="divide-y divide-tint/[0.05]">
          {versions.map((v) => (
            <li key={v.fileId} className="flex items-center gap-4 py-3">
              <span className="w-14 shrink-0 font-mono text-sm font-semibold text-ink-100">
                {v.number === null ? '—' : `V${v.number}`}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-ink-100 select-text" title={v.displayName}>
                  {v.displayName || t('studio.curseforge.file', { fileId: v.fileId })}
                </p>
                <p className="mt-0.5 text-xs text-ink-400">
                  {[
                    v.date && formatDate(v.date),
                    RELEASE_TYPES[v.releaseType],
                    v.gameVersions.join(', '),
                    v.sentByApp && t('studio.curseforge.sentApplication'),
                    v.number !== null && local.has(v.number) && t('studio.curseforge.vFolder', { number: v.number }),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
              <CurseForgeStatePill state={v} />
              {v.url && (
                <IconButton
                  icon={ExternalLink}
                  size={16}
                  label={t('studio.curseforge.openCurseforge')}
                  onClick={() => openLink(v.url!)}
                />
              )}
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

/** Lien avec le projet CurseForge et réglages de publication. */
export function CurseForgeDialog({ folder }: { folder: string }) {
  const pack = usePack(folder);
  const close = useStudio((s) => s.closeDialog);
  const run = useStudio((s) => s.run);
  const pushToast = useStudio((s) => s.pushToast);
  const refresh = useStudio((s) => s.refresh);
  const [ref, setRef] = useState('');
  const [overrides, setOverrides] = useState((pack?.curseforge?.overrides ?? []).join('\n'));
  const [github, setGithub] = useState(pack?.github ?? true);
  const [busy, setBusy] = useState(false);
  if (!pack) return null;

  async function link() {
    setBusy(true);
    try {
      const result = await window.studio.linkCurseForge(folder, ref);
      if (!result.ok)
        return pushToast({ kind: 'error', title: t('studio.curseforge.couldNotLink'), message: result.error });
      setOverrides(result.overrides.join('\n'));
      pushToast({
        kind: 'success',
        title: t('studio.curseforge.linked', { name: result.name }),
        message: result.highestVersion
          ? t('studio.curseforge.latestPublishedVersionV', {
              highestVersion: result.highestVersion,
              value: Math.max(result.highestVersion, pack!.nextVersion - 1) + 1,
            })
          : undefined,
      });
      void refresh();
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    setBusy(true);
    const ok = await run(
      window.studio.updatePublishTargets(folder, {
        overrides: overrides
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
        github,
      }),
      t('studio.curseforge.publishingSettingsSaved'),
    );
    setBusy(false);
    if (ok) close();
  }

  return (
    <Modal
      title={t('studio.curseforge.publishingCurseforge')}
      subtitle={
        pack.curseforge
          ? t('studio.curseforge.linkedCurseforgeProject', { name: pack.name })
          : t('studio.curseforge.linkProjectCreatedCurseforge', { label: CONTENT_KINDS[pack.type].label })
      }
      onClose={close}
      closable={!busy}
      footer={
        pack.curseforge ? (
          <>
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() =>
                void run(
                  window.studio.updatePublishTargets(folder, { unlinkCurseForge: true }),
                  t('studio.curseforge.linkCurseforgeRemoved'),
                ).then((ok) => ok && close())
              }
            >
              {t('studio.curseforge.removeLink')}
            </Button>
            <div className="flex-1" />
            <Button variant="ghost" onClick={close}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" disabled={busy} onClick={() => void save()}>
              {t('common.save')}
            </Button>
          </>
        ) : undefined
      }
    >
      {!pack.curseforge ? (
        <div className="space-y-4">
          <Field
            label={t('studio.curseforge.curseforgeProject')}
            hint={
              pack.type !== 'modpack'
                ? t('studio.curseforge.addressPageCurseforgeCom2', { value: CF_PATHS[pack.type] })
                : t('studio.curseforge.addressPageCurseforgeCom')
            }
          >
            <TextInput
              value={ref}
              onChange={(e) => setRef(e.target.value)}
              placeholder={`https://www.curseforge.com/minecraft/${CF_PATHS[pack.type]}/…`}
              autoFocus
            />
          </Field>
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => openLink('https://authors.curseforge.com/')}>
              {t('studio.curseforge.createProjectCurseforge')}
            </Button>
            <Button variant="primary" icon={Link2} disabled={busy || !ref.trim()} onClick={() => void link()}>
              {busy ? t('studio.curseforge.searching') : t('studio.curseforge.link')}
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {pack.curseforge.url && (
            <Button size="sm" variant="ghost" icon={ExternalLink} onClick={() => openLink(pack.curseforge!.url!)}>
              {t('studio.curseforge.openProjectPage')}
            </Button>
          )}
          {pack.type === 'modpack' && (
            <Field label={t('studio.curseforge.filesAttachedExport')} hint={t('studio.curseforge.onePathPerLine')}>
              <TextArea
                rows={5}
                value={overrides}
                onChange={(e) => setOverrides(e.target.value)}
                className="font-mono text-[13px]"
              />
            </Field>
          )}
          <div className="flex items-center justify-between gap-6">
            <div>
              <div className="text-sm font-medium text-ink-100">{t('studio.curseforge.alsoPublishGithub')}</div>
              <div className="mt-0.5 text-xs text-ink-400">
                {t('studio.curseforge.disabledOnlyCurseforgeGithub')}
                {pack.type === 'modpack' ? t('studio.curseforge.applicationSPlayersNo') : ''}.
              </div>
            </div>
            <Toggle label={t('studio.curseforge.alsoPublishGithub')} checked={github} onChange={setGithub} />
          </div>
        </div>
      )}
    </Modal>
  );
}

/** Mise en ligne d'une version sur CurseForge, après confirmation. */
export function PublishCurseForgeDialog({ folder, version }: { folder: string; version: number }) {
  const pack = usePack(folder);
  const close = useStudio((s) => s.closeDialog);
  const pushToast = useStudio((s) => s.pushToast);
  const openDialog = useStudio((s) => s.openDialog);
  const [releaseType, setReleaseType] = useState<'release' | 'beta' | 'alpha'>('release');
  const busy = useRunningPublication();
  const view = pack?.versions.find((v) => v.number === version);
  if (!pack || !view) return null;

  function publish() {
    // La fenêtre se ferme : l'envoi continue en arrière-plan.
    close();
    void runPublication({
      target: 'curseforge',
      subject: `${pack!.name}, v${version}`,
      run: () => window.studio.publishCurseForge(folder, version, releaseType),
      onSuccess: () =>
        pushToast({
          kind: 'success',
          title: t('studio.curseforge.vSentCurseforge', { name: pack!.name, version }),
          message: t('studio.curseforge.willVisibleOnceAccepted'),
        }),
    });
  }

  return (
    <Modal
      title={t('studio.curseforge.publishVCurseforge', { version })}
      subtitle={t('studio.curseforge.exportedCurseforgeSFormat')}
      onClose={close}
      footer={
        <>
          <PublicationBusyNote busy={busy} />
          <Button variant="ghost" onClick={close}>
            {t('common.cancel')}
          </Button>
          <Button variant="primary" icon={Upload} disabled={!!busy} onClick={publish}>
            {t('studio.curseforge.publishCurseforge')}
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-sm">
        <p className="text-ink-300">
          {t('studio.curseforge.displayedName')}{' '}
          <span className="font-mono text-ink-100 select-text">{`${pack.name}_V${version}.zip`}</span>
        </p>
        <p className="text-ink-300">
          {t('studio.curseforge.attachedFiles')}{' '}
          <span className="font-mono text-ink-100">{pack.curseforge?.overrides.join(', ') || 'aucun'}</span>{' '}
          <button
            type="button"
            className="font-semibold text-grass-300 hover:text-grass-400"
            onClick={() => openDialog({ kind: 'curseforge', folder })}
          >
            <SlidersHorizontal size={13} className="mr-1 inline" />
            changer
          </button>
        </p>
        <div>
          <p className="mb-1.5 text-xs font-semibold tracking-widest text-ink-400 uppercase">
            {t('studio.curseforge.releaseNotes')}
          </p>
          {view.notes ? (
            <pre className="max-h-40 overflow-auto rounded-xl bg-ink-950/60 p-3 font-sans text-[13px] whitespace-pre-wrap text-ink-200 select-text">
              {view.notes}
            </pre>
          ) : (
            <p className="text-amber-glow">{t('studio.curseforge.noNotesYetVersion', { version })}</p>
          )}
        </div>
        <div>
          <p className="mb-1.5 flex items-center gap-3 text-xs font-semibold tracking-widest text-ink-400 uppercase">
            {t('studio.curseforge.tests')} <TestsPill tests={view.tests} showUntested />
          </p>
          {view.tests?.state === 'passed' ? (
            <p className="text-ink-300">{view.tests.summary}</p>
          ) : (
            <p className="text-amber-glow">
              {view.tests ? `${view.tests.summary} ` : t('studio.curseforge.versionHasNeverBeen')}
              {t('studio.curseforge.beforePublishingTestEverything')}
            </p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold tracking-widest text-ink-400 uppercase">
            {t('studio.curseforge.type')}
          </span>
          {(['release', 'beta', 'alpha'] as const).map((type) => (
            <label key={type} className="flex cursor-pointer items-center gap-1.5 text-ink-200">
              <input
                type="radio"
                name="release-type"
                checked={releaseType === type}
                onChange={() => setReleaseType(type)}
                className="accent-grass-400"
              />
              {type === 'release'
                ? t('studio.curseforge.release')
                : type === 'beta'
                  ? t('studio.curseforge.beta')
                  : t('studio.curseforge.alpha')}
            </label>
          ))}
        </div>
      </div>
    </Modal>
  );
}
