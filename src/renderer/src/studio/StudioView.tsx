import { useEffect, type ReactNode } from 'react';
import {
  ArrowDownWideNarrow,
  Blocks,
  BookOpen,
  CalendarDays,
  CircleCheck,
  CircleX,
  CloudOff,
  CloudUpload,
  FolderOpen,
  FolderPlus,
  FolderSearch,
  KeyRound,
  RefreshCw,
  Trash2,
  TriangleAlert,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { StudioOverview } from '../../../shared/studio';
import { Button } from '../components/Button';
import { Logo } from '../components/Logo';
import { showDocs } from '../docs/store';
import { formatBytes, formatRelative } from '../lib/format';
import { Spinner } from './Modal';
import { ContentsDialog } from './ContentsDialog';
import { DeleteDialog } from './DeleteDialog';
import {
  MinecraftVersionsDialog,
  ModCard,
  ModImportDialog,
  NewContentDialog,
  PublishModCurseForgeDialog,
} from './ModCard';
import { ModrinthDialog, PublishModrinthDialog } from './ModrinthPanel';
import { HangarDialog, PublishHangarDialog } from './HangarPanel';
import { PackCard } from './PackCard';
import { CurseForgeDialog, CurseForgeVersionsDialog, PublishCurseForgeDialog } from './CurseForgePanel';
import { UpdatesDialog } from './MaintenancePanel';
import { UpdatesCalendarDialog } from './UpdatesCalendar';
import { FromProfileDialog, ImportDialog, NewPackDialog, NotesDialog, PackInfoDialog } from './PackDialogs';
import { PackSettingsDialog, StripDialog } from './PackSettingsDialog';
import { ProfileDetail, ProfilesSidebar, UnlinkedPackDetail } from './Profiles';
import { PublishDialog } from './PublishDialog';
import { isGitHubPublication, usePublications } from './publications';
import { OrganizeDialog } from './OrganizeDialog';
import { useStore } from '../store';
import { openPath, useStudio } from './store';
import { t } from '../lib/i18n';

function Centered({ children }: { children: ReactNode }) {
  return (
    <div className="animate-rise flex min-h-full flex-col items-center justify-center px-8 py-12 text-center">
      {children}
    </div>
  );
}

function FolderTree() {
  const lines: Array<[string, string, string?]> = [
    ['0', 'Modding Manager/'],
    ['1', 'Hardcore_Endgame/'],
    ['2', 'Hardcore_Endgame-v1.zip', t('studio.view.organised')],
    ['2', 'Hardcore_Endgame-v2.zip', t('studio.view.organised')],
    ['2', 'ma-derniere-maj.zip', t('studio.view.willBecomeV3')],
    ['2', 'cover.png', t('studio.view.imageOptional')],
    ['1', t('studio.view.myMod'), t('studio.view.modResourcePackShader2')],
  ];
  return (
    <div className="mx-auto mt-8 w-full max-w-md rounded-2xl bg-ink-950/60 p-5 text-left font-mono text-[13px] ring-1 ring-inset ring-tint/[0.06]">
      {lines.map(([depth, name, note]) => (
        <div
          key={name}
          className="flex items-baseline gap-3 leading-7"
          style={{ paddingLeft: `${Number(depth) * 1.25}rem` }}
        >
          <span className={name.endsWith('/') ? 'text-grass-300' : 'text-ink-200'}>{name}</span>
          {note && <span className="font-sans text-xs text-ink-500">{note}</span>}
        </div>
      ))}
    </div>
  );
}

function Welcome({ overview }: { overview: StudioOverview }) {
  const run = useStudio((s) => s.run);
  const refresh = useStudio((s) => s.refresh);
  const missing = overview.settings.workspaceDir !== null;
  return (
    <Centered>
      <div className="relative">
        <div className="absolute inset-0 scale-150 rounded-full bg-grass-400/20 blur-3xl" />
        <Logo size={88} className="relative drop-shadow-2xl" />
      </div>
      <h1 className="mt-8 font-display text-4xl font-bold tracking-tight">
        {missing ? t('studio.view.contentFolderNotFound') : t('studio.view.welcomeStudio')}
      </h1>
      <p className="mt-3 max-w-xl text-ink-300">
        {missing ? (
          <>
            <span className="font-mono text-ink-200 select-text">{overview.settings.workspaceDir}</span>{' '}
            {t('studio.view.noLongerExistsDrive')}
          </>
        ) : (
          t('studio.view.chooseFolderWhereKeep')
        )}
      </p>
      {!missing && <FolderTree />}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {!missing && (
          <Button
            variant="primary"
            size="lg"
            icon={FolderPlus}
            onClick={() =>
              void run(window.studio.useDefaultWorkspace()).then(() => {
                void useStore.getState().refreshLocal();
                return refresh({ remote: true });
              })
            }
          >
            {t('studio.view.use', { defaultWorkspaceDir: overview.settings.defaultWorkspaceDir })}
          </Button>
        )}
        <Button
          size="lg"
          variant={missing ? 'primary' : 'secondary'}
          icon={FolderSearch}
          onClick={() =>
            void window.studio.pickWorkspaceDir().then((picked) => {
              if (!picked) return;
              void useStore.getState().refreshLocal();
              void refresh({ remote: true });
            })
          }
        >
          {missing ? t('studio.view.chooseFolder') : t('studio.view.chooseAnotherFolder')}
        </Button>
      </div>
      {!missing && (
        <button
          type="button"
          onClick={() => showDocs('studio')}
          className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-grass-300 transition hover:text-grass-400"
        >
          <BookOpen size={16} /> {t('studio.view.readStudioGuide')}
        </button>
      )}
    </Centered>
  );
}

function Panel({
  icon: Icon,
  tone,
  children,
  action,
}: {
  icon: LucideIcon;
  tone: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className={`flex items-center gap-4 rounded-2xl px-5 py-4 ring-1 ring-inset ${tone}`}>
      <Icon size={22} className="shrink-0" />
      <div className="min-w-0 flex-1 text-sm text-ink-100">{children}</div>
      {action}
    </div>
  );
}

function SyncPanel({ overview }: { overview: StudioOverview }) {
  const checking = useStudio((s) => s.checkingGitHub);
  const refresh = useStudio((s) => s.refresh);
  const openDialog = useStudio((s) => s.openDialog);
  const openSettings = useStudio((s) => s.openSettings);
  const publishing = usePublications((s) => s.running.find(isGitHubPublication) ?? null);
  const follow = usePublications((s) => s.follow);
  const { github, plan } = overview;

  if (checking && !plan) {
    return (
      <Panel icon={RefreshCw} tone="bg-tint/[0.03] text-ink-300 ring-tint/[0.06] [&>svg]:animate-spin">
        {t('studio.view.comparingGithub')}
      </Panel>
    );
  }
  if (overview.settings.role !== 'publisher') {
    return (
      <Panel
        icon={KeyRound}
        tone="bg-amber-glow/10 text-amber-glow ring-amber-glow/25"
        action={
          <Button size="sm" variant="primary" onClick={openSettings}>
            {t('common.settings')}
          </Button>
        }
      >
        <strong className="font-semibold">{t('studio.view.receiverMode')}</strong>{' '}
        <span className="text-ink-300">{t('studio.view.publishSwitchPublisherSettings')}</span>
      </Panel>
    );
  }
  if (github.state === 'no-token') {
    return (
      <Panel
        icon={KeyRound}
        tone="bg-amber-glow/10 text-amber-glow ring-amber-glow/25"
        action={
          <Button size="sm" variant="primary" onClick={openSettings}>
            {t('studio.view.connectGithub')}
          </Button>
        }
      >
        <strong className="font-semibold">{t('studio.view.githubNotConnected')}</strong>{' '}
        <span className="text-ink-300">{t('studio.view.connectGithubAccountSettings', { repo: github.repo })}</span>
      </Panel>
    );
  }
  if (github.state === 'error' || !plan) {
    return (
      <Panel
        icon={CloudOff}
        tone="bg-red-500/10 text-red-300 ring-red-400/25"
        action={
          <Button size="sm" disabled={checking} onClick={() => void refresh({ remote: true })}>
            {t('common.retry')}
          </Button>
        }
      >
        <strong className="font-semibold">{t('studio.view.githubCannotReached2')}</strong>{' '}
        <span className="text-ink-300 select-text">{github.error ?? t('studio.view.checkInternetConnection')}</span>
      </Panel>
    );
  }

  const counts = { create: 0, update: 0, delete: 0 };
  for (const action of plan.actions) counts[action.kind]++;
  const checkedAt = github.checkedAt ? t('studio.view.checked', { checkedAt: formatRelative(github.checkedAt) }) : '';

  return (
    <div className="space-y-3">
      {publishing ? (
        <Panel
          icon={RefreshCw}
          tone="bg-sky-400/10 text-sky-300 ring-sky-400/25 [&>svg]:animate-spin"
          action={
            <Button size="sm" onClick={() => follow(true)}>
              {t('studio.view.follow')}
            </Button>
          }
        >
          <strong className="font-semibold">{t('studio.view.publishingProgress2')}</strong>{' '}
          <span className="text-ink-300">
            {t('studio.view.githubStudioStaysUsable', { subject: publishing.subject })}
          </span>
        </Panel>
      ) : plan.actions.length === 0 ? (
        <Panel
          icon={CircleCheck}
          tone="bg-grass-400/10 text-grass-400 ring-grass-400/25"
          action={
            <Button size="sm" variant="ghost" disabled={checking} onClick={() => void refresh({ remote: true })}>
              {t('studio.view.check')}
            </Button>
          }
        >
          <strong className="font-semibold">{t('studio.view.everythingOnline')}</strong>{' '}
          <span className="text-ink-300">{t('studio.view.githubMatchesFolderExactly', { checkedAt })}</span>
        </Panel>
      ) : (
        <Panel
          icon={CloudUpload}
          tone="bg-sky-400/10 text-sky-300 ring-sky-400/25"
          action={
            <Button size="sm" variant="primary" onClick={() => openDialog({ kind: 'publish' })}>
              {t('studio.view.viewPublish')}
            </Button>
          }
        >
          <strong className="font-semibold">{t('studio.view.changesToPublish', { count: plan.actions.length })}</strong>{' '}
          <span className="text-ink-300">
            {[
              counts.create && t('studio.view.newVersions', { count: counts.create }),
              counts.update && t('studio.view.updates', { count: counts.update }),
              counts.delete && t('studio.view.deletions', { count: counts.delete }),
            ]
              .filter(Boolean)
              .join(' · ')}
            {plan.uploadBytes > 0 && ` · ${t('studio.publish.send', { uploadBytes: formatBytes(plan.uploadBytes) })}`}
          </span>
        </Panel>
      )}
      {github.repoPrivate && (
        <Panel icon={TriangleAlert} tone="bg-amber-glow/10 text-amber-glow ring-amber-glow/25">
          <strong className="font-semibold">{t('studio.view.repositoryPrivate', { repo: github.repo })}</strong>{' '}
          <span className="text-ink-300">{t('studio.view.playersDoNotSee')}</span>
        </Panel>
      )}
      {github.canPush === false && (
        <Panel icon={CircleX} tone="bg-red-500/10 text-red-300 ring-red-400/25">
          <strong className="font-semibold">
            {t('studio.view.githubAccountCannotPublish', { repo: github.repo })}
          </strong>{' '}
          <span className="text-ink-300">{t('studio.view.useTokenContentsRead')}</span>
        </Panel>
      )}
    </div>
  );
}

/** Ce que montre la colonne de droite : tous les modpacks, un profil CurseForge, ou un modpack sans profil. */
function SelectionContent({ overview }: { overview: StudioOverview }) {
  const openDialog = useStudio((s) => s.openDialog);
  const selection = useStudio((s) => s.selection);
  const library = useStudio((s) => s.library);
  const { packs } = overview;

  if (selection.kind === 'profile') {
    const profile = library?.folders.flatMap((f) => f.profiles).find((p) => p.path === selection.path);
    if (profile) return <ProfileDetail key={profile.path} profile={profile} />;
  }
  if (selection.kind === 'pack') {
    const pack = packs.find((p) => p.folder === selection.folder);
    if (pack) return pack.type !== 'modpack' ? <ModCard pack={pack} index={0} /> : <UnlinkedPackDetail pack={pack} />;
  }
  return packs.length === 0 ? (
    <div className="rounded-3xl bg-ink-850 px-10 py-12 text-center ring-1 ring-tint/[0.06]">
      <h2 className="font-display text-2xl font-bold tracking-tight">{t('studio.view.noModpackFolder')}</h2>
      <p className="mx-auto mt-2 max-w-lg text-ink-300">{t('studio.view.chooseCurseforgeProfileLeft')}</p>
      <FolderTree />
      <Button className="mt-8" variant="primary" icon={FolderPlus} onClick={() => openDialog({ kind: 'new-pack' })}>
        {t('studio.view.createMyFirstModpack')}
      </Button>
    </div>
  ) : (
    // Les modpacks remplissent la largeur : une colonne dans une petite fenêtre, deux ou plus sur un grand écran.
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(44rem,100%),1fr))] items-start gap-6">
      {packs.map((pack, index) =>
        pack.type !== 'modpack' ? (
          <div key={pack.folder} data-layout-pack>
            <ModCard pack={pack} index={index} />
          </div>
        ) : (
          <div key={pack.folder} data-layout-pack>
            <PackCard pack={pack} index={index} />
          </div>
        ),
      )}
    </div>
  );
}

