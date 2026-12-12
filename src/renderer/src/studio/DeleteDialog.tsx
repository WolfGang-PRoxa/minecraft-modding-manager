import { useState } from 'react';
import { CircleAlert, Trash2, TriangleAlert } from 'lucide-react';
import type { PublishResult, RemoteStatus, StudioOverview } from '../../../shared/studio';
import { CONTENT_KINDS } from '../../../shared/content';
import { Button } from '../components/Button';
import { Modal, Spinner } from './Modal';
import { runDeletion, useRunningPublication } from './publications';
import { PublicationBusyNote } from './PublicationsTray';
import { useStudio, type DeleteTarget } from './store';
import { t } from '../lib/i18n';

const ONLINE: RemoteStatus[] = ['published', 'update'];

const trashAndGitHub = () => t('studio.delete.trashAndGitHub');
const trashOnly = () => t('studio.delete.trashOnly');

interface Description {
  title: string;
  subtitle: string;
  /** Ce qui est supprimé, pour l'encart de suivi et la notification d'échec (« v3 de Mon pack »). */
  subject: string;
  /** Étape montrée par l'encart pendant la suppression. */
  step: string;
  /** Ce qui va se passer, dans l'ordre. */
  points: string[];
  warning: string | null;
  confirm: string;
  run(): Promise<PublishResult>;
  success(done: number): { title: string; message: string };
}

/** Ce que fera la suppression, décrit à partir de l'état affiché au moment d'ouvrir la fenêtre. */
function describe(target: DeleteTarget, overview: StudioOverview): Description | null {
  if (target.type === 'releases') {
    const several = target.versions.length > 1;
    return {
      title:
        several || target.orphan
          ? t('studio.delete.removeGithub2', { name: target.name })
          : t('studio.delete.removeVGithub', { value: target.versions[0] }),
      subtitle: several || target.orphan ? target.versions.map((v) => `v${v}`).join(', ') : target.name,
      subject:
        several || target.orphan
          ? t('common.quoted', { name: target.name })
          : t('studio.delete.v2', { value: target.versions[0], name: target.name }),
      step: t('studio.delete.removingGithub'),
      points: [
        t(several ? 'studio.delete.releasesDeletedNow' : 'studio.delete.releaseDeletedNow'),
        target.orphan ? t('studio.delete.nothingChangesPcModpack') : t('studio.delete.nothingChangesPcZip'),
      ],
      warning: target.orphan ? t('studio.delete.willDisappearPlayersApplication', { name: target.name }) : null,
      confirm: t('studio.delete.removeGithub'),
      run: () => window.studio.deleteReleases(target.tags),
      success: (done) => ({
        title:
          several || target.orphan
            ? t('studio.delete.removedGithub', { name: target.name })
            : t('studio.delete.vRemovedGithub', { value: target.versions[0] }),
        message: t('studio.delete.releasesDeleted', { count: done }),
      }),
    };
  }

  const pack = overview.packs.find((p) => p.folder === target.folder);
  if (!pack) return null;
  const releasesLeft = pack.remoteOnly.filter((r) => !r.draft).length;

  if (target.type === 'pack') {
    const mod = pack.type === 'mod';
    const versions = pack.type !== 'modpack' ? pack.contentVersions : pack.versions;
    const online = versions.filter((v) => ONLINE.includes(v.remote)).length + releasesLeft;
    return {
      title: t('studio.delete.delete2', { name: pack.name }),
      subtitle: t('studio.delete.versionsInFolder', { count: versions.length, folder: pack.folder }),
      subject: t('common.quoted', { name: pack.name }),
      step: online > 0 ? trashAndGitHub() : trashOnly(),
      points: [
        online > 0
          ? pack.type !== 'modpack'
            ? t('studio.delete.onlineVersionsContent', { count: online })
            : t('studio.delete.onlineVersionsModpack', { count: online })
          : t('studio.delete.hasNoVersionGithub'),
        pack.type !== 'modpack'
          ? t('studio.delete.folderImageReleaseNotes', { folder: pack.folder, value: mod ? 'jars' : 'zips' })
          : t('studio.delete.folderZipsImageRelease', { folder: pack.folder }),
      ],
      warning: null,
      confirm: t('studio.delete.delete', { label: CONTENT_KINDS[pack.type].label }),
      run: () => window.studio.deletePack(pack.folder),
      success: (done) => ({
        title: t('studio.delete.deleted', { name: pack.name }),
        message:
          done > 0
            ? t('studio.delete.releasesRemovedFolderTrashed', { count: done })
            : t('studio.delete.folderMovedRecycleBin'),
      }),
    };
  }

  if (target.type === 'mod-version') {
    const modVersion = pack.contentVersions.find((v) => v.version === target.version);
    if (!modVersion) return null;
    const online = ONLINE.includes(modVersion.remote);
    const files = modVersion.files.map((f) => f.fileName).join(', ');
    const label =
      pack.type === 'mod' ? t('studio.delete.modVersion', { version: modVersion.version }) : `v${modVersion.version}`;
    return {
      title: t('studio.delete.deleteQuestion', { label }),
      subtitle: pack.name,
      subject: t('studio.delete.labelOf', { label, name: pack.name }),
      step: online || modVersion.remote === 'unknown' ? trashAndGitHub() : trashOnly(),
      points: [
        online
          ? t('studio.delete.releaseRemovedGithubStraight2')
          : modVersion.remote === 'unknown'
            ? t('studio.delete.ifPublishedGithubRelease')
            : t('studio.delete.notGithubOnlyFiles'),
        pack.type === 'mod'
          ? t('studio.delete.goesRecycleBinLinked', { files })
          : t('studio.delete.goesRecycleBinCan', { files }),
        ...(modVersion.curseforgeFileId ? [t('studio.delete.fileCurseforgeNotTouched')] : []),
      ],
      warning: null,
      confirm: t('studio.delete.deleteLabel', { label }),
      run: () => window.studio.deleteModVersion(pack.folder, modVersion.version),
      success: (done) => ({
        title: t('studio.delete.labelDeleted', { label }),
        message: done > 0 ? t('studio.delete.releaseRemovedGithubFiles') : t('studio.delete.filesMovedRecycleBin'),
      }),
    };
  }

  const version = pack.versions.find((v) => v.number === target.version);
  if (!version) return null;
  const online = ONLINE.includes(version.remote);
  // Versions de la plus récente à la plus ancienne : la première restante redevient la dernière proposée.
  const others = pack.versions.filter((v) => v !== version && ONLINE.includes(v.remote));
  let warning: string | null = null;
  if (online && others.length === 0 && releasesLeft === 0) {
    warning = t('studio.delete.willNoLongerHave', { name: pack.name });
  } else if (online && others.length > 0 && others[0].number < version.number) {
    warning = t('studio.delete.vBecomesLatestVersion', { number: others[0].number });
  }
  return {
    title: t('studio.delete.deleteV2', { number: version.number }),
    subtitle: pack.name,
    subject: t('studio.delete.v', { number: version.number, name: pack.name }),
    step: online || version.remote === 'unknown' ? trashAndGitHub() : trashOnly(),
    points: [
      online
        ? t('studio.delete.releaseRemovedGithubStraight')
        : version.remote === 'unknown'
          ? t('studio.delete.ifPublishedGithubRelease')
          : t('studio.delete.notGithubOnlyZip'),
      t('studio.delete.zipGoesRecycleBin', { fileName: version.fileName }),
      t('studio.delete.numberNeverReusedNext', { number: version.number, nextVersion: pack.nextVersion }),
    ],
    warning,
    confirm: t('studio.delete.deleteV', { number: version.number }),
    run: () => window.studio.deleteVersion(pack.folder, version.number),
    success: (done) => ({
      title: t('studio.delete.vDeleted', { number: version.number }),
      message: done > 0 ? t('studio.delete.releaseRemovedGithubZip') : t('studio.delete.zipMovedRecycleBin'),
    }),
  };
}

