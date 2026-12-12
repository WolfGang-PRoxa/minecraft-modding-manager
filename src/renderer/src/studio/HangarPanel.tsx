// Publication d'un plugin sur Hangar (hangar.papermc.io) depuis sa carte : lien avec le projet, versions, mise en ligne.
import { useEffect, useState } from 'react';
import { ExternalLink, Link2, Upload } from 'lucide-react';
import type { ContentVersionView, HangarVersionView, PackHangar, PackView } from '../../../shared/studio';
import { Button } from '../components/Button';
import { Field, Modal, TextInput } from './Modal';
import { Pill } from './PackCard';
import { openLink, useStudio } from './store';
import { runPublication, useRunningPublication } from './publications';
import { PublicationBusyNote } from './PublicationsTray';
import { t } from '../lib/i18n';

export interface HangarVersions {
  versions: HangarVersionView[] | null;
  error: string | null;
}

export function useHangarVersions(folder: string, hangar: PackHangar | null): HangarVersions {
  const [state, setState] = useState<HangarVersions>({ versions: null, error: null });
  const key = hangar ? JSON.stringify([hangar.slug, hangar.versions]) : '';
  useEffect(() => {
    setState({ versions: null, error: null });
    if (!key) return;
    let alive = true;
    void window.studio
      .hangarVersions(folder)
      .then(
        (r) => alive && setState(r.ok ? { versions: r.versions, error: null } : { versions: null, error: r.error }),
      );
    return () => {
      alive = false;
    };
  }, [folder, key]);
  return state;
}

const LIVE = 'bg-sky-400/15 text-sky-300 ring-sky-400/30';

/** État sur Hangar d'une version, ou bouton pour l'y mettre en ligne (la plus récente seulement). */
export function HangarVersionStatus({
  pack,
  versions,
  latest,
  hangar,
}: {
  pack: PackView;
  versions: ContentVersionView[];
  latest: boolean;
  hangar: HangarVersions;
}) {
  const openDialog = useStudio((s) => s.openDialog);
  if (!pack.hangar) return null;
  const found = versions.map((version) => hangar.versions?.find((v) => v.version === version.version));
  const sent = found.filter((v) => !!v);
  const missing = versions.filter((_, i) => !found[i]);
  const pill = sent.length ? (
    <Pill className={LIVE} title={t('studio.hangar.hangarChannel', { channel: sent[0]!.channel })}>
      {t('studio.hangar.publishedHangar')}
      {versions.length > 1 && missing.length ? ` (${sent.length}/${versions.length})` : ''}
    </Pill>
  ) : null;
  if (!missing.length) return pill;
  if (!hangar.versions)
    return (
      pill ??
      (versions.some((v) => pack.hangar!.versions.includes(v.version)) ? (
        <span className="text-xs text-ink-500">{t('studio.hangar.hangar')}</span>
      ) : null)
    );
  // Hangar se publie une version à la fois.
  if (!latest || pack.errors.length || missing.length > 1) return pill;
  return (
    <>
      {pill}
      <Button
        size="sm"
        variant="ghost"
        icon={Upload}
        className="text-sky-300"
        onClick={() => openDialog({ kind: 'hangar-publish', folder: pack.folder, version: missing[0].version })}
      >
        {t('studio.hangar.publishHangar')}
      </Button>
    </>
  );
}

/** Sur la carte du plugin : son projet Hangar, ou de quoi l'y lier. */
export function HangarLine({ pack, hangar }: { pack: PackView; hangar: HangarVersions }) {
  const openDialog = useStudio((s) => s.openDialog);
  const count = hangar.versions?.length ?? 0;
  return (
    <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-300">
      <span className="size-1.5 shrink-0 rounded-full bg-sky-400" />
      {pack.hangar ? (
        <>
          <span>
            {t('studio.hangar.text')}{' '}
            <button
              type="button"
              className="font-semibold text-sky-300 hover:underline"
              onClick={() => openLink(pack.hangar!.url)}
            >
              Hangar
            </button>
          </span>
          {hangar.versions ? (
            <span className="text-ink-400">
              · {count ? t('common.versions', { count }) : t('studio.hangar.noVersionYet')}
            </span>
          ) : hangar.error ? (
            <span className="text-ink-500" title={hangar.error}>
              {t('studio.hangar.versionsUnreadable')}
            </span>
          ) : (
            <span className="text-ink-500">{t('studio.hangar.versions')}</span>
          )}
          <button
            type="button"
            className="text-xs font-semibold text-grass-300 hover:text-grass-400"
            onClick={() => openDialog({ kind: 'hangar', folder: pack.folder })}
          >
            {t('studio.hangar.settings')}
          </button>
        </>
      ) : (
        <button
          type="button"
          className="text-xs font-semibold text-grass-300 hover:text-grass-400"
          onClick={() => openDialog({ kind: 'hangar', folder: pack.folder })}
        >
          {t('studio.hangar.alsoPublishHangar')}
        </button>
      )}
    </p>
  );
}

function usePack(folder: string) {
  return useStudio((s) => s.overview?.packs.find((p) => p.folder === folder) ?? null);
}