function WorkspaceView({ overview }: { overview: StudioOverview }) {
  return (
    <div className="flex h-full">
      <ProfilesSidebar />
      <div className="min-w-0 flex-1 overflow-y-auto">
        <WorkspaceColumn overview={overview} />
      </div>
    </div>
  );
}

function WorkspaceColumn({ overview }: { overview: StudioOverview }) {
  const openDialog = useStudio((s) => s.openDialog);
  const publishing = usePublications((s) => s.running.some(isGitHubPublication));
  const follow = usePublications((s) => s.follow);

  const { plan, strayZips, orphanPacks, toRange, settings } = overview;
  const changes = plan?.actions.length ?? 0;

  return (
    <div data-layout="studio" className="w-full px-[clamp(1.5rem,2.5vw,4rem)] pt-8 pb-16">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="min-w-0">
          <h1 className="font-display text-4xl font-bold tracking-tight">{t('studio.view.myContent')}</h1>
          <button
            type="button"
            onClick={() => openPath(settings.workspaceDir!)}
            className="mt-1.5 inline-flex max-w-full items-center gap-2 truncate font-mono text-xs text-ink-400 transition hover:text-ink-200"
            title={t('studio.view.openExplorer')}
          >
            <FolderOpen size={14} className="shrink-0" /> {settings.workspaceDir}
          </button>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="ghost" icon={BookOpen} onClick={() => showDocs('studio')}>
            {t('studio.view.guide')}
          </Button>
          {overview.packs.some((p) => p.type === 'modpack') && (
            <Button
              icon={CalendarDays}
              title={t('studio.view.plannedAutomaticUpdatesEvery')}
              onClick={() => openDialog({ kind: 'calendar' })}
            >
              {t('studio.view.calendar')}
            </Button>
          )}
          <Button icon={FolderPlus} onClick={() => openDialog({ kind: 'new-pack' })}>
            {t('studio.view.newModpack')}
          </Button>
          <Button
            icon={Blocks}
            onClick={() => openDialog({ kind: 'new-content' })}
            title={t('studio.view.modResourcePackShader')}
          >
            {t('studio.view.newContent')}
          </Button>
          <Button
            icon={ArrowDownWideNarrow}
            disabled={toRange === 0}
            title={toRange === 0 ? t('studio.view.allZipsAlreadyNumbered') : undefined}
            onClick={() => openDialog({ kind: 'organize' })}
          >
            {t('studio.view.organiseZips')}
            {toRange > 0 && <Count tone="bg-tint/15 text-ink-100">{toRange}</Count>}
          </Button>
          {publishing ? (
            <Button variant="primary" icon={CloudUpload} onClick={() => follow(true)}>
              {t('studio.view.publishingProgress')}
            </Button>
          ) : (
            <Button
              variant="primary"
              icon={CloudUpload}
              disabled={!plan || changes === 0 || settings.role !== 'publisher'}
              title={
                settings.role !== 'publisher'
                  ? t('studio.view.switchPublisherModeSettings')
                  : !plan
                    ? t('studio.view.githubCannotReached')
                    : changes === 0
                      ? t('studio.view.githubAlreadyUpDate')
                      : undefined
              }
              onClick={() => openDialog({ kind: 'publish' })}
            >
              {t('studio.view.publishGithub')}
              {changes > 0 && <Count tone="bg-ink-950/25 text-ink-950">{changes}</Count>}
            </Button>
          )}
        </div>
      </header>

      <div className="mt-6 space-y-3">
        <SyncPanel overview={overview} />
        {toRange > 0 && (
          <Panel
            icon={ArrowDownWideNarrow}
            tone="bg-tint/[0.04] text-ink-200 ring-tint/[0.08]"
            action={
              <Button size="sm" onClick={() => openDialog({ kind: 'organize' })}>
                {t('studio.view.organise')}
              </Button>
            }
          >
            <strong className="font-semibold">{t('studio.view.zipsToOrganise', { count: toRange })}</strong>{' '}
            <span className="text-ink-300">{t('studio.view.theyWillReceiveVersion')}</span>
          </Panel>
        )}
        {strayZips.length > 0 && (
          <Panel icon={TriangleAlert} tone="bg-amber-glow/10 text-amber-glow ring-amber-glow/25">
            <strong className="font-semibold">{t('studio.view.zipsOutsideAnyModpack')}</strong>{' '}
            <span className="text-ink-300 select-text">
              {t('studio.view.moveThemIntoTheir', { join: strayZips.join(', ') })}
            </span>
          </Panel>
        )}
        {orphanPacks.map((orphan) => (
          <Panel
            key={orphan.id}
            icon={CloudOff}
            tone="bg-red-500/10 text-red-300 ring-red-400/25"
            action={
              <Button
                size="sm"
                variant="danger"
                icon={Trash2}
                onClick={() =>
                  openDialog({
                    kind: 'delete',
                    target: {
                      type: 'releases',
                      name: orphan.name,
                      versions: orphan.versions,
                      tags: orphan.tags,
                      orphan: true,
                    },
                  })
                }
              >
                {t('studio.view.removeNow')}
              </Button>
            }
          >
            <strong className="font-semibold">{t('studio.view.willRemovedGithub', { name: orphan.name })}</strong>{' '}
            <span className="text-ink-300">
              {t('studio.view.orphanVersions', {
                count: orphan.versions.length,
                versions: orphan.versions.map((v) => `v${v}`).join(', '),
              })}
            </span>
          </Panel>
        ))}
      </div>

      <div className="mt-8">
        <SelectionContent overview={overview} />
      </div>
    </div>
  );
}