/** Pourquoi la suppression est impossible pour l'instant : elle se fait aussi sur GitHub. */
function blocker(overview: StudioOverview): string | null {
  const { github, settings } = overview;
  if (settings.role !== 'publisher') return t('studio.delete.switchPublisherModeSettings');
  if (github.state === 'no-token') return t('studio.delete.connectGithubAccountSettings');
  if (github.state === 'error')
    return t('studio.delete.githubCannotReached', {
      value: github.error ?? t('studio.delete.checkInternetConnection'),
    });
  if (github.canPush === false) return t('studio.delete.githubAccountCannotModify', { repo: github.repo });
  return null;
}

export function DeleteDialog({ target }: { target: DeleteTarget }) {
  const overview = useStudio((s) => s.overview);
  const checking = useStudio((s) => s.checkingGitHub);
  const close = useStudio((s) => s.closeDialog);
  // Le moteur ne fait qu'une opération d'écriture à la fois : une suppression attend la fin d'un envoi en cours.
  const busy = useRunningPublication();
  // Figée à l'ouverture : la version disparaît de la vue dès que son zip part à la corbeille.
  const [description] = useState(() => (overview ? describe(target, overview) : null));
  if (!overview || !description) return null;
  const blocked = blocker(overview);
  const waiting = checking || overview.github.state === 'unchecked';

  function confirm() {
    // La fenêtre se ferme : la suppression continue en arrière-plan, suivie dans l'encart des publications.
    close();
    void runDeletion(description!);
  }

  return (
    <Modal
      title={description.title}
      subtitle={description.subtitle}
      onClose={close}
      width="max-w-xl"
      footer={
        <>
          <PublicationBusyNote busy={busy} verb="supprime" />
          <Button variant="ghost" onClick={close}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="danger"
            icon={waiting ? undefined : Trash2}
            disabled={waiting || blocked !== null || busy !== null}
            onClick={confirm}
          >
            {waiting && <Spinner />}
            {waiting ? t('studio.delete.checkingGithub') : description.confirm}
          </Button>
        </>
      }
    >
      <ul className="space-y-2.5 text-sm leading-relaxed text-ink-200">
        {description.points.map((point) => (
          <li key={point} className="flex gap-3">
            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-ink-400" />
            <span className="select-text">{point}</span>
          </li>
        ))}
      </ul>
      {description.warning && (
        <p className="mt-5 flex items-start gap-2.5 rounded-xl bg-amber-glow/10 px-4 py-3 text-sm text-amber-glow ring-1 ring-inset ring-amber-glow/25">
          <TriangleAlert size={16} className="mt-0.5 shrink-0" />
          {description.warning}
        </p>
      )}
      {blocked && (
        <p className="mt-5 flex items-start gap-2.5 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300 ring-1 ring-inset ring-red-400/25">
          <CircleAlert size={16} className="mt-0.5 shrink-0" />
          <span className="select-text">{blocked}</span>
        </p>
      )}
    </Modal>
  );
}