/** Lien avec le projet Hangar du plugin. */
export function HangarDialog({ folder }: { folder: string }) {
  const pack = usePack(folder);
  const close = useStudio((s) => s.closeDialog);
  const run = useStudio((s) => s.run);
  const pushToast = useStudio((s) => s.pushToast);
  const refresh = useStudio((s) => s.refresh);
  const [ref, setRef] = useState('');
  const [busy, setBusy] = useState(false);
  if (!pack) return null;

  async function link() {
    setBusy(true);
    try {
      const result = await window.studio.linkHangar(folder, ref);
      if (!result.ok)
        return pushToast({ kind: 'error', title: t('studio.hangar.couldNotLink'), message: result.error });
      pushToast({ kind: 'success', title: t('studio.hangar.linkedHangarProject2', { slug: result.slug }) });
      close();
    } finally {
      setBusy(false);
      void refresh();
    }
  }

  return (
    <Modal
      title={t('studio.hangar.publishingHangar')}
      subtitle={
        pack.hangar
          ? t('studio.hangar.linkedHangarProject', { name: pack.name })
          : t('studio.hangar.linkPluginProjectCreated')
      }
      onClose={close}
      closable={!busy}
      footer={
        pack.hangar ? (
          <>
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() =>
                void run(
                  window.studio.updatePublishTargets(folder, { unlinkHangar: true }),
                  t('studio.hangar.linkHangarRemoved'),
                ).then((ok) => ok && close())
              }
            >
              {t('studio.hangar.removeLink')}
            </Button>
            <div className="flex-1" />
            <Button variant="primary" onClick={close}>
              {t('common.close')}
            </Button>
          </>
        ) : undefined
      }
    >
      {pack.hangar ? (
        <div className="space-y-3 text-sm text-ink-300">
          <p>
            {t('studio.hangar.project')}{' '}
            <span className="font-mono text-ink-100 select-text">
              {pack.hangar.owner}/{pack.hangar.slug}
            </span>
            {t('studio.hangar.versionsRecognisedTheirName')}
          </p>
          <Button size="sm" variant="ghost" icon={ExternalLink} onClick={() => openLink(pack.hangar!.url)}>
            {t('studio.hangar.openProjectPage')}
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <Field label={t('studio.hangar.hangarProject')} hint={t('studio.hangar.addressPageHangarPapermc')}>
            <TextInput
              value={ref}
              onChange={(e) => setRef(e.target.value)}
              placeholder="https://hangar.papermc.io/…"
              autoFocus
            />
          </Field>
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => openLink('https://hangar.papermc.io/new')}>
              {t('studio.hangar.createProjectHangar')}
            </Button>
            <Button variant="primary" icon={Link2} disabled={busy || !ref.trim()} onClick={() => void link()}>
              {busy ? t('studio.hangar.searching') : t('studio.hangar.link')}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}

/** Mise en ligne d'une version du plugin sur Hangar, après confirmation. */
export function PublishHangarDialog({ folder, version }: { folder: string; version: string }) {
  const pack = usePack(folder);
  const close = useStudio((s) => s.closeDialog);
  const pushToast = useStudio((s) => s.pushToast);
  const [releaseType, setReleaseType] = useState<'release' | 'beta'>('release');
  const busy = useRunningPublication();
  const view = pack?.contentVersions.find((v) => v.version === version);
  if (!pack || !view) return null;
  const minecraft = [...new Set(view.files.flatMap((f) => f.minecraftVersions))];

  function publish() {
    // La fenêtre se ferme : l'envoi continue en arrière-plan.
    close();
    void runPublication({
      target: 'hangar',
      subject: t('studio.hangar.version', { name: pack!.name, version }),
      run: () => window.studio.publishHangar(folder, version, releaseType),
      onSuccess: () =>
        pushToast({ kind: 'success', title: t('studio.hangar.versionPublishedHangar', { name: pack!.name, version }) }),
    });
  }

  return (
    <Modal
      title={t('studio.hangar.publishVersionHangar', { version })}
      subtitle={t('studio.hangar.jarSentPluginS')}
      onClose={close}
      footer={
        <>
          <PublicationBusyNote busy={busy} />
          <Button variant="ghost" onClick={close}>
            {t('common.cancel')}
          </Button>
          <Button variant="primary" icon={Upload} disabled={!!busy} onClick={publish}>
            {t('studio.hangar.publishHangar')}
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-sm">
        <p className="text-ink-300">
          {t('studio.hangar.file')}{' '}
          <span className="font-mono text-ink-100">{view.files.map((f) => f.fileName).join(', ')}</span>
        </p>
        <p className="text-ink-300">
          Paper, Minecraft <span className="text-ink-100">{minecraft.join(', ') || t('studio.hangar.specified')}</span>
        </p>
        <div>
          <p className="mb-1.5 text-xs font-semibold tracking-widest text-ink-400 uppercase">
            {t('studio.hangar.releaseNotes')}
          </p>
          {view.notes ? (
            <pre className="max-h-40 overflow-auto rounded-xl bg-ink-950/60 p-3 font-sans text-[13px] whitespace-pre-wrap text-ink-200 select-text">
              {view.notes}
            </pre>
          ) : (
            <p className="text-amber-glow">{t('studio.hangar.noNotesYetVersion', { version })}</p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold tracking-widest text-ink-400 uppercase">
            {t('studio.hangar.channel')}
          </span>
          {(['release', 'beta'] as const).map((type) => (
            <label key={type} className="flex cursor-pointer items-center gap-1.5 text-ink-200">
              <input
                type="radio"
                name="hangar-channel"
                checked={releaseType === type}
                onChange={() => setReleaseType(type)}
              />
              {type === 'release' ? 'Release' : 'Snapshot'}
            </label>
          ))}
        </div>
      </div>
    </Modal>
  );
}