function Count({ tone, children }: { tone: string; children: ReactNode }) {
  return <span className={`-mr-1 rounded-md px-1.5 py-0.5 text-xs leading-none font-bold ${tone}`}>{children}</span>;
}

function Dialogs() {
  const dialog = useStudio((s) => s.dialog);
  if (!dialog) return null;
  switch (dialog.kind) {
    case 'new-pack':
      return <NewPackDialog />;
    case 'pack-info':
      return <PackInfoDialog key={dialog.folder} folder={dialog.folder} />;
    case 'pack-settings':
      return <PackSettingsDialog key={dialog.folder} folder={dialog.folder} tab={dialog.tab} />;
    case 'strip':
      return <StripDialog key={`${dialog.folder}/${dialog.fileName}`} {...dialog} />;
    case 'notes':
      return (
        <NotesDialog
          key={`${dialog.folder}-${dialog.version}`}
          folder={dialog.folder}
          version={dialog.version}
          versions={dialog.versions}
        />
      );
    case 'mod-import':
      return <ModImportDialog key={dialog.folder} folder={dialog.folder} />;
    case 'new-content':
      return <NewContentDialog />;
    case 'minecraft-versions':
      return <MinecraftVersionsDialog key={dialog.folder} folder={dialog.folder} />;
    case 'hangar':
      return <HangarDialog key={dialog.folder} folder={dialog.folder} />;
    case 'hangar-publish':
      return (
        <PublishHangarDialog
          key={`${dialog.folder}-${dialog.version}`}
          folder={dialog.folder}
          version={dialog.version}
        />
      );
    case 'modrinth':
      return <ModrinthDialog key={dialog.folder} folder={dialog.folder} />;
    case 'modrinth-publish':
      return (
        <PublishModrinthDialog
          key={`${dialog.folder}-${dialog.version}`}
          folder={dialog.folder}
          version={dialog.version}
          versions={dialog.versions}
        />
      );
    case 'mod-curseforge-publish':
      return (
        <PublishModCurseForgeDialog
          key={`${dialog.folder}-${dialog.version}`}
          folder={dialog.folder}
          version={dialog.version}
          versions={dialog.versions}
        />
      );
    case 'import':
      return <ImportDialog key={dialog.folder} folder={dialog.folder} profilePath={dialog.profilePath} />;
    case 'curseforge':
      return <CurseForgeDialog key={dialog.folder} folder={dialog.folder} />;
    case 'curseforge-versions':
      return <CurseForgeVersionsDialog key={dialog.folder} folder={dialog.folder} />;
    case 'curseforge-publish':
      return (
        <PublishCurseForgeDialog
          key={`${dialog.folder}-${dialog.version}`}
          folder={dialog.folder}
          version={dialog.version}
        />
      );
    case 'updates':
      return <UpdatesDialog key={dialog.folder} folder={dialog.folder} />;
    case 'calendar':
      return <UpdatesCalendarDialog folder={dialog.folder} />;
    case 'from-profile':
      return (
        <FromProfileDialog key={dialog.profilePath} profilePath={dialog.profilePath} profileName={dialog.profileName} />
      );
    case 'organize':
      return <OrganizeDialog />;
    case 'publish':
      return <PublishDialog />;
    case 'delete':
      return <DeleteDialog target={dialog.target} />;
    case 'contents':
      return <ContentsDialog key={`${dialog.folder}/${dialog.fileName}`} {...dialog} />;
  }
}

function AnalyzingPill() {
  const analyzing = useStudio((s) => s.analyzing);
  if (!analyzing) return null;
  return (
    <div className="animate-rise fixed bottom-6 left-6 z-40 flex items-center gap-3 rounded-full bg-ink-800/95 py-2.5 pr-5 pl-4 text-sm text-ink-200 shadow-2xl ring-1 ring-tint/10 backdrop-blur-xl">
      <Spinner className="text-grass-300" /> {t('studio.view.analysing')}{' '}
      <span className="max-w-72 truncate font-medium text-ink-100">{analyzing}</span>
    </div>
  );
}

/** Vue Studio de la fenêtre (publieurs) : dossier des contenus, rangement et publication. */
export function StudioView() {
  const init = useStudio((s) => s.init);
  const overview = useStudio((s) => s.overview);

  useEffect(() => {
    void init();
  }, [init]);

  let content: ReactNode;
  if (!overview) {
    content = (
      <Centered>
        <Spinner size={28} className="text-grass-300" />
        <p className="mt-4 text-ink-300">{t('studio.view.readingContentFolder')}</p>
      </Centered>
    );
  } else if (!overview.settings.workspaceDir || !overview.workspaceExists) {
    content = <Welcome overview={overview} />;
  } else {
    content = <WorkspaceView overview={overview} />;
  }

  return (
    <>
      {content}
      <Dialogs />
      <AnalyzingPill />
    </>
  );
}
